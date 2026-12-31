import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  deleteDoc,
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

// Quota protection (NO multi-minute stale TTL caching — reads always reflect live Firestore state)
const FIRESTORE_QUOTA_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes
const CACHE_TTL_MS = 0; // Disabled: never serve stale cached catalog/settings after updates or logout
const MEDIA_MISS_TTL_MS = 60 * 1000; // Short 1-minute miss cache only for nonexistent media IDs

let firestoreQuotaCooldownUntil = 0;
let lastQuotaWarningAt = 0;

let cachedStoreState: { data: Record<string, any> | null; expiresAt: number } | null = null;
let inflightStoreStatePromise: Promise<Record<string, any> | null> | null = null;

let cachedProductsCatalog: { data: any[] | null; expiresAt: number } | null = null;
let inflightProductsPromise: Promise<any[] | null> | null = null;

const mediaLookupMissCache = new Map<string, number>();

export type FirebaseOperationType = 'create' | 'update' | 'delete' | 'list' | 'get' | 'write' | 'upload';

export interface ClassifiedFirebaseError {
  category: 'billing' | 'quota' | 'permission' | 'storage' | 'size' | 'network' | 'unknown';
  code: string;
  quotaExceeded: boolean;
  billingIssue: boolean;
  storageIssue: boolean;
  message: string;
  rawMessage: string;
}

export function getFirebaseUpgradeLink(): string {
  const projectId = firebaseAppletConfig.projectId || '';
  const dbId = firebaseAppletConfig.firestoreDatabaseId || '(default)';
  return projectId
    ? `https://console.firebase.google.com/project/${projectId}/firestore/databases/${dbId}/data?openUpgradeDialog=true`
    : 'https://firebase.google.com/pricing#cloud-firestore';
}

export function classifyFirebaseError(
  err: unknown,
  operationType: FirebaseOperationType,
  path: string
): ClassifiedFirebaseError {
  const anyErr = err as { code?: string; message?: string; name?: string } | null;
  const code = String(anyErr?.code || '').toLowerCase();
  const rawMessage = anyErr?.message ? String(anyErr.message) : String(err || 'Unknown Firebase error');
  const lower = `${code} ${rawMessage}`.toLowerCase();

  const billingIssue =
    lower.includes('billing') ||
    lower.includes('blaze') ||
    lower.includes('payment required') ||
    lower.includes('account disabled') ||
    lower.includes('cloud billing') ||
    lower.includes('upgrade your project') ||
    lower.includes('billing-not-enabled');

  const quotaExceeded =
    code === 'resource-exhausted' ||
    code === 'storage/quota-exceeded' ||
    lower.includes('quota limit exceeded') ||
    lower.includes('quota exceeded') ||
    lower.includes('free daily read units') ||
    lower.includes('free daily write units') ||
    lower.includes('free daily');

  const storageIssue = code.startsWith('storage/') || operationType === 'upload';
  const permissionDenied =
    code === 'permission-denied' ||
    code === 'unauthenticated' ||
    code === 'storage/unauthorized' ||
    code === 'storage/unauthenticated' ||
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission denied');

  const sizeExceeded =
    lower.includes('exceeds the maximum allowed size') ||
    lower.includes('payload is too large') ||
    lower.includes('1 mb');

  const networkIssue =
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    lower.includes('client is offline') ||
    lower.includes('timed out') ||
    lower.includes('network');

  let category: ClassifiedFirebaseError['category'] = 'unknown';
  let message = `Firebase ${operationType} failed on "${path}": ${rawMessage}`;

  if (billingIssue) {
    category = 'billing';
    message = `Firebase billing issue blocked this save (${code || 'billing'}): ${rawMessage}. Please check your Firebase project billing / Blaze plan status.`;
  } else if (quotaExceeded) {
    category = 'quota';
    message = `Firebase daily quota limit reached (${code || 'resource-exhausted'}). Changes were NOT saved. Quota resets at midnight Pacific — or upgrade your database at ${getFirebaseUpgradeLink()}`;
  } else if (permissionDenied) {
    category = 'permission';
    message = `Firebase permission denied (${code || 'permission-denied'}) while accessing "${path}". Please verify Firestore/Storage security rules.`;
  } else if (sizeExceeded) {
    category = 'size';
    message = `Data exceeds the Firebase 1 MB single-document limit on "${path}". Please upload large images/videos as files instead of embedding raw base64 data.`;
  } else if (storageIssue) {
    category = 'storage';
    message = `Firebase Storage error (${code || 'storage'}): ${rawMessage}. Please verify Storage bucket permissions and billing status.`;
  } else if (networkIssue) {
    category = 'network';
    message = `Firebase could not be reached (${code || 'unavailable'}): ${rawMessage}. Your edits were not saved — please check your connection and retry.`;
  }

  const structuredLog = {
    error: rawMessage,
    code: code || 'unknown',
    category,
    operationType,
    path,
    projectId: firebaseAppletConfig.projectId,
    databaseId: firebaseAppletConfig.firestoreDatabaseId || '(default)',
    timestamp: new Date().toISOString(),
  };
  console.error('[Firebase Error]', JSON.stringify(structuredLog));

  return {
    category,
    code: code || 'unknown',
    quotaExceeded,
    billingIssue,
    storageIssue,
    message,
    rawMessage,
  };
}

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
    console.error(
      `[Firebase Quota] Daily free-tier quota exceeded during ${context}; pausing Firestore calls for 15 minutes. Upgrade link: ${getFirebaseUpgradeLink()}`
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
        const classified = classifyFirebaseError(err, 'upload', objectPath);
        const enrichedErr = new Error(classified.message) as Error & { code?: string; billingIssue?: boolean; quotaExceeded?: boolean };
        enrichedErr.code = classified.code;
        enrichedErr.billingIssue = classified.billingIssue;
        enrichedErr.quotaExceeded = classified.quotaExceeded;
        reject(enrichedErr);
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
          const classified = classifyFirebaseError(urlErr, 'upload', objectPath);
          const enrichedErr = new Error(classified.message) as Error & { code?: string; billingIssue?: boolean; quotaExceeded?: boolean };
          enrichedErr.code = classified.code;
          enrichedErr.billingIssue = classified.billingIssue;
          enrichedErr.quotaExceeded = classified.quotaExceeded;
          reject(enrichedErr);
        }
      }
    );
  });
}

