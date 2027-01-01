import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  setLogLevel,
  type Firestore,
} from 'firebase/firestore';

interface FirebaseRuntimeConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

interface AdminSessionRecord {
  tokenHash: string;
  email: string;
  username: string;
  role: string;
  displayName: string;
  createdAt: number;
  expiresAt: number;
}

interface ApiRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, unknown>;
}

const SESSION_COOKIE_NAME = 'roshis_admin_session';
const FIRESTORE_OP_TIMEOUT_MS = 10000;
const FIRESTORE_MAX_DOC_BYTES = 980 * 1024;
const FIRESTORE_QUOTA_COOLDOWN_MS = 15 * 60 * 1000;
const MAX_BODY_BYTES = 6 * 1024 * 1024;

let fbApp: FirebaseApp | null = null;
let fbDb: Firestore | null = null;
let quotaCooldownUntil = 0;

function loadFirebaseRuntimeConfig(): FirebaseRuntimeConfig {
  let fileConfig: Partial<FirebaseRuntimeConfig> = {};
  const candidatePaths: string[] = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '..', 'firebase-applet-config.json'),
  ];
  try {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    candidatePaths.push(
      path.resolve(currentDir, '..', 'firebase-applet-config.json'),
      path.resolve(currentDir, '..', '..', 'firebase-applet-config.json')
    );
  } catch {
    // Ignore import.meta.url errors
  }
  for (const cfgPath of candidatePaths) {
    try {
      if (fs.existsSync(cfgPath)) {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as Partial<FirebaseRuntimeConfig>;
        if (parsed && parsed.projectId && parsed.apiKey) {
          fileConfig = parsed;
          break;
        }
      }
    } catch {
      // Try next path
    }
  }
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || fileConfig.projectId || '';
  const apiKey = process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || fileConfig.apiKey || '';
  const appId = process.env.FIREBASE_APP_ID || process.env.VITE_FIREBASE_APP_ID || fileConfig.appId || '';
  const authDomain = process.env.FIREBASE_AUTH_DOMAIN || process.env.VITE_FIREBASE_AUTH_DOMAIN || fileConfig.authDomain || '';
  const firestoreDatabaseId =
    process.env.FIREBASE_FIRESTORE_DATABASE_ID ||
    process.env.FIREBASE_DATABASE_ID ||
    process.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID ||
    fileConfig.firestoreDatabaseId ||
    '';

  if (!projectId || !apiKey || !appId) {
    throw new Error('Firebase configuration is missing (firebase-applet-config.json or FIREBASE_* environment variables).');
  }
  return {
    projectId,
    apiKey,
    appId,
    authDomain,
    firestoreDatabaseId: firestoreDatabaseId || undefined,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || fileConfig.storageBucket,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || fileConfig.messagingSenderId,
  };
}

function getDb(): Firestore {
  if (fbDb) return fbDb;
  const config = loadFirebaseRuntimeConfig();
  if (!fbApp) {
    const existing = getApps();
    fbApp = existing.length > 0 ? existing[0] : initializeApp(config);
  }
  if (typeof window === 'undefined') {
    setLogLevel('error');
  }
  fbDb = config.firestoreDatabaseId
    ? getFirestore(fbApp, config.firestoreDatabaseId)
    : getFirestore(fbApp);
  return fbDb;
}

function isQuotaError(err: unknown): boolean {
  const anyErr = err as { code?: string; message?: string } | null;
  const code = String(anyErr?.code || '').toLowerCase();
  const msg = String(anyErr?.message || err || '').toLowerCase();
  return (
    code === 'resource-exhausted' ||
    msg.includes('quota limit exceeded') ||
    msg.includes('quota exceeded') ||
    msg.includes('free daily read units') ||
    msg.includes('free daily write units')
  );
}

function markQuotaIfExceeded(err: unknown): boolean {
  if (!isQuotaError(err)) return false;
  quotaCooldownUntil = Date.now() + FIRESTORE_QUOTA_COOLDOWN_MS;
  return true;
}

