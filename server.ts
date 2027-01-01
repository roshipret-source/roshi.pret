import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 3000;

// High-limit parser for high-res device images & video uploads (200MB limit for high-definition video reels)
app.use(express.json({ limit: '200mb' }));
app.use(express.urlencoded({ extended: true, limit: '200mb' }));
import crypto from 'crypto';
import { INITIAL_PRODUCTS } from './src/data/mockData';
import { DEFAULT_HAIR_CARE_CATEGORY_ITEMS } from './src/data/hairCareCategories';
import { DEFAULT_ACCESSORY_CATEGORY_ITEMS } from './src/data/accessoriesCategories';
import {
  MAIN_CATEGORY_REPRESENTATIVE_IMAGES,
  SUBCATEGORY_REPRESENTATIVE_IMAGES,
  MainDepartmentId,
  isLegacyOrStaleCategoryImage,
  normalizeDepartmentKey,
  normalizeSubcategoryKey,
  resolveSubcategoryRepresentativeImage,
} from './src/data/categoryRepresentativeImages';
import { convertProductsToCsv, convertProductsToExcelXml } from './src/utils/exportProductsCsv';
import {
  saveStoreStateToFirestore,
  saveStoreStateToFirestoreDetailed,
  getStoreStateFromFirestore,
  getStoreStateFromFirestoreDetailed,
  saveProductsToFirestore,
  saveProductsToFirestoreDetailed,
  getProductsFromFirestore,
  getProductsFromFirestoreDetailed,
  invalidateFirestoreCaches,
  saveMediaToFirestore,
  getMediaFromFirestore,
  deleteMediaFromFirestore,
  deleteMediaFromFirebaseStorageDetailed,
  extractMediaAssetIdentifier,
  collectProductMediaUrls,
  classifyFirebaseError,
  verifyFirestoreConnection,
  isFirestoreQuotaActive,
} from './src/services/firebaseStoreService';
import { handleAdminAuthAction, verifyAdminSessionFromRequest } from './api/admin/[action]';
import {
  sanitizeHairCareProductVariations,
  isHairCareCategory,
  getEffectiveProductSizeVariants,
  getEffectivePackagingType,
  getVariantPricingAndStock,
  parseMeasurementSize,
} from './src/utils/hairCareSizes';

const PUBLIC_CUSTOMER_STATE_KEYS = new Set([
  'orders',
  'reviews',
  'subscribers',
  'customizedOrders',
]);

const DEFAULT_FREE_SHIPPING_THRESHOLD = 3000;
const DEFAULT_STANDARD_SHIPPING_FEE = 250;

function normalizePaymentAndShippingSettings(settings: Record<string, any> | undefined): Record<string, any> {
  const base = settings && typeof settings === 'object' ? { ...settings } : {};
  const rawThreshold = Number(base.freeShippingThreshold);
  const freeShippingThreshold =
    Number.isFinite(rawThreshold) && rawThreshold >= 0 ? rawThreshold : DEFAULT_FREE_SHIPPING_THRESHOLD;
  const rawFee = Number(base.standardShippingFee);
  const standardShippingFee =
    Number.isFinite(rawFee) && rawFee >= 0 ? rawFee : DEFAULT_STANDARD_SHIPPING_FEE;

  return {
    ...base,
    freeShippingThreshold,
    standardShippingFee,
    // Backend-enforced payment policy: only Cash on Delivery (COD) is active.
    // Direct Bank Transfer and Credit/Debit Card are disabled and cannot be enabled or used.
    allowCashOnDelivery: true,
    allowBankTransfer: false,
    allowOnlineCard: false,
  };
}

function isAllowedPaymentMethod(method: unknown, settings?: Record<string, any>): method is 'cod' {
  const normalized = typeof method === 'string' ? method.trim().toLowerCase() : '';
  if (normalized !== 'cod') return false;
  const effective = normalizePaymentAndShippingSettings(settings);
  return effective.allowCashOnDelivery === true;
}

function computeAuthoritativeShippingFee(subtotal: number, settings?: Record<string, any>): number {
  const effective = normalizePaymentAndShippingSettings(settings);
  if (!Number.isFinite(subtotal) || subtotal <= 0) return 0;
  // Strictly ABOVE threshold (e.g. Rs 3,000 pays shipping; Rs 3,001+ is FREE)
  return subtotal > effective.freeShippingThreshold ? 0 : effective.standardShippingFee;
}

function setNoStoreHeaders(res: express.Response): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Surrogate-Control', 'no-store');
}

async function requireAdminSession(
  req: express.Request,
  res: express.Response
): Promise<boolean> {
  const session = await verifyAdminSessionFromRequest(req as any);
  if (!session) {
    setNoStoreHeaders(res);
    res.status(401).json({
      success: false,
      error: 'Admin sign-in is required to save changes. Please log in to the Admin Panel and try again.',
    });
    return false;
  }
  return true;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`${label} timed out`)), ms)),
  ]);
}

// Ensure uploads folder exists and serve statically
const uploadsDir = path.resolve(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Resolve a safe file path confined strictly inside uploadsDir
function resolveSafeUploadPath(rawFileName: string): { fileName: string; filePath: string } | null {
  const safeName = path.basename(String(rawFileName || '')).replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!safeName || safeName === '.' || safeName === '..' || safeName.startsWith('.')) {
    return null;
  }
  const resolved = path.resolve(uploadsDir, safeName);
  if (!resolved.startsWith(uploadsDir + path.sep)) {
    return null;
  }
  return { fileName: safeName, filePath: resolved };
}

function isSafeMediaUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  return (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/api/media/') ||
    trimmed.startsWith('https://')
  );
}

// Serve local disk assets first (uploads/, public/uploads/, dist/uploads/) before querying Firestore
app.get('/uploads/:fileName', async (req, res, next) => {
  const safeTarget = resolveSafeUploadPath(req.params.fileName);
  if (!safeTarget) {
    return res.status(400).send('Invalid media filename');
  }
  const { fileName, filePath } = safeTarget;
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // 1. Primary runtime uploads directory
  if (fs.existsSync(filePath)) {
    return next();
  }

  // 2. Bundled public/uploads and dist/uploads directories (checked BEFORE Firestore to avoid unnecessary read quota usage)
  const publicUploadsRoot = path.resolve(__dirname, 'public', 'uploads') + path.sep;
  const publicUploadsPath = path.resolve(__dirname, 'public', 'uploads', fileName);
  if (publicUploadsPath.startsWith(publicUploadsRoot) && fs.existsSync(publicUploadsPath)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.sendFile(publicUploadsPath);
  }

  const distUploadsRoot = path.resolve(__dirname, 'dist', 'uploads') + path.sep;
  const distUploadsPath = path.resolve(__dirname, 'dist', 'uploads', fileName);
  if (distUploadsPath.startsWith(distUploadsRoot) && fs.existsSync(distUploadsPath)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.sendFile(distUploadsPath);
  }

  // 3. Transparent responsive variant fallback (*__w640.webp / *__w1024.webp) on local disk first
  const variantMatch = fileName.match(/^(.+)__w(?:640|1024)\.webp$/i);
  if (variantMatch) {
    const primaryTarget = resolveSafeUploadPath(`${variantMatch[1]}.webp`);
    if (primaryTarget) {
      if (fs.existsSync(primaryTarget.filePath)) {
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.sendFile(primaryTarget.filePath);
      }
      const primaryPublic = path.resolve(__dirname, 'public', 'uploads', primaryTarget.fileName);
      if (primaryPublic.startsWith(publicUploadsRoot) && fs.existsSync(primaryPublic)) {
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.sendFile(primaryPublic);
      }
      const primaryDist = path.resolve(__dirname, 'dist', 'uploads', primaryTarget.fileName);
      if (primaryDist.startsWith(distUploadsRoot) && fs.existsSync(primaryDist)) {
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.sendFile(primaryDist);
      }
    }
  }

  // 4. Last-resort cloud recovery from Firestore only when absent from all disk directories
  if (!isFirestoreQuotaActive()) {
    try {
      const restored = await getMediaFromFirestore(fileName);
      if (restored && restored.base64Data) {
        const buffer = Buffer.from(restored.base64Data, 'base64');
        fs.writeFileSync(filePath, buffer);
        res.setHeader('Content-Type', restored.metadata.mimeType || 'application/octet-stream');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.sendFile(filePath);
      }
    } catch (err) {
      console.warn(`Firestore upload restore attempt for ${fileName} failed:`, err);
    }

    if (variantMatch) {
      const primaryTarget = resolveSafeUploadPath(`${variantMatch[1]}.webp`);
      if (primaryTarget) {
        try {
          const restoredPrimary = await getMediaFromFirestore(primaryTarget.fileName);
          if (restoredPrimary && restoredPrimary.base64Data) {
            const buffer = Buffer.from(restoredPrimary.base64Data, 'base64');
            fs.writeFileSync(primaryTarget.filePath, buffer);
            res.setHeader('Content-Type', restoredPrimary.metadata.mimeType || 'image/webp');
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            return res.sendFile(primaryTarget.filePath);
          }
        } catch {}
      }
    }
  }

  return res.status(404).send('Media file not found');
});

