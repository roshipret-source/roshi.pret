import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  collection,
  getDocs,
  query,
  where,
  limit,
  setLogLevel,
  Firestore,
} from 'firebase/firestore';
import {
  getStorage,
  ref as storageRef,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  FirebaseStorage,
} from 'firebase/storage';
import firebaseAppletConfig from '../../firebase-applet-config.json';

export interface FirebaseAppConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

let firebaseApp: FirebaseApp | null = null;
let firestoreDb: Firestore | null = null;
let firebaseStorage: FirebaseStorage | null = null;

// Quota protection & TTL caching to respect Firestore free-tier read/write limits
const FIRESTORE_QUOTA_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MEDIA_MISS_TTL_MS = 10 * 60 * 1000; // 10 minutes

let firestoreQuotaCooldownUntil = 0;
let lastQuotaWarningAt = 0;

let cachedStoreState: { data: Record<string, any> | null; expiresAt: number } | null = null;
let inflightStoreStatePromise: Promise<Record<string, any> | null> | null = null;

let cachedProductsCatalog: { data: any[] | null; expiresAt: number } | null = null;
let inflightProductsPromise: Promise<any[] | null> | null = null;

const mediaLookupMissCache = new Map<string, number>();

export function isFirestoreQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    const str = String(err || '').toLowerCase();
    return str.includes('quota limit exceeded') || str.includes('quota exceeded') || str.includes('resource-exhausted');
  }
  const anyErr = err as { code?: string; message?: string };
  const code = String(anyErr.code || '').toLowerCase();
  const msg = String(anyErr.message || err || '').toLowerCase();
  return (
    code === 'resource-exhausted' ||
    msg.includes('quota limit exceeded') ||
    msg.includes('quota exceeded') ||
    msg.includes('free daily read units') ||
    msg.includes('free daily write units')
  );
}

export function isFirestoreQuotaActive(): boolean {
  return Date.now() < firestoreQuotaCooldownUntil;
}

export function markFirestoreQuotaExceeded(err: unknown, context: string): boolean {
  if (!isFirestoreQuotaError(err)) return false;
  const now = Date.now();
  firestoreQuotaCooldownUntil = now + FIRESTORE_QUOTA_COOLDOWN_MS;
  if (now - lastQuotaWarningAt > 60_000) {
    lastQuotaWarningAt = now;
    console.warn(
      `Firestore daily free-tier quota exceeded during ${context}; pausing Firestore requests for 15 minutes and serving from local storage/disk fallback.`
    );
  }
  return true;
}

// Default configuration loaded from provisioned firebase-applet-config.json
export const DEFAULT_FIREBASE_CONFIG: FirebaseAppConfig = {
  projectId: firebaseAppletConfig.projectId,
  appId: firebaseAppletConfig.appId,
  apiKey: firebaseAppletConfig.apiKey,
  authDomain: firebaseAppletConfig.authDomain,
  firestoreDatabaseId: firebaseAppletConfig.firestoreDatabaseId,
  storageBucket: firebaseAppletConfig.storageBucket,
  messagingSenderId: firebaseAppletConfig.messagingSenderId,
};

/**
 * Initializes and returns the shared Firebase application instance
 */
export function getFirebaseApp(customConfig?: Partial<FirebaseAppConfig>): FirebaseApp {
  if (firebaseApp) return firebaseApp;

  const existingApps = getApps();
  if (existingApps.length > 0) {
    firebaseApp = existingApps[0];
    return firebaseApp;
  }

  const finalConfig = { ...DEFAULT_FIREBASE_CONFIG, ...customConfig };
  firebaseApp = initializeApp(finalConfig);
  return firebaseApp;
}

/**
 * Initializes and returns the shared Firestore instance targeting the provisioned database ID
 */
export function getFirestoreDb(): Firestore {
  if (firestoreDb) return firestoreDb;

  const app = getFirebaseApp();
  const dbId = DEFAULT_FIREBASE_CONFIG.firestoreDatabaseId;
  // In Node.js (server.ts), the client SDK opens a gRPC Listen stream even for one-time reads,
  // logging a benign WARN when Firestore closes the idle stream after timeout. Restricting internal
  // SDK logs to 'error' on the server silences that idle-stream notice while keeping real errors intact.
  if (typeof window === 'undefined') {
    setLogLevel('error');
  }
  firestoreDb = dbId ? getFirestore(app, dbId) : getFirestore(app);
  return firestoreDb;
}