export interface StorageDeleteResult {
  ok: boolean;
  skipped?: boolean;
  warning?: string;
}

/**
 * Deletes an uploaded object from Firebase Cloud Storage by path or download URL,
 * returning structured status and warnings (e.g. if Storage bucket is unavailable/404).
 */
export async function deleteMediaFromFirebaseStorageDetailed(urlOrPath: string): Promise<StorageDeleteResult> {
  if (!urlOrPath || typeof urlOrPath !== 'string') {
    return { ok: true, skipped: true };
  }
  try {
    const storage = getFirebaseStorage();
    const targetRef = storageRef(storage, urlOrPath);
    await deleteObject(targetRef);
    return { ok: true };
  } catch (err: any) {
    const code = String(err?.code || '').toLowerCase();
    const status = Number(err?.status_ ?? err?.customData?.serverResponse?.status ?? 0);
    if (code === 'storage/object-not-found') {
      return { ok: true, skipped: true };
    }
    if (code === 'storage/bucket-not-found' || status === 404 || (code === 'storage/unknown' && String(err?.message || '').includes('404'))) {
      const warning = `Firebase Cloud Storage bucket is unavailable (HTTP 404) while deleting "${urlOrPath}".`;
      console.warn('[Storage Delete Warning]', warning);
      return { ok: false, warning };
    }
    const classified = classifyFirebaseError(err, 'delete', urlOrPath);
    return { ok: false, warning: classified.message };
  }
}

/**
 * Deletes an uploaded object from Firebase Cloud Storage by path or download URL.
 */
export async function deleteMediaFromFirebaseStorage(urlOrPath: string): Promise<boolean> {
  const result = await deleteMediaFromFirebaseStorageDetailed(urlOrPath);
  return result.ok;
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
  code?: string;
  quotaExceeded?: boolean;
  billingIssue?: boolean;
}

export interface FirestoreStateReadResult {
  ok: boolean;
  state: Record<string, any> | null;
  missing?: boolean;
  code?: string;
  quotaExceeded?: boolean;
  billingIssue?: boolean;
  error?: string;
}

export function invalidateFirestoreCaches(): void {
  cachedStoreState = null;
  cachedProductsCatalog = null;
  inflightStoreStatePromise = null;
  inflightProductsPromise = null;
}