app.use(
  '/uploads',
  express.static(uploadsDir, {
    maxAge: '365d',
    immutable: true,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

// Dedicated Cloud Media Endpoint with local disk check first and Firestore automatic recovery
app.get('/api/media/:mediaId', async (req, res) => {
  try {
    const { mediaId } = req.params;
    const cleanId = mediaId.replace(/[^a-zA-Z0-9_-]/g, '_');

    // 1. Check local disk folders (uploads/, public/uploads/, dist/uploads/)
    const candidateDirs = [
      uploadsDir,
      path.resolve(__dirname, 'public', 'uploads'),
      path.resolve(__dirname, 'dist', 'uploads'),
    ];
    for (const dir of candidateDirs) {
      if (!fs.existsSync(dir)) continue;
      const matchingFile = fs
        .readdirSync(dir)
        .find((f) => f.replace(/[^a-zA-Z0-9_-]/g, '_') === cleanId || f.startsWith(cleanId));
      if (matchingFile) {
        return res.sendFile(path.join(dir, matchingFile));
      }
    }

    // 2. Fetch from Cloud Firestore if quota allows
    if (isFirestoreQuotaActive()) {
      return res.status(404).json({ error: 'Media asset unavailable while cloud quota resets' });
    }
    const restored = await getMediaFromFirestore(cleanId);
    if (!restored || !restored.base64Data) {
      return res.status(404).json({ error: 'Media asset not found in persistent cloud storage' });
    }

    const buffer = Buffer.from(restored.base64Data, 'base64');
    const storedFileName = restored.metadata.storedFileName || `${cleanId}.dat`;
    const filePath = path.join(uploadsDir, storedFileName);
    fs.writeFileSync(filePath, buffer);

    res.setHeader('Content-Type', restored.metadata.mimeType || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.sendFile(filePath);
  } catch (err: any) {
    console.error('Cloud media retrieval error:', err);
    return res.status(500).json({ error: err.message || 'Failed to retrieve media from cloud storage' });
  }
});

const productsFilePath = path.join(uploadsDir, 'products.json');
const mediaRegistryFilePath = path.join(uploadsDir, 'media_registry.json');

interface MediaRegistryEntry {
  id: string;
  url: string;
  fileName: string;
  storedFileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  entityType?: string;
  entityId?: string;
  originalSizeBytes?: number;
  savingsPercent?: number;
  width?: number;
  height?: number;
  sourceHash?: string;
  variants?: {
    mobile?: string;
    tablet?: string;
    desktop?: string;
  };
}

function getMediaRegistry(): MediaRegistryEntry[] {
  try {
    if (fs.existsSync(mediaRegistryFilePath)) {
      const data = JSON.parse(fs.readFileSync(mediaRegistryFilePath, 'utf-8'));
      if (Array.isArray(data)) return data;
    }
  } catch (err) {
    console.error('Error reading media_registry.json:', err);
  }
  return [];
}

function atomicWriteJsonSync(filePath: string, data: any) {
  try {
    const tempPath = `${filePath}.tmp.${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempPath, filePath);
  } catch (err) {
    console.error(`Error atomically writing to ${filePath}:`, err);
    // Fallback direct write
    try {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error(`Direct write also failed for ${filePath}:`, e);
    }
  }
}

function recordMediaInRegistry(entry: MediaRegistryEntry) {
  try {
    const list = getMediaRegistry();
    const existingIdx = list.findIndex((m) => m.url === entry.url);
    if (existingIdx >= 0) {
      list[existingIdx] = {
        ...list[existingIdx],
        ...entry,
        variants:
          entry.variants || list[existingIdx].variants
            ? { ...(list[existingIdx].variants || {}), ...(entry.variants || {}) }
            : undefined,
      };
    } else {
      list.unshift(entry);
    }
    atomicWriteJsonSync(mediaRegistryFilePath, list);
  } catch (err) {
    console.error('Failed to update media_registry.json:', err);
  }
}

function attachVariantToRegistry(primaryStoredFileName: string, variantWidth: number, variantUrl: string) {
  try {
    const list = getMediaRegistry();
    const primaryUrl = `/uploads/${primaryStoredFileName}`;
    const idx = list.findIndex(
      (m) => m.storedFileName === primaryStoredFileName || m.url === primaryUrl
    );
    if (idx < 0) return;
    const key = variantWidth <= 640 ? 'mobile' : 'tablet';
    list[idx] = {
      ...list[idx],
      variants: {
        desktop: list[idx].url,
        ...(list[idx].variants || {}),
        [key]: variantUrl,
      },
    };
    atomicWriteJsonSync(mediaRegistryFilePath, list);
  } catch (err) {
    console.error('Failed to attach responsive variant in media_registry.json:', err);
  }
}

// Helper to convert dataUrl to permanent file on disk
function persistDataUrlToUploads(dataUrl: string, fallbackBase = 'media', entityType?: string, entityId?: string): string {
  if (!dataUrl || typeof dataUrl !== 'string') return dataUrl;
  if (!dataUrl.startsWith('data:')) {
    // Already an uploaded URL or web URL
    return dataUrl;
  }

  try {
    const commaIndex = dataUrl.indexOf(',');
    if (commaIndex === -1) {
      return dataUrl;
    }

    const metaPart = dataUrl.substring(0, commaIndex);
    // Strip whitespace and newlines from base64 payload to prevent decode corruption
    const base64Data = dataUrl.substring(commaIndex + 1).replace(/\s/g, '');
    const buffer = Buffer.from(base64Data, 'base64');
    if (!buffer || buffer.length === 0) {
      return dataUrl;
    }

    const mimeMatch = metaPart.match(/data:([^;]+)/);
    const mimeType = mimeMatch ? mimeMatch[1].toLowerCase() : 'image/jpeg';

    let ext = '.jpg';
    if (mimeType.includes('png')) ext = '.png';
    else if (mimeType.includes('webp')) ext = '.webp';
    else if (mimeType.includes('svg')) ext = '.svg';
    else if (mimeType.includes('gif')) ext = '.gif';
    else if (mimeType.includes('avif')) ext = '.avif';
    else if (mimeType.includes('mp4') || mimeType.includes('m4v')) ext = '.mp4';
    else if (mimeType.includes('webm')) ext = '.webm';
    else if (mimeType.includes('quicktime') || mimeType.includes('mov')) ext = '.mov';
    else if (mimeType.includes('matroska') || mimeType.includes('mkv')) ext = '.mkv';
    else if (mimeType.includes('avi') || mimeType.includes('video/x-msvideo')) ext = '.avi';
    else if (mimeType.includes('3gp') || mimeType.includes('3gpp')) ext = '.3gp';
    else if (mimeType.includes('ogg') || mimeType.includes('ogv')) ext = '.ogv';
    else if (mimeType.startsWith('video/')) ext = '.mp4';

    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const cleanBase = fallbackBase.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
    const uniqueFileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}_${cleanBase}${ext}`;
    const filePath = path.join(uploadsDir, uniqueFileName);

    fs.writeFileSync(filePath, buffer);
    const permanentUrl = `/uploads/${uniqueFileName}`;

    recordMediaInRegistry({
      id: `media_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      url: permanentUrl,
      fileName: `${cleanBase}${ext}`,
      storedFileName: uniqueFileName,
      mimeType,
      sizeBytes: buffer.length,
      uploadedAt: new Date().toISOString(),
      entityType: entityType || fallbackBase,
      entityId,
    });

    // Replicate permanently to Cloud Firestore
    const cleanMediaId = uniqueFileName.replace(/[^a-zA-Z0-9_-]/g, '_');
    saveMediaToFirestore(cleanMediaId, base64Data, {
      fileName: `${cleanBase}${ext}`,
      storedFileName: uniqueFileName,
      mimeType,
      sizeBytes: buffer.length,
      entityType: entityType || fallbackBase,
      entityId,
    }).catch((e) => console.warn('Firestore sync from persistDataUrlToUploads warning:', e?.message || e));

    return permanentUrl;
  } catch (err) {
    console.error('Failed to convert dataUrl to file on server:', err);
    return dataUrl;
  }
}

// Helper to sanitize & persist all images/videos in a product
function sanitizeProductMedia(product: any): any {
  if (!product || typeof product !== 'object') return product;
  const sanitized = { ...product };

  if (Array.isArray(sanitized.images)) {
    sanitized.images = sanitized.images.map((img: string, idx: number) =>
      persistDataUrlToUploads(img, `${sanitized.slug || 'prod'}_img_${idx + 1}`)
    );
  }

  if (Array.isArray(sanitized.videos)) {
    sanitized.videos = sanitized.videos.map((vid: string, idx: number) =>
      persistDataUrlToUploads(vid, `${sanitized.slug || 'prod'}_vid_${idx + 1}`)
    );
  }

  return sanitized;
}

// Load products from server storage or initialize from INITIAL_PRODUCTS
function getPersistedProducts(): any[] {
  try {
    if (fs.existsSync(productsFilePath)) {
      const content = fs.readFileSync(productsFilePath, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error reading persisted products.json:', err);
  }

  // Seed INITIAL_PRODUCTS if file doesn't exist yet
  try {
    fs.writeFileSync(productsFilePath, JSON.stringify(INITIAL_PRODUCTS, null, 2), 'utf-8');
  } catch (e) {
    console.warn('Could not initialize products.json:', e);
  }
  return INITIAL_PRODUCTS;
}

// Save products permanently to server disk
function savePersistedProducts(productsList: any[]): any[] {
  if (!Array.isArray(productsList)) return getPersistedProducts();

  const sanitizedList = productsList.map((p) => sanitizeProductMedia(p));
  try {
    atomicWriteJsonSync(productsFilePath, sanitizedList);
  } catch (err) {
    console.error('Error saving persisted products.json:', err);
  }
  return sanitizedList;
}

const ALLOWED_UPLOAD_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.svg',
  '.avif',
  '.heic',
  '.heif',
  '.mp4',
  '.webm',
  '.mov',
  '.m4v',
  '.mkv',
  '.avi',
  '.3gp',
  '.ogv',
]);

function parseOptionalPositiveInt(val: unknown): number | undefined {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
}

function parseOptionalNonNegInt(val: unknown): number | undefined {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
}

// Permanent media upload endpoint
app.post('/api/upload', async (req, res) => {
  try {
    const {
      dataUrl,
      fileName,
      fileType,
      entityType,
      entityId,
      originalSizeBytes,
      savingsPercent,
      width,
      height,
      sourceHash,
    } = req.body;
    if (!dataUrl) {
      return res.status(400).json({ error: 'dataUrl is required' });
    }

    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const cleanBase = (fileName || 'media')
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);

    const savedUrl = persistDataUrlToUploads(dataUrl, cleanBase, entityType, entityId);
    if (!savedUrl || savedUrl.startsWith('data:')) {
      return res.status(500).json({ error: 'Failed to write media to permanent server disk storage' });
    }

    const uniqueFileName = path.basename(savedUrl);
    const filePath = path.join(uploadsDir, uniqueFileName);
    const sizeBytes = fs.existsSync(filePath) ? fs.statSync(filePath).size : 0;

    // Update registry with optimization metrics if provided
    const parsedOriginalSize = parseOptionalPositiveInt(originalSizeBytes);
    const parsedSavings = parseOptionalNonNegInt(savingsPercent);
    const parsedWidth = parseOptionalPositiveInt(width);
    const parsedHeight = parseOptionalPositiveInt(height);
    if (parsedOriginalSize || parsedWidth || parsedHeight || sourceHash) {
      recordMediaInRegistry({
        id: `media_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        url: savedUrl,
        fileName: `${cleanBase}${path.extname(uniqueFileName)}`,
        storedFileName: uniqueFileName,
        mimeType: fileType || 'image/webp',
        sizeBytes,
        uploadedAt: new Date().toISOString(),
        entityType,
        entityId,
        originalSizeBytes: parsedOriginalSize,
        savingsPercent: parsedSavings,
        width: parsedWidth,
        height: parsedHeight,
        sourceHash: typeof sourceHash === 'string' ? sourceHash.slice(0, 120) : undefined,
        variants: { desktop: savedUrl },
      });
    }

    // Await replication permanently to Cloud Firestore (fail loudly on billing/quota/permission errors)
    const cleanMediaId = uniqueFileName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    try {
      await saveMediaToFirestore(cleanMediaId, base64Data, {
        fileName: cleanBase,
        storedFileName: uniqueFileName,
        mimeType: fileType || 'image/jpeg',
        sizeBytes,
        entityType,
        entityId,
      });
    } catch (fsErr: any) {
      const classified = classifyFirebaseError(fsErr, 'upload', `media_assets/${cleanMediaId}`);
      const status = classified.quotaExceeded ? 429 : classified.category === 'permission' ? 403 : 503;
      return res.status(status).json({
        success: false,
        code: classified.code,
        quotaExceeded: classified.quotaExceeded,
        billingIssue: classified.billingIssue,
        error: classified.message,
      });
    }

    return res.json({
      success: true,
      url: savedUrl,
      cloudUrl: `/api/media/${encodeURIComponent(cleanMediaId)}`,
      fileName: uniqueFileName,
      sizeBytes,
      uploadedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('File upload error:', error);
    return res.status(500).json({ error: error.message || 'Failed to save file' });
  }
});

// High-speed direct binary stream upload endpoint (zero memory bloat, handles optimized WebP + large video files up to 200MB)
app.post('/api/upload-raw', (req, res) => {
  try {
    const rawFileName = (req.query.fileName as string) || `upload_${Date.now()}.webp`;
    const cleanBase = path.basename(rawFileName).replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 70);
    const contentType = ((req.headers['content-type'] as string) || '').toLowerCase();
    let ext = path.extname(cleanBase).toLowerCase();
    if (!ext || !ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
      if (contentType.includes('webp')) ext = '.webp';
      else if (contentType.includes('png')) ext = '.png';
      else if (contentType.includes('jpeg') || contentType.includes('jpg')) ext = '.jpg';
      else if (contentType.includes('gif')) ext = '.gif';
      else if (contentType.includes('svg')) ext = '.svg';
      else if (contentType.includes('avif')) ext = '.avif';
      else if (contentType.includes('mp4')) ext = '.mp4';
      else if (contentType.includes('webm')) ext = '.webm';
      else if (contentType.includes('quicktime') || contentType.includes('mov')) ext = '.mov';
      else if (contentType.startsWith('image/')) ext = '.webp';
      else ext = '.mp4';
    }

    const variantOfRaw = typeof req.query.variantOf === 'string' ? req.query.variantOf.trim() : '';
    const variantWidthNum = Number(req.query.variantWidth);
    const isResponsiveVariant =
      Boolean(variantOfRaw) && (variantWidthNum === 640 || variantWidthNum === 1024);

    let uniqueFileName: string;
    let primaryStoredName = '';

    if (isResponsiveVariant) {
      const safePrimary = resolveSafeUploadPath(variantOfRaw);
      if (!safePrimary) {
        return res.status(400).json({ error: 'Invalid variantOf parameter' });
      }
      primaryStoredName = safePrimary.fileName;
      const primaryBase = primaryStoredName.replace(/\.[^/.]+$/, '');
      uniqueFileName = `${primaryBase}__w${variantWidthNum}.webp`;
    } else {
      const baseWithoutExt = path.basename(cleanBase, path.extname(cleanBase)).slice(0, 48) || 'media';
      uniqueFileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}_${baseWithoutExt}${ext}`;
    }

    const safeOutput = resolveSafeUploadPath(uniqueFileName);
    if (!safeOutput) {
      return res.status(400).json({ error: 'Invalid upload destination path' });
    }
    const filePath = safeOutput.filePath;
    uniqueFileName = safeOutput.fileName;

    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const writeStream = fs.createWriteStream(filePath);
    req.pipe(writeStream);

    writeStream.on('finish', async () => {
      try {
        const stats = fs.statSync(filePath);
        const permanentUrl = `/uploads/${uniqueFileName}`;
        const mimeType =
          (req.headers['content-type'] as string) ||
          (ext === '.webp' ? 'image/webp' : ext === '.mp4' ? 'video/mp4' : 'application/octet-stream');

        if (isResponsiveVariant && primaryStoredName) {
          attachVariantToRegistry(primaryStoredName, variantWidthNum, permanentUrl);
        } else {
          const isImage = mimeType.startsWith('image/') || ['.webp', '.jpg', '.jpeg', '.png', '.gif', '.avif'].includes(ext);
          recordMediaInRegistry({
            id: `media_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            url: permanentUrl,
            fileName: cleanBase,
            storedFileName: uniqueFileName,
            mimeType,
            sizeBytes: stats.size,
            uploadedAt: new Date().toISOString(),
            entityType: (req.query.entityType as string) || 'media',
            entityId: (req.query.entityId as string) || undefined,
            originalSizeBytes: parseOptionalPositiveInt(req.query.originalSizeBytes),
            savingsPercent: parseOptionalNonNegInt(req.query.savingsPercent),
            width: parseOptionalPositiveInt(req.query.width),
            height: parseOptionalPositiveInt(req.query.height),
            sourceHash:
              typeof req.query.sourceHash === 'string'
                ? req.query.sourceHash.slice(0, 120)
                : undefined,
            ...(isImage ? { variants: { desktop: permanentUrl } } : {}),
          });
        }

        // Await replication to Cloud Firestore before responding (fail loudly on billing/quota/permission errors)
        const cleanMediaId = uniqueFileName.replace(/[^a-zA-Z0-9_-]/g, '_');
        try {
          const fileBuf = await fs.promises.readFile(filePath);
          await saveMediaToFirestore(cleanMediaId, fileBuf.toString('base64'), {
            fileName: cleanBase,
            storedFileName: uniqueFileName,
            mimeType,
            sizeBytes: stats.size,
            entityType: (req.query.entityType as string) || 'media',
            entityId: (req.query.entityId as string) || undefined,
          });
        } catch (fsErr: any) {
          const classified = classifyFirebaseError(fsErr, 'upload', `media_assets/${cleanMediaId}`);
          const status = classified.quotaExceeded ? 429 : classified.category === 'permission' ? 403 : 503;
          return res.status(status).json({
            success: false,
            code: classified.code,
            quotaExceeded: classified.quotaExceeded,
            billingIssue: classified.billingIssue,
            error: classified.message,
          });
        }

        return res.json({
          success: true,
          url: permanentUrl,
          cloudUrl: `/api/media/${encodeURIComponent(cleanMediaId)}`,
          fileName: uniqueFileName,
          sizeBytes: stats.size,
          uploadedAt: new Date().toISOString(),
        });
      } catch (err: any) {
        return res.status(500).json({ error: err.message || 'Error finalizing upload' });
      }
    });

    writeStream.on('error', (err) => {
      console.error('Raw upload stream write error:', err);
      return res.status(500).json({ error: 'Failed to write file stream to disk' });
    });
  } catch (error: any) {
    console.error('Raw upload error:', error);
    return res.status(500).json({ error: error.message || 'Failed to save file' });
  }
});

// Media registry API endpoint (list all permanently stored media files)
app.get('/api/media-registry', (_req, res) => {
  try {
    const registry = getMediaRegistry();
    return res.json({ success: true, count: registry.length, assets: registry });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to read media registry' });
  }
});