/**
 * Initializes and returns the shared Firebase Cloud Storage instance
 */
export function getFirebaseStorage(): FirebaseStorage {
  if (firebaseStorage) return firebaseStorage;
  const app = getFirebaseApp();
  const bucket = DEFAULT_FIREBASE_CONFIG.storageBucket;
  firebaseStorage = bucket ? getStorage(app, `gs://${bucket}`) : getStorage(app);
  return firebaseStorage;
}

export interface FirebaseStorageUploadResult {
  url: string;
  fullPath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

/**
 * Uploads an image or video Blob/File directly to Firebase Cloud Storage
 * with real byte-level progress tracking and a stall guard so callers can
 * cleanly fall back if storage rules/CORS/network block direct transfer.
 */
export async function uploadMediaToFirebaseStorage(
  fileOrBlob: Blob,
  options?: {
    fileName?: string;
    mimeType?: string;
    folder?: string;
    onProgress?: (percentage: number, status: string) => void;
    stallTimeoutMs?: number;
  }
): Promise<FirebaseStorageUploadResult> {
  const storage = getFirebaseStorage();
  const rawName = options?.fileName || (fileOrBlob instanceof File ? fileOrBlob.name : `media_${Date.now()}.bin`);
  const mimeType = options?.mimeType || fileOrBlob.type || 'application/octet-stream';
  const folder = (options?.folder || 'roshis_media').replace(/[^a-zA-Z0-9_/-]/g, '_');
  const safeName = rawName.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 60) || 'upload.bin';
  const objectPath = `${folder}/${Date.now()}_${Math.random().toString(36).substring(2, 7)}_${safeName}`;

  const fileRef = storageRef(storage, objectPath);
  const uploadTask = uploadBytesResumable(fileRef, fileOrBlob, {
    contentType: mimeType,
    cacheControl: 'public, max-age=31536000',
  });

  const stallMs = options?.stallTimeoutMs ?? 9000;

  return new Promise((resolve, reject) => {
    let settled = false;
    let lastProgressAt = Date.now();
    let stallTimer: ReturnType<typeof setTimeout> | null = null;

    const clearTimers = () => {
      if (stallTimer) {
        clearTimeout(stallTimer);
        stallTimer = null;
      }
    };

    const scheduleStallCheck = () => {
      clearTimers();
      stallTimer = setTimeout(() => {
        if (!settled && Date.now() - lastProgressAt >= stallMs) {
          settled = true;
          try {
            uploadTask.cancel();
          } catch {}
          reject(new Error('Firebase Storage upload timed out'));
        }
      }, stallMs);
    };

    scheduleStallCheck();

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        lastProgressAt = Date.now();
        scheduleStallCheck();
        const total = snapshot.totalBytes || fileOrBlob.size || 1;
        const pct = Math.min(95, Math.max(5, Math.round((snapshot.bytesTransferred / total) * 90) + 5));
        options?.onProgress?.(pct, `Uploading to cloud storage (${pct}%)...`);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimers();
        reject(err);
      },
      async () => {
        if (settled) return;
        settled = true;
        clearTimers();
        try {
          options?.onProgress?.(98, 'Finalizing cloud URL...');
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          options?.onProgress?.(100, 'Uploaded to Firebase Cloud Storage!');
          resolve({
            url,
            fullPath: objectPath,
            fileName: safeName,
            mimeType,
            sizeBytes: fileOrBlob.size,
          });
        } catch (urlErr) {
          reject(urlErr);
        }
      }
    );
  });
}

/**
 * Deletes an uploaded object from Firebase Cloud Storage by path or download URL.
 */
export async function deleteMediaFromFirebaseStorage(urlOrPath: string): Promise<boolean> {
  if (!urlOrPath || typeof urlOrPath !== 'string') return false;
  try {
    const storage = getFirebaseStorage();
    const targetRef = storageRef(storage, urlOrPath);
    await deleteObject(targetRef);
    return true;
  } catch (err) {
    console.warn('Firebase Storage delete notice:', err);
    return false;
  }
}

/**
 * Verifies connectivity to Firestore on app startup using a lightweight non-mutating server read
 */