/**
 * Saves global store state slices to Firestore with explicit confirmation status,
 * 1 MB document size check, and structured billing/quota/permission error logging.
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
      code: 'resource-exhausted',
      error: `Firebase daily quota limit reached. Changes were NOT saved. Upgrade or wait until midnight Pacific: ${getFirebaseUpgradeLink()}`,
    };
  }

  try {
    // Deep clean any undefined values anywhere in nested structures before writing to Firestore
    const cleaned = deepCleanFirestoreData(stateUpdates);
    cleaned.updatedAt = new Date().toISOString();

    const payloadBytes = getUtf8ByteLength(JSON.stringify(cleaned));
    if (payloadBytes > FIRESTORE_MAX_DOC_BYTES) {
      const sizeKb = Math.round(payloadBytes / 1024);
      const errMsg = `Store settings payload (${sizeKb} KB) exceeds the Firebase 1 MB document limit. Please upload images/videos as files instead of embedding raw base64 data.`;
      console.error('[Firebase Error] size limit exceeded on store_state/main:', sizeKb, 'KB');
      return { ok: false, code: 'document-too-large', error: errMsg };
    }

    const db = getFirestoreDb();
    const storeStateDocRef = doc(db, 'store_state', 'main');

    if (replaceDocument) {
      await withFirestoreOpTimeout(setDoc(storeStateDocRef, cleaned), 'Saving store state to database');
    } else {
      await withFirestoreOpTimeout(setDoc(storeStateDocRef, cleaned, { merge: true }), 'Saving store state to database');
    }
    invalidateFirestoreCaches();
    return { ok: true };
  } catch (err: any) {
    markFirestoreQuotaExceeded(err, 'saveStoreState');
    const classified = classifyFirebaseError(err, 'write', 'store_state/main');
    return {
      ok: false,
      code: classified.code,
      quotaExceeded: classified.quotaExceeded,
      billingIssue: classified.billingIssue,
      error: classified.message,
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
 * Always reads fresh store_state/main from Firestore and distinguishes missing docs from errors.
 */
export async function getStoreStateFromFirestoreDetailed(): Promise<FirestoreStateReadResult> {
  if (isFirestoreQuotaActive()) {
    return {
      ok: false,
      state: null,
      code: 'resource-exhausted',
      quotaExceeded: true,
      error: `Firebase daily quota limit reached. Upgrade or wait until midnight Pacific: ${getFirebaseUpgradeLink()}`,
    };
  }
  try {
    const db = getFirestoreDb();
    const storeStateDocRef = doc(db, 'store_state', 'main');
    const snapshot = await withFirestoreOpTimeout(getDoc(storeStateDocRef), 'Reading store state from database');
    if (!snapshot.exists()) {
      return { ok: true, state: null, missing: true };
    }
    return { ok: true, state: snapshot.data() || {}, missing: false };
  } catch (err: any) {
    markFirestoreQuotaExceeded(err, 'getStoreState');
    const classified = classifyFirebaseError(err, 'get', 'store_state/main');
    return {
      ok: false,
      state: null,
      code: classified.code,
      quotaExceeded: classified.quotaExceeded,
      billingIssue: classified.billingIssue,
      error: classified.message,
    };
  }
}

/**
 * Retrieves the global persistent store state fresh from Cloud Firestore (no stale TTL caching)
 */
export async function getStoreStateFromFirestore(_forceRefresh = true): Promise<Record<string, any> | null> {
  if (inflightStoreStatePromise && !_forceRefresh) {
    return inflightStoreStatePromise;
  }
  const fetchPromise = (async () => {
    try {
      const result = await getStoreStateFromFirestoreDetailed();
      return result.ok ? result.state : null;
    } finally {
      inflightStoreStatePromise = null;
    }
  })();
  inflightStoreStatePromise = fetchPromise;
  return fetchPromise;
}

// -------------------------------------------------------------
// Persistent Products Catalog in Cloud Firestore
// -------------------------------------------------------------

const FIRESTORE_PRODUCTS_TIMEOUT_MS = 10000;
const FIRESTORE_MAX_DOC_BYTES = 980 * 1024; // Safety margin below Firestore's 1 MiB document limit