// Register externally uploaded media (e.g., Firebase Cloud Storage download URLs)
app.post('/api/media-registry', (req, res) => {
  try {
    const {
      url,
      fileName,
      mimeType,
      sizeBytes,
      entityType,
      entityId,
      originalSizeBytes,
      savingsPercent,
      width,
      height,
      sourceHash,
      variants,
    } = req.body || {};
    if (!isSafeMediaUrl(url)) {
      return res.status(400).json({ error: 'A valid https://, /uploads/, or /api/media/ url is required' });
    }

    let safeVariants: MediaRegistryEntry['variants'];
    if (variants && typeof variants === 'object') {
      const sanitized: { mobile?: string; tablet?: string; desktop?: string } = {};
      if (isSafeMediaUrl(variants.desktop)) sanitized.desktop = variants.desktop.trim();
      if (isSafeMediaUrl(variants.tablet)) sanitized.tablet = variants.tablet.trim();
      if (isSafeMediaUrl(variants.mobile)) sanitized.mobile = variants.mobile.trim();
      if (Object.keys(sanitized).length > 0) {
        safeVariants = sanitized;
      }
    }

    const entry: MediaRegistryEntry = {
      id: `media_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      url: url.trim(),
      fileName: typeof fileName === 'string' && fileName.trim() ? fileName.trim().slice(0, 120) : 'cloud_media',
      storedFileName:
        typeof fileName === 'string' && fileName.trim() ? fileName.trim().slice(0, 120) : 'cloud_media',
      mimeType: typeof mimeType === 'string' && mimeType.trim() ? mimeType.trim().slice(0, 80) : 'application/octet-stream',
      sizeBytes: parseOptionalNonNegInt(sizeBytes) || 0,
      uploadedAt: new Date().toISOString(),
      entityType: typeof entityType === 'string' ? entityType.slice(0, 60) : undefined,
      entityId: typeof entityId === 'string' ? entityId.slice(0, 80) : undefined,
      originalSizeBytes: parseOptionalPositiveInt(originalSizeBytes),
      savingsPercent: parseOptionalNonNegInt(savingsPercent),
      width: parseOptionalPositiveInt(width),
      height: parseOptionalPositiveInt(height),
      sourceHash: typeof sourceHash === 'string' ? sourceHash.slice(0, 120) : undefined,
      variants: safeVariants,
    };
    recordMediaInRegistry(entry);
    return res.json({ success: true, asset: entry });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to register media' });
  }
});

async function readAuthoritativeProducts(forceRefresh = true): Promise<{ products: any[]; source: 'firestore' | 'disk' }> {
  try {
    const result = await withTimeout(getProductsFromFirestoreDetailed(forceRefresh), 10000, 'Firestore products read');
    if (result.ok && Array.isArray(result.products)) {
      try {
        atomicWriteJsonSync(productsFilePath, result.products);
      } catch (diskErr) {
        console.warn('Products disk mirror notice:', diskErr);
      }
      return { products: result.products, source: 'firestore' };
    }
    if (!result.ok) {
      console.warn('Firestore products fetch warning:', result.error);
    }
  } catch (e: any) {
    console.warn('Firestore products fetch warning:', e?.message || e);
  }
  return { products: getPersistedProducts(), source: 'disk' };
}

/**
 * Authoritative read for mutations (POST single product, PUT, DELETE).
 * Fails closed when Firestore cannot be read so a stale local uploads/products.json
 * can NEVER overwrite newer products stored in Cloud Firestore.
 */
async function readProductsForMutation(): Promise<
  { ok: true; products: any[] } | { ok: false; status: number; quotaExceeded?: boolean; error: string }
> {
  try {
    const result = await withTimeout(getProductsFromFirestoreDetailed(true), 10000, 'Firestore products read');
    if (!result.ok) {
      return {
        ok: false,
        status: result.quotaExceeded ? 429 : 503,
        quotaExceeded: Boolean(result.quotaExceeded),
        error: result.error || 'Unable to reach the database to load the current product catalog. Your change was not saved to prevent data loss.',
      };
    }
    if (Array.isArray(result.products)) {
      return { ok: true, products: result.products };
    }
    // Document genuinely does not exist yet in Firestore — initialize safely from disk
    return { ok: true, products: getPersistedProducts() };
  } catch (err: any) {
    return {
      ok: false,
      status: 503,
      error: err?.message || 'Unable to read current products from the database. Please try again.',
    };
  }
}

// Permanent products catalog endpoints backed by Cloud Firestore
app.get('/api/products', async (_req, res) => {
  setNoStoreHeaders(res);
  try {
    const { products, source } = await readAuthoritativeProducts(true);
    return res.json({ success: true, products, count: products.length, source });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to fetch products' });
  }
});

app.post('/api/products', async (req, res) => {
  setNoStoreHeaders(res);
  if (!(await requireAdminSession(req, res))) return;

  try {
    const { products, product } = req.body || {};
    let nextCatalog: any[];
    let targetProductId: string | undefined;

    if (Array.isArray(products)) {
      nextCatalog = products.map((p: any) => sanitizeHairCareProductVariations(sanitizeProductMedia(p)));
    } else if (product && typeof product === 'object') {
      const currentRead = await readProductsForMutation();
      if (!currentRead.ok) {
        return res.status(currentRead.status).json({
          success: false,
          quotaExceeded: Boolean(currentRead.quotaExceeded),
          error: currentRead.error,
        });
      }
      const currentCatalog = currentRead.products;
      const sanitized = sanitizeHairCareProductVariations(sanitizeProductMedia(product));
      if (!sanitized.id || typeof sanitized.id !== 'string' || !sanitized.id.trim()) {
        sanitized.id = `prod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      }
      targetProductId = sanitized.id;
      const existingIdx = currentCatalog.findIndex((p: any) => p.id === sanitized.id);
      if (existingIdx >= 0) {
        nextCatalog = [...currentCatalog];
        nextCatalog[existingIdx] = sanitizeHairCareProductVariations({
          ...currentCatalog[existingIdx],
          ...sanitized,
        });
      } else {
        nextCatalog = [sanitized, ...currentCatalog];
      }
    } else {
      return res.status(400).json({ success: false, error: 'Valid "products" array or "product" object is required' });
    }

    const fsResult = await withTimeout(
      saveProductsToFirestoreDetailed(nextCatalog),
      12000,
      'Firestore products save'
    );
    if (!fsResult.ok) {
      const status = fsResult.quotaExceeded ? 429 : 503;
      return res.status(status).json({
        success: false,
        quotaExceeded: Boolean(fsResult.quotaExceeded),
        error: fsResult.error || 'Could not save products to the server database. Please try again.',
      });
    }

    savePersistedProducts(nextCatalog);
    invalidateFirestoreCaches();
    return res.json({
      success: true,
      count: nextCatalog.length,
      products: nextCatalog,
      savedProduct: targetProductId
        ? nextCatalog.find((p: any) => p.id === targetProductId) || nextCatalog[0]
        : undefined,
      savedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('Failed to save products:', err);
    return res.status(503).json({
      success: false,
      error: err?.message || 'Failed to save products to the server database.',
    });
  }
});

app.put('/api/products/:id', async (req, res) => {
  setNoStoreHeaders(res);
  if (!(await requireAdminSession(req, res))) return;

  try {
    const { id } = req.params;
    const updates = req.body;
    if (!updates || typeof updates !== 'object') {
      return res.status(400).json({ success: false, error: 'Valid product update object is required' });
    }

    const currentRead = await readProductsForMutation();
    if (!currentRead.ok) {
      return res.status(currentRead.status).json({
        success: false,
        quotaExceeded: Boolean(currentRead.quotaExceeded),
        error: currentRead.error,
      });
    }
    const currentCatalog = currentRead.products;
    const idx = currentCatalog.findIndex((p: any) => p.id === id);
    if (idx === -1) {
      return res.status(404).json({
        success: false,
        error: 'Product not found in database (it may have been deleted from another device).',
        products: currentCatalog,
      });
    }

    const updated = sanitizeHairCareProductVariations(
      sanitizeProductMedia({ ...currentCatalog[idx], ...updates, id })
    );
    const nextCatalog = [...currentCatalog];
    nextCatalog[idx] = updated;

    const fsResult = await withTimeout(
      saveProductsToFirestoreDetailed(nextCatalog),
      12000,
      'Firestore product update'
    );
    if (!fsResult.ok) {
      const status = fsResult.quotaExceeded ? 429 : 503;
      return res.status(status).json({
        success: false,
        quotaExceeded: Boolean(fsResult.quotaExceeded),
        error: fsResult.error || 'Could not update product in the server database.',
      });
    }

    savePersistedProducts(nextCatalog);
    invalidateFirestoreCaches();
    return res.json({
      success: true,
      product: updated,
      products: nextCatalog,
      count: nextCatalog.length,
      savedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return res.status(503).json({
      success: false,
      error: err?.message || 'Failed to update product in the server database.',
    });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  setNoStoreHeaders(res);
  if (!(await requireAdminSession(req, res))) return;

  try {
    const { id } = req.params;
    const currentRead = await readProductsForMutation();
    if (!currentRead.ok) {
      return res.status(currentRead.status).json({
        success: false,
        quotaExceeded: Boolean(currentRead.quotaExceeded),
        error: currentRead.error,
      });
    }
    const currentCatalog = currentRead.products;
    const targetProduct = currentCatalog.find((p: any) => p.id === id);
    if (!targetProduct) {
      return res.status(404).json({
        success: false,
        error: 'Product not found in database (it may have already been deleted).',
        products: currentCatalog,
      });
    }
    const nextCatalog = currentCatalog.filter((p: any) => p.id !== id);

    // 1. Delete product from authoritative Firestore catalog FIRST
    const fsResult = await withTimeout(
      saveProductsToFirestoreDetailed(nextCatalog),
      12000,
      'Firestore product delete'
    );
    if (!fsResult.ok) {
      const status = fsResult.quotaExceeded ? 429 : 503;
      return res.status(status).json({
        success: false,
        quotaExceeded: Boolean(fsResult.quotaExceeded),
        error: fsResult.error || 'Could not delete product from the server database.',
      });
    }

    savePersistedProducts(nextCatalog);
    invalidateFirestoreCaches();

    // 2. Best-effort cleanup of unreferenced media owned by the deleted product
    const deletedMedia: string[] = [];
    const skippedSharedMedia: string[] = [];
    const mediaCleanupWarnings: string[] = [];

    const candidateUrls = collectProductMediaUrls(targetProduct);
    const internalOrStorageUrls = candidateUrls.filter((u) => {
      if (extractMediaAssetIdentifier(u)) return true;
      return /^https?:\/\/firebasestorage\.googleapis\.com\//i.test(u) || /^gs:\/\//i.test(u);
    });

    if (internalOrStorageUrls.length > 0) {
      let storeStateRef: Record<string, any> = {};
      try {
        const stateRes = await getStoreStateFromFirestoreDetailed();
        if (stateRes.ok && stateRes.state) {
          storeStateRef = stateRes.state;
        }
      } catch (stateErr) {
        console.warn('[Product Delete] Could not read store_state/main for shared media check; proceeding with catalog check:', stateErr);
      }

      const localStoreState = getPersistedStoreState();
      const referenceHaystack = `${JSON.stringify(nextCatalog)} ${JSON.stringify(storeStateRef)} ${JSON.stringify(localStoreState)}`;
      const seenMediaIds = new Set<string>();

      const removeLocalUploadFiles = (fileNameOrId: string) => {
        const safeBase = path.basename(fileNameOrId);
        if (!safeBase || safeBase === '.' || safeBase === '..') return;

        const baseStem = safeBase.replace(/(?:__w(?:480|640|1024|1280|1600))?(?:\.webp|_webp)$/i, '');
        const namesToCheck = new Set<string>([safeBase]);
        if (baseStem && baseStem !== safeBase && /(?:\.webp|_webp)$/i.test(safeBase)) {
          namesToCheck.add(`${baseStem}.webp`);
          namesToCheck.add(`${baseStem}__w640.webp`);
          namesToCheck.add(`${baseStem}__w1024.webp`);
        }

        const roots = [
          path.resolve(uploadsDir),
          path.resolve(__dirname, 'public', 'uploads'),
          path.resolve(__dirname, 'dist', 'uploads'),
        ];

        for (const rootDir of roots) {
          const rootPrefix = rootDir + path.sep;
          for (const candidateName of namesToCheck) {
            const fullPath = path.resolve(rootDir, candidateName);
            if (!fullPath.startsWith(rootPrefix)) continue;
            try {
              if (fs.existsSync(fullPath)) {
                fs.unlinkSync(fullPath);
                deletedMedia.push(`disk:${candidateName}`);
              }
            } catch (unlinkErr: any) {
              mediaCleanupWarnings.push(`Could not delete local file "${candidateName}": ${unlinkErr?.message || unlinkErr}`);
            }
          }
        }
      };

      for (const url of internalOrStorageUrls) {
        const isFirebaseStorage = /^https?:\/\/firebasestorage\.googleapis\.com\//i.test(url) || /^gs:\/\//i.test(url);
        const mediaId = isFirebaseStorage ? null : extractMediaAssetIdentifier(url);

        // Protect media still referenced by another product or store setting/banner/category
        let isShared = referenceHaystack.includes(url);
        if (!isShared && mediaId && mediaId.length >= 8) {
          const stem = mediaId.replace(/(?:__w(?:480|640|1024|1280|1600))?(?:\.webp|_webp)$/i, '');
          if (stem.length >= 8 && referenceHaystack.includes(stem)) {
            isShared = true;
          }
        }

        if (isShared) {
          skippedSharedMedia.push(url);
          continue;
        }

        if (isFirebaseStorage) {
          const storageRes = await deleteMediaFromFirebaseStorageDetailed(url);
          if (storageRes.ok && !storageRes.skipped) {
            deletedMedia.push(`storage:${url}`);
          } else if (!storageRes.ok && storageRes.warning) {
            mediaCleanupWarnings.push(storageRes.warning);
          }
          continue;
        }

        if (mediaId && !seenMediaIds.has(mediaId)) {
          seenMediaIds.add(mediaId);
          removeLocalUploadFiles(mediaId);
          const fsMediaRes = await deleteMediaFromFirestore(mediaId, { includeResponsiveVariants: true });
          for (const deletedId of fsMediaRes.deletedIds) {
            deletedMedia.push(`firestore:${deletedId}`);
          }
          if (fsMediaRes.warnings.length > 0) {
            mediaCleanupWarnings.push(...fsMediaRes.warnings);
          }
        }
      }

      if (mediaCleanupWarnings.length > 0) {
        console.warn(`[Product Delete] Media cleanup warnings for "${id}":`, mediaCleanupWarnings);
      }
    }

    return res.json({
      success: true,
      deletedId: id,
      products: nextCatalog,
      count: nextCatalog.length,
      deletedMedia,
      skippedSharedMedia,
      mediaCleanupWarnings,
      savedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return res.status(503).json({
      success: false,
      error: err?.message || 'Failed to delete product from the server database.',
    });
  }
});

const storeStateFilePath = path.join(uploadsDir, 'store_state.json');

function getPersistedStoreState(): Record<string, any> {
  try {
    if (fs.existsSync(storeStateFilePath)) {
      const content = fs.readFileSync(storeStateFilePath, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error reading store_state.json:', err);
  }
  return {};
}

function ensureCanonicalWomenCategoriesServer(catList: any[]): any[] {
  if (!Array.isArray(catList)) return catList;
  const CANONICAL_WOMEN = [
    {
      id: 'kurtas-and-kurtis',
      name: 'Kurta & Kurtis',
      department: 'women',
      tagline: 'Single Pret Kurtas & Tunics',
      description: 'Graceful silhouettes tailored in pure lawn, chanderi, and jacquard for effortless occasion styling.',
      symbol: 'KK',
      order: 1,
      image: '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    },
    {
      id: 'two-piece',
      name: 'Two-Piece',
      department: 'women',
      tagline: 'Shirt + Trouser Sets',
      description: 'Harmonious ready-to-wear kurta and trouser pairings in breathable seasonal fabrics.',
      symbol: '2P',
      order: 2,
      image: '/uploads/women_two_piece_1794152932479.jpg',
    },
    {
      id: 'three-piece',
      name: 'Three-Piece',
      department: 'women',
      tagline: 'Shirt + Trouser + Dupatta',
      description: 'Full formal and semi-formal ensembles with organza, silk, or chiffon dupattas.',
      symbol: '3P',
      order: 3,
      image: '/uploads/women_three_piece_1794152950480.jpg',
    },
    {
      id: 'western',
      name: 'Western',
      department: 'women',
      tagline: 'Modern Tunics, Tops & Dresses',
      description: 'Contemporary Western pret, tailored cuts, flowing dresses, and effortless casual layering.',
      symbol: 'WS',
      order: 4,
      image: '/uploads/women_western_subcat_1794507780207.jpg',
    },
    {
      id: 'cord-set',
      name: 'Cord Set',
      department: 'women',
      tagline: 'Monochrome & Printed Pairs',
      description: 'Chic modern coordinates with tailored trousers and relaxed shirts for contemporary ease.',
      symbol: 'CS',
      order: 5,
      image: '/uploads/women_cord_set_1794152965490.jpg',
    },
    {
      id: 'inner-wear',
      name: 'Inner Wear',
      department: 'women',
      tagline: 'Silks, Camisoles & Underslips',
      description: 'Premium breathable cotton camisoles, pure silk slips, and invisible shaping inner garments.',
      symbol: 'IW',
      order: 6,
      image: '/uploads/women_inner_wear_1794152980303.jpg',
    },
    {
      id: 'bottom',
      name: 'Bottom',
      department: 'women',
      tagline: 'Trousers, Shalwars & Pants',
      description: 'Tailored raw silk trousers, denim jeans, flowing palazzos, and comfortable churidar leggings.',
      symbol: 'BT',
      order: 7,
      image: '/uploads/women_bottom_1794153013205.jpg',
    },
  ];

  const isStaleWomenImg = (u?: string, canonId?: string) =>
    !u ||
    !u.trim() ||
    u.includes('unsplash.com') ||
    u.includes('.trashed') ||
    (canonId === 'western' && u.includes('western_main_cat_1794152826257'));

  const nonWomen = catList.filter((c: any) => c.department !== 'women');
  const existingWomen = catList.filter((c: any) => c.department === 'women');

  const standardizedWomen = CANONICAL_WOMEN.map((canon, idx) => {
    const existing = existingWomen.find(
      (c: any) =>
        c.id === canon.id ||
        (c.name && c.name.toLowerCase() === canon.name.toLowerCase()) ||
        (canon.id === 'kurtas-and-kurtis' && (c.id === 'eastern-pret' || c.id === 'kurtas-shirts' || (c.name && c.name.toLowerCase().includes('kurti')))) ||
        (canon.id === 'two-piece' && c.name && c.name.toLowerCase().includes('2-piece')) ||
        (canon.id === 'three-piece' && c.name && c.name.toLowerCase().includes('3-piece')) ||
        (canon.id === 'western' && (c.id === 'dresses' || c.id === 'tops')) ||
        (canon.id === 'cord-set' && (c.id === 'co-ord-sets' || (c.name && c.name.toLowerCase().includes('co-ord')))) ||
        (canon.id === 'inner-wear' && (c.id === 'innerwear' || (c.name && c.name.toLowerCase().includes('inner'))))
    );
    return {
      ...canon,
      image: existing?.image && !isStaleWomenImg(existing.image, canon.id) ? existing.image : canon.image,
      tagline: existing?.tagline || canon.tagline,
      description: existing?.description || canon.description,
      order: idx + 1,
      comingSoon: existing?.comingSoon ?? false,
      subcategories: existing?.subcategories || [],
    };
  });

  return [...standardizedWomen, ...nonWomen];
}

function sanitizeStoreStateRepresentativeImages(rawState: Record<string, any>): Record<string, any> {
  if (!rawState || typeof rawState !== 'object') return rawState;
  const state: Record<string, any> = { ...rawState };

  // 1. Canonical 6 Main Category Representative Images
  const rawMain = state.mainCategoryImages && typeof state.mainCategoryImages === 'object' ? state.mainCategoryImages : {};
  const cleanMain: Record<string, string> = {};
  (Object.keys(MAIN_CATEGORY_REPRESENTATIVE_IMAGES) as MainDepartmentId[]).forEach((dept) => {
    const candidate = rawMain[dept];
    cleanMain[dept] =
      typeof candidate === 'string' && !isLegacyOrStaleCategoryImage(candidate, { department: dept })
        ? candidate.trim()
        : MAIN_CATEGORY_REPRESENTATIVE_IMAGES[dept];
  });
  state.mainCategoryImages = cleanMain;

  // 2. Sync storeSettings.categoryVisuals to the same 6 clean Main Category visuals
  if (state.storeSettings && typeof state.storeSettings === 'object') {
    const rawCatVisuals =
      state.storeSettings.categoryVisuals && typeof state.storeSettings.categoryVisuals === 'object'
        ? state.storeSettings.categoryVisuals
        : {};
    const cleanCatVisuals: Record<string, any> = {};
    (Object.keys(MAIN_CATEGORY_REPRESENTATIVE_IMAGES) as MainDepartmentId[]).forEach((dept) => {
      const prevEntry = rawCatVisuals[dept];
      const candidateImg = typeof prevEntry?.image === 'string' ? prevEntry.image : undefined;
      const resolvedImg =
        candidateImg && !isLegacyOrStaleCategoryImage(candidateImg, { department: dept })
          ? candidateImg.trim()
          : cleanMain[dept];
      cleanCatVisuals[dept] = {
        ...(prevEntry && typeof prevEntry === 'object' ? prevEntry : {}),
        image: resolvedImg,
      };
    });
    state.storeSettings = {
      ...state.storeSettings,
      categoryVisuals: cleanCatVisuals,
    };
  }

  // 3. Canonical 42 Subcategory Representative Images (zero alias duplicates or stale crops)
  const rawSubMap = state.subcategoryImages && typeof state.subcategoryImages === 'object' ? state.subcategoryImages : {};
  const cleanSubMap: Record<string, string> = {};
  (Object.keys(SUBCATEGORY_REPRESENTATIVE_IMAGES) as MainDepartmentId[]).forEach((dept) => {
    const deptSubs = SUBCATEGORY_REPRESENTATIVE_IMAGES[dept];
    Object.entries(deptSubs).forEach(([subId, meta]) => {
      const candidate = rawSubMap[subId];
      cleanSubMap[subId] =
        typeof candidate === 'string' && !isLegacyOrStaleCategoryImage(candidate, { department: dept, subcategoryId: subId })
          ? candidate.trim()
          : meta.image;
    });
  });
  state.subcategoryImages = cleanSubMap;

  // 4. Sync womenCategoryVisuals to the 7 Women canonical subcategories
  if (state.womenCategoryVisuals && typeof state.womenCategoryVisuals === 'object') {
    const cleanWomenVisuals: Record<string, any> = {};
    Object.entries(SUBCATEGORY_REPRESENTATIVE_IMAGES.women).forEach(([subId, meta]) => {
      const existing = state.womenCategoryVisuals[subId] || {};
      const candidateImg = existing?.image;
      const resolvedImg =
        typeof candidateImg === 'string' && !isLegacyOrStaleCategoryImage(candidateImg, { department: 'women', subcategoryId: subId })
          ? candidateImg.trim()
          : cleanSubMap[subId] || meta.image;
      cleanWomenVisuals[subId] = {
        ...existing,
        id: subId,
        name: existing?.name || meta.name,
        image: resolvedImg,
        defaultImage: meta.image,
      };
    });
    state.womenCategoryVisuals = cleanWomenVisuals;
  }

  // 5. Sync menCategoryVisuals to the 10 Men canonical subcategories
  if (state.menCategoryVisuals && typeof state.menCategoryVisuals === 'object') {
    const cleanMenVisuals: Record<string, any> = {};
    Object.entries(SUBCATEGORY_REPRESENTATIVE_IMAGES.men).forEach(([subId, meta]) => {
      const existing =
        state.menCategoryVisuals[subId] ||
        (subId === 'kameez-shalwar' ? state.menCategoryVisuals['shalwar-suit'] : undefined) ||
        {};
      const candidateImg = existing?.image;
      const resolvedImg =
        typeof candidateImg === 'string' && !isLegacyOrStaleCategoryImage(candidateImg, { department: 'men', subcategoryId: subId })
          ? candidateImg.trim()
          : cleanSubMap[subId] || meta.image;
      const cleanGallery = Array.isArray(existing?.images)
        ? existing.images.filter(
            (img: string) =>
              typeof img === 'string' && !isLegacyOrStaleCategoryImage(img, { department: 'men', subcategoryId: subId })
          )
        : [];
      cleanMenVisuals[subId] = {
        ...existing,
        id: subId,
        name: existing?.name || meta.name,
        image: resolvedImg,
        defaultImage: meta.image,
        ...(Array.isArray(existing?.images) ? { images: cleanGallery.length > 0 ? cleanGallery : [resolvedImg] } : {}),
      };
    });
    state.menCategoryVisuals = cleanMenVisuals;
  }

  // 6. Preserve exact 6 approved Herbal Essence bottle visuals on hairCareSubcategories
  if (Array.isArray(state.hairCareSubcategories)) {
    state.hairCareSubcategories = state.hairCareSubcategories.map((sub: any) => {
      const subId = normalizeSubcategoryKey('herbal-oil', sub.id || sub.name);
      const meta = SUBCATEGORY_REPRESENTATIVE_IMAGES['herbal-oil'][subId];
      const resolvedImg =
        typeof sub.image === 'string' && !isLegacyOrStaleCategoryImage(sub.image, { department: 'herbal-oil', subcategoryId: subId })
          ? sub.image.trim()
          : cleanSubMap[subId] || meta?.image || sub.image;
      return {
        ...sub,
        image: resolvedImg,
      };
    });
  }

  // 7. Upgrade any stale Accessory subcategory thumbnails
  if (Array.isArray(state.accessorySubcategories)) {
    state.accessorySubcategories = state.accessorySubcategories.map((sub: any) => {
      const subId = normalizeSubcategoryKey('accessories', sub.id || sub.name);
      const meta = SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories[subId];
      const resolvedImg =
        typeof sub.image === 'string' && !isLegacyOrStaleCategoryImage(sub.image, { department: 'accessories', subcategoryId: subId })
          ? sub.image.trim()
          : cleanSubMap[subId] || meta?.image || sub.image;
      return {
        ...sub,
        image: resolvedImg,
      };
    });
  }

  // 8. Upgrade any stale category visuals in categories array while preserving comingSoon strictly
  if (Array.isArray(state.categories)) {
    const womenNormalized = ensureCanonicalWomenCategoriesServer(state.categories);
    state.categories = womenNormalized.map((cat: any) => {
      const dept = normalizeDepartmentKey(cat.department);
      const subId = normalizeSubcategoryKey(dept, cat.id || cat.name);
      const meta = SUBCATEGORY_REPRESENTATIVE_IMAGES[dept]?.[subId];
      const resolvedImg =
        typeof cat.image === 'string' && !isLegacyOrStaleCategoryImage(cat.image, { department: dept, subcategoryId: subId })
          ? cat.image.trim()
          : cleanSubMap[subId] || meta?.image || cat.image;
      return {
        ...cat,
        image: resolvedImg,
      };
    });
  }

  return state;
}

function savePersistedStoreState(
  updates: Record<string, any>,
  baseState?: Record<string, any>,
  writeToDisk = true
): Record<string, any> {
  const current = baseState ? { ...baseState } : getPersistedStoreState();
  const merged: Record<string, any> = { ...current, ...updates };

  // Deep-merge storeSettings (including socialLinks and categoryVisuals) so partial saves never wipe unrelated fields
  if (updates.storeSettings && typeof updates.storeSettings === 'object') {
    const currentSettings =
      current.storeSettings && typeof current.storeSettings === 'object' ? current.storeSettings : {};
    const incomingSettings = updates.storeSettings;
    merged.storeSettings = normalizePaymentAndShippingSettings({
      ...currentSettings,
      ...incomingSettings,
      socialLinks: {
        ...(currentSettings.socialLinks && typeof currentSettings.socialLinks === 'object' ? currentSettings.socialLinks : {}),
        ...(incomingSettings.socialLinks && typeof incomingSettings.socialLinks === 'object' ? incomingSettings.socialLinks : {}),
      },
      categoryVisuals: {
        ...(currentSettings.categoryVisuals && typeof currentSettings.categoryVisuals === 'object' ? currentSettings.categoryVisuals : {}),
        ...(incomingSettings.categoryVisuals && typeof incomingSettings.categoryVisuals === 'object' ? incomingSettings.categoryVisuals : {}),
      },
    });
  } else {
    merged.storeSettings = normalizePaymentAndShippingSettings(merged.storeSettings);
  }

  // 1. Sanitize banners
  if (Array.isArray(merged.homepageTopBanners)) {
    merged.homepageTopBanners = merged.homepageTopBanners.map((b: any) => ({
      ...b,
      imageUrl: persistDataUrlToUploads(b.imageUrl, `${b.id || 'banner'}_img`, 'banner', b.id),
    }));
  }

  // 2. Sanitize Herbal Essence settings & slides
  if (merged.herbalEssenceSettings && typeof merged.herbalEssenceSettings === 'object') {
    const slides = Array.isArray(merged.herbalEssenceSettings.slides)
      ? merged.herbalEssenceSettings.slides.map((s: any, idx: number) => ({
          ...s,
          imageUrl: persistDataUrlToUploads(s.imageUrl, `herbal_slide_${s.id || idx + 1}`, 'herbal_slide', s.id),
        }))
      : [];

    merged.herbalEssenceSettings = {
      ...merged.herbalEssenceSettings,
      imageUrl: persistDataUrlToUploads(merged.herbalEssenceSettings.imageUrl, 'herbal_oil_bottle', 'herbal', 'main'),
      slides,
    };
  }

  // 3. Sanitize Collections
  if (Array.isArray(merged.collections)) {
    merged.collections = merged.collections.map((c: any) => ({
      ...c,
      image: persistDataUrlToUploads(c.image, `${c.id || 'collection'}_img`, 'collection', c.id),
    }));
  }

  // 4. Sanitize Hair Care subcategories media (images & videos <= 90s, and icons)
  if (Array.isArray(merged.hairCareSubcategories)) {
    merged.hairCareSubcategories = merged.hairCareSubcategories.map((sub: any) => ({
      ...sub,
      image: persistDataUrlToUploads(sub.image, `${sub.id || 'haircare'}_cover`, 'haircare', sub.id),
      ...(sub.iconImage ? { iconImage: persistDataUrlToUploads(sub.iconImage, `${sub.id || 'haircare'}_icon`, 'haircare', sub.id) } : {}),
      images: Array.isArray(sub.images)
        ? sub.images.map((img: string, idx: number) =>
            persistDataUrlToUploads(img, `${sub.id || 'haircare'}_img_${idx + 1}`, 'haircare', sub.id)
          )
        : [],
      videos: Array.isArray(sub.videos)
        ? sub.videos.map((vid: string, idx: number) =>
            persistDataUrlToUploads(vid, `${sub.id || 'haircare'}_vid_${idx + 1}`, 'haircare', sub.id)
          )
        : [],
    }));
  }

  // 5. Sanitize Categories (covers and subcategory pictures)
  if (Array.isArray(merged.categories)) {
    merged.categories = ensureCanonicalWomenCategoriesServer(merged.categories);
    merged.categories = merged.categories.map((cat: any) => ({
      ...cat,
      image: persistDataUrlToUploads(cat.image, `cat_${cat.id || 'category'}`, 'category', cat.id),
      subcategories: Array.isArray(cat.subcategories)
        ? cat.subcategories.map((sub: any, sIdx: number) => ({
            ...sub,
            image: persistDataUrlToUploads(sub.image, `subcat_${sub.id || sIdx + 1}`, 'subcategory', sub.id),
          }))
        : cat.subcategories,
    }));
  }

  // 6. Sanitize Women Category Visuals
  if (merged.womenCategoryVisuals && typeof merged.womenCategoryVisuals === 'object') {
    const sanitizedWomen: Record<string, any> = {};
    for (const [key, visual] of Object.entries(merged.womenCategoryVisuals)) {
      if (visual && typeof visual === 'object') {
        sanitizedWomen[key] = {
          ...visual,
          image: persistDataUrlToUploads((visual as any).image, `women_cat_${key}`, 'women_visual', key),
        };
      } else {
        sanitizedWomen[key] = visual;
      }
    }
    merged.womenCategoryVisuals = sanitizedWomen;
  }

  // 7. Sanitize Men Category Visuals (both cover and gallery images)
  if (merged.menCategoryVisuals && typeof merged.menCategoryVisuals === 'object') {
    const sanitizedMen: Record<string, any> = {};
    for (const [key, visual] of Object.entries(merged.menCategoryVisuals)) {
      if (visual && typeof visual === 'object') {
        const v = visual as any;
        const mainImage = persistDataUrlToUploads(v.image, `men_cat_${key}`, 'men_visual', key);
        const galleryImages = Array.isArray(v.images)
          ? v.images.map((img: string, i: number) =>
              persistDataUrlToUploads(img, `men_cat_${key}_${i + 1}`, 'men_visual', key)
            )
          : [];
        sanitizedMen[key] = {
          ...v,
          image: mainImage,
          images: galleryImages,
        };
      } else {
        sanitizedMen[key] = visual;
      }
    }
    merged.menCategoryVisuals = sanitizedMen;
  }

  // 8. Sanitize Store Settings Logo, Favicon, Brand Logo, Banners, and Category Visuals
  if (merged.storeSettings && typeof merged.storeSettings === 'object') {
    const s = { ...merged.storeSettings };
    if (s.customBrandLogoUrl) {
      s.customBrandLogoUrl = persistDataUrlToUploads(s.customBrandLogoUrl, 'brand_logo', 'settings', 'customBrandLogoUrl');
    }
    if (s.logo) {
      s.logo = persistDataUrlToUploads(s.logo, 'store_logo', 'settings', 'logo');
    }
    if (s.favicon) {
      s.favicon = persistDataUrlToUploads(s.favicon, 'store_favicon', 'settings', 'favicon');
    }
    if (s.newArrivalsBannerImage) {
      s.newArrivalsBannerImage = persistDataUrlToUploads(s.newArrivalsBannerImage, 'new_arrivals_banner', 'settings', 'new_arrivals');
    }
    if (s.categoryVisuals && typeof s.categoryVisuals === 'object') {
      const sanitizedCatVisuals: Record<string, any> = {};
      for (const [k, v] of Object.entries(s.categoryVisuals)) {
        if (v && typeof v === 'object') {
          sanitizedCatVisuals[k] = {
            ...(v as any),
            image: persistDataUrlToUploads((v as any).image, `home_cat_${k}`, 'settings', `cat_${k}`),
          };
        } else {
          sanitizedCatVisuals[k] = v;
        }
      }
      s.categoryVisuals = sanitizedCatVisuals;
    }
    merged.storeSettings = s;
  }

  // 9. Sanitize Main Category Cover Images (Strictly Homepage Cover Cards)
  if (merged.mainCategoryImages && typeof merged.mainCategoryImages === 'object') {
    const sanitizedMain: Record<string, string> = {};
    for (const [deptKey, imgUrl] of Object.entries(merged.mainCategoryImages)) {
      if (typeof imgUrl === 'string' && imgUrl.trim() !== '') {
        sanitizedMain[deptKey] = persistDataUrlToUploads(imgUrl, `main_cat_${deptKey}`, 'main_category', deptKey);
      } else if (typeof imgUrl === 'string') {
        sanitizedMain[deptKey] = imgUrl;
      }
    }
    merged.mainCategoryImages = sanitizedMain;
  }

  // 10. Sanitize Subcategory Images (Independent per-subcategory images)
  if (merged.subcategoryImages && typeof merged.subcategoryImages === 'object') {
    const sanitizedSub: Record<string, string> = {};
    for (const [subId, imgUrl] of Object.entries(merged.subcategoryImages)) {
      if (typeof imgUrl === 'string' && imgUrl.trim() !== '') {
        sanitizedSub[subId] = persistDataUrlToUploads(imgUrl, `subcat_${subId}`, 'subcategory', subId);
      } else if (typeof imgUrl === 'string') {
        sanitizedSub[subId] = imgUrl;
      }
    }
    merged.subcategoryImages = sanitizedSub;
  }

  const cleanedMerged = sanitizeStoreStateRepresentativeImages(merged);

  if (writeToDisk) {
    try {
      atomicWriteJsonSync(storeStateFilePath, cleanedMerged);
    } catch (err) {
      console.error('Error saving store_state.json:', err);
    }
  }
  return cleanedMerged;
}

async function readAuthoritativeStoreState(_forceRefresh = true): Promise<{ state: Record<string, any>; source: 'firestore' | 'disk' }> {
  try {
    const result = await withTimeout(
      getStoreStateFromFirestoreDetailed(),
      10000,
      'Firestore store-state read'
    );
    if (result.ok && result.state && typeof result.state === 'object') {
      const authoritative: Record<string, any> = {
        ...result.state,
        storeSettings: normalizePaymentAndShippingSettings(result.state.storeSettings),
      };
      const sanitizedState = sanitizeStoreStateRepresentativeImages(authoritative);
      try {
        atomicWriteJsonSync(storeStateFilePath, sanitizedState);
      } catch (diskErr) {
        console.warn('Store state disk mirror notice:', diskErr);
      }
      return { state: sanitizedState, source: 'firestore' };
    }
    if (!result.ok) {
      console.error('[Store State Read Failed]', result.code || 'unknown', result.error);
    }
  } catch (e: any) {
    console.error('[Store State Read Exception]', e?.message || e);
  }
  const diskState = getPersistedStoreState();
  const normalizedDisk = {
    ...diskState,
    storeSettings: normalizePaymentAndShippingSettings(diskState.storeSettings),
  };
  return { state: sanitizeStoreStateRepresentativeImages(normalizedDisk), source: 'disk' };
}

async function readStoreStateForMutation(): Promise<
  | { ok: true; state: Record<string, any> }
  | { ok: false; status: number; code?: string; quotaExceeded?: boolean; billingIssue?: boolean; error: string }
> {
  try {
    const result = await withTimeout(
      getStoreStateFromFirestoreDetailed(),
      10000,
      'Firestore store-state read'
    );
    if (!result.ok) {
      return {
        ok: false,
        status: result.quotaExceeded ? 429 : result.code === 'permission-denied' ? 403 : 503,
        code: result.code,
        quotaExceeded: Boolean(result.quotaExceeded),
        billingIssue: Boolean(result.billingIssue),
        error:
          result.error ||
          'Unable to reach Firebase to read current store state. Your change was NOT saved to prevent overwriting existing data.',
      };
    }
    if (result.state && typeof result.state === 'object') {
      return {
        ok: true,
        state: {
          ...result.state,
          storeSettings: normalizePaymentAndShippingSettings(result.state.storeSettings),
        },
      };
    }
    // Document truly does not exist yet in Firestore
    const diskState = getPersistedStoreState();
    return {
      ok: true,
      state: {
        ...diskState,
        storeSettings: normalizePaymentAndShippingSettings(diskState.storeSettings),
      },
    };
  } catch (err: any) {
    const classified = classifyFirebaseError(err, 'get', 'store_state/main');
    return {
      ok: false,
      status: classified.quotaExceeded ? 429 : classified.category === 'permission' ? 403 : 503,
      code: classified.code,
      quotaExceeded: classified.quotaExceeded,
      billingIssue: classified.billingIssue,
      error: classified.message,
    };
  }
}

// Store State Endpoints backed by Cloud Firestore
app.get('/api/store-state', async (_req, res) => {
  setNoStoreHeaders(res);
  try {
    const { state, source } = await readAuthoritativeStoreState(true);
    return res.json({ success: true, state, source });
  } catch (err: any) {
    console.error('[GET /api/store-state]', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to fetch store state' });
  }
});

app.post('/api/store-state', async (req, res) => {
  setNoStoreHeaders(res);
  try {
    const updates = req.body;
    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
      return res.status(400).json({ success: false, error: 'Valid state object is required' });
    }

    const updateKeys = Object.keys(updates);
    if (updateKeys.length === 0) {
      return res.status(400).json({ success: false, error: 'No state updates provided.' });
    }

    const requiresAdmin = updateKeys.some((key) => !PUBLIC_CUSTOMER_STATE_KEYS.has(key));
    const isAdminAuthenticated = requiresAdmin
      ? await requireAdminSession(req, res)
      : Boolean(await verifyAdminSessionFromRequest(req as any));
    if (requiresAdmin && !isAdminAuthenticated) {
      return;
    }

    // Fail closed if Firestore cannot be read — never overwrite newer Firestore state with stale local disk JSON
    const currentRead = await readStoreStateForMutation();
    if (!currentRead.ok) {
      return res.status(currentRead.status).json({
        success: false,
        code: currentRead.code,
        quotaExceeded: Boolean(currentRead.quotaExceeded),
        billingIssue: Boolean(currentRead.billingIssue),
        error: currentRead.error,
      });
    }
    const authoritativeBase = currentRead.state;
    const effectiveSettings = normalizePaymentAndShippingSettings(authoritativeBase.storeSettings);

    // Backend payment & shipping enforcement for non-admin /orders updates via /api/store-state
    const sanitizedUpdates: Record<string, any> = { ...updates };
    if (!isAdminAuthenticated && Array.isArray(updates.orders)) {
      const existingOrders: any[] = Array.isArray(authoritativeBase.orders) ? authoritativeBase.orders : [];
      const existingIds = new Set(existingOrders.map((o: any) => o?.id));
      const newOrdersToAdd: any[] = [];

      for (const order of updates.orders) {
        if (!order || typeof order !== 'object' || !order.id) continue;
        if (existingIds.has(order.id)) continue;

        if (!isAllowedPaymentMethod(order.paymentMethod, effectiveSettings)) {
          return res.status(400).json({
            success: false,
            error:
              'Only Cash on Delivery (COD) is currently active. Direct Bank Transfer and Credit/Debit Card payments are disabled.',
          });
        }

        const subtotal = Number(order.subtotal);
        if (!Number.isFinite(subtotal) || subtotal < 0) {
          return res.status(400).json({
            success: false,
            error: 'Invalid order subtotal.',
          });
        }
        const expectedShipping = computeAuthoritativeShippingFee(subtotal, effectiveSettings);
        const discount = Math.max(0, Number(order.discount) || 0);
        newOrdersToAdd.push({
          ...order,
          paymentMethod: 'cod',
          paymentStatus: 'pending',
          shippingFee: expectedShipping,
          total: Math.max(0, subtotal + expectedShipping - discount),
        });
      }

      // Preserve existing orders; only prepend validated new COD orders
      sanitizedUpdates.orders = [...newOrdersToAdd, ...existingOrders];
    }

    const prepared = savePersistedStoreState(sanitizedUpdates, authoritativeBase, false);

    // Persist ONLY the updated slices to Cloud Firestore with merge:true so concurrent admin edits don't overwrite unrelated slices
    const mergedSlicePayload: Record<string, any> = {};
    for (const key of updateKeys) {
      if (key in prepared) {
        mergedSlicePayload[key] = prepared[key];
      }
    }

    const fsResult = await withTimeout(
      saveStoreStateToFirestoreDetailed(mergedSlicePayload, false),
      12000,
      'Firestore store-state save'
    );
    if (!fsResult.ok) {
      const status = fsResult.quotaExceeded ? 429 : fsResult.code === 'permission-denied' ? 403 : fsResult.code === 'document-too-large' ? 413 : 503;
      console.error('[POST /api/store-state Failed]', { keys: updateKeys, code: fsResult.code, error: fsResult.error });
      return res.status(status).json({
        success: false,
        code: fsResult.code,
        quotaExceeded: Boolean(fsResult.quotaExceeded),
        billingIssue: Boolean(fsResult.billingIssue),
        error: fsResult.error || 'Could not save changes to the server database. Please try again.',
      });
    }

    try {
      atomicWriteJsonSync(storeStateFilePath, prepared);
    } catch (diskErr) {
      console.warn('Error mirroring store_state.json after Firestore save:', diskErr);
    }
    invalidateFirestoreCaches();

    return res.json({
      success: true,
      state: prepared,
      savedKeys: Object.keys(mergedSlicePayload),
      savedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    const classified = classifyFirebaseError(err, 'write', 'store_state/main');
    return res.status(classified.quotaExceeded ? 429 : 503).json({
      success: false,
      code: classified.code,
      quotaExceeded: classified.quotaExceeded,
      billingIssue: classified.billingIssue,
      error: classified.message,
    });
  }
});

// Authoritative Order Creation Endpoint — enforces COD-only payment & server-side shipping rules
app.post('/api/orders', async (req, res) => {
  setNoStoreHeaders(res);
  try {
    const body = req.body || {};
    const { shippingAddress, paymentMethod, items, couponCode } = body;

    // 1. Read authoritative store state (settings, coupons, existing orders) & catalog from Firestore
    const [{ state: authoritativeState }, { products: authoritativeProducts }] = await Promise.all([
      readAuthoritativeStoreState(true),
      readAuthoritativeProducts(true),
    ]);
    const effectiveSettings = normalizePaymentAndShippingSettings(authoritativeState.storeSettings);

    // 2. Enforce enabled payment method strictly on the backend (COD ONLY)
    if (!isAllowedPaymentMethod(paymentMethod, effectiveSettings)) {
      return res.status(400).json({
        success: false,
        code: 'PAYMENT_METHOD_DISABLED',
        error:
          'This payment method is disabled. Only Cash on Delivery (COD) is currently active; Direct Bank Transfer and Credit/Debit Card are unavailable.',
      });
    }

    // 3. Validate shipping address
    if (
      !shippingAddress ||
      typeof shippingAddress !== 'object' ||
      !String(shippingAddress.fullName || '').trim() ||
      !String(shippingAddress.phone || '').trim() ||
      !String(shippingAddress.email || '').trim() ||
      !String(shippingAddress.addressLine1 || '').trim() ||
      !String(shippingAddress.city || '').trim() ||
      !String(shippingAddress.province || '').trim()
    ) {
      return res.status(400).json({
        success: false,
        error: 'Complete shipping address and contact details are required to place an order.',
      });
    }

    // 4. Validate items & recompute prices server-side
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Your shopping bag is empty.',
      });
    }

    const productById = new Map<string, any>();
    for (const p of Array.isArray(authoritativeProducts) ? authoritativeProducts : []) {
      if (p && p.id) productById.set(String(p.id), p);
    }

    const orderItems: any[] = [];
    let subtotal = 0;

    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') {
        return res.status(400).json({ success: false, error: 'Invalid order item.' });
      }
      const productId = String(rawItem.productId || '').trim();
      const quantity = Math.floor(Number(rawItem.quantity));
      if (!productId || !Number.isFinite(quantity) || quantity < 1 || quantity > 100) {
        return res.status(400).json({ success: false, error: 'Invalid product or quantity in order.' });
      }

      const catalogProduct = productById.get(productId);
      if (!catalogProduct) {
        return res.status(400).json({
          success: false,
          error: `Product "${String(rawItem.name || productId).slice(0, 80)}" is no longer available.`,
        });
      }

      const isHairCare = isHairCareCategory(catalogProduct.category);
      const requestedSizeRaw = String(rawItem.size || '').trim();
      let resolvedSize = requestedSizeRaw || 'Standard';
      let unitPrice = Number(catalogProduct.salePrice ?? catalogProduct.price);
      let resolvedSku = catalogProduct.sku ? String(catalogProduct.sku) : undefined;
      let resolvedPackaging: string | undefined;

      if (isHairCare) {
        const effectiveVariants = getEffectiveProductSizeVariants(catalogProduct);
        resolvedPackaging = getEffectivePackagingType(catalogProduct);
        const normalizedRequested = parseMeasurementSize(requestedSizeRaw)?.size || requestedSizeRaw;

        if (effectiveVariants.length > 1 && !normalizedRequested) {
          return res.status(400).json({
            success: false,
            error: `Please select a size for "${catalogProduct.name}".`,
          });
        }

        const matchedVariant = effectiveVariants.find(
          (v) => v.size.toLowerCase() === normalizedRequested.toLowerCase()
        );
        if (effectiveVariants.length > 1 && !matchedVariant) {
          return res.status(400).json({
            success: false,
            error: `Invalid size "${requestedSizeRaw}" selected for "${catalogProduct.name}".`,
          });
        }

        const variantTarget = matchedVariant?.size || (effectiveVariants.length === 1 ? effectiveVariants[0].size : normalizedRequested);
        const variantInfo = getVariantPricingAndStock(catalogProduct, variantTarget);
        unitPrice = variantInfo.effectivePrice;
        resolvedSize = variantInfo.size || resolvedSize;
        if (variantInfo.sku) resolvedSku = variantInfo.sku;
      }

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return res.status(400).json({
          success: false,
          error: `Invalid price for product "${catalogProduct.name}".`,
        });
      }

      subtotal += unitPrice * quantity;
      orderItems.push({
        productId: catalogProduct.id,
        name: String(catalogProduct.name || rawItem.name || 'Item'),
        price: unitPrice,
        quantity,
        size: String(resolvedSize || 'Standard').slice(0, 40),
        color: String(rawItem.color || 'Standard').slice(0, 60),
        image: String(rawItem.image || (Array.isArray(catalogProduct.images) ? catalogProduct.images[0] : '') || ''),
        ...(resolvedSku ? { sku: resolvedSku.slice(0, 80) } : {}),
        ...(resolvedPackaging ? { packagingType: resolvedPackaging.slice(0, 60) } : {}),
        ...(rawItem.customizedMeasurements && typeof rawItem.customizedMeasurements === 'object'
          ? { customizedMeasurements: rawItem.customizedMeasurements }
          : {}),
      });
    }

    // 5. Recompute shipping strictly using store policy (FREE strictly ABOVE freeShippingThreshold)
    const shippingFee = computeAuthoritativeShippingFee(subtotal, effectiveSettings);

    // 6. Validate optional coupon code server-side
    let discount = 0;
    const couponsList: any[] = Array.isArray(authoritativeState.coupons) ? authoritativeState.coupons : [];
    let updatedCoupons = couponsList;
    if (couponCode && typeof couponCode === 'string' && couponCode.trim()) {
      const cleanCode = couponCode.trim().toUpperCase();
      const matched = couponsList.find(
        (c: any) => c && String(c.code || '').toUpperCase() === cleanCode && c.active
      );
      const today = new Date().toISOString().split('T')[0];
      if (matched && (!matched.expiryDate || matched.expiryDate >= today) && subtotal >= (Number(matched.minimumSpend) || 0)) {
        discount =
          matched.discountType === 'percentage'
            ? Math.round((subtotal * (Number(matched.discountValue) || 0)) / 100)
            : Number(matched.discountValue) || 0;
        updatedCoupons = couponsList.map((c: any) =>
          String(c.code || '').toUpperCase() === cleanCode
            ? { ...c, usedCount: (Number(c.usedCount) || 0) + 1 }
            : c
        );
      }
    }

    const total = Math.max(0, subtotal + shippingFee - discount);
    const orderNum = Math.floor(1000 + Math.random() * 9000);
    const trackingDigits = Math.floor(100000 + Math.random() * 900000);
    const timestamp = new Date().toISOString();

    const newOrder = {
      id: `ORD-${orderNum}`,
      trackingNumber: `RSH-PK-${trackingDigits}`,
      customer: {
        fullName: String(shippingAddress.fullName).trim().slice(0, 120),
        phone: String(shippingAddress.phone).trim().slice(0, 40),
        email: String(shippingAddress.email).trim().slice(0, 160),
        addressLine1: String(shippingAddress.addressLine1).trim().slice(0, 300),
        addressLine2: shippingAddress.addressLine2 ? String(shippingAddress.addressLine2).trim().slice(0, 200) : '',
        city: String(shippingAddress.city).trim().slice(0, 80),
        province: String(shippingAddress.province).trim().slice(0, 80),
        postalCode: shippingAddress.postalCode ? String(shippingAddress.postalCode).trim().slice(0, 20) : '',
        notes: shippingAddress.notes ? String(shippingAddress.notes).trim().slice(0, 500) : '',
      },
      items: orderItems,
      subtotal,
      shippingFee,
      discount,
      total,
      paymentMethod: 'cod' as const,
      paymentStatus: 'pending' as const,
      status: 'Pending' as const,
      statusHistory: [
        {
          status: 'Pending' as const,
          timestamp,
          note: 'Order placed via Cash on Delivery (COD)',
        },
      ],
      createdAt: timestamp,
    };

    const existingOrders = Array.isArray(authoritativeState.orders) ? authoritativeState.orders : [];
    const prepared = savePersistedStoreState(
      {
        orders: [newOrder, ...existingOrders],
        ...(updatedCoupons !== couponsList ? { coupons: updatedCoupons } : {}),
      },
      authoritativeState,
      false
    );

    const fsResult = await withTimeout(
      saveStoreStateToFirestoreDetailed(prepared, true),
      10000,
      'Firestore order save'
    );
    if (!fsResult.ok) {
      const status = fsResult.quotaExceeded ? 429 : 503;
      return res.status(status).json({
        success: false,
        quotaExceeded: Boolean(fsResult.quotaExceeded),
        error: fsResult.error || 'Could not save your order to the database. Please try again.',
      });
    }

    try {
      atomicWriteJsonSync(storeStateFilePath, prepared);
    } catch (diskErr) {
      console.warn('Error mirroring store_state.json after order save:', diskErr);
    }
    invalidateFirestoreCaches();

    return res.status(201).json({
      success: true,
      order: newOrder,
    });
  } catch (err: any) {
    console.error('Failed to place order:', err);
    return res.status(503).json({
      success: false,
      error: err?.message || 'Failed to place order. Please try again.',
    });
  }
});

// Dedicated Hair Care Subcategories endpoints for instant direct persistence
app.get('/api/haircare-subcategories', async (_req, res) => {
  setNoStoreHeaders(res);
  try {
    const { state: sanitized } = await readAuthoritativeStoreState(true);
    if (Array.isArray(sanitized.hairCareSubcategories) && sanitized.hairCareSubcategories.length > 0) {
      return res.json({ success: true, subcategories: sanitized.hairCareSubcategories });
    }
    return res.json({
      success: true,
      subcategories: DEFAULT_HAIR_CARE_CATEGORY_ITEMS.map((sub) => ({
        ...sub,
        image: resolveSubcategoryRepresentativeImage('herbal-oil', sub.id, sanitized),
      })),
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to fetch hair care subcategories' });
  }
});

app.post('/api/haircare-subcategories', async (req, res) => {
  setNoStoreHeaders(res);
  if (!(await requireAdminSession(req, res))) return;

  try {
    const { subcategories } = req.body || {};
    if (!Array.isArray(subcategories) || subcategories.length === 0) {
      return res.status(400).json({ success: false, error: 'Valid "subcategories" array is required' });
    }
    const { state: base } = await readAuthoritativeStoreState(true);
    const prepared = savePersistedStoreState({ hairCareSubcategories: subcategories }, base, false);

    const fsResult = await withTimeout(
      saveStoreStateToFirestoreDetailed({ hairCareSubcategories: prepared.hairCareSubcategories || subcategories }, false),
      10000,
      'Firestore haircare save'
    );
    if (!fsResult.ok) {
      const status = fsResult.quotaExceeded ? 429 : 503;
      return res.status(status).json({
        success: false,
        quotaExceeded: Boolean(fsResult.quotaExceeded),
        error: fsResult.error || 'Could not save hair care subcategories to the database.',
      });
    }

    try {
      atomicWriteJsonSync(storeStateFilePath, prepared);
    } catch {}
    invalidateFirestoreCaches();

    return res.json({
      success: true,
      count: prepared.hairCareSubcategories?.length || subcategories.length,
      subcategories: prepared.hairCareSubcategories,
      savedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return res.status(503).json({ success: false, error: err.message || 'Failed to save hair care subcategories' });
  }
});

// Dedicated Other Accessories Subcategories endpoints for instant direct persistence
app.get('/api/accessories-subcategories', async (_req, res) => {
  setNoStoreHeaders(res);
  try {
    const { state: sanitized } = await readAuthoritativeStoreState(true);
    if (Array.isArray(sanitized.accessorySubcategories) && sanitized.accessorySubcategories.length > 0) {
      return res.json({ success: true, subcategories: sanitized.accessorySubcategories });
    }
    return res.json({
      success: true,
      subcategories: DEFAULT_ACCESSORY_CATEGORY_ITEMS.map((sub) => ({
        ...sub,
        image: resolveSubcategoryRepresentativeImage('accessories', sub.id, sanitized),
      })),
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to fetch accessory subcategories' });
  }
});

app.post('/api/accessories-subcategories', async (req, res) => {
  setNoStoreHeaders(res);
  if (!(await requireAdminSession(req, res))) return;

  try {
    const { subcategories } = req.body || {};
    if (!Array.isArray(subcategories) || subcategories.length === 0) {
      return res.status(400).json({ success: false, error: 'Valid "subcategories" array is required' });
    }
    const { state: base } = await readAuthoritativeStoreState(true);
    const prepared = savePersistedStoreState({ accessorySubcategories: subcategories }, base, false);

    const fsResult = await withTimeout(
      saveStoreStateToFirestoreDetailed({ accessorySubcategories: prepared.accessorySubcategories || subcategories }, false),
      10000,
      'Firestore accessories save'
    );
    if (!fsResult.ok) {
      const status = fsResult.quotaExceeded ? 429 : 503;
      return res.status(status).json({
        success: false,
        quotaExceeded: Boolean(fsResult.quotaExceeded),
        error: fsResult.error || 'Could not save accessory subcategories to the database.',
      });
    }

    try {
      atomicWriteJsonSync(storeStateFilePath, prepared);
    } catch {}
    invalidateFirestoreCaches();

    return res.json({
      success: true,
      count: prepared.accessorySubcategories?.length || subcategories.length,
      subcategories: prepared.accessorySubcategories,
      savedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return res.status(503).json({ success: false, error: err.message || 'Failed to save accessory subcategories' });
  }
});

// Back-in-Stock Notifications Endpoints
const backInStockFilePath = path.join(uploadsDir, 'back_in_stock_notifications.json');

app.get('/api/back-in-stock-notify', (_req, res) => {
  try {
    if (fs.existsSync(backInStockFilePath)) {
      const data = JSON.parse(fs.readFileSync(backInStockFilePath, 'utf-8'));
      return res.json({ success: true, notifications: data });
    }
    return res.json({ success: true, notifications: [] });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to read notifications' });
  }
});

app.post('/api/back-in-stock-notify', (req, res) => {
  try {
    const { productId, productName, email, size, color } = req.body;
    if (!email || !productId) {
      return res.status(400).json({ error: 'email and productId are required' });
    }

    let existing: any[] = [];
    if (fs.existsSync(backInStockFilePath)) {
      try {
        existing = JSON.parse(fs.readFileSync(backInStockFilePath, 'utf-8'));
      } catch {}
    }

    const newRecord = {
      id: `notify_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      productId,
      productName: productName || 'Garment',
      email: email.trim().toLowerCase(),
      size: size || 'Any',
      color: color || 'Standard',
      createdAt: new Date().toISOString(),
      status: 'pending',
    };

    existing.push(newRecord);
    fs.writeFileSync(backInStockFilePath, JSON.stringify(existing, null, 2), 'utf-8');

    return res.json({ success: true, notification: newRecord });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to save back-in-stock notification' });
  }
});

// Self-Service Order Return & Exchange Endpoints
const returnsFilePath = path.join(uploadsDir, 'return_requests.json');

app.get('/api/returns', (_req, res) => {
  try {
    if (fs.existsSync(returnsFilePath)) {
      const data = JSON.parse(fs.readFileSync(returnsFilePath, 'utf-8'));
      return res.json({ success: true, returns: data });
    }
    return res.json({ success: true, returns: [] });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to read return requests' });
  }
});

app.post('/api/returns', (req, res) => {
  try {
    const returnRequest = req.body;
    if (!returnRequest || !returnRequest.orderId) {
      return res.status(400).json({ error: 'orderId is required' });
    }

    let existing: any[] = [];
    if (fs.existsSync(returnsFilePath)) {
      try {
        existing = JSON.parse(fs.readFileSync(returnsFilePath, 'utf-8'));
      } catch {}
    }

    const rmaCode = `RMA-ROSHI-${Date.now().toString().slice(-6)}`;
    const newRequest = {
      ...returnRequest,
      rmaCode,
      createdAt: new Date().toISOString(),
      status: 'Under Review',
    };

    existing.unshift(newRequest);
    fs.writeFileSync(returnsFilePath, JSON.stringify(existing, null, 2), 'utf-8');

    // Also update order in storeState if found
    const storeState = getPersistedStoreState();
    if (Array.isArray(storeState.orders)) {
      const orderIdx = storeState.orders.findIndex((o: any) => o.id === returnRequest.orderId);
      if (orderIdx !== -1) {
        storeState.orders[orderIdx].returnRequest = newRequest;
        savePersistedStoreState({ orders: storeState.orders });
      }
    }

    return res.json({ success: true, rmaCode, returnRequest: newRequest });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to submit return request' });
  }
});

// =========================================================================
// UNIFIED ADMIN AUTHENTICATION ROUTES (SHARED WITH VERCEL SERVERLESS API)
// Delegates all /api/admin/:action requests to api/admin/[action].ts
// =========================================================================
app.all('/api/admin/:action', async (req, res) => {
  await handleAdminAuthAction(req, res, req.params.action);
});

// Backend export products endpoint (GET and POST support with real file streaming)
app.get('/api/export-products', (req, res) => {
  try {
    const format = (req.query.format === 'excel' ? 'excel' : 'csv') as 'csv' | 'excel';
    const scope = (req.query.scope as string) || 'all';
    let targetProducts = getPersistedProducts();

    if (scope === 'lowStock') {
      targetProducts = targetProducts.filter(
        (p) => !p.isArchived && (p.stock <= (p.lowStockThreshold ?? 3) || p.stock <= 0)
      );
    } else if (req.query.category) {
      targetProducts = targetProducts.filter((p) => p.category === req.query.category);
    }

    if (targetProducts.length === 0) {
      return res.status(404).json({
        error: 'No products match the requested export filter criteria.',
        count: 0,
      });
    }

    const dateStr = new Date().toISOString().split('T')[0];
    const ext = format === 'excel' ? 'xls' : 'csv';
    const filename = `roshis_products_${scope}_${dateStr}.${ext}`;

    if (format === 'excel') {
      const xmlContent = convertProductsToExcelXml(targetProducts);
      res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send(xmlContent);
    } else {
      const csvContent = convertProductsToCsv(targetProducts);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send(csvContent);
    }
  } catch (error: any) {
    console.error('GET export-products error:', error);
    return res.status(500).json({ error: error.message || 'Server failed to export products.' });
  }
});

app.post('/api/export-products', (req, res) => {
  try {
    const { products, format = 'csv', scopeLabel = 'all', download = false } = req.body;
    const targetProducts = Array.isArray(products) && products.length > 0 ? products : getPersistedProducts();

    if (!targetProducts || targetProducts.length === 0) {
      return res.status(400).json({
        error: 'No products available for export. Database or current selection is empty.',
        count: 0,
      });
    }

    const dateStr = new Date().toISOString().split('T')[0];
    const safeScope = scopeLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const ext = format === 'excel' ? 'xls' : 'csv';
    const filename = `roshis_products_${safeScope}_${dateStr}.${ext}`;

    const isDownload = download || req.query.download === '1' || req.headers['accept']?.includes('text/csv');

    if (format === 'excel') {
      const xmlContent = convertProductsToExcelXml(targetProducts);
      if (isDownload) {
        res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.send(xmlContent);
      }
      return res.json({
        success: true,
        filename,
        count: targetProducts.length,
        format,
        fileContent: xmlContent,
      });
    } else {
      const csvContent = convertProductsToCsv(targetProducts);
      if (isDownload) {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.send(csvContent);
      }
      return res.json({
        success: true,
        filename,
        count: targetProducts.length,
        format,
        fileContent: csvContent,
      });
    }
  } catch (error: any) {
    console.error('POST export-products error:', error);
    return res.status(500).json({ error: error.message || 'Export products failed on server.' });
  }
});

// Initialize GoogleGenAI
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Fallback rule-based calculator for reliability
function computeFallbackRecommendation(
  heightCm: number,
  weightKg: number,
  fitPreference: 'fitted' | 'loose' | 'regular',
  availableSizes: string[],
  category?: string
) {
  const bmi = weightKg / Math.pow(heightCm / 100, 2);
  let baseSize = 'M';

  if (category === 'kids') {
    if (heightCm < 100) baseSize = '2-4Y';
    else if (heightCm < 120) baseSize = '5-6Y';
    else if (heightCm < 135) baseSize = '7-8Y';
    else if (heightCm < 148) baseSize = '9-10Y';
    else baseSize = '11-12Y';
  } else if (category === 'men') {
    if (bmi < 20 || (weightKg < 62 && heightCm < 172)) {
      baseSize = 'S';
    } else if (bmi < 24.5 || (weightKg < 76 && heightCm < 180)) {
      baseSize = 'M';
    } else if (bmi < 28.5 || weightKg < 88) {
      baseSize = 'L';
    } else {
      baseSize = 'XL';
    }
  } else {
    // Women / Eastern Pret / Western
    if (bmi < 19.5 || (weightKg < 50 && heightCm < 162)) {
      baseSize = 'XS';
    } else if (bmi < 22.5 || (weightKg < 58 && heightCm < 168)) {
      baseSize = 'S';
    } else if (bmi < 26.5 || (weightKg < 69 && heightCm < 174)) {
      baseSize = 'M';
    } else if (bmi < 30.5 || weightKg < 80) {
      baseSize = 'L';
    } else {
      baseSize = 'XL';
    }
  }

  // Adjust for fit preference
  const order = ['XS', 'S', 'M', 'L', 'XL'];
  let adjustedIndex = order.indexOf(baseSize);

  if (fitPreference === 'loose' && adjustedIndex < order.length - 1) {
    adjustedIndex += 1;
  } else if (fitPreference === 'fitted' && adjustedIndex > 0 && bmi < 24) {
    adjustedIndex -= 1;
  }

  let finalSize = adjustedIndex >= 0 ? order[adjustedIndex] : baseSize;

  // Ensure size exists in available sizes
  if (!availableSizes.includes(finalSize)) {
    const match = availableSizes.find(s => s.toLowerCase() === finalSize.toLowerCase()) || availableSizes[0] || 'M';
    finalSize = match;
  }

  const estBust = Math.round(30 + (weightKg * 0.16) + (heightCm * 0.04));
  const estWaist = Math.round(estBust - (fitPreference === 'fitted' ? 6 : 4));
  const estHip = Math.round(estBust + 3);

  const altIndex = fitPreference === 'fitted' 
    ? Math.min(order.length - 1, (order.indexOf(finalSize) + 1))
    : Math.max(0, (order.indexOf(finalSize) - 1));
  const altSize = availableSizes.includes(order[altIndex]) ? order[altIndex] : 'Customized';

  return {
    recommendedSize: finalSize,
    alternativeSize: altSize,
    confidence: 94,
    fitSummary: `Based on your height (${Math.round(heightCm)} cm) and weight (${Math.round(weightKg)} kg) with a ${fitPreference} fit preference, Size ${finalSize} offers the most harmonious silhouette for ROSHI'S signature tailoring.`,
    fabricNotes: `Tailored with standard ease to allow natural airflow and drape while preserving clean proportions.`,
    garmentEase: fitPreference === 'loose' ? '+3.0 inches relaxed ease' : fitPreference === 'fitted' ? '+1.0 to +1.5 inches tailored ease' : '+2.0 to +2.5 inches regular ease',
    keyMeasurementsEstimated: {
      chest: `${estBust}"`,
      waist: `${estWaist}"`,
      hip: `${estHip}"`,
    },
  };
}

// AI Smart Size Recommender API
app.post('/api/smart-size', async (req, res) => {
  try {
    const {
      heightCm,
      heightFtIn,
      weightKg,
      weightLbs,
      fitPreference, // 'fitted' | 'loose' | 'regular'
      productName,
      category,
      fabric,
      availableSizes = ['XS', 'S', 'M', 'L', 'XL'],
      gender,
    } = req.body;

    const numHeight = Number(heightCm) || 165;
    const numWeight = Number(weightKg) || 60;
    const pref = (fitPreference as 'fitted' | 'loose' | 'regular') || 'regular';

    if (!ai) {
      const fallback = computeFallbackRecommendation(numHeight, numWeight, pref, availableSizes, category);
      return res.json({ ...fallback, isAiGenerated: false });
    }

    const prompt = `You are the Master Tailor & Smart Sizing Consultant for ROSHI'S, a premier fashion atelier specializing in ready-to-wear luxury pret, kurtas, and contemporary garments.

Analyze the user's physical profile and provide the single best recommended garment size from the available sizes.

USER PROFILE:
- Height: ${numHeight} cm (${heightFtIn || `${Math.floor(numHeight / 30.48)}'${Math.round((numHeight % 30.48) / 2.54)}"`})
- Weight: ${numWeight} kg (${weightLbs || Math.round(numWeight * 2.20462)} lbs)
- Fit Preference: ${pref} (options: fitted, loose, regular)
- Target Gender: ${gender || category || 'women'}

GARMENT SPECIFICATIONS:
- Product Name: ${productName || 'ROSHI Pret Garment'}
- Category: ${category || "Women's Pret"}
- Fabric: ${fabric || 'Cotton Lawn'}
- Available Sizes to choose from: ${JSON.stringify(availableSizes)}

STANDARD ATELIER BENCHMARKS (Measurements in inches):
- XS: Bust/Chest 36", Waist 34", Hip 39", Shoulder 14"
- Small: Bust/Chest 38", Waist 36", Hip 41", Shoulder 14.5"
- Medium: Bust/Chest 40", Waist 38", Hip 43", Shoulder 15"
- Large: Bust/Chest 43", Waist 41", Hip 46", Shoulder 15.5"
- XL: Bust/Chest 46", Waist 44", Hip 49", Shoulder 16.5"
- Ease allowance: Fitted = +1 to +1.5", Regular = +2 to +2.5", Loose = +3 to +3.5".

INSTRUCTIONS:
1. Choose the recommendedSize strictly from the available sizes: ${JSON.stringify(availableSizes)}.
2. If between sizes, recommend the one that best honors their "${pref}" fit preference.
3. Provide an alternativeSize if they want to size up/down.
4. Provide confidence percentage (85-98%).
5. Write a concise, professional fitSummary explaining why this size flatters their height/weight.
6. Provide fabricNotes considering how ${fabric || 'the fabric'} drapes or wears.
7. Return valid JSON only with keys:
{
  "recommendedSize": string,
  "alternativeSize": string,
  "confidence": number,
  "fitSummary": string,
  "fabricNotes": string,
  "garmentEase": string,
  "keyMeasurementsEstimated": {
    "chest": string,
    "waist": string,
    "hip": string
  }
}`;

    const aiResponse = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const text = aiResponse.text?.trim() || '';
    let parsed: any;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = computeFallbackRecommendation(numHeight, numWeight, pref, availableSizes, category);
    }

    if (!parsed.recommendedSize || !availableSizes.includes(parsed.recommendedSize)) {
      // Validate or map to available size
      const fallback = computeFallbackRecommendation(numHeight, numWeight, pref, availableSizes, category);
      parsed.recommendedSize = fallback.recommendedSize;
      if (!parsed.alternativeSize) parsed.alternativeSize = fallback.alternativeSize;
    }

    return res.json({
      ...parsed,
      isAiGenerated: true,
    });
  } catch (error: any) {
    console.error('Smart size recommendation error:', error);
    const { heightCm = 165, weightKg = 60, fitPreference = 'regular', availableSizes = ['S', 'M', 'L'], category } = req.body || {};
    const fallback = computeFallbackRecommendation(Number(heightCm), Number(weightKg), fitPreference, availableSizes, category);
    return res.json({ ...fallback, isAiGenerated: false });
  }
});

// Fallback FAQ response generator
function computeFaqFallbackResponse(query: string, currentProduct?: any) {
  const q = (query || '').toLowerCase();

  if (q.includes('ship') || q.includes('deliver') || q.includes('time') || q.includes('courier') || q.includes('charge') || q.includes('cost') || q.includes('fee')) {
    return {
      reply: `**ROSHI'S Shipping & Delivery Timelines:**\n\n- **Karachi:** 1–2 business days\n- **Lahore & Islamabad:** 2–3 business days\n- **Other Cities Across Pakistan:** 3–5 business days\n- **International:** 5–7 business days via DHL Express\n\n**Shipping Charges:**\n- Flat **Rs. 250** standard delivery nationwide.\n- **FREE Delivery** on all orders above **Rs. 3,000**!\n\n**Payment Method:** Cash on Delivery (COD) only. Direct Bank Transfer and Credit/Debit Card are currently disabled.`,
      quickActions: [
        { label: '🚚 Track An Order', action: 'track' },
        { label: '💬 WhatsApp Support', action: 'whatsapp' },
      ],
    };
  }

  if (q.includes('return') || q.includes('exchange') || q.includes('refund') || q.includes('damaged') || q.includes('defect') || q.includes('swap')) {
    return {
      reply: `**7-Day Return & Exchange Policy:**\n\n- **Eligibility:** Any unworn, unwashed garment with brand tags intact can be exchanged within **7 days** of delivery.\n- **Size Exchanges:** Completely free size exchanges if your ready-to-wear outfit needs adjustment.\n- **Damaged or Incorrect Items:** Replaced immediately with free reverse pickup.\n- **Custom Tailored Pieces:** Because customized garments are handcrafted to your bespoke body dimensions, refunds are not permitted, but we provide **complimentary alterations** if the sizing differs from your submitted measurements.\n\nTo initiate an exchange, visit your Customer Account or contact our Concierge on WhatsApp (+92 308 7779147).`,
      quickActions: [
        { label: '💬 WhatsApp Concierge', action: 'whatsapp' },
        { label: '📦 View Orders', action: 'orders' },
      ],
    };
  }

  if (q.includes('track') || q.includes('where is my order') || q.includes('status') || q.includes('package')) {
    return {
      reply: `**Live Order Tracking:**\n\nYou can track the live fulfillment status of your shipment right in the **Customer Account > Track My Order** portal.\n\nSimply input your **Order ID** (e.g. \`ORD-2026-9041\`) or courier tracking number to view real-time progress across all milestones: *Order Confirmed*, *Atelier Stitching & QC*, *Dispatched*, and *Delivered*.`,
      quickActions: [{ label: '🚚 Open Track My Order', action: 'track' }],
    };
  }

  if (q.includes('size') || q.includes('measurement') || q.includes('fit') || q.includes('chart') || q.includes('custom')) {
    return {
      reply: `**Sizing & Custom Tailoring at ROSHI'S:**\n\n- **Ready-to-Wear Sizing:** Small, Medium, Large, and Extra Large with modest, comfortable ease allowances.\n- **AI Smart Size Recommender:** On each product page, click **Smart Size Recommender** to get an instant size suggestion based on your height, weight, and fitted/loose preference.\n- **Bespoke Customized Stitching:** Select the **"Customized"** size option on any garment to provide your exact body measurements for master tailoring!`,
      quickActions: [{ label: '📏 View Size Chart', action: 'size-chart' }],
    };
  }

  if (q.includes('discount') || q.includes('promo') || q.includes('coupon') || q.includes('code') || q.includes('voucher') || q.includes('deal')) {
    return {
      reply: `**Exclusive ROSHI'S Offers:**\n\n- **Welcome Gift:** Use coupon code **\`ATELIER10\`** at checkout for **10% OFF** your first order!\n- **Free Shipping:** Automatically applied on all orders above **Rs. 3,000**.\n- **VIP Newsletter:** Subscribe via the homepage to unlock private pret drops and seasonal previews.`,
      quickActions: [{ label: '🛍️ Shop Collection', action: 'shop' }],
    };
  }

  if (q.includes('fabric') || q.includes('material') || q.includes('lawn') || q.includes('silk') || q.includes('wash') || q.includes('care')) {
    const productNote = currentProduct ? `For **${currentProduct.name}**, the fabric is **${currentProduct.fabric || 'Pure Pret'}**.` : '';
    return {
      reply: `**Fabrics & Garment Care:**\n\n${productNote}\n\n- **Our Textiles:** Handpicked 100% Cotton Lawn, Pure Raw Silk, Embroidered Chiffon, Breathable Linen, and Jacquard.\n- **Care Guidelines:**\n  - *Raw Silk & Embroidered:* Dry clean recommended to maintain lustrous finish and intricate embellishments.\n  - *Cotton Lawn & Everyday Pret:* Gentle hand wash in cold water with mild detergent; dry in shade.\n  - *Ironing:* Warm iron on reverse side.`,
      quickActions: [{ label: '🛍️ Explore Shop', action: 'shop' }],
    };
  }

  return {
    reply: `Welcome to **ROSHI'S Atelier Support Concierge**!\n\nI can assist you with:\n- 📦 **Shipping & Delivery:** Timelines, flat Rs. 250 fee & free shipping above Rs. 3,000.\n- 💵 **Payment:** Cash on Delivery (COD) only.\n- 🔄 **Returns & Exchanges:** 7-day policy & free size exchanges.\n- 🚚 **Order Tracking:** Real-time updates with your Order ID.\n- 👗 **Product Details:** Sizing guide, bespoke tailoring & fabric care.\n- 🏷️ **Discounts:** Save 10% with code **ATELIER10**.\n\nHow may I help you today?`,
    quickActions: [
      { label: '📦 Shipping Rates', query: 'What are your shipping rates and delivery times?' },
      { label: '🔄 Return Policy', query: 'What is your return and exchange policy?' },
      { label: '🚚 Track An Order', action: 'track' },
      { label: '👗 Sizing & Fit', query: 'How does sizing and custom tailoring work?' },
    ],
  };
}

// Live Support Chat AI Assistant API
app.post('/api/support-chat', async (req, res) => {
  try {
    const { message, history = [], currentProduct } = req.body;
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (!ai) {
      const fallback = computeFaqFallbackResponse(message, currentProduct);
      return res.json({
        reply: fallback.reply,
        quickActions: fallback.quickActions,
        isAiGenerated: false,
      });
    }

    const systemPrompt = `You are the elegant, knowledgeable, and gracious Customer Support AI Concierge for ROSHI'S, a premier Pakistani ready-to-wear fashion house.

STORE POLICIES & ESSENTIAL KNOWLEDGE:
1. SHIPPING & DELIVERY:
- Delivery in Pakistan: Karachi takes 1-2 business days; Lahore, Islamabad, Rawalpindi takes 2-3 business days; other cities take 3-5 business days.
- Courier partners: Trax, Leopards, Call Courier, TCS.
- Shipping cost: Flat Rs. 250 standard shipping across Pakistan. FREE shipping on orders above Rs. 3,000.
- Payment methods: Cash on Delivery (COD) ONLY. Direct Bank Transfer and Credit/Debit Card are disabled and not accepted.
- International shipping: Worldwide delivery via DHL Express (5-7 business days).

2. RETURNS & EXCHANGES:
- 7-day hassle-free return and exchange policy for unworn, unwashed items with tags and original packaging intact.
- Free exchanges for sizing issues.
- Damaged/defective items replaced free of charge immediately.
- Customized/bespoke stitched garments are tailored to custom body measurements so refunds are not permitted, but FREE alterations are provided if they differ from the submitted measurements.
- Contact for returns: Customer Account portal, or WhatsApp Concierge (+92 308 7779147).

3. ORDER TRACKING:
- Customers can track orders in real-time under Customer Account > "Track My Order" tab or via Order Tracking page using their Order ID (e.g. ORD-2026-9041) or courier tracking number.
- Status stages: Confirmed -> Atelier Stitching & QC -> Shipped -> Delivered.

4. PRODUCT DETAILS & SIZING:
- Fabrics: 100% Premium Cotton Lawn, Pure Raw Silk, Embroidered Chiffon, Pure Linen, Jacquard, Velvet, and Organic Herbal Hair Care Oil.
- Sizing: Small, Medium, Large, Extra Large, plus "Customized" (bespoke tailoring to custom body measurements).
- On product pages, there is an AI "Smart Size Recommender" to calculate the ideal size based on height, weight, and fit preference.
- Wash care: Dry clean for raw silks and heavy embroidery; gentle cold wash for daily lawns.

5. SPECIAL OFFERS & CONTACT:
- First-time buyer promo code: "ATELIER10" for 10% off.
- WhatsApp Helpline: +92 308 7779147 (available Mon-Sat 10 AM - 9 PM PKT).
- Email: concierge@roshisfashion.com

${currentProduct ? `CURRENT PRODUCT CONTEXT: User is viewing "${currentProduct.name}" (Category: ${currentProduct.category}, Fabric: ${currentProduct.fabric || 'Pret'}, Price: Rs. ${currentProduct.price}, Sizes: ${currentProduct.sizes?.join(', ') || 'S, M, L'}).` : ''}

TONE & STYLE GUIDELINES:
- Warm, polite, luxury atelier concierge tone.
- Be clear, direct, and concise (2-4 short paragraphs or bullet points).
- Use markdown formatting with bolding for key terms (e.g. **Rs. 200**, **7-day policy**, **ATELIER10**).
- Answer the customer's question directly with genuine accuracy.`;

    const contents: any[] = [];
    contents.push({ role: 'user', parts: [{ text: systemPrompt }] });
    contents.push({
      role: 'model',
      parts: [
        {
          text: "Understood. I am ROSHI'S AI Concierge, ready to assist customers graciously with accurate shipping, returns, order tracking, and product information.",
        },
      ],
    });

    const validHistory = Array.isArray(history) ? history.slice(-6) : [];
    for (const h of validHistory) {
      if (h.role === 'user' || h.role === 'model') {
        contents.push({ role: h.role, parts: [{ text: String(h.text || '') }] });
      }
    }

    contents.push({ role: 'user', parts: [{ text: message }] });

    const aiResponse = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents,
      config: {
        temperature: 0.3,
      },
    });

    const reply = aiResponse.text?.trim() || computeFaqFallbackResponse(message, currentProduct).reply;

    const lower = message.toLowerCase();
    const quickActions: any[] = [];
    if (lower.includes('track') || reply.toLowerCase().includes('track my order')) {
      quickActions.push({ label: '🚚 Open Track My Order', action: 'track' });
    }
    if (lower.includes('size') || lower.includes('measurement') || reply.toLowerCase().includes('size recommender')) {
      quickActions.push({ label: '📏 View Size Chart', action: 'size-chart' });
    }
    if (lower.includes('whatsapp') || lower.includes('human') || lower.includes('contact') || lower.includes('call') || lower.includes('agent')) {
      quickActions.push({ label: '💬 Chat on WhatsApp', action: 'whatsapp' });
    }

    return res.json({
      reply,
      quickActions: quickActions.length > 0 ? quickActions : undefined,
      isAiGenerated: true,
    });
  } catch (error: any) {
    console.error('Support chat API error:', error);
    const { message = '', currentProduct } = req.body || {};
    const fallback = computeFaqFallbackResponse(message, currentProduct);
    return res.json({
      reply: fallback.reply,
      quickActions: fallback.quickActions,
      isAiGenerated: false,
    });
  }
});

// Vite middleware in dev or static files in prod
async function start() {
  // Verify permanent Cloud Firestore connection on boot
  verifyFirestoreConnection()
    .then((connected) => {
      if (connected) {
        console.log('✅ Google Cloud Firestore persistent storage connected successfully.');
      } else {
        console.warn('⚠️ Cloud Firestore check returned offline, local disk fallback active.');
      }
    })
    .catch((err) => console.warn('Firestore boot check warning:', err));

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

start();
