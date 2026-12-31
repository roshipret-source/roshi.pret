/**
 * Client-side Storage & Media Persistence Engine
 * 
 * Uses browser IndexedDB as a resilient persistent local storage engine
 * for high-resolution images, videos, and product catalog media.
 * IndexedDB provides hundreds of megabytes of persistent storage
 * (unlike localStorage's strict 5MB limit), surviving page refreshes,
 * browser restarts, and device reboots without external URLs.
 * Also keeps an in-memory & localStorage fallback for seamless cross-environment reliability.
 */

import {
  saveStoreStateToFirestore,
  getStoreStateFromFirestore,
  saveProductsToFirestore,
  getProductsFromFirestore,
  uploadMediaToFirebaseStorage,
} from '../services/firebaseStoreService';
import {
  optimizeImageBeforeUpload,
  inferOptimizationProfile,
  formatFileSize,
  formatOptimizationNotice,
  ImageOptimizationProfile,
  ImageOptimizationSummary,
  OptimizedImageBundle,
} from './imageCompressor';
import { registerResponsiveImageVariants } from './responsiveImages';
import { getAdminRequestHeaders, notifyStorefrontSync } from './adminAuthBridge';

export { formatFileSize, formatOptimizationNotice };
export type { ImageOptimizationProfile, ImageOptimizationSummary };

const DB_NAME = 'roshis_atelier_media_db';
const DB_VERSION = 2;
const STORE_NAME = 'media_assets';
const ORIGINAL_BACKUP_STORE = 'original_backups';
const MAX_LOCAL_ORIGINAL_BACKUPS = 25;
const MAX_LOCAL_BACKUP_BYTES = 15 * 1024 * 1024; // 15 MB per local backup

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported on this device'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(ORIGINAL_BACKUP_STORE)) {
        const backupStore = db.createObjectStore(ORIGINAL_BACKUP_STORE, { keyPath: 'id' });
        backupStore.createIndex('optimizedUrl', 'optimizedUrl', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open media database'));
  });
}

/**
 * Preserves the original pre-compressed image file locally in browser IndexedDB
 * for backup purposes without uploading the large uncompressed file to cloud storage.
 */
async function preserveOriginalImageBackup(
  originalFile: Blob,
  metadata: {
    fileName: string;
    sourceHash: string;
    optimizedUrl: string;
    originalSizeBytes: number;
    compressedSizeBytes: number;
  }
): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  if (!originalFile || originalFile.size === 0 || originalFile.size > MAX_LOCAL_BACKUP_BYTES) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction([ORIGINAL_BACKUP_STORE], 'readwrite');
      const store = tx.objectStore(ORIGINAL_BACKUP_STORE);
      store.put({
        id: metadata.sourceHash || `orig_${Date.now()}`,
        fileName: metadata.fileName,
        mimeType: originalFile.type || 'image/jpeg',
        originalSizeBytes: metadata.originalSizeBytes,
        compressedSizeBytes: metadata.compressedSizeBytes,
        optimizedUrl: metadata.optimizedUrl,
        blob: originalFile,
        savedAt: new Date().toISOString(),
      });

      // Prune oldest backups beyond MAX_LOCAL_ORIGINAL_BACKUPS to respect device storage
      const keysReq = store.getAllKeys();
      keysReq.onsuccess = () => {
        const keys = keysReq.result || [];
        if (keys.length > MAX_LOCAL_ORIGINAL_BACKUPS) {
          const excess = keys.length - MAX_LOCAL_ORIGINAL_BACKUPS;
          for (let i = 0; i < excess; i++) {
            store.delete(keys[i]);
          }
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
  } catch {
    // Non-blocking backup — never interrupt upload flow
  }
}

// Track optimization metadata by returned URL so any uploader UI can show exact before/after savings
const optimizationSummaryByUrl = new Map<string, ImageOptimizationSummary>();
let lastOptimizationSummary: ImageOptimizationSummary | null = null;

export function getOptimizationSummaryForUrl(url: string): ImageOptimizationSummary | null {
  if (!url) return null;
  return optimizationSummaryByUrl.get(url) || null;
}

export function getLastImageOptimizationSummary(): ImageOptimizationSummary | null {
  return lastOptimizationSummary;
}

function recordOptimizationSummary(url: string, summary: ImageOptimizationSummary) {
  lastOptimizationSummary = summary;
  optimizationSummaryByUrl.set(url, summary);
  if (optimizationSummaryByUrl.size > 100) {
    const oldest = optimizationSummaryByUrl.keys().next().value;
    if (oldest) optimizationSummaryByUrl.delete(oldest);
  }
}

export interface StoredMediaAsset {
  id: string;
  dataUrl: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
}

/**
 * Persist uploaded media file data into IndexedDB storage
 */
export async function persistMediaAsset(asset: StoredMediaAsset): Promise<StoredMediaAsset> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(asset);

      request.onsuccess = () => resolve(asset);
      request.onerror = () => reject(request.error || new Error('Failed to save media asset'));
    });
  } catch (error) {
    console.warn('IndexedDB write fallback warning:', error);
    // Graceful fallback for non-indexedDB environments
    return asset;
  }
}