async function withFirestoreOpTimeout<T>(promise: Promise<T>, label: string, ms = FIRESTORE_PRODUCTS_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out. Please check your connection and try again.`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function getUtf8ByteLength(value: string): number {
  if (typeof Buffer !== 'undefined' && typeof Buffer.byteLength === 'function') {
    return Buffer.byteLength(value, 'utf-8');
  }
  return new TextEncoder().encode(value).length;
}

export interface FirestoreProductsReadResult {
  ok: boolean;
  products: any[] | null;
  missing?: boolean;
  quotaExceeded?: boolean;
  error?: string;
}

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
    const cleanedProducts = deepCleanFirestoreData(products);
    const payload = {
      products: cleanedProducts,
      count: cleanedProducts.length,
      updatedAt: new Date().toISOString(),
    };
    const payloadBytes = getUtf8ByteLength(JSON.stringify(payload));
    if (payloadBytes > FIRESTORE_MAX_DOC_BYTES) {
      const sizeKb = Math.round(payloadBytes / 1024);
      return {
        ok: false,
        error: `Catalog size (${sizeKb} KB) exceeds the database 1 MB single-document limit. Please upload product images/videos instead of embedding raw base64 data, or reduce oversized entries.`,
      };
    }

    const db = getFirestoreDb();
    const catalogDocRef = doc(db, 'store_state', 'products_catalog');
    await withFirestoreOpTimeout(setDoc(catalogDocRef, payload), 'Saving products to database');
    invalidateFirestoreCaches();
    return { ok: true };
  } catch (err: any) {
    markFirestoreQuotaExceeded(err, 'saveProducts');
    const classified = classifyFirebaseError(err, 'write', 'store_state/products_catalog');
    return {
      ok: false,
      code: classified.code,
      quotaExceeded: classified.quotaExceeded,
      billingIssue: classified.billingIssue,
      error: classified.message,
    };
  }
}

export async function saveProductsToFirestore(products: any[]): Promise<boolean> {
  const result = await saveProductsToFirestoreDetailed(products);
  return result.ok;
}

export async function getProductsFromFirestoreDetailed(_forceRefresh = true): Promise<FirestoreProductsReadResult> {
  if (isFirestoreQuotaActive()) {
    return {
      ok: false,
      products: null,
      quotaExceeded: true,
      error: `Firebase daily quota limit reached. Upgrade or wait until midnight Pacific: ${getFirebaseUpgradeLink()}`,
    };
  }

  try {
    const db = getFirestoreDb();
    const catalogDocRef = doc(db, 'store_state', 'products_catalog');
    const snapshot = await withFirestoreOpTimeout(getDoc(catalogDocRef), 'Reading products from database');

    if (!snapshot.exists()) {
      return { ok: true, products: null, missing: true };
    }
    const data = snapshot.data();
    if (Array.isArray(data?.products)) {
      return { ok: true, products: data.products, missing: false };
    }
    return { ok: true, products: null, missing: true };
  } catch (err: any) {
    markFirestoreQuotaExceeded(err, 'getProducts');
    const classified = classifyFirebaseError(err, 'get', 'store_state/products_catalog');
    return {
      ok: false,
      products: null,
      quotaExceeded: classified.quotaExceeded,
      error: classified.message,
    };
  }
}

export async function getProductsFromFirestore(_forceRefresh = true): Promise<any[] | null> {
  if (inflightProductsPromise && !_forceRefresh) {
    return inflightProductsPromise;
  }

  const fetchPromise = (async () => {
    try {
      const result = await getProductsFromFirestoreDetailed(true);
      return result.ok ? result.products : null;
    } finally {
      inflightProductsPromise = null;
    }
  })();

  inflightProductsPromise = fetchPromise;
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

export interface MediaDeleteResult {
  deletedDocs: number;
  deletedIds: string[];
  warnings: string[];
}

/**
 * Extracts a Firestore/local media identifier from internal URLs like
 * `/api/media/{id}` or `/uploads/{filename}`. Returns null for external URLs.
 */
export function extractMediaAssetIdentifier(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return null;

  let pathname = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      pathname = parsed.pathname || '';
    } catch {
      return null;
    }
  } else {
    pathname = trimmed.split(/[?#]/)[0];
  }

  const apiMediaMatch = pathname.match(/^\/?api\/media\/([^/]+)$/i);
  if (apiMediaMatch?.[1]) {
    try {
      return decodeURIComponent(apiMediaMatch[1]).trim() || null;
    } catch {
      return apiMediaMatch[1].trim() || null;
    }
  }

  const uploadsMatch = pathname.match(/^\/?uploads\/([^/]+)$/i);
  if (uploadsMatch?.[1]) {
    try {
      return decodeURIComponent(uploadsMatch[1]).trim() || null;
    } catch {
      return uploadsMatch[1].trim() || null;
    }
  }

  return null;
}

/**
 * Collects all unique non-empty media URL strings belonging to a product record.
 */
export function collectProductMediaUrls(product: unknown): string[] {
  const urls = new Set<string>();
  const add = (val: unknown) => {
    if (typeof val !== 'string') return;
    const clean = val.trim();
    if (!clean || clean.startsWith('data:') || clean.startsWith('blob:')) return;
    urls.add(clean);
  };
  const addList = (val: unknown) => {
    if (Array.isArray(val)) {
      for (const item of val) {
        if (typeof item === 'string') {
          add(item);
        } else if (item && typeof item === 'object') {
          const obj = item as Record<string, unknown>;
          add(obj.url);
          add(obj.src);
          add(obj.image);
          add(obj.thumbnail);
        }
      }
    }
  };

  if (!product || typeof product !== 'object') return [];
  const p = product as Record<string, unknown>;
  add(p.image);
  add(p.thumbnail);
  add(p.video);
  addList(p.images);
  addList(p.videos);
  addList(p.media);

  for (const variantKey of ['colorVariants', 'variants', 'swatches']) {
    const list = p[variantKey];
    if (!Array.isArray(list)) continue;
    for (const v of list) {
      if (!v || typeof v !== 'object') continue;
      const vo = v as Record<string, unknown>;
      add(vo.image);
      add(vo.thumbnail);
      addList(vo.images);
    }
  }

  return Array.from(urls);
}

/**
 * Deletes a single resolved `media_assets/{docId}` parent document AND every
 * document inside its `chunks` subcollection.
 */
async function deleteResolvedMediaDocAndChunks(
  db: Firestore,
  docId: string,
  metadata?: StoredMediaMetadata | null
): Promise<{ deletedDocs: number; warnings: string[] }> {
  let deletedDocs = 0;
  const warnings: string[] = [];
  const chunkIdsToDelete = new Set<string>();

  try {
    const chunksSnap = await withFirestoreOpTimeout(
      getDocs(collection(db, 'media_assets', docId, 'chunks')),
      `Listing chunks for media ${docId}`
    );
    for (const chunkDoc of chunksSnap.docs) {
      chunkIdsToDelete.add(chunkDoc.id);
    }
  } catch (err) {
    const classified = classifyFirebaseError(err, 'list', `media_assets/${docId}/chunks`);
    warnings.push(classified.message);
  }

  const declaredCount = Number(metadata?.chunkCount || 0);
  if (Number.isFinite(declaredCount) && declaredCount > 0 && declaredCount <= 500) {
    for (let i = 0; i < declaredCount; i++) {
      chunkIdsToDelete.add(i.toString());
    }
  }

  const chunkDeleteResults = await Promise.allSettled(
    Array.from(chunkIdsToDelete).map(async (chunkId) => {
      await withFirestoreOpTimeout(
        deleteDoc(doc(db, 'media_assets', docId, 'chunks', chunkId)),
        `Deleting chunk ${chunkId} of media ${docId}`
      );
      return chunkId;
    })
  );

  for (const res of chunkDeleteResults) {
    if (res.status === 'fulfilled') {
      deletedDocs += 1;
    } else {
      const classified = classifyFirebaseError(res.reason, 'delete', `media_assets/${docId}/chunks`);
      warnings.push(classified.message);
    }
  }

  try {
    await withFirestoreOpTimeout(
      deleteDoc(doc(db, 'media_assets', docId)),
      `Deleting media metadata ${docId}`
    );
    deletedDocs += 1;
  } catch (err) {
    const classified = classifyFirebaseError(err, 'delete', `media_assets/${docId}`);
    warnings.push(classified.message);
  }

  mediaLookupMissCache.delete(docId);
  if (metadata?.storedFileName) mediaLookupMissCache.delete(metadata.storedFileName);
  if (metadata?.fileName) mediaLookupMissCache.delete(metadata.fileName);

  return { deletedDocs, warnings };
}

/**
 * Generates responsive variant doc IDs (`__w640_webp`, `__w1024_webp`) for an
 * optimized WebP image asset ID.
 */
function getResponsiveVariantDocIds(docId: string): string[] {
  const base = docId.replace(/(?:__w(?:480|640|1024|1280|1600))?(?:_webp|\.webp)$/i, '');
  if (!base || base === docId) return [];
  const candidates = [`${base}__w640_webp`, `${base}__w1024_webp`];
  return candidates.filter((c) => c !== docId);
}

/**
 * Permanently deletes a media asset from Firestore `media_assets/{docId}` along
 * with all documents in its `chunks` subcollection and any generated responsive
 * width variants (`__w640_webp`, `__w1024_webp`).
 */
export async function deleteMediaFromFirestore(
  mediaIdOrFileName: string,
  options?: { includeResponsiveVariants?: boolean }
): Promise<MediaDeleteResult> {
  const result: MediaDeleteResult = { deletedDocs: 0, deletedIds: [], warnings: [] };
  if (!mediaIdOrFileName || typeof mediaIdOrFileName !== 'string') return result;

  if (isFirestoreQuotaActive()) {
    result.warnings.push(`Firebase daily quota limit active; could not delete media "${mediaIdOrFileName}" from Firestore.`);
    return result;
  }

  try {
    const db = getFirestoreDb();
    let docId = mediaIdOrFileName;
    let metadata: StoredMediaMetadata | null = null;

    // Strategy 1: Direct lookup
    const snap1 = await withFirestoreOpTimeout(getDoc(doc(db, 'media_assets', docId)), `Looking up media ${docId}`);
    if (snap1.exists()) {
      metadata = snap1.data() as StoredMediaMetadata;
      docId = snap1.id;
    }

    // Strategy 2: Cleaned ID (dots/special chars -> _)
    if (!metadata) {
      const cleanId = mediaIdOrFileName.replace(/[^a-zA-Z0-9_-]/g, '_');
      if (cleanId !== docId) {
        const snap2 = await withFirestoreOpTimeout(getDoc(doc(db, 'media_assets', cleanId)), `Looking up media ${cleanId}`);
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
        const snap3 = await withFirestoreOpTimeout(getDoc(doc(db, 'media_assets', strippedId)), `Looking up media ${strippedId}`);
        if (snap3.exists()) {
          metadata = snap3.data() as StoredMediaMetadata;
          docId = snap3.id;
        }
      }
    }

    // Strategy 4: Bounded query by storedFileName
    if (!metadata) {
      const q = query(collection(db, 'media_assets'), where('storedFileName', '==', mediaIdOrFileName), limit(1));
      const snapQ = await withFirestoreOpTimeout(getDocs(q), `Querying media storedFileName ${mediaIdOrFileName}`);
      if (!snapQ.empty) {
        metadata = snapQ.docs[0].data() as StoredMediaMetadata;
        docId = snapQ.docs[0].id;
      }
    }

    // Strategy 5: Bounded query by original fileName
    if (!metadata) {
      const q2 = query(collection(db, 'media_assets'), where('fileName', '==', mediaIdOrFileName), limit(1));
      const snapQ2 = await withFirestoreOpTimeout(getDocs(q2), `Querying media fileName ${mediaIdOrFileName}`);
      if (!snapQ2.empty) {
        metadata = snapQ2.docs[0].data() as StoredMediaMetadata;
        docId = snapQ2.docs[0].id;
      }
    }

    const handledDocIds = new Set<string>();
    if (metadata) {
      handledDocIds.add(docId);
      const primaryDel = await deleteResolvedMediaDocAndChunks(db, docId, metadata);
      result.deletedDocs += primaryDel.deletedDocs;
      result.warnings.push(...primaryDel.warnings);
      result.deletedIds.push(docId);
      mediaLookupMissCache.delete(mediaIdOrFileName);
    }

    if (options?.includeResponsiveVariants !== false) {
      const seedId = metadata ? docId : mediaIdOrFileName.replace(/[^a-zA-Z0-9_-]/g, '_');
      const variantIds = getResponsiveVariantDocIds(seedId);
      for (const variantId of variantIds) {
        if (handledDocIds.has(variantId)) continue;
        try {
          const vSnap = await withFirestoreOpTimeout(
            getDoc(doc(db, 'media_assets', variantId)),
            `Checking responsive variant ${variantId}`
          );
          if (vSnap.exists()) {
            handledDocIds.add(variantId);
            const vMeta = vSnap.data() as StoredMediaMetadata;
            const vDel = await deleteResolvedMediaDocAndChunks(db, variantId, vMeta);
            result.deletedDocs += vDel.deletedDocs;
            result.warnings.push(...vDel.warnings);
            result.deletedIds.push(variantId);
          }
        } catch (vErr) {
          markFirestoreQuotaExceeded(vErr, `deleteMediaVariant(${variantId})`);
          const classified = classifyFirebaseError(vErr, 'delete', `media_assets/${variantId}`);
          result.warnings.push(classified.message);
        }
      }
    }
  } catch (err) {
    markFirestoreQuotaExceeded(err, `deleteMedia(${mediaIdOrFileName})`);
    const classified = classifyFirebaseError(err, 'delete', `media_assets/${mediaIdOrFileName}`);
    result.warnings.push(classified.message);
  }

  return result;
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
