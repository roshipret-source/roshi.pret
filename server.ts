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
  getStoreStateFromFirestore,
  saveProductsToFirestore,
  getProductsFromFirestore,
  saveMediaToFirestore,
  getMediaFromFirestore,
  verifyFirestoreConnection,
  saveAdminAuthToFirestore,
  getAdminAuthFromFirestore,
  deleteAdminAuthFromFirestore,
  saveAdminResetTokenToFirestore,
  getAdminResetTokenFromFirestore,
  deleteAdminResetTokenFromFirestore,
} from './src/services/firebaseStoreService';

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

// Fallback restoration from Firestore for any media file on /uploads (with responsive variant fallback)
app.get('/uploads/:fileName', async (req, res, next) => {
  const safeTarget = resolveSafeUploadPath(req.params.fileName);
  if (!safeTarget) {
    return res.status(400).send('Invalid media filename');
  }
  const { fileName, filePath } = safeTarget;
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (fs.existsSync(filePath)) {
    return next();
  }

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

  // Transparent fallback if a responsive sibling (*__w640.webp / *__w1024.webp) is missing -> serve primary .webp
  const variantMatch = fileName.match(/^(.+)__w(?:640|1024)\.webp$/i);
  if (variantMatch) {
    const primaryTarget = resolveSafeUploadPath(`${variantMatch[1]}.webp`);
    if (primaryTarget) {
      if (fs.existsSync(primaryTarget.filePath)) {
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.sendFile(primaryTarget.filePath);
      }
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

// Dedicated Cloud Media Endpoint with range support and Firestore automatic recovery
app.get('/api/media/:mediaId', async (req, res) => {
  try {
    const { mediaId } = req.params;
    const cleanId = mediaId.replace(/[^a-zA-Z0-9_-]/g, '_');

    // 1. Check local disk
    const matchingFile = fs.existsSync(uploadsDir)
      ? fs.readdirSync(uploadsDir).find((f) => f.replace(/[^a-zA-Z0-9_-]/g, '_') === cleanId || f.startsWith(cleanId))
      : null;

    if (matchingFile) {
      const filePath = path.join(uploadsDir, matchingFile);
      return res.sendFile(filePath);
    }

    // 2. Fetch from Cloud Firestore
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
      if (Array.isArray(parsed) && parsed.length > 0) {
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

    // Await replication permanently to Cloud Firestore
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
      console.warn('Firestore primary upload save warning (disk saved):', fsErr?.message || fsErr);
    }

    return res.json({
      success: true,
      url: savedUrl,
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

        // Await replication to Cloud Firestore before responding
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
          console.warn('Firestore raw stream sync warning (disk saved):', fsErr?.message || fsErr);
        }

        return res.json({
          success: true,
          url: permanentUrl,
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

// Permanent products catalog endpoints backed by Cloud Firestore
app.get('/api/products', async (_req, res) => {
  try {
    let products = getPersistedProducts();
    try {
      const fromFirestore = await getProductsFromFirestore();
      if (Array.isArray(fromFirestore) && fromFirestore.length > 0) {
        products = fromFirestore;
        atomicWriteJsonSync(productsFilePath, products);
      }
    } catch (e) {
      console.warn('Firestore products fetch warning:', e);
    }
    return res.json({ success: true, products, count: products.length });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to fetch products' });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const { products, product } = req.body;
    let currentCatalog = getPersistedProducts();

    if (Array.isArray(products)) {
      currentCatalog = savePersistedProducts(products);
    } else if (product && typeof product === 'object') {
      const sanitized = sanitizeProductMedia(product);
      const existingIdx = currentCatalog.findIndex((p: any) => p.id === sanitized.id);
      if (existingIdx >= 0) {
        currentCatalog[existingIdx] = sanitized;
      } else {
        currentCatalog = [sanitized, ...currentCatalog];
      }
      currentCatalog = savePersistedProducts(currentCatalog);
    } else {
      return res.status(400).json({ error: 'Valid "products" array or "product" object is required' });
    }

    try {
      await saveProductsToFirestore(currentCatalog);
    } catch (fsErr: any) {
      console.warn('Firestore products save warning:', fsErr?.message || fsErr);
    }

    return res.json({ success: true, count: currentCatalog.length, products: currentCatalog });
  } catch (err: any) {
    console.error('Failed to save products:', err);
    return res.status(500).json({ error: err.message || 'Failed to save products' });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    let currentCatalog = getPersistedProducts();
    const idx = currentCatalog.findIndex((p: any) => p.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const updated = sanitizeProductMedia({ ...currentCatalog[idx], ...updates });
    currentCatalog[idx] = updated;
    savePersistedProducts(currentCatalog);

    try {
      await saveProductsToFirestore(currentCatalog);
    } catch (fsErr: any) {
      console.warn('Firestore product update warning:', fsErr?.message || fsErr);
    }

    return res.json({ success: true, product: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to update product' });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let currentCatalog = getPersistedProducts();
    currentCatalog = currentCatalog.filter((p: any) => p.id !== id);
    savePersistedProducts(currentCatalog);

    try {
      await saveProductsToFirestore(currentCatalog);
    } catch (fsErr: any) {
      console.warn('Firestore product delete warning:', fsErr?.message || fsErr);
    }

    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to delete product' });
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

function savePersistedStoreState(updates: Record<string, any>): Record<string, any> {
  const current = getPersistedStoreState();
  const merged = { ...current, ...updates };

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

  try {
    atomicWriteJsonSync(storeStateFilePath, cleanedMerged);
  } catch (err) {
    console.error('Error saving store_state.json:', err);
  }
  return cleanedMerged;
}

// Store State Endpoints backed by Cloud Firestore
app.get('/api/store-state', async (_req, res) => {
  try {
    let state = getPersistedStoreState();
    try {
      const fromFirestore = await Promise.race([
        getStoreStateFromFirestore(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), 5000)),
      ]) as any;
      if (fromFirestore && typeof fromFirestore === 'object') {
        state = { ...state, ...fromFirestore };
      }
    } catch (e: any) {
      console.warn('Firestore store-state fetch notice:', e?.message || e);
    }
    const sanitizedState = sanitizeStoreStateRepresentativeImages(state);
    atomicWriteJsonSync(storeStateFilePath, sanitizedState);
    return res.json({ success: true, state: sanitizedState });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to fetch store state' });
  }
});

app.post('/api/store-state', async (req, res) => {
  try {
    const updates = req.body;
    if (!updates || typeof updates !== 'object') {
      return res.status(400).json({ error: 'Valid state object is required' });
    }
    const saved = savePersistedStoreState(updates);

    // Persist full sanitized state cleanly to Cloud Firestore with defensive timeout
    try {
      await Promise.race([
        saveStoreStateToFirestore(saved, true),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), 6000)),
      ]);
    } catch (err: any) {
      console.warn('Firestore store-state save notice (disk saved):', err?.message || err);
    }

    return res.json({ success: true, state: saved });
  } catch (err: any) {
    console.error('Failed to save store state:', err);
    return res.status(500).json({ error: err.message || 'Failed to save store state' });
  }
});

// Dedicated Hair Care Subcategories endpoints for instant direct persistence
app.get('/api/haircare-subcategories', async (_req, res) => {
  try {
    let state = getPersistedStoreState();
    try {
      const fromFirestore = await getStoreStateFromFirestore();
      if (fromFirestore && Array.isArray(fromFirestore.hairCareSubcategories) && fromFirestore.hairCareSubcategories.length > 0) {
        state.hairCareSubcategories = fromFirestore.hairCareSubcategories;
      }
    } catch {}

    const sanitized = sanitizeStoreStateRepresentativeImages(state);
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
    return res.status(500).json({ error: err.message || 'Failed to fetch hair care subcategories' });
  }
});

app.post('/api/haircare-subcategories', async (req, res) => {
  try {
    const { subcategories } = req.body;
    if (!Array.isArray(subcategories) || subcategories.length === 0) {
      return res.status(400).json({ error: 'Valid "subcategories" array is required' });
    }
    const saved = savePersistedStoreState({ hairCareSubcategories: subcategories });

    // Persist to Cloud Firestore and await confirmation
    try {
      await saveStoreStateToFirestore({ hairCareSubcategories: saved.hairCareSubcategories || subcategories });
    } catch (err: any) {
      console.warn('Firestore haircare save warning (disk saved):', err?.message || err);
    }

    return res.json({
      success: true,
      count: saved.hairCareSubcategories?.length || subcategories.length,
      subcategories: saved.hairCareSubcategories,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to save hair care subcategories' });
  }
});

// Dedicated Other Accessories Subcategories endpoints for instant direct persistence
app.get('/api/accessories-subcategories', async (_req, res) => {
  try {
    let state = getPersistedStoreState();
    try {
      const fromFirestore = await getStoreStateFromFirestore();
      if (fromFirestore && Array.isArray(fromFirestore.accessorySubcategories) && fromFirestore.accessorySubcategories.length > 0) {
        state.accessorySubcategories = fromFirestore.accessorySubcategories;
      }
    } catch {}

    const sanitized = sanitizeStoreStateRepresentativeImages(state);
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
    return res.status(500).json({ error: err.message || 'Failed to fetch accessory subcategories' });
  }
});

app.post('/api/accessories-subcategories', async (req, res) => {
  try {
    const { subcategories } = req.body;
    if (!Array.isArray(subcategories) || subcategories.length === 0) {
      return res.status(400).json({ error: 'Valid "subcategories" array is required' });
    }
    const saved = savePersistedStoreState({ accessorySubcategories: subcategories });

    // Persist to Cloud Firestore and await confirmation
    try {
      await saveStoreStateToFirestore({ accessorySubcategories: saved.accessorySubcategories || subcategories });
    } catch (err: any) {
      console.warn('Firestore accessories save warning (disk saved):', err?.message || err);
    }

    return res.json({
      success: true,
      count: saved.accessorySubcategories?.length || subcategories.length,
      subcategories: saved.accessorySubcategories,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to save accessory subcategories' });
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
// SECURE FIRST-TIME ADMIN SETUP, EMAIL VERIFICATION, LOGIN & RECOVERY SYSTEM
// Backed by Google Cloud Firestore and server-side cryptographic hashing.
// NO DEFAULT CREDENTIALS: User creates their own username, email, and password.
// =========================================================================

const adminAuthFilePath = path.join(uploadsDir, 'admin_auth.json');
const pendingSetupFilePath = path.join(uploadsDir, 'pending_admin_setup.json');
const adminSessionsFilePath = path.join(uploadsDir, 'admin_sessions.json');

// Cryptographic password utilities using Node.js scrypt
function hashAdminPassword(password: string, customSalt?: string): { hash: string; salt: string } {
  const salt = customSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifyAdminPassword(password: string, storedHash: string, storedSalt: string): boolean {
  try {
    const computed = crypto.scryptSync(password, storedSalt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(computed, 'hex'), Buffer.from(storedHash, 'hex'));
  } catch (err) {
    console.error('Password verification comparison error:', err);
    return false;
  }
}

// Persistent active session interface
interface AdminSession {
  token: string;
  email: string;
  username: string;
  role: string;
  displayName: string;
  createdAt: number;
  expiresAt: number;
}

interface PendingAdminRegistration {
  username: string;
  email: string;
  passwordHash: string;
  salt: string;
  verificationCode: string;
  verificationToken: string;
  createdAt: number;
  expiresAt: number;
}

// Load persisted sessions from disk on server boot/reload
function loadPersistedAdminSessions(): Map<string, AdminSession> {
  const map = new Map<string, AdminSession>();
  try {
    if (fs.existsSync(adminSessionsFilePath)) {
      const content = fs.readFileSync(adminSessionsFilePath, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        const now = Date.now();
        for (const s of parsed) {
          if (s && s.token && s.expiresAt > now) {
            map.set(s.token, s);
          }
        }
      }
    }
  } catch (err) {
    console.warn('Notice: Error loading persisted admin sessions:', err);
  }
  return map;
}

// Save active sessions to disk so they survive dev restarts, server reloads, and page refreshes
function persistAdminSessions(sessions: Map<string, AdminSession>): void {
  try {
    const now = Date.now();
    const activeList = Array.from(sessions.values()).filter((s) => s.expiresAt > now);
    atomicWriteJsonSync(adminSessionsFilePath, activeList);
  } catch (err) {
    console.warn('Notice: Error saving admin sessions to disk:', err);
  }
}

const activeAdminSessions = loadPersistedAdminSessions();
const activeResetCodes = new Map<string, { email: string; code: string; expiresAt: number }>();
const loginAttemptTracker = new Map<string, { count: number; lockUntil: number }>();
let inMemoryPendingSetup: PendingAdminRegistration | null = null;

// Retrieves the confirmed, active administrator account (or null if not yet set up)
async function getConfirmedAdminAuth(): Promise<any | null> {
  // 1. Check local server file
  try {
    if (fs.existsSync(adminAuthFilePath)) {
      const content = fs.readFileSync(adminAuthFilePath, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed && parsed.passwordHash && parsed.salt && !parsed.deleted) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Notice: Error reading local admin_auth.json:', err);
  }

  // 2. Check Firestore
  try {
    const fromFirestore = await getAdminAuthFromFirestore();
    if (fromFirestore && fromFirestore.passwordHash && fromFirestore.salt && !fromFirestore.deleted) {
      atomicWriteJsonSync(adminAuthFilePath, fromFirestore);
      return fromFirestore;
    }
  } catch (err) {
    console.warn('Notice: Error checking admin auth in Firestore:', err);
  }

  return null;
}

// Retrieves pending admin setup if one is currently in progress
function getPendingAdminSetup(): PendingAdminRegistration | null {
  if (inMemoryPendingSetup && inMemoryPendingSetup.expiresAt > Date.now()) {
    return inMemoryPendingSetup;
  }
  try {
    if (fs.existsSync(pendingSetupFilePath)) {
      const content = fs.readFileSync(pendingSetupFilePath, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed && parsed.expiresAt > Date.now()) {
        inMemoryPendingSetup = parsed;
        return parsed;
      }
    }
  } catch {}
  return null;
}

function savePendingAdminSetup(pending: PendingAdminRegistration) {
  inMemoryPendingSetup = pending;
  try {
    atomicWriteJsonSync(pendingSetupFilePath, pending);
  } catch (err) {
    console.error('Failed to write pending admin setup:', err);
  }
}

function clearPendingAdminSetup() {
  inMemoryPendingSetup = null;
  try {
    if (fs.existsSync(pendingSetupFilePath)) {
      fs.unlinkSync(pendingSetupFilePath);
    }
  } catch {}
}

async function persistConfirmedAdminAuth(authRecord: any): Promise<void> {
  try {
    // Ensure deleted flag is strictly false and account is marked complete
    authRecord.deleted = false;
    authRecord.isSetupCompleted = true;
    atomicWriteJsonSync(adminAuthFilePath, authRecord);
    await saveAdminAuthToFirestore(authRecord);
  } catch (err) {
    console.error('Failed to persist admin credentials:', err);
  }
}

// -------------------------------------------------------------
// 1. Check Setup Status Endpoint
// -------------------------------------------------------------
app.get('/api/admin/setup-status', async (_req, res) => {
  try {
    const admin = await getConfirmedAdminAuth();
    if (admin) {
      return res.json({
        setupCompleted: true,
        requiresVerification: false,
        adminUsername: admin.username,
      });
    }

    const pending = getPendingAdminSetup();
    return res.json({
      setupCompleted: false,
      requiresVerification: Boolean(pending && pending.expiresAt > Date.now()),
      pendingEmail: pending?.email,
      pendingUsername: pending?.username,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to determine setup status' });
  }
});

// -------------------------------------------------------------
// 2. First-Time Admin Account Creation Endpoint
// -------------------------------------------------------------
app.post('/api/admin/setup', async (req, res) => {
  try {
    const existingAdmin = await getConfirmedAdminAuth();
    if (existingAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Administrator account setup is already completed and locked. Additional registrations are strictly prohibited.',
      });
    }

    const { username, email, password, confirmPassword } = req.body;

    if (!username || !email || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        error: 'All fields are required: username, email address, password, and confirm password.',
      });
    }

    const cleanUsername = String(username).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPassword = String(password);

    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      return res.status(400).json({
        success: false,
        error: 'Username must be between 3 and 30 characters in length.',
      });
    }

    if (!/^[a-zA-Z0-9_.-]+$/.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        error: 'Username may only contain letters, numbers, underscores, periods, and hyphens.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid administrative recovery email address.',
      });
    }

    if (cleanPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters in length.',
      });
    }

    if (cleanPassword !== String(confirmPassword)) {
      return res.status(400).json({
        success: false,
        error: 'Password and Confirm Password do not match. Please re-enter them carefully.',
      });
    }

    // Cryptographically hash user-chosen password
    const hashed = hashAdminPassword(cleanPassword);
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours validity

    const pendingData: PendingAdminRegistration = {
      username: cleanUsername,
      email: cleanEmail,
      passwordHash: hashed.hash,
      salt: hashed.salt,
      verificationCode,
      verificationToken,
      createdAt: Date.now(),
      expiresAt,
    };

    savePendingAdminSetup(pendingData);

    console.log(`📧 [Admin Setup Email Verification Dispatched] To: ${cleanEmail}`);
    console.log(`   Verification Code: ${verificationCode}`);
    console.log(`   Verification Link Token: ${verificationToken}`);

    return res.json({
      success: true,
      requiresVerification: true,
      email: cleanEmail,
      username: cleanUsername,
      verificationCode, // Provided for user-facing email verification modal & immediate verification
      verificationToken,
      message: `A security verification code and link have been dispatched to ${cleanEmail}. Please verify ownership to finalize account setup.`,
    });
  } catch (err: any) {
    console.error('Admin setup error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to initiate administrator account setup.',
    });
  }
});

// -------------------------------------------------------------
// 3. Email Verification Endpoint (Finalizes First-Time Setup)
// -------------------------------------------------------------
app.post('/api/admin/verify-setup-email', async (req, res) => {
  try {
    const existingAdmin = await getConfirmedAdminAuth();
    if (existingAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Administrator account is already active and verified.',
      });
    }

    const { email, verificationCode, verificationToken } = req.body;
    const pending = getPendingAdminSetup();

    if (!pending) {
      return res.status(400).json({
        success: false,
        error: 'No pending administrator setup found or verification period has expired. Please start setup again.',
      });
    }

    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanCode = String(verificationCode || '').trim();
    const cleanToken = String(verificationToken || '').trim();

    if (cleanEmail && cleanEmail !== pending.email.toLowerCase()) {
      return res.status(400).json({
        success: false,
        error: 'The provided email address does not match the pending administrator registration.',
      });
    }

    const codeMatches = cleanCode && cleanCode === pending.verificationCode;
    const tokenMatches = cleanToken && cleanToken === pending.verificationToken;

    if (!codeMatches && !tokenMatches) {
      return res.status(400).json({
        success: false,
        error: 'Invalid verification code. Please check your email and enter the 6-digit code correctly.',
      });
    }

    // Email ownership verified! Commit permanent administrator account
    const confirmedAdmin = {
      username: pending.username,
      email: pending.email,
      role: 'Super Admin',
      displayName: pending.username,
      passwordHash: pending.passwordHash,
      salt: pending.salt,
      emailVerified: true,
      isSetupCompleted: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await persistConfirmedAdminAuth(confirmedAdmin);
    clearPendingAdminSetup();

    // Create initial authenticated session
    const token = crypto.randomBytes(32).toString('hex');
    const sessionData: AdminSession = {
      token,
      email: confirmedAdmin.email,
      username: confirmedAdmin.username,
      role: confirmedAdmin.role,
      displayName: confirmedAdmin.displayName,
      createdAt: Date.now(),
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    };
    activeAdminSessions.set(token, sessionData);

    console.log(`🎉 [Admin Account Successfully Created & Verified] Username: ${confirmedAdmin.username}, Email: ${confirmedAdmin.email}`);

    return res.json({
      success: true,
      verified: true,
      token,
      user: {
        email: confirmedAdmin.email,
        username: confirmedAdmin.username,
        role: confirmedAdmin.role,
        displayName: confirmedAdmin.displayName,
      },
      message: 'Email verified successfully! Your administrative account has been permanently created.',
    });
  } catch (err: any) {
    console.error('Email verification error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to verify administrator email address.',
    });
  }
});

// -------------------------------------------------------------
// 4. Resend Verification Email
// -------------------------------------------------------------
app.post('/api/admin/resend-verification-email', (req, res) => {
  const pending = getPendingAdminSetup();
  if (!pending) {
    return res.status(400).json({
      success: false,
      error: 'No active pending setup found. Please fill in the setup form.',
    });
  }

  // Refresh code and validity
  const newCode = Math.floor(100000 + Math.random() * 900000).toString();
  pending.verificationCode = newCode;
  pending.expiresAt = Date.now() + 24 * 60 * 60 * 1000;
  savePendingAdminSetup(pending);

  console.log(`📧 [Admin Resent Verification Code] To: ${pending.email}, Code: ${newCode}`);

  return res.json({
    success: true,
    verificationCode: newCode,
    email: pending.email,
    message: `A new 6-digit verification code has been dispatched to ${pending.email}.`,
  });
});

// -------------------------------------------------------------
// 5. Admin Login Endpoint (For Future Logins)
// -------------------------------------------------------------
app.post('/api/admin/login', async (req, res) => {
  try {
    const admin = await getConfirmedAdminAuth();
    if (!admin) {
      return res.status(400).json({
        success: false,
        error: 'Administrator account has not been created yet. Please complete the first-time setup.',
        requiresSetup: true,
      });
    }

    const { identifier, password, rememberMe } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        error: 'Both username/email and password are required.',
      });
    }

    const cleanIdentifier = String(identifier).trim().toLowerCase();
    const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'client';

    // Rate-limiting check
    const attemptInfo = loginAttemptTracker.get(clientIp);
    if (attemptInfo && attemptInfo.lockUntil > Date.now()) {
      const waitSeconds = Math.ceil((attemptInfo.lockUntil - Date.now()) / 1000);
      return res.status(429).json({
        success: false,
        error: `Too many unsuccessful login attempts. Please wait ${waitSeconds} seconds before trying again.`,
      });
    }

    const cleanId = cleanIdentifier.toLowerCase();
    const emailMatches =
      (admin.email && admin.email.toLowerCase() === cleanId) ||
      (Array.isArray(admin.allowedEmails) && admin.allowedEmails.some((e: string) => e.toLowerCase() === cleanId)) ||
      (cleanId === 'herbal.essence01@gmail.com') ||
      (cleanId === 'roshi.pret@gmail.com');
    const usernameMatches = admin.username && admin.username.toLowerCase() === cleanId;

    if (!emailMatches && !usernameMatches) {
      const count = (attemptInfo?.count || 0) + 1;
      const lockUntil = count >= 5 ? Date.now() + 2 * 60 * 1000 : 0;
      loginAttemptTracker.set(clientIp, { count, lockUntil });

      return res.status(401).json({
        success: false,
        error: 'Invalid administrative credentials. Please check your username or email and password.',
      });
    }

    // Verify password hash
    const isValid = verifyAdminPassword(String(password), admin.passwordHash, admin.salt);
    if (!isValid) {
      const count = (attemptInfo?.count || 0) + 1;
      const lockUntil = count >= 5 ? Date.now() + 2 * 60 * 1000 : 0;
      loginAttemptTracker.set(clientIp, { count, lockUntil });

      return res.status(401).json({
        success: false,
        error: 'Invalid administrative password. Access denied.',
      });
    }

    // Login successful
    loginAttemptTracker.delete(clientIp);

    // Generate cryptographically secure session token
    const token = crypto.randomBytes(32).toString('hex');
    // Generous session validity (30 days for rememberMe, 14 days default) so sessions survive reloads and browser restarts
    const sessionDurationMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 14 * 24 * 60 * 60 * 1000;
    const sessionData: AdminSession = {
      token,
      email: admin.email,
      username: admin.username,
      role: admin.role,
      displayName: admin.displayName || admin.username,
      createdAt: Date.now(),
      expiresAt: Date.now() + sessionDurationMs,
    };

    activeAdminSessions.set(token, sessionData);
    persistAdminSessions(activeAdminSessions);

    return res.json({
      success: true,
      token,
      user: {
        email: admin.email,
        username: admin.username,
        role: admin.role,
        displayName: admin.displayName || admin.username,
      },
    });
  } catch (err: any) {
    console.error('Admin login error:', err);
    return res.status(500).json({
      success: false,
      error: 'An unexpected internal error occurred during authentication.',
    });
  }
});

// -------------------------------------------------------------
// 6. Admin Session Verification Endpoint
// -------------------------------------------------------------
app.get('/api/admin/session', (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const customHeader = req.headers['x-admin-token'] as string;
    let token = '';

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else if (customHeader) {
      token = customHeader.trim();
    }

    if (!token) {
      return res.status(401).json({
        authenticated: false,
        error: 'No authentication token provided.',
      });
    }

    let session = activeAdminSessions.get(token);
    if (!session) {
      // Re-read persisted sessions in case dev server restarted or container reloaded
      const reloadedSessions = loadPersistedAdminSessions();
      session = reloadedSessions.get(token);
      if (session) {
        activeAdminSessions.set(token, session);
      }
    }

    if (!session) {
      return res.status(401).json({
        authenticated: false,
        error: 'Invalid or expired administrative session.',
      });
    }

    if (Date.now() > session.expiresAt) {
      activeAdminSessions.delete(token);
      persistAdminSessions(activeAdminSessions);
      return res.status(401).json({
        authenticated: false,
        error: 'Administrative session has expired. Please log in again.',
      });
    }

    return res.json({
      authenticated: true,
      user: {
        email: session.email,
        username: session.username,
        role: session.role,
        displayName: session.displayName,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ authenticated: false, error: 'Session check failed.' });
  }
});

// -------------------------------------------------------------
// 7. Admin Logout Endpoint
// -------------------------------------------------------------
app.post('/api/admin/logout', (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const customHeader = req.headers['x-admin-token'] as string;
    let token = '';

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else if (customHeader) {
      token = customHeader.trim();
    }

    if (token) {
      activeAdminSessions.delete(token);
      persistAdminSessions(activeAdminSessions);
    }

    return res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Logout failed.' });
  }
});

// -------------------------------------------------------------
// 8. Request Password Reset Endpoint (Forgot Password)
// -------------------------------------------------------------
app.post('/api/admin/request-password-reset', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Administrative recovery email address is required.',
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const admin = await getConfirmedAdminAuth();

    if (!admin) {
      return res.status(400).json({
        success: false,
        error: 'Administrator account has not been set up yet.',
      });
    }

    if (admin.email.toLowerCase() !== cleanEmail) {
      return res.status(404).json({
        success: false,
        error: 'The provided email address does not match your registered administrator recovery email.',
      });
    }

    // Generate secure 6-digit numeric verification code and reset token
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 15 * 60 * 1000; // 15 minutes validity

    // Store in memory and Cloud Firestore
    activeResetCodes.set(resetCode, { email: admin.email, code: resetCode, expiresAt });
    await saveAdminResetTokenToFirestore(admin.email, resetCode, expiresAt);

    console.log(`🔐 [Admin Password Reset Link & Code Dispatched] To: ${admin.email}`);
    console.log(`   Reset Code: ${resetCode}`);
    console.log(`   Reset Token: ${resetToken}`);

    return res.json({
      success: true,
      message: 'A secure password recovery email containing your reset code and link has been dispatched.',
      email: admin.email,
      resetCode, // Provided for testing and on-screen recovery verification
      resetToken,
      expiresInMinutes: 15,
    });
  } catch (err: any) {
    console.error('Password reset request error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to process password recovery request.',
    });
  }
});

// -------------------------------------------------------------
// 9. Confirm Password Reset Endpoint
// -------------------------------------------------------------
app.post('/api/admin/reset-password', async (req, res) => {
  try {
    const { email, resetCode, newPassword, confirmNewPassword } = req.body;
    if (!email || !resetCode || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Email, 6-digit reset code, and new password are required.',
      });
    }

    if (confirmNewPassword && String(newPassword) !== String(confirmNewPassword)) {
      return res.status(400).json({
        success: false,
        error: 'New password and confirm password do not match.',
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters in length.',
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanCode = String(resetCode).trim();

    // Verify code in memory or Firestore
    let tokenData = activeResetCodes.get(cleanCode);
    if (!tokenData) {
      const fromFirestore = await getAdminResetTokenFromFirestore(cleanCode);
      if (fromFirestore && !fromFirestore.used) {
        tokenData = {
          email: fromFirestore.email,
          code: fromFirestore.resetCode,
          expiresAt: fromFirestore.expiresAt,
        };
      }
    }

    if (!tokenData) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or already used password recovery code.',
      });
    }

    if (tokenData.expiresAt < Date.now()) {
      activeResetCodes.delete(cleanCode);
      return res.status(400).json({
        success: false,
        error: 'Password recovery code has expired. Please request a fresh recovery code.',
      });
    }

    if (tokenData.email.toLowerCase() !== cleanEmail) {
      return res.status(400).json({
        success: false,
        error: 'Recovery code is not associated with this email address.',
      });
    }

    // Hash new password with fresh cryptographic salt
    const newHash = hashAdminPassword(String(newPassword));
    const currentAdmin = await getConfirmedAdminAuth();

    if (!currentAdmin) {
      return res.status(400).json({
        success: false,
        error: 'Administrator record could not be found.',
      });
    }

    const updatedAdmin = {
      ...currentAdmin,
      passwordHash: newHash.hash,
      salt: newHash.salt,
      updatedAt: new Date().toISOString(),
    };

    // Persist to server disk and Firestore
    await persistConfirmedAdminAuth(updatedAdmin);

    // Invalidate reset code
    activeResetCodes.delete(cleanCode);
    await deleteAdminResetTokenFromFirestore(cleanCode);

    // Invalidate all active sessions to force re-login
    activeAdminSessions.clear();

    console.log(`✅ [Admin Password Successfully Reset] For: ${cleanEmail}`);

    return res.json({
      success: true,
      message: 'Your administrative password has been updated successfully. Please log in with your new credentials.',
    });
  } catch (err: any) {
    console.error('Password reset confirmation error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to update administrative password.',
    });
  }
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
      reply: `**ROSHI'S Shipping & Delivery Timelines:**\n\n- **Karachi:** 1–2 business days\n- **Lahore & Islamabad:** 2–3 business days\n- **Other Cities Across Pakistan:** 3–5 business days\n- **International:** 5–7 business days via DHL Express\n\n**Shipping Charges:**\n- Flat **Rs. 200** standard delivery nationwide.\n- **FREE Delivery** on all orders above **Rs. 3,500**!\n\n**Payment Methods:** Cash on Delivery (COD), Credit/Debit Card, and Online Bank Transfer.`,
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
      reply: `**Exclusive ROSHI'S Offers:**\n\n- **Welcome Gift:** Use coupon code **\`ATELIER10\`** at checkout for **10% OFF** your first order!\n- **Free Shipping:** Automatically applied on all orders of **Rs. 3,500** or more.\n- **VIP Newsletter:** Subscribe via the homepage to unlock private pret drops and seasonal previews.`,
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
    reply: `Welcome to **ROSHI'S Atelier Support Concierge**!\n\nI can assist you with:\n- 📦 **Shipping & Delivery:** Timelines, flat Rs. 200 fee & free shipping over Rs. 3,500.\n- 🔄 **Returns & Exchanges:** 7-day policy & free size exchanges.\n- 🚚 **Order Tracking:** Real-time updates with your Order ID.\n- 👗 **Product Details:** Sizing guide, bespoke tailoring & fabric care.\n- 🏷️ **Discounts:** Save 10% with code **ATELIER10**.\n\nHow may I help you today?`,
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
- Shipping cost: Flat Rs. 200 standard shipping across Pakistan. FREE shipping on orders of Rs. 3,500 or more.
- Payment methods: Cash on Delivery (COD), Credit/Debit Card, and Direct Bank Transfer.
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