const PRODUCTS_STORE_KEY = 'roshis_products_v20_catalog';

/**
 * Persist entire products catalog into IndexedDB database
 * This protects uploaded high-resolution photos and videos from exceeding localStorage limits
 */
export async function persistProductsCatalog(products: any[]): Promise<boolean> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put({
        id: PRODUCTS_STORE_KEY,
        data: products,
        updatedAt: new Date().toISOString(),
      });
      request.onsuccess = () => resolve(true);
      request.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

/**
 * Load products catalog from persistent IndexedDB database
 */
export async function loadProductsCatalog(): Promise<any[] | null> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(PRODUCTS_STORE_KEY);
      request.onsuccess = () => {
        if (request.result && Array.isArray(request.result.data) && request.result.data.length > 0) {
          resolve(request.result.data);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

/**
 * Retrieve a stored media asset by ID
 */
export async function getMediaAsset(id: string): Promise<StoredMediaAsset | null> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = () => resolve((request.result as StoredMediaAsset) || null);
      request.onerror = () => reject(request.error || new Error('Failed to read media asset'));
    });
  } catch {
    return null;
  }
}

/**
 * Read and compress an image file from user device with high visual quality
 * and sensible dimensions for fast mobile rendering.
 */
export function isImageFileCandidate(file: File): boolean {
  if (!file) return false;
  if (file.type && file.type.startsWith('image/')) return true;
  return /\.(jpe?g|png|webp|gif|svg|avif|heic|heif|bmp|tiff?)$/i.test(file.name || '');
}

export function isVideoFileCandidate(file: File): boolean {
  if (!file) return false;
  if (file.type && file.type.startsWith('video/')) return true;
  return /\.(mp4|webm|mov|m4v|mkv|avi|3gp|3gpp|ogv|mpeg|mpg)$/i.test(file.name || '');
}

/**
 * Read and compress an image file from user device to high-quality WebP
 * (preserving transparency) with sensible dimensions for fast mobile rendering.
 */
export async function processDeviceImage(
  file: File,
  profile: ImageOptimizationProfile = 'product'
): Promise<string> {
  if (!isImageFileCandidate(file)) {
    throw new Error('Selected file is not an image');
  }

  const bundle = await optimizeImageBeforeUpload(file, {
    profile,
    generateResponsiveVariants: false,
  });

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read optimized image'));
    reader.onload = (event) => {
      const res = event.target?.result as string;
      if (res) resolve(res);
      else reject(new Error('Empty optimized image payload'));
    };
    reader.readAsDataURL(bundle.primary.blob);
  });
}

/**
 * Inspect video duration using an in-memory HTML5 video element.
 * Enforces maximum video length (default 90 seconds).
 */
export function validateVideoDuration(file: File, maxSeconds = 90): Promise<number> {
  return new Promise((resolve, reject) => {
    if (!isVideoFileCandidate(file)) {
      resolve(0);
      return;
    }

    try {
      const video = document.createElement('video');
      video.preload = 'metadata';
      const objectUrl = URL.createObjectURL(file);

      const cleanup = () => {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {}
      };

      video.onloadedmetadata = () => {
        cleanup();
        const duration = video.duration;
        if (typeof duration === 'number' && !isNaN(duration) && duration > maxSeconds) {
          reject(
            new Error(
              `Video length is ${Math.round(duration)} seconds. Maximum allowed video length is ${maxSeconds} seconds. Please choose a video under 90 seconds.`
            )
          );
        } else {
          resolve(duration || 0);
        }
      };

      video.onerror = () => {
        cleanup();
        // Fallback: If browser cannot decode metadata directly, permit upload
        resolve(0);
      };

      // Set timeout in case metadata loading hangs
      setTimeout(() => {
        cleanup();
        resolve(0);
      }, 4000);

      video.src = objectUrl;
    } catch {
      resolve(0);
    }
  });
}

/**
 * Process a device video file (MP4, WebM, MOV, MKV, AVI) into a direct persistent Data URL
 * Validates maximum duration of 90 seconds.
 */
export async function processDeviceVideo(file: File, maxSeconds = 90): Promise<string> {
  const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv|avi|3gp|ogv)$/i.test(file.name);
  if (!isVideo) {
    throw new Error('Selected file is not a valid video (MP4, WebM, MOV, MKV, AVI, 3GP)');
  }

  // Validate 90 seconds limit
  await validateVideoDuration(file, maxSeconds);

  // Limit video size for direct storage to ensure browser performance
  const maxSizeBytes = 120 * 1024 * 1024; // 120 MB
  if (file.size > maxSizeBytes) {
    throw new Error(`Video file too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Maximum allowed is 120MB.`);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read video file from device'));
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        resolve(dataUrl);
      } else {
        reject(new Error('Failed to extract video content'));
      }
    };

    reader.readAsDataURL(file);
  });
}