export async function verifyFirestoreConnection(): Promise<boolean> {
  if (isFirestoreQuotaActive()) return false;
  try {
    const db = getFirestoreDb();
    await getDocFromServer(doc(db, 'system', 'test_connection'));
    return true;
  } catch (err: any) {
    if (markFirestoreQuotaExceeded(err, 'startup connection check')) {
      return false;
    }
    const msg = String(err?.message || err || '');
    if (msg.includes('client is offline')) {
      console.warn('Firestore connection check warning: client is offline.');
      return false;
    }
    // Missing document or permission check still indicates network reachability if not offline
    return false;
  }
}

// -------------------------------------------------------------
// Persistent Store State in Cloud Firestore
// -------------------------------------------------------------

/**
 * Recursively cleans any undefined values from objects and arrays,
 * because Firestore setDoc() throws an error if any field is undefined.
 */
export function deepCleanFirestoreData<T>(val: T): T {
  if (val === undefined) {
    return null as any;
  }
  if (val === null || typeof val !== 'object') {
    return val;
  }
  if (val instanceof Date) {
    return val;
  }
  if (Array.isArray(val)) {
    return val
      .filter((item) => item !== undefined)
      .map((item) => deepCleanFirestoreData(item)) as any;
  }

  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(val as Record<string, any>)) {
    if (value !== undefined) {
      result[key] = deepCleanFirestoreData(value);
    }
  }
  return result as T;
}

export interface FirestoreWriteResult {
  ok: boolean;
  error?: string;
  quotaExceeded?: boolean;
}

export function invalidateFirestoreCaches(): void {
  cachedStoreState = null;
  cachedProductsCatalog = null;
  inflightStoreStatePromise = null;
  inflightProductsPromise = null;
}

/**
 * Saves global store state slices to Firestore with explicit confirmation status
 */