async function withTimeout<T>(promise: Promise<T>, label: string, ms = FIRESTORE_OP_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out. Please try again.`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function sendJson(res: ServerResponse, status: number, payload: Record<string, unknown>): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.end(JSON.stringify(payload));
}

function getHeaderValue(req: ApiRequest, name: string): string {
  const raw = req.headers[name.toLowerCase()];
  if (Array.isArray(raw)) return raw.join(', ');
  return typeof raw === 'string' ? raw : '';
}

function normalizeHost(raw: string): string {
  return raw.trim().toLowerCase().replace(/^\[|\]$/g, '');
}

function extractCookieValues(cookieHeader: string, targetName: string): string[] {
  if (!cookieHeader) return [];
  const values: string[] = [];
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key !== targetName) continue;
    const rawValue = part.slice(eqIdx + 1).trim();
    if (!rawValue) continue;
    try {
      values.push(decodeURIComponent(rawValue));
    } catch {
      values.push(rawValue);
    }
  }
  return values;
}

function extractSessionTokens(req: ApiRequest): string[] {
  const tokens: string[] = [];
  const seen = new Set<string>();
  const push = (val: string) => {
    const clean = val.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      tokens.push(clean);
    }
  };
  const authHeader = getHeaderValue(req, 'authorization');
  if (authHeader.startsWith('Bearer ')) push(authHeader.slice(7));
  const customHeader = getHeaderValue(req, 'x-admin-token');
  if (customHeader) push(customHeader);
  for (const v of extractCookieValues(getHeaderValue(req, 'cookie'), SESSION_COOKIE_NAME)) {
    push(v);
  }
  return tokens;
}

function collectAllowedHosts(req: ApiRequest): string[] {
  const hosts = new Set<string>();
  const addHost = (candidate: string | undefined) => {
    if (!candidate) return;
    const trimmed = candidate.trim();
    if (!trimmed) return;
    try {
      if (trimmed.includes('://')) {
        hosts.add(normalizeHost(new URL(trimmed).host));
        return;
      }
    } catch {
      // Fallback
    }
    hosts.add(normalizeHost(trimmed));
  };
  const forwardedHost = getHeaderValue(req, 'x-forwarded-host');
  if (forwardedHost) {
    for (const part of forwardedHost.split(',')) addHost(part);
  }
  addHost(getHeaderValue(req, 'host'));
  addHost(process.env.APP_URL);
  addHost(process.env.VERCEL_URL);
  addHost(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  return Array.from(hosts).filter(Boolean);
}

function isSameOriginAllowed(req: ApiRequest): boolean {
  const origin = getHeaderValue(req, 'origin').trim();
  if (!origin) return true;
  const secFetchSite = getHeaderValue(req, 'sec-fetch-site').trim().toLowerCase();
  if (secFetchSite === 'same-origin' || secFetchSite === 'same-site') return true;
  try {
    const originHost = normalizeHost(new URL(origin).host);
    const allowedHosts = collectAllowedHosts(req);
    if (allowedHosts.includes(originHost)) return true;
    for (const allowed of allowedHosts) {
      const oMatch = originHost.match(/^ais-(?:dev|pre)-(.+\.run\.app)$/);
      const aMatch = allowed.match(/^ais-(?:dev|pre)-(.+\.run\.app)$/);
      if (oMatch && aMatch && oMatch[1] === aMatch[1]) return true;
    }
    if (getHeaderValue(req, 'x-requested-with').trim().toLowerCase() === 'xmlhttprequest' && secFetchSite !== 'cross-site') {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

async function verifyAdminSession(req: ApiRequest): Promise<AdminSessionRecord | null> {
  if (Date.now() < quotaCooldownUntil) return null;
  const tokens = extractSessionTokens(req);
  if (tokens.length === 0) return null;

  const hasBearer =
    getHeaderValue(req, 'authorization').startsWith('Bearer ') ||
    Boolean(getHeaderValue(req, 'x-admin-token').trim());
  const method = (req.method || 'GET').toUpperCase();
  if (!hasBearer && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !isSameOriginAllowed(req)) {
    return null;
  }

  const db = getDb();
  let session: AdminSessionRecord | null = null;
  for (const token of tokens) {
    if (token.length < 32) continue;
    const tokenHash = sha256Hex(token);
    try {
      const snap = await withTimeout(getDoc(doc(db, 'admin_sessions', tokenHash)), 'Admin session lookup', 8000);
      if (snap.exists()) {
        const rec = snap.data() as AdminSessionRecord;
        if (rec && Date.now() <= rec.expiresAt) {
          session = rec;
          break;
        }
      }
    } catch (err) {
      markQuotaIfExceeded(err);
      return null;
    }
  }
  if (!session) return null;

  try {
    const authSnap = await withTimeout(getDoc(doc(db, 'system', 'admin_auth')), 'Admin auth check', 8000);
    if (authSnap.exists()) {
      const authData = authSnap.data() as { passwordUpdatedAt?: string };
      if (authData?.passwordUpdatedAt) {
        const updatedMs = Date.parse(authData.passwordUpdatedAt);
        if (!Number.isNaN(updatedMs) && session.createdAt < updatedMs) {
          return null;
        }
      }
    }
  } catch (err) {
    markQuotaIfExceeded(err);
    // Keep verified session valid on transient read error? Fail closed only if quota not hit?
    // Better fail closed only on password check error? Actually admin_sessions exists, so keep verified.
  }
  return session;
}

function deepCleanFirestoreData<T>(val: T): T {
  if (val === undefined) return null as unknown as T;
  if (val === null || typeof val !== 'object' || val instanceof Date) return val;
  if (Array.isArray(val)) {
    return val.filter((item) => item !== undefined).map((item) => deepCleanFirestoreData(item)) as unknown as T;
  }
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (v !== undefined) result[k] = deepCleanFirestoreData(v);
  }
  return result as T;
}

function hasOversizedDataUrl(product: unknown): boolean {
  if (!product || typeof product !== 'object') return false;
  const p = product as { images?: unknown; videos?: unknown };
  const lists = [p.images, p.videos];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (typeof item === 'string' && item.startsWith('data:') && item.length > 50_000) {
        return true;
      }
    }
  }
  return false;
}

const HAIR_CARE_PACKAGING_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bpump\s*dispenser\b|\bdispenser\s*pump\b|\bpump\b/i, label: 'Pump Dispenser' },
  { pattern: /\bglass\s*dropper\b|\bdropper\b/i, label: 'Dropper' },
  { pattern: /\btreatment\s*spray\b|\bspray\s*bottle\b|\bspray\b/i, label: 'Spray' },
  { pattern: /\bglass\s*jar\b|\bluxury\s*glass\s*jar\b|\bjar\b/i, label: 'Jar' },
  { pattern: /\btube\b/i, label: 'Tube' },
  { pattern: /\bbottle\b/i, label: 'Bottle' },
];

function isHairCareCat(cat: unknown): boolean {
  const clean = String(cat || '').trim().toLowerCase();
  return clean === 'herbal-oil' || clean === 'hair-care' || clean === 'hair care';
}

function extractPackagingLabel(text: string): string | undefined {
  for (const entry of HAIR_CARE_PACKAGING_PATTERNS) {
    if (entry.pattern.test(text)) return entry.label;
  }
  return undefined;
}

function parseSizeMeasurement(raw: unknown): { value: number; unit: 'ML' | 'G' | 'KG'; formatted: string; sortKey: number } | null {
  const s = String(raw || '').trim();
  if (!s) return null;
  const match = s.match(/(\d+(?:\.\d+)?)\s*(ml|g|gm|gms|gram|grams|kg|kgs|kilogram|kilograms)\b/i);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) return null;
  const u = match[2].toLowerCase();
  let unit: 'ML' | 'G' | 'KG' = 'ML';
  let sortKey = value;
  if (u === 'kg' || u === 'kgs' || u.startsWith('kilogram')) {
    unit = 'KG';
    sortKey = 200000 + value * 1000;
  } else if (u === 'g' || u === 'gm' || u === 'gms' || u.startsWith('gram')) {
    unit = 'G';
    sortKey = 100000 + value;
  }
  const valueStr = Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
  return { value, unit, formatted: `${valueStr} ${unit}`, sortKey };
}

function sanitizeHairCareVariations(product: Record<string, unknown>): Record<string, unknown> {
  if (!product || !isHairCareCat(product.category)) return product;

  let detectedPackaging = typeof product.packagingType === 'string' ? product.packagingType.trim() : '';
  if (detectedPackaging && !extractPackagingLabel(detectedPackaging)) {
    detectedPackaging = detectedPackaging.slice(0, 60);
  } else if (detectedPackaging) {
    detectedPackaging = extractPackagingLabel(detectedPackaging) || detectedPackaging;
  }

  const basePrice = Number(product.price) || 0;
  const baseSale =
    product.salePrice !== undefined && product.salePrice !== null && Number(product.salePrice) > 0
      ? Number(product.salePrice)
      : undefined;
  const baseStock = Math.max(0, Math.floor(Number(product.stock) || 0));
  const baseSku = typeof product.sku === 'string' && product.sku.trim() ? product.sku.trim() : undefined;

  const map = new Map<string, Record<string, unknown>>();
  const upsertVariant = (rawSize: unknown, rawObj?: Record<string, unknown>) => {
    const rawStr = String(rawSize || '').trim();
    if (!rawStr) return;
    const pkg = extractPackagingLabel(rawStr);
    if (!detectedPackaging && pkg) detectedPackaging = pkg;

    const parsed = parseSizeMeasurement(rawStr);
    if (!parsed) {
      if (/\bspray\b|\bbottle\b|\bdropper\b|\bpump\b|\bjar\b|\bstandard\b/i.test(rawStr)) return;
      return;
    }
    const key = parsed.formatted.toLowerCase();
    const prev = map.get(key);
    const vPrice = rawObj && Number.isFinite(Number(rawObj.price)) && Number(rawObj.price) > 0 ? Number(rawObj.price) : (prev?.price as number) ?? basePrice;
    const rawSale = rawObj?.salePrice;
    const vSale =
      rawSale !== undefined && rawSale !== null && rawSale !== '' && Number.isFinite(Number(rawSale)) && Number(rawSale) > 0 && Number(rawSale) < vPrice
        ? Number(rawSale)
        : prev?.salePrice !== undefined
          ? (prev.salePrice as number)
          : baseSale && baseSale < vPrice
            ? baseSale
            : undefined;
    const vStock =
      rawObj && rawObj.stock !== undefined && rawObj.stock !== '' && Number.isFinite(Number(rawObj.stock))
        ? Math.max(0, Math.floor(Number(rawObj.stock)))
        : (prev?.stock as number) ?? baseStock;
    const vSku =
      rawObj && typeof rawObj.sku === 'string' && rawObj.sku.trim()
        ? rawObj.sku.trim()
        : (prev?.sku as string | undefined) ?? baseSku;

    const entry: Record<string, unknown> = { size: parsed.formatted, price: vPrice, stock: vStock };
    if (vSale !== undefined) entry.salePrice = vSale;
    if (vSku) entry.sku = vSku;
    map.set(key, entry);
  };

  if (Array.isArray(product.sizeVariants)) {
    for (const v of product.sizeVariants) {
      if (v && typeof v === 'object') {
        const vo = v as Record<string, unknown>;
        upsertVariant(vo.size, vo);
      }
    }
  }
  if (Array.isArray(product.sizes)) {
    for (const s of product.sizes) {
      upsertVariant(s);
    }
  }

  if (!detectedPackaging && typeof product.name === 'string') {
    const fromName = extractPackagingLabel(product.name);
    if (fromName) detectedPackaging = fromName;
  }

  const sizeVariants = Array.from(map.values()).sort((a, b) => {
    const sa = parseSizeMeasurement(a.size)?.sortKey ?? 999999;
    const sb = parseSizeMeasurement(b.size)?.sortKey ?? 999999;
    return sa - sb;
  });

  const next: Record<string, unknown> = {
    ...product,
    sizes: sizeVariants.map((v) => String(v.size)),
    sizeVariants,
  };
  if (detectedPackaging) {
    next.packagingType = detectedPackaging;
  } else {
    delete next.packagingType;
  }
  return next;
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  return await new Promise<Record<string, unknown>>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('Request payload is too large. Please upload images/videos first instead of embedding large raw files.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });
    req.on('error', reject);
  });
}

async function readCatalogFromFirestore(): Promise<
  { ok: true; products: Record<string, unknown>[] } | { ok: false; status: number; quotaExceeded?: boolean; error: string }
> {
  if (Date.now() < quotaCooldownUntil) {
    return {
      ok: false,
      status: 429,
      quotaExceeded: true,
      error: 'Database daily free-tier quota limit reached. Please retry after quota resets (midnight Pacific).',
    };
  }
  try {
    const db = getDb();
    const snap = await withTimeout(getDoc(doc(db, 'store_state', 'products_catalog')), 'Reading products from database');
    if (!snap.exists()) {
      return { ok: true, products: [] };
    }
    const data = snap.data() as { products?: unknown };
    return { ok: true, products: Array.isArray(data?.products) ? (data.products as Record<string, unknown>[]) : [] };
  } catch (err: unknown) {
    const quota = markQuotaIfExceeded(err);
    const msg = err instanceof Error ? err.message : 'Unable to read products from database.';
    return {
      ok: false,
      status: quota ? 429 : 503,
      quotaExceeded: quota,
      error: quota ? 'Database daily free-tier quota limit reached. Please retry after quota resets (midnight Pacific).' : msg,
    };
  }
}

async function writeCatalogToFirestore(
  products: Record<string, unknown>[]
): Promise<{ ok: true } | { ok: false; status: number; quotaExceeded?: boolean; error: string }> {
  if (Date.now() < quotaCooldownUntil) {
    return {
      ok: false,
      status: 429,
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
    const sizeBytes = Buffer.byteLength(JSON.stringify(payload), 'utf-8');
    if (sizeBytes > FIRESTORE_MAX_DOC_BYTES) {
      return {
        ok: false,
        status: 413,
        error: `Catalog size (${Math.round(sizeBytes / 1024)} KB) exceeds the database 1 MB document limit. Please upload images/videos via cloud storage instead of embedding raw base64 data.`,
      };
    }
    const db = getDb();
    await withTimeout(setDoc(doc(db, 'store_state', 'products_catalog'), payload), 'Saving products to database');
    return { ok: true };
  } catch (err: unknown) {
    const quota = markQuotaIfExceeded(err);
    const msg = err instanceof Error ? err.message : 'Failed to save products to database.';
    return {
      ok: false,
      status: quota ? 429 : 503,
      quotaExceeded: quota,
      error: quota ? 'Database daily free-tier quota limit reached. Please retry after quota resets (midnight Pacific).' : msg,
    };
  }
}

export default async function handler(req: ApiRequest, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'GET') {
    const readRes = await readCatalogFromFirestore();
    if (!readRes.ok) {
      sendJson(res, readRes.status, {
        success: false,
        quotaExceeded: Boolean(readRes.quotaExceeded),
        error: readRes.error,
      });
      return;
    }
    sendJson(res, 200, {
      success: true,
      products: readRes.products,
      count: readRes.products.length,
      source: 'firestore',
    });
    return;
  }

  if (method === 'POST') {
    const session = await verifyAdminSession(req);
    if (!session) {
      sendJson(res, 401, {
        success: false,
        error: 'Admin sign-in is required to save products. Please log in again.',
      });
      return;
    }

    let body: Record<string, unknown>;
    try {
      body = await readJsonBody(req);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid request payload.';
      sendJson(res, msg.includes('too large') ? 413 : 400, { success: false, error: msg });
      return;
    }

    const { products, product } = body;
    let nextCatalog: Record<string, unknown>[];
    let targetProductId: string | undefined;

    if (Array.isArray(products)) {
      if (products.some((p) => hasOversizedDataUrl(p))) {
        sendJson(res, 413, {
          success: false,
          error: 'One or more products contain large embedded base64 images/videos. Please upload media files instead of embedding raw data.',
        });
        return;
      }
      nextCatalog = (products as Record<string, unknown>[]).map((p) => sanitizeHairCareVariations(p));
    } else if (product && typeof product === 'object') {
      if (hasOversizedDataUrl(product)) {
        sendJson(res, 413, {
          success: false,
          error: 'This product contains a large embedded base64 image or video. Please upload the media file first so it saves reliably across devices.',
        });
        return;
      }
      const currentRead = await readCatalogFromFirestore();
      if (!currentRead.ok) {
        sendJson(res, currentRead.status, {
          success: false,
          quotaExceeded: Boolean(currentRead.quotaExceeded),
          error: currentRead.error,
        });
        return;
      }
      const prodObj = sanitizeHairCareVariations({ ...(product as Record<string, unknown>) });
      if (!prodObj.id || typeof prodObj.id !== 'string' || !prodObj.id.trim()) {
        prodObj.id = `prod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      }
      targetProductId = prodObj.id as string;
      const existingIdx = currentRead.products.findIndex((p) => p.id === targetProductId);
      if (existingIdx >= 0) {
        nextCatalog = [...currentRead.products];
        nextCatalog[existingIdx] = sanitizeHairCareVariations({ ...currentRead.products[existingIdx], ...prodObj });
      } else {
        nextCatalog = [prodObj, ...currentRead.products];
      }
    } else {
      sendJson(res, 400, {
        success: false,
        error: 'Valid "products" array or "product" object is required.',
      });
      return;
    }

    const writeRes = await writeCatalogToFirestore(nextCatalog);
    if (!writeRes.ok) {
      sendJson(res, writeRes.status, {
        success: false,
        quotaExceeded: Boolean(writeRes.quotaExceeded),
        error: writeRes.error,
      });
      return;
    }

    sendJson(res, 200, {
      success: true,
      count: nextCatalog.length,
      products: nextCatalog,
      savedProduct: targetProductId
        ? nextCatalog.find((p) => p.id === targetProductId) || nextCatalog[0]
        : undefined,
      savedAt: new Date().toISOString(),
    });
    return;
  }

  sendJson(res, 405, { success: false, error: `Method ${method} not allowed.` });
}