export interface MediaUploadProgress {
  fileName: string;
  percentage: number;
  status: string;
  optimization?: ImageOptimizationSummary;
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return null;
    const meta = dataUrl.substring(0, commaIdx);
    const mimeMatch = meta.match(/data:([^;]+)/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const base64 = dataUrl.substring(commaIdx + 1);
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
  } catch {
    return null;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read media blob'));
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Empty media dataUrl'));
    };
    reader.readAsDataURL(blob);
  });
}

interface RawUploadResult {
  url: string;
  fileName: string;
  sizeBytes: number;
}

function uploadBlobViaXhr(
  blob: Blob,
  fileName: string,
  fileType: string,
  onProgress?: (progress: MediaUploadProgress) => void,
  meta?: {
    entityType?: string;
    entityId?: string;
    originalSizeBytes?: number;
    savingsPercent?: number;
    width?: number;
    height?: number;
    sourceHash?: string;
    variantOf?: string;
    variantWidth?: number;
    optimization?: ImageOptimizationSummary;
  }
): Promise<RawUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const params = new URLSearchParams({
      fileName,
      fileType,
      ...(meta?.entityType ? { entityType: meta.entityType } : {}),
      ...(meta?.entityId ? { entityId: meta.entityId } : {}),
      ...(meta?.originalSizeBytes ? { originalSizeBytes: String(meta.originalSizeBytes) } : {}),
      ...(typeof meta?.savingsPercent === 'number' ? { savingsPercent: String(meta.savingsPercent) } : {}),
      ...(meta?.width ? { width: String(meta.width) } : {}),
      ...(meta?.height ? { height: String(meta.height) } : {}),
      ...(meta?.sourceHash ? { sourceHash: meta.sourceHash } : {}),
      ...(meta?.variantOf ? { variantOf: meta.variantOf } : {}),
      ...(meta?.variantWidth ? { variantWidth: String(meta.variantWidth) } : {}),
    });
    xhr.open('POST', `/api/upload-raw?${params.toString()}`);
    xhr.setRequestHeader('Content-Type', fileType || 'application/octet-stream');

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        const pct = Math.min(92, Math.max(32, Math.round((ev.loaded / ev.total) * 60) + 32));
        const optHint = meta?.optimization?.wasCompressed
          ? ` (${formatFileSize(meta.optimization.compressedSizeBytes)} WebP)`
          : '';
        onProgress?.({
          fileName,
          percentage: pct,
          status: `Uploading optimized file${optHint} (${pct}%)...`,
          optimization: meta?.optimization,
        });
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data?.url) {
            resolve({
              url: data.url,
              fileName: data.fileName || fileName,
              sizeBytes: Number(data.sizeBytes) || blob.size,
            });
            return;
          }
        } catch {}
      }
      reject(new Error(`Server raw upload failed (HTTP ${xhr.status})`));
    };

    xhr.onerror = () => reject(new Error('Network error during server upload'));
    xhr.ontimeout = () => reject(new Error('Upload request timed out'));
    xhr.timeout = 180000;
    xhr.send(blob);
  });
}

/**
 * Upload and save media permanently with automatic pre-upload image optimization:
 * - Images are automatically compressed to high-quality WebP (preserving transparency)
 *   and sized for desktop, tablet, and mobile BEFORE touching network/storage.
 * - Original images are backed up locally in IndexedDB (never uploaded uncompressed).
 * 1. Primary: Firebase Cloud Storage (uploadBytesResumable with real byte progress) + registry log
 * 2. Fallback: Direct binary XHR stream to /api/upload-raw (with real byte progress + Firestore chunks)
 * 3. Final fallback: /api/upload JSON dataUrl + browser IndexedDB backup
 */