export async function saveStoreStateToFirestoreDetailed(
  stateUpdates: Record<string, any>,
  replaceDocument = false
): Promise<FirestoreWriteResult> {
  if (!stateUpdates || typeof stateUpdates !== 'object') {
    return { ok: false, error: 'Invalid store state payload.' };
  }
  if (isFirestoreQuotaActive()) {
    return {
      ok: false,
      quotaExceeded: true,
      error: 'Database daily free-tier quota limit reached. Please retry after quota resets (midnight Pacific).',
    };
  }

  try {
    const db = getFirestoreDb();
    const storeStateDocRef = doc(db, 'store_state', 'main');

    // Deep clean any undefined values anywhere in nested structures before writing to Firestore
    const cleaned = deepCleanFirestoreData(stateUpdates);
    cleaned.updatedAt = new Date().toISOString();

    if (replaceDocument) {
      await setDoc(storeStateDocRef, cleaned);
      cachedStoreState = { data: cleaned, expiresAt: Date.now() + CACHE_TTL_MS };
    } else {
      await setDoc(storeStateDocRef, cleaned, { merge: true });
      cachedStoreState = {
        data: { ...(cachedStoreState?.data || {}), ...cleaned },
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
    }
    return { ok: true };
  } catch (err: any) {
    const quota = markFirestoreQuotaExceeded(err, 'saveStoreState');
    if (!quota) {
      console.warn('Failed to save store state to Firestore:', err);
    }
    return {
      ok: false,
      quotaExceeded: quota,
      error: quota
        ? 'Database daily free-tier quota limit reached. Please retry after quota resets (midnight Pacific).'
        : err?.message || 'Failed to save store state to database.',
    };
  }
}

/**
 * Saves global store state slices (storeSettings, hairCareSubcategories, banners, etc.) to Firestore
 */
export async function saveStoreStateToFirestore(
  stateUpdates: Record<string, any>,
  replaceDocument = false
): Promise<boolean> {
  const result = await saveStoreStateToFirestoreDetailed(stateUpdates, replaceDocument);
  return result.ok;
}

/**
 * Retrieves the global persistent store state from Cloud Firestore (with optional forceRefresh to bypass TTL cache)
 */
export async function getStoreStateFromFirestore(forceRefresh = false): Promise<Record<string, any> | null> {
  const now = Date.now();
  if (!forceRefresh && cachedStoreState && now < cachedStoreState.expiresAt) {
    return cachedStoreState.data;
  }
  if (isFirestoreQuotaActive()) {
    return cachedStoreState?.data || null;
  }
  if (!forceRefresh && inflightStoreStatePromise) {
    return inflightStoreStatePromise;
  }

  const fetchPromise = (async () => {
    try {
      const db = getFirestoreDb();
      const storeStateDocRef = doc(db, 'store_state', 'main');
      const snapshot = await getDoc(storeStateDocRef);
      const data = snapshot.exists() ? snapshot.data() : null;
      cachedStoreState = { data, expiresAt: Date.now() + CACHE_TTL_MS };
      return data;
    } catch (err) {
      if (!markFirestoreQuotaExceeded(err, 'getStoreState')) {
        console.warn('Failed to retrieve store state from Firestore:', err);
      }
      return cachedStoreState?.data || null;
    } finally {
      if (!forceRefresh) {
        inflightStoreStatePromise = null;
      }
    }
  })();

  if (!forceRefresh) {
    inflightStoreStatePromise = fetchPromise;
  }
  return fetchPromise;
}

// -------------------------------------------------------------
// Persistent Products Catalog in Cloud Firestore
// -------------------------------------------------------------

export async function saveProductsToFirestoreDetailed(products: any[]): Promise<FirestoreWriteResult> {
  if (!Array.isArray(products)) {
    return { ok: false, error: 'Products payload must be an array.' };
  }
  if (isFirestoreQuotaActive()) {
    return {
      ok: false,
      quotaExceeded: true,
      error: 'Database daily free-tier quota limit reached. Please retry after quota resets (midnight Pacific).',
    };
  }

  try {
    const db = getFirestoreDb();
    const catalogDocRef = doc(db, 'store_state', 'products_catalog');
    const cleanedProducts = deepCleanFirestoreData(products);
    await setDoc(catalogDocRef, {
      products: cleanedProducts,
      count: cleanedProducts.length,
      updatedAt: new Date().toISOString(),
    });
    cachedProductsCatalog = { data: cleanedProducts, expiresAt: Date.now() + CACHE_TTL_MS };
    return { ok: true };
  } catch (err: any) {
    const quota = markFirestoreQuotaExceeded(err, 'saveProducts');
    if (!quota) {
      console.warn('Failed to save products to Firestore:', err);
    }
    return {
      ok: false,
      quotaExceeded: quota,
      error: quota
        ? 'Database daily free-tier quota limit reached. Please retry after quota resets (midnight Pacific).'
        : err?.message || 'Failed to save products to database.',
    };
  }
}

export async function saveProductsToFirestore(products: any[]): Promise<boolean> {
  const result = await saveProductsToFirestoreDetailed(products);
  return result.ok;
}

export async function getProductsFromFirestore(forceRefresh = false): Promise<any[] | null> {
  const now = Date.now();
  if (!forceRefresh && cachedProductsCatalog && now < cachedProductsCatalog.expiresAt) {
    return cachedProductsCatalog.data;
  }
  if (isFirestoreQuotaActive()) {
    return cachedProductsCatalog?.data || null;
  }
  if (!forceRefresh && inflightProductsPromise) {
    return inflightProductsPromise;
  }

  const fetchPromise = (async () => {
    try {
      const db = getFirestoreDb();
      const catalogDocRef = doc(db, 'store_state', 'products_catalog');
      const snapshot = await getDoc(catalogDocRef);

      let loaded: any[] | null = null;
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (Array.isArray(data.products)) {
          loaded = data.products;
        }
      }
      cachedProductsCatalog = { data: loaded, expiresAt: Date.now() + CACHE_TTL_MS };
      return loaded;
    } catch (err) {
      if (!markFirestoreQuotaExceeded(err, 'getProducts')) {
        console.warn('Failed to load products from Firestore:', err);
      }
      return cachedProductsCatalog?.data || null;
    } finally {
      if (!forceRefresh) {
        inflightProductsPromise = null;
      }
    }
  })();

  if (!forceRefresh) {
    inflightProductsPromise = fetchPromise;
  }
  return fetchPromise;
}

// -------------------------------------------------------------
// Persistent Media Storage in Cloud Firestore
// Splits binary into 600KB chunks so any image or video of any size
// is safely stored in permanent Google Cloud database
// -------------------------------------------------------------

const CHUNK_SIZE_CHARS = 600 * 1024; // ~600KB per chunk

export interface StoredMediaMetadata {
  id: string;
  fileName: string;
  storedFileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  chunkCount: number;
  url: string;
  entityType?: string;
  entityId?: string;
}

/**
 * Permanently stores a media file (Base64 data) into Firestore with chunking
 */