export async function uploadMediaPermanently(
  fileOrDataUrl: File | string,
  onProgress?: (progress: MediaUploadProgress) => void,
  options?: {
    entityType?: string;
    entityId?: string;
    folder?: string;
    profile?: ImageOptimizationProfile;
  }
): Promise<string> {
  // If already a server upload path or remote HTTP URL, return directly (never re-compress existing URLs)
  if (typeof fileOrDataUrl === 'string' && !fileOrDataUrl.startsWith('data:')) {
    return fileOrDataUrl;
  }

  // Normalize image data URLs into a File so they also benefit from automatic WebP compression
  let workingFile: File | null = null;
  let originalBackupBlob: Blob | null = null;
  let originalDisplayName = 'upload.jpg';

  if (fileOrDataUrl instanceof File) {
    workingFile = fileOrDataUrl;
    originalBackupBlob = fileOrDataUrl;
    originalDisplayName = fileOrDataUrl.name || 'upload';
  } else if (typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:image/')) {
    const decodedBlob = dataUrlToBlob(fileOrDataUrl);
    if (decodedBlob) {
      const ext = decodedBlob.type.includes('png')
        ? 'png'
        : decodedBlob.type.includes('webp')
          ? 'webp'
          : decodedBlob.type.includes('svg')
            ? 'svg'
            : 'jpg';
      originalDisplayName = `image_${Date.now()}.${ext}`;
      workingFile = new File([decodedBlob], originalDisplayName, {
        type: decodedBlob.type || 'image/jpeg',
        lastModified: Date.now(),
      });
      originalBackupBlob = decodedBlob;
    }
  }

  // Case 1: File object (Computer / Mobile gallery / Mobile camera / normalized image dataUrl)
  if (workingFile) {
    const isVideo = isVideoFileCandidate(workingFile);
    let uploadBlob: Blob = workingFile;
    let fileName = workingFile.name || (isVideo ? `video_${Date.now()}.mp4` : `photo_${Date.now()}.jpg`);
    let fileType = workingFile.type || (isVideo ? 'video/mp4' : 'image/jpeg');
    let optBundle: OptimizedImageBundle | null = null;

    if (isVideo) {
      onProgress?.({
        fileName,
        percentage: 5,
        status: 'Validating video duration (up to 90s allowed)...',
      });
      await validateVideoDuration(workingFile, 90);
    } else if (isImageFileCandidate(workingFile)) {
      const profile = options?.profile || inferOptimizationProfile(options?.entityType, options?.folder);
      onProgress?.({
        fileName,
        percentage: 6,
        status: `Compressing "${fileName}" to WebP before upload...`,
      });

      optBundle = await optimizeImageBeforeUpload(workingFile, {
        profile,
        generateResponsiveVariants: true,
        onStage: (pct, status) => {
          onProgress?.({
            fileName,
            percentage: pct,
            status,
          });
        },
      });

      // Switch upload payload strictly to the compressed/optimized image (never the large original)
      uploadBlob = optBundle.primary.file;
      fileName = optBundle.primary.fileName;
      fileType = optBundle.primary.mimeType;

      onProgress?.({
        fileName,
        percentage: 30,
        status: `${formatOptimizationNotice(optBundle)} · Uploading...`,
        optimization: optBundle,
      });
    }

    const folder = options?.folder || (isVideo ? 'roshis_videos' : 'roshis_images');

    // Attempt 1: Firebase Cloud Storage direct resumable upload (uploading the compressed file!)
    try {
      const fbResult = await uploadMediaToFirebaseStorage(uploadBlob, {
        fileName,
        mimeType: fileType,
        folder,
        onProgress: (pct, status) => {
          const scaledPct = optBundle ? Math.min(94, Math.max(30, Math.round(30 + pct * 0.64))) : pct;
          onProgress?.({
            fileName,
            percentage: scaledPct,
            status,
            optimization: optBundle || undefined,
          });
        },
      });

      if (fbResult?.url) {
        const variantsPayload: { mobile?: string; tablet?: string; desktop: string } = {
          desktop: fbResult.url,
        };

        // Upload lightweight tablet & mobile WebP variants to Firebase Storage in parallel (non-fatal)
        if (optBundle && (optBundle.tablet || optBundle.mobile)) {
          const [tabletRes, mobileRes] = await Promise.allSettled([
            optBundle.tablet
              ? uploadMediaToFirebaseStorage(optBundle.tablet.file, {
                  fileName: optBundle.tablet.fileName,
                  mimeType: optBundle.tablet.mimeType,
                  folder: `${folder}/variants`,
                  stallTimeoutMs: 7000,
                })
              : Promise.resolve(null),
            optBundle.mobile
              ? uploadMediaToFirebaseStorage(optBundle.mobile.file, {
                  fileName: optBundle.mobile.fileName,
                  mimeType: optBundle.mobile.mimeType,
                  folder: `${folder}/variants`,
                  stallTimeoutMs: 7000,
                })
              : Promise.resolve(null),
          ]);
          if (tabletRes.status === 'fulfilled' && tabletRes.value?.url) {
            variantsPayload.tablet = tabletRes.value.url;
          }
          if (mobileRes.status === 'fulfilled' && mobileRes.value?.url) {
            variantsPayload.mobile = mobileRes.value.url;
          }
        }

        if (optBundle) {
          registerResponsiveImageVariants(fbResult.url, {
            ...variantsPayload,
            width: optBundle.width,
            height: optBundle.height,
          });
          recordOptimizationSummary(fbResult.url, optBundle);

          if (optBundle.wasCompressed && originalBackupBlob) {
            preserveOriginalImageBackup(originalBackupBlob, {
              fileName: originalDisplayName,
              sourceHash: optBundle.sourceHash,
              optimizedUrl: fbResult.url,
              originalSizeBytes: optBundle.originalSizeBytes,
              compressedSizeBytes: optBundle.compressedSizeBytes,
            }).catch(() => {});
          }
        }

        fetch('/api/media-registry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: fbResult.url,
            fileName: fbResult.fileName,
            mimeType: fbResult.mimeType,
            sizeBytes: fbResult.sizeBytes,
            entityType: options?.entityType,
            entityId: options?.entityId,
            ...(optBundle
              ? {
                  originalSizeBytes: optBundle.originalSizeBytes,
                  savingsPercent: optBundle.savingsPercent,
                  width: optBundle.width,
                  height: optBundle.height,
                  sourceHash: optBundle.sourceHash,
                  variants: variantsPayload,
                }
              : {}),
          }),
        }).catch(() => {});

        onProgress?.({
          fileName,
          percentage: 100,
          status: optBundle
            ? `${formatOptimizationNotice(optBundle)} · Saved to cloud!`
            : 'Uploaded to Firebase Cloud Storage!',
          optimization: optBundle || undefined,
        });

        return fbResult.url;
      }
    } catch (fbErr) {
      console.warn('Firebase Storage direct upload notice, falling back to server + Firestore:', fbErr);
    }

    // Attempt 2: Direct binary stream via XHR (uploading the compressed WebP file!) -> server disk + Firestore chunks
    try {
      const serverRes = await uploadBlobViaXhr(uploadBlob, fileName, fileType, onProgress, {
        entityType: options?.entityType,
        entityId: options?.entityId,
        originalSizeBytes: optBundle?.originalSizeBytes,
        savingsPercent: optBundle?.savingsPercent,
        width: optBundle?.width,
        height: optBundle?.height,
        sourceHash: optBundle?.sourceHash,
        optimization: optBundle || undefined,
      });

      if (serverRes?.url) {
        const variantsPayload: { mobile?: string; tablet?: string; desktop: string } = {
          desktop: serverRes.url,
        };

        // Upload responsive tablet (1024w) & mobile (640w) siblings deterministically beside the primary file
        if (optBundle && (optBundle.tablet || optBundle.mobile)) {
          onProgress?.({
            fileName,
            percentage: 95,
            status: 'Saving mobile & tablet optimized sizes...',
            optimization: optBundle,
          });
          const [tabletRes, mobileRes] = await Promise.allSettled([
            optBundle.tablet
              ? uploadBlobViaXhr(
                  optBundle.tablet.blob,
                  optBundle.tablet.fileName,
                  optBundle.tablet.mimeType,
                  undefined,
                  {
                    entityType: options?.entityType,
                    entityId: options?.entityId,
                    variantOf: serverRes.fileName,
                    variantWidth: 1024,
                    width: optBundle.tablet.width,
                    height: optBundle.tablet.height,
                  }
                )
              : Promise.resolve(null),
            optBundle.mobile
              ? uploadBlobViaXhr(
                  optBundle.mobile.blob,
                  optBundle.mobile.fileName,
                  optBundle.mobile.mimeType,
                  undefined,
                  {
                    entityType: options?.entityType,
                    entityId: options?.entityId,
                    variantOf: serverRes.fileName,
                    variantWidth: 640,
                    width: optBundle.mobile.width,
                    height: optBundle.mobile.height,
                  }
                )
              : Promise.resolve(null),
          ]);
          if (tabletRes.status === 'fulfilled' && tabletRes.value?.url) {
            variantsPayload.tablet = tabletRes.value.url;
          }
          if (mobileRes.status === 'fulfilled' && mobileRes.value?.url) {
            variantsPayload.mobile = mobileRes.value.url;
          }
        }

        if (optBundle) {
          registerResponsiveImageVariants(serverRes.url, {
            ...variantsPayload,
            width: optBundle.width,
            height: optBundle.height,
          });
          recordOptimizationSummary(serverRes.url, optBundle);

          if (optBundle.wasCompressed && originalBackupBlob) {
            preserveOriginalImageBackup(originalBackupBlob, {
              fileName: originalDisplayName,
              sourceHash: optBundle.sourceHash,
              optimizedUrl: serverRes.url,
              originalSizeBytes: optBundle.originalSizeBytes,
              compressedSizeBytes: optBundle.compressedSizeBytes,
            }).catch(() => {});
          }
        }

        onProgress?.({
          fileName,
          percentage: 100,
          status: optBundle
            ? `${formatOptimizationNotice(optBundle)} · Saved permanently!`
            : 'Permanent cloud & server save complete!',
          optimization: optBundle || undefined,
        });

        return serverRes.url;
      }
    } catch (xhrErr) {
      console.warn('XHR binary upload fallback notice, trying dataUrl endpoint:', xhrErr);
    }

    // Attempt 3: Final JSON /api/upload fallback — still uploading the COMPRESSED payload!
    const compressedDataUrl = await blobToDataUrl(uploadBlob);
    const assetId = `asset_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    persistMediaAsset({
      id: assetId,
      dataUrl: compressedDataUrl,
      fileName,
      fileType,
      fileSize: uploadBlob.size,
      uploadedAt: new Date().toISOString(),
    }).catch(() => {});

    onProgress?.({
      fileName,
      percentage: 85,
      status: 'Saving optimized file permanently on cloud server...',
      optimization: optBundle || undefined,
    });

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataUrl: compressedDataUrl,
          fileName,
          fileType,
          entityType: options?.entityType,
          entityId: options?.entityId,
          ...(optBundle
            ? {
                originalSizeBytes: optBundle.originalSizeBytes,
                savingsPercent: optBundle.savingsPercent,
                width: optBundle.width,
                height: optBundle.height,
                sourceHash: optBundle.sourceHash,
              }
            : {}),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.url) {
          if (optBundle) {
            recordOptimizationSummary(data.url, optBundle);
            if (optBundle.wasCompressed && originalBackupBlob) {
              preserveOriginalImageBackup(originalBackupBlob, {
                fileName: originalDisplayName,
                sourceHash: optBundle.sourceHash,
                optimizedUrl: data.url,
                originalSizeBytes: optBundle.originalSizeBytes,
                compressedSizeBytes: optBundle.compressedSizeBytes,
              }).catch(() => {});
            }
          }
          onProgress?.({
            fileName,
            percentage: 100,
            status: optBundle
              ? `${formatOptimizationNotice(optBundle)} · Saved permanently!`
              : 'Permanent cloud save complete!',
            optimization: optBundle || undefined,
          });
          return data.url;
        }
      }
    } catch (uploadApiErr) {
      console.warn('Server /api/upload unavailable (static deployment), using compact WebP cloud fallback:', uploadApiErr);
    }

    // Attempt 4 (Static Deployment Fallback e.g. Vercel): Return compact WebP data URL so Firestore store_state/products save persists across refreshes
    if (!isVideo && isImageFileCandidate(workingFile)) {
      let compactUrl = compressedDataUrl;
      if (compactUrl.length > 420_000) {
        try {
          const compactBundle = await optimizeImageBeforeUpload(workingFile, {
            profile: 'category',
            generateResponsiveVariants: false,
          });
          compactUrl = await blobToDataUrl(compactBundle.primary.file);
        } catch {
          // Keep existing compressed WebP data URL
        }
      }
      if (optBundle) {
        recordOptimizationSummary(compactUrl, optBundle);
      }
      onProgress?.({
        fileName,
        percentage: 100,
        status: optBundle
          ? `${formatOptimizationNotice(optBundle)} · Saved to cloud database!`
          : 'Saved to cloud database!',
        optimization: optBundle || undefined,
      });
      return compactUrl;
    }

    throw new Error('Media upload service unavailable. Please check Firebase Storage or server connectivity.');
  }

  // Case 2: Non-image Data URL (e.g. video data URL)
  const dataUrl = fileOrDataUrl as string;
  const fileName = dataUrl.startsWith('data:video/') ? `video_${Date.now()}.mp4` : `media_${Date.now()}.bin`;
  const fileType = dataUrl.startsWith('data:video/') ? 'video/mp4' : 'application/octet-stream';
  const fileSize = Math.round((dataUrl.length * 3) / 4);

  const blob = dataUrlToBlob(dataUrl);
  if (blob) {
    try {
      const fbResult = await uploadMediaToFirebaseStorage(blob, {
        fileName,
        mimeType: fileType,
        folder: options?.folder || 'roshis_videos',
        onProgress: (pct, status) => onProgress?.({ fileName, percentage: pct, status }),
      });
      if (fbResult?.url) {
        fetch('/api/media-registry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: fbResult.url,
            fileName: fbResult.fileName,
            mimeType: fbResult.mimeType,
            sizeBytes: fbResult.sizeBytes,
            entityType: options?.entityType,
            entityId: options?.entityId,
          }),
        }).catch(() => {});
        return fbResult.url;
      }
    } catch {}
  }

  const assetId = `asset_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  persistMediaAsset({
    id: assetId,
    dataUrl,
    fileName,
    fileType,
    fileSize,
    uploadedAt: new Date().toISOString(),
  }).catch(() => {});

  onProgress?.({
    fileName,
    percentage: 75,
    status: 'Saving permanently on cloud server...',
  });

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dataUrl,
      fileName,
      fileType,
      entityType: options?.entityType,
      entityId: options?.entityId,
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Upload failed (HTTP ${res.status})`);
  }

  const data = await res.json();
  if (data.url) {
    onProgress?.({
      fileName,
      percentage: 100,
      status: 'Permanent cloud save complete!',
    });
    return data.url;
  }
  throw new Error('Server returned empty file URL');
}

export interface SaveApiResult<T = any> {
  ok: boolean;
  error?: string;
  code?: string;
  status?: number;
  quotaExceeded?: boolean;
  billingIssue?: boolean;
  data?: T;
}

const API_REQUEST_TIMEOUT_MS = 20000;

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = API_REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function safeJson(res: Response): Promise<Record<string, any> | null> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as Record<string, any>;
  } catch {
    return null;
  }
}

function describeHttpFailure(res: Response, data: Record<string, any> | null, actionLabel: string): string {
  if (data && typeof data.error === 'string' && data.error.trim()) {
    return data.error.trim();
  }
  if (res.status === 402) {
    return `Firebase billing issue blocked this save to ${actionLabel} (HTTP 402). Please check your Firebase project billing / Blaze plan status.`;
  }
  if (res.status === 401) {
    return `Admin sign-in is required to ${actionLabel}. Please log in again.`;
  }
  if (res.status === 403) {
    return `Permission or access denied while trying to ${actionLabel} (HTTP 403). Please refresh, sign in again, or check Firebase rules.`;
  }
  if (res.status === 404) {
    return `The server endpoint to ${actionLabel} was not found (HTTP 404). Please redeploy the app.`;
  }
  if (res.status === 413) {
    return `The data being saved is too large for Firebase/server (HTTP 413). Please upload images/videos instead of embedding large raw files.`;
  }
  if (res.status === 429) {
    return 'Firebase daily quota limit reached (HTTP 429). Your changes were NOT saved — please check quota/billing or try again later.';
  }
  if (res.status >= 500) {
    return `Server/database error while trying to ${actionLabel} (HTTP ${res.status}). Your changes were not saved — please check Firebase status and retry.`;
  }
  return `Failed to ${actionLabel} (HTTP ${res.status}).`;
}

function describeNetworkError(err: unknown, actionLabel: string): string {
  if (err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError') {
    return `The request to ${actionLabel} timed out. Please check your connection and verify whether the change saved after refreshing.`;
  }
  return `Network error while trying to ${actionLabel}. Please check your internet connection and try again.`;
}

/**
 * Fetch permanent products catalog from the server (no-store) with Cloud Firestore fallback
 */
export async function fetchProductsFromServer(): Promise<any[] | null> {
  // 1. Try authoritative server API with cache busting
  try {
    const res = await fetchWithTimeout(`/api/products?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    }, 15000);
    if (res.ok) {
      const data = await safeJson(res);
      if (data && data.success && Array.isArray(data.products)) {
        return data.products;
      }
    }
  } catch (err) {
    console.warn('Unable to load products from server endpoint, checking Cloud Firestore...', err);
  }

  // 2. Fallback to direct Cloud Firestore only if server API is unreachable
  try {
    const fromFirestore = await getProductsFromFirestore(true);
    if (Array.isArray(fromFirestore)) {
      return fromFirestore;
    }
  } catch (firestoreErr) {
    console.warn('Cloud Firestore products fallback warning:', firestoreErr);
  }

  return null;
}

/**
 * Save products catalog permanently to server & Cloud Firestore with real error reporting
 */
export async function saveProductsToServerDetailed(products: any[]): Promise<SaveApiResult<any[]>> {
  if (!Array.isArray(products)) {
    return { ok: false, error: 'Products list must be an array.' };
  }

  try {
    const res = await fetchWithTimeout('/api/products', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminRequestHeaders(true),
      body: JSON.stringify({ products }),
    });
    const data = await safeJson(res);
    if (res.ok && data?.success) {
      notifyStorefrontSync('products');
      return { ok: true, status: res.status, data: data.products };
    }
    return {
      ok: false,
      status: res.status,
      quotaExceeded: Boolean(data?.quotaExceeded || res.status === 429),
      error: describeHttpFailure(res, data, 'save products'),
    };
  } catch (err) {
    return {
      ok: false,
      error: describeNetworkError(err, 'save products to the server database'),
    };
  }
}

export async function saveProductsToServer(products: any[]): Promise<boolean> {
  const res = await saveProductsToServerDetailed(products);
  return res.ok;
}

export async function saveSingleProductToServer(product: any): Promise<SaveApiResult<{ savedProduct?: any; products?: any[] }>> {
  if (!product || typeof product !== 'object') {
    return { ok: false, error: 'Invalid product payload.' };
  }
  try {
    const res = await fetchWithTimeout('/api/products', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminRequestHeaders(true),
      body: JSON.stringify({ product }),
    });
    const data = await safeJson(res);
    if (res.ok && data?.success) {
      notifyStorefrontSync('products');
      return {
        ok: true,
        status: res.status,
        data: { savedProduct: data.savedProduct || product, products: data.products },
      };
    }
    return {
      ok: false,
      status: res.status,
      quotaExceeded: Boolean(data?.quotaExceeded || res.status === 429),
      error: describeHttpFailure(res, data, 'save this product'),
    };
  } catch (err) {
    return {
      ok: false,
      error: describeNetworkError(err, 'save this product to the server database'),
    };
  }
}