export async function saveMediaToFirestore(
  mediaId: string,
  base64Data: string,
  metadata: {
    fileName: string;
    storedFileName?: string;
    mimeType: string;
    sizeBytes: number;
    entityType?: string;
    entityId?: string;
  }
): Promise<StoredMediaMetadata> {
  const db = getFirestoreDb();
  const totalLength = base64Data.length;
  const chunkCount = Math.ceil(totalLength / CHUNK_SIZE_CHARS);

  const storedFileName = metadata.storedFileName || `${mediaId}_${metadata.fileName}`;
  const permanentUrl = `/api/media/${encodeURIComponent(mediaId)}`;

  const metaRecord: StoredMediaMetadata = {
    id: mediaId,
    fileName: metadata.fileName,
    storedFileName,
    mimeType: metadata.mimeType,
    sizeBytes: metadata.sizeBytes,
    uploadedAt: new Date().toISOString(),
    chunkCount,
    url: permanentUrl,
    ...(metadata.entityType ? { entityType: metadata.entityType } : {}),
    ...(metadata.entityId ? { entityId: metadata.entityId } : {}),
  };

  // 1. Save metadata document
  const mediaDocRef = doc(db, 'media_assets', mediaId);
  await setDoc(mediaDocRef, metaRecord);

  // 2. Save data chunks concurrently for high performance
  const chunkPromises = [];
  for (let i = 0; i < chunkCount; i++) {
    const chunkStart = i * CHUNK_SIZE_CHARS;
    const chunkEnd = Math.min(chunkStart + CHUNK_SIZE_CHARS, totalLength);
    const chunkData = base64Data.substring(chunkStart, chunkEnd);

    const chunkDocRef = doc(db, 'media_assets', mediaId, 'chunks', i.toString());
    chunkPromises.push(
      setDoc(chunkDocRef, {
        chunkIndex: i,
        data: chunkData,
      })
    );
  }
  await Promise.all(chunkPromises);
  mediaLookupMissCache.delete(mediaId);
  mediaLookupMissCache.delete(storedFileName);
  mediaLookupMissCache.delete(metadata.fileName);

  return metaRecord;
}

/**
 * Loads a media file from Firestore with robust multi-key resolution,
 * negative lookup caching, bounded queries, and quota-cooldown protection.
 */
export async function getMediaFromFirestore(
  mediaIdOrFileName: string
): Promise<{ metadata: StoredMediaMetadata; base64Data: string } | null> {
  if (!mediaIdOrFileName || typeof mediaIdOrFileName !== 'string') return null;
  if (isFirestoreQuotaActive()) return null;

  const missExpiresAt = mediaLookupMissCache.get(mediaIdOrFileName);
  if (missExpiresAt && Date.now() < missExpiresAt) {
    return null;
  }

  try {
    const db = getFirestoreDb();
    let docId = mediaIdOrFileName;
    let metadata: StoredMediaMetadata | null = null;

    // Strategy 1: Direct doc lookup by mediaIdOrFileName
    const snap1 = await getDoc(doc(db, 'media_assets', docId));
    if (snap1.exists()) {
      metadata = snap1.data() as StoredMediaMetadata;
      docId = snap1.id;
    }

    // Strategy 2: Cleaned ID (dots and special characters converted to _)
    if (!metadata) {
      const cleanId = mediaIdOrFileName.replace(/[^a-zA-Z0-9_-]/g, '_');
      if (cleanId !== docId) {
        const snap2 = await getDoc(doc(db, 'media_assets', cleanId));
        if (snap2.exists()) {
          metadata = snap2.data() as StoredMediaMetadata;
          docId = snap2.id;
        }
      }
    }

    // Strategy 3: Stripped extension ID
    if (!metadata) {
      const strippedId = mediaIdOrFileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
      if (strippedId !== docId) {
        const snap3 = await getDoc(doc(db, 'media_assets', strippedId));
        if (snap3.exists()) {
          metadata = snap3.data() as StoredMediaMetadata;
          docId = snap3.id;
        }
      }
    }

    // Strategy 4: Bounded query by storedFileName
    if (!metadata) {
      const q = query(collection(db, 'media_assets'), where('storedFileName', '==', mediaIdOrFileName), limit(1));
      const snapQ = await getDocs(q);
      if (!snapQ.empty) {
        metadata = snapQ.docs[0].data() as StoredMediaMetadata;
        docId = snapQ.docs[0].id;
      }
    }

    // Strategy 5: Bounded query by original fileName
    if (!metadata) {
      const q2 = query(collection(db, 'media_assets'), where('fileName', '==', mediaIdOrFileName), limit(1));
      const snapQ2 = await getDocs(q2);
      if (!snapQ2.empty) {
        metadata = snapQ2.docs[0].data() as StoredMediaMetadata;
        docId = snapQ2.docs[0].id;
      }
    }

    if (!metadata) {
      mediaLookupMissCache.set(mediaIdOrFileName, Date.now() + MEDIA_MISS_TTL_MS);
      return null;
    }

    const chunkCount = metadata.chunkCount || 1;
    const chunkPromises = [];
    for (let i = 0; i < chunkCount; i++) {
      const chunkDocRef = doc(db, 'media_assets', docId, 'chunks', i.toString());
      chunkPromises.push(getDoc(chunkDocRef));
    }

    const chunkSnaps = await Promise.all(chunkPromises);
    let fullBase64 = '';
    for (let i = 0; i < chunkCount; i++) {
      const chunkSnap = chunkSnaps[i];
      if (chunkSnap && chunkSnap.exists()) {
        fullBase64 += chunkSnap.data().data || '';
      } else {
        console.warn(`Missing chunk ${i} for media ${docId}`);
      }
    }

    return { metadata, base64Data: fullBase64 };
  } catch (err) {
    if (!markFirestoreQuotaExceeded(err, `getMedia(${mediaIdOrFileName})`)) {
      console.warn(`Failed to retrieve media ${mediaIdOrFileName} from Firestore:`, err);
    }
    return null;
  }
}