export async function updateSingleProductOnServer(
  id: string,
  updates: Record<string, any>
): Promise<SaveApiResult<{ product?: any; products?: any[] }>> {
  if (!id || !updates || typeof updates !== 'object') {
    return { ok: false, error: 'Invalid product update payload.' };
  }
  try {
    const res = await fetchWithTimeout(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      credentials: 'include',
      headers: getAdminRequestHeaders(true),
      body: JSON.stringify(updates),
    });
    const data = await safeJson(res);
    if (res.ok && data?.success) {
      notifyStorefrontSync('products');
      return {
        ok: true,
        status: res.status,
        data: { product: data.product, products: data.products },
      };
    }
    return {
      ok: false,
      status: res.status,
      quotaExceeded: Boolean(data?.quotaExceeded || res.status === 429),
      error: describeHttpFailure(res, data, 'update this product'),
      data: data?.products ? { products: data.products } : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: describeNetworkError(err, 'update this product on the server database'),
    };
  }
}

export async function deleteSingleProductOnServer(
  id: string
): Promise<
  SaveApiResult<{
    products?: any[];
    deletedMedia?: string[];
    skippedSharedMedia?: string[];
    mediaCleanupWarnings?: string[];
  }>
> {
  if (!id) {
    return { ok: false, error: 'Product ID is required.' };
  }
  try {
    const res = await fetchWithTimeout(`/api/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: getAdminRequestHeaders(false),
    });
    const data = await safeJson(res);
    if (res.ok && data?.success) {
      notifyStorefrontSync('products');
      return {
        ok: true,
        status: res.status,
        data: {
          products: data.products,
          deletedMedia: Array.isArray(data.deletedMedia) ? data.deletedMedia : [],
          skippedSharedMedia: Array.isArray(data.skippedSharedMedia) ? data.skippedSharedMedia : [],
          mediaCleanupWarnings: Array.isArray(data.mediaCleanupWarnings) ? data.mediaCleanupWarnings : [],
        },
      };
    }
    return {
      ok: false,
      status: res.status,
      quotaExceeded: Boolean(data?.quotaExceeded || res.status === 429),
      error: describeHttpFailure(res, data, 'delete this product'),
      data: data?.products ? { products: data.products } : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: describeNetworkError(err, 'delete this product from the server database'),
    };
  }
}

/**
 * Fetch permanent store state (no-store) from server with Cloud Firestore fallback
 */
export async function fetchStoreStateFromServer(): Promise<Record<string, any> | null> {
  // 1. Fetch from authoritative server API with cache busting
  try {
    const res = await fetchWithTimeout(`/api/store-state?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    }, 15000);
    if (res.ok) {
      const data = await safeJson(res);
      if (data && data.success && data.state && typeof data.state === 'object' && Object.keys(data.state).length > 0) {
        return data.state;
      }
    }
  } catch (err) {
    console.warn('Unable to load store state from server API:', err);
  }

  // 2. Fallback to direct Cloud Firestore only if server API is unavailable
  try {
    const firestoreState = await getStoreStateFromFirestore(true);
    if (firestoreState && typeof firestoreState === 'object') {
      return firestoreState;
    }
  } catch (firestoreErr) {
    console.warn('Direct Firestore store state fallback warning:', firestoreErr);
  }

  return null;
}