// -------------------------------------------------------------
// Persistent Admin Authentication & Password Reset in Firestore
// -------------------------------------------------------------

export async function saveAdminAuthToFirestore(authData: Record<string, any>): Promise<boolean> {
  if (isFirestoreQuotaActive()) return false;
  try {
    const db = getFirestoreDb();
    const docRef = doc(db, 'system', 'admin_auth');
    const cleaned = deepCleanFirestoreData(authData);
    await setDoc(docRef, { ...cleaned, updatedAt: new Date().toISOString() }, { merge: true });
    return true;
  } catch (err) {
    if (!markFirestoreQuotaExceeded(err, 'saveAdminAuth')) {
      console.warn('Failed to save admin auth to Firestore:', err);
    }
    return false;
  }
}

export async function getAdminAuthFromFirestore(): Promise<Record<string, any> | null> {
  if (isFirestoreQuotaActive()) return null;
  try {
    const db = getFirestoreDb();
    const docRef = doc(db, 'system', 'admin_auth');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      if (data && data.deleted) return null;
      return data;
    }
    return null;
  } catch (err) {
    if (!markFirestoreQuotaExceeded(err, 'getAdminAuth')) {
      console.warn('Failed to get admin auth from Firestore:', err);
    }
    return null;
  }
}

export async function deleteAdminAuthFromFirestore(): Promise<boolean> {
  try {
    const db = getFirestoreDb();
    const docRef = doc(db, 'system', 'admin_auth');
    await setDoc(docRef, { deleted: true, isSetupCompleted: false, updatedAt: new Date().toISOString() });
    return true;
  } catch (err) {
    console.warn('Failed to delete admin auth from Firestore:', err);
    return false;
  }
}

export async function saveAdminResetTokenToFirestore(email: string, resetCode: string, expiresAt: number): Promise<boolean> {
  try {
    const db = getFirestoreDb();
    const docRef = doc(db, 'system', `reset_${resetCode}`);
    await setDoc(docRef, {
      email,
      resetCode,
      expiresAt,
      createdAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.warn('Failed to save reset token to Firestore:', err);
    return false;
  }
}

export async function getAdminResetTokenFromFirestore(resetCode: string): Promise<{ email: string; resetCode: string; expiresAt: number; used?: boolean } | null> {
  try {
    const db = getFirestoreDb();
    const docRef = doc(db, 'system', `reset_${resetCode}`);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as any;
    }
    return null;
  } catch (err) {
    console.warn('Failed to get reset token from Firestore:', err);
    return null;
  }
}

export async function deleteAdminResetTokenFromFirestore(resetCode: string): Promise<void> {
  try {
    const db = getFirestoreDb();
    const docRef = doc(db, 'system', `reset_${resetCode}`);
    await setDoc(docRef, { used: true, usedAt: new Date().toISOString() }, { merge: true });
  } catch (err) {
    console.warn('Failed to mark reset token as used:', err);
  }
}