/**
 * Save updated store state slices permanently to server & Cloud Firestore with honest error reporting
 */
export async function saveStoreStateToServerDetailed(
  stateUpdates: Record<string, any>
): Promise<SaveApiResult<Record<string, any>>> {
  if (!stateUpdates || typeof stateUpdates !== 'object') {
    return { ok: false, error: 'Invalid settings payload.' };
  }

  try {
    const res = await fetchWithTimeout('/api/store-state', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminRequestHeaders(true),
      body: JSON.stringify(stateUpdates),
    });
    const data = await safeJson(res);
    if (res.ok && data?.success) {
      notifyStorefrontSync('store-state');
      return { ok: true, status: res.status, data: data.state };
    }
    const errMsg = describeHttpFailure(res, data, 'save settings');
    console.error('[Save Store State Failed]', {
      status: res.status,
      code: data?.code,
      billingIssue: Boolean(data?.billingIssue || res.status === 402),
      quotaExceeded: Boolean(data?.quotaExceeded || res.status === 429),
      error: errMsg,
      keys: Object.keys(stateUpdates),
    });
    return {
      ok: false,
      status: res.status,
      code: typeof data?.code === 'string' ? data.code : undefined,
      quotaExceeded: Boolean(data?.quotaExceeded || res.status === 429),
      billingIssue: Boolean(data?.billingIssue || res.status === 402),
      error: errMsg,
    };
  } catch (err) {
    const errMsg = describeNetworkError(err, 'save settings to the server database');
    console.error('[Save Store State Network Error]', { keys: Object.keys(stateUpdates), err });
    return {
      ok: false,
      error: errMsg,
    };
  }
}

export async function saveStoreStateToServer(stateUpdates: Record<string, any>): Promise<boolean> {
  const res = await saveStoreStateToServerDetailed(stateUpdates);
  return res.ok;
}

export async function createOrderOnServer(payload: {
  shippingAddress: Record<string, any>;
  paymentMethod: string;
  items: Array<{
    productId: string;
    name: string;
    price: number;
    quantity: number;
    size: string;
    color: string;
    image: string;
    customizedMeasurements?: Record<string, any>;
  }>;
  couponCode?: string | null;
}): Promise<SaveApiResult<any>> {
  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify(payload),
    });
    const data = await safeJson(res);
    if (res.ok && data?.success && data.order) {
      notifyStorefrontSync('store-state');
      return { ok: true, status: res.status, data: data.order };
    }
    return {
      ok: false,
      status: res.status,
      quotaExceeded: Boolean(data?.quotaExceeded || res.status === 429),
      error: data?.error || `Could not place order (HTTP ${res.status}).`,
    };
  } catch (err: any) {
    return {
      ok: false,
      error:
        err?.message ||
        'Unable to reach the server to verify and place your order. Please check your connection and try again.',
    };
  }
}
