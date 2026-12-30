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
const MAX_BODY_BYTES = 6 * 1024 * 1024;
const PUBLIC_CUSTOMER_STATE_KEYS = new Set(['orders', 'reviews', 'subscribers', 'customizedOrders']);

let fbApp: FirebaseApp | null = null;
let fbDb: Firestore | null = null;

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

function classifyError(err: unknown, op: string, targetPath: string) {
  const anyErr = err as { code?: string; message?: string } | null;
  const code = String(anyErr?.code || '').toLowerCase();
  const raw = anyErr?.message ? String(anyErr.message) : String(err || 'Unknown Firebase error');
  const lower = `${code} ${raw}`.toLowerCase();
  const billingIssue =
    lower.includes('billing') || lower.includes('blaze') || lower.includes('payment required') || lower.includes('account disabled');
  const quotaExceeded =
    code === 'resource-exhausted' || lower.includes('quota exceeded') || lower.includes('quota limit exceeded') || lower.includes('free daily');
  const permissionDenied =
    code === 'permission-denied' || code === 'unauthenticated' || lower.includes('missing or insufficient permissions');

  let status = 503;
  let message = `Firebase ${op} failed on "${targetPath}": ${raw}`;
  if (billingIssue) {
    status = 402;
    message = `Firebase billing issue blocked this save (${code || 'billing'}): ${raw}. Please check your Firebase project billing / Blaze plan.`;
  } else if (quotaExceeded) {
    status = 429;
    message = `Firebase daily quota limit reached (${code || 'resource-exhausted'}). Changes were NOT saved.`;
  } else if (permissionDenied) {
    status = 403;
    message = `Firebase permission denied (${code || 'permission-denied'}) while accessing "${targetPath}".`;
  }
  console.error('[Firebase Error][store-state]', JSON.stringify({ code, op, path: targetPath, error: raw, billingIssue, quotaExceeded }));
  return { status, code: code || 'unknown', quotaExceeded, billingIssue, message };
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
    if (part.slice(0, eqIdx).trim() !== targetName) continue;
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
  for (const v of extractCookieValues(getHeaderValue(req, 'cookie'), SESSION_COOKIE_NAME)) push(v);
  return tokens;
}

function isSameOriginAllowed(req: ApiRequest): boolean {
  const origin = getHeaderValue(req, 'origin').trim();
  if (!origin) return true;
  const secFetchSite = getHeaderValue(req, 'sec-fetch-site').trim().toLowerCase();
  if (secFetchSite === 'same-origin' || secFetchSite === 'same-site') return true;
  try {
    const originHost = normalizeHost(new URL(origin).host);
    const hosts = [
      getHeaderValue(req, 'x-forwarded-host'),
      getHeaderValue(req, 'host'),
      process.env.APP_URL,
      process.env.VERCEL_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
    ]
      .filter(Boolean)
      .flatMap((h) => String(h).split(','))
      .map((h) => {
        const t = h.trim();
        try {
          return t.includes('://') ? normalizeHost(new URL(t).host) : normalizeHost(t);
        } catch {
          return normalizeHost(t);
        }
      });
    if (hosts.includes(originHost)) return true;
    for (const allowed of hosts) {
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

async function verifyAdminSession(req: ApiRequest): Promise<AdminSessionRecord | null> {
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
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    try {
      const snap = await withTimeout(getDoc(doc(db, 'admin_sessions', tokenHash)), 'Admin session lookup', 8000);
      if (snap.exists()) {
        const rec = snap.data() as AdminSessionRecord;
        if (rec && Date.now() <= rec.expiresAt) {
          session = rec;
          break;
        }
      }
    } catch {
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
        if (!Number.isNaN(updatedMs) && session.createdAt < updatedMs) return null;
      }
    }
  } catch {
    // Keep verified session valid on transient read error
  }
  return session;
}

function normalizePaymentAndShippingSettings(settings: unknown): Record<string, unknown> {
  const base = settings && typeof settings === 'object' ? { ...(settings as Record<string, unknown>) } : {};
  base.allowCashOnDelivery = true;
  base.allowBankTransfer = false;
  base.allowOnlineCard = false;
  return base;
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
        reject(new Error('Request payload is too large. Please upload images/videos first instead of embedding raw files.'));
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

export default async function handler(req: ApiRequest, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'GET') {
    try {
      const db = getDb();
      const snap = await withTimeout(getDoc(doc(db, 'store_state', 'main')), 'Reading store state');
      const data = snap.exists() ? (snap.data() as Record<string, unknown>) : {};
      const state = {
        ...data,
        storeSettings: normalizePaymentAndShippingSettings(data.storeSettings),
      };
      sendJson(res, 200, { success: true, state, source: 'firestore' });
    } catch (err) {
      const c = classifyError(err, 'get', 'store_state/main');
      sendJson(res, c.status, {
        success: false,
        code: c.code,
        quotaExceeded: c.quotaExceeded,
        billingIssue: c.billingIssue,
        error: c.message,
      });
    }
    return;
  }

  if (method === 'POST') {
    let updates: Record<string, unknown>;
    try {
      updates = await readJsonBody(req);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid request payload.';
      sendJson(res, msg.includes('too large') ? 413 : 400, { success: false, error: msg });
      return;
    }

    const updateKeys = Object.keys(updates || {});
    if (updateKeys.length === 0) {
      sendJson(res, 400, { success: false, error: 'No state updates provided.' });
      return;
    }

    const requiresAdmin = updateKeys.some((key) => !PUBLIC_CUSTOMER_STATE_KEYS.has(key));
    const session = await verifyAdminSession(req);
    if (requiresAdmin && !session) {
      sendJson(res, 401, {
        success: false,
        error: 'Admin sign-in is required to save changes. Please log in to the Admin Panel and try again.',
      });
      return;
    }

    // Fail closed on read errors for public order validation
    let existingState: Record<string, unknown> = {};
    try {
      const db = getDb();
      const snap = await withTimeout(getDoc(doc(db, 'store_state', 'main')), 'Reading store state');
      existingState = snap.exists() ? (snap.data() as Record<string, unknown>) : {};
    } catch (err) {
      const c = classifyError(err, 'get', 'store_state/main');
      sendJson(res, c.status, {
        success: false,
        code: c.code,
        quotaExceeded: c.quotaExceeded,
        billingIssue: c.billingIssue,
        error: c.message,
      });
      return;
    }

    const sanitizedUpdates: Record<string, unknown> = { ...updates };
    if (sanitizedUpdates.storeSettings && typeof sanitizedUpdates.storeSettings === 'object') {
      const prevSettings =
        existingState.storeSettings && typeof existingState.storeSettings === 'object'
          ? (existingState.storeSettings as Record<string, unknown>)
          : {};
      sanitizedUpdates.storeSettings = normalizePaymentAndShippingSettings({
        ...prevSettings,
        ...(sanitizedUpdates.storeSettings as Record<string, unknown>),
      });
    }

    if (!session && Array.isArray(updates.orders)) {
      const existingOrders = Array.isArray(existingState.orders) ? (existingState.orders as Record<string, unknown>[]) : [];
      const existingIds = new Set(existingOrders.map((o) => o?.id));
      const added: Record<string, unknown>[] = [];
      for (const order of updates.orders as Record<string, unknown>[]) {
        if (!order || typeof order !== 'object' || !order.id || existingIds.has(order.id)) continue;
        const pm = String(order.paymentMethod || '').toLowerCase();
        if (pm !== 'cod' && pm !== 'cash on delivery' && pm !== 'cash_on_delivery') {
          sendJson(res, 400, {
            success: false,
            error: 'Only Cash on Delivery (COD) is currently active. Direct Bank Transfer and Credit/Debit Card payments are disabled.',
          });
          return;
        }
        added.push({ ...order, paymentMethod: 'cod', paymentStatus: 'pending' });
      }
      sanitizedUpdates.orders = [...added, ...existingOrders];
    }

    const cleaned = deepCleanFirestoreData({
      ...sanitizedUpdates,
      updatedAt: new Date().toISOString(),
    });
    const sizeBytes = Buffer.byteLength(JSON.stringify(cleaned), 'utf-8');
    if (sizeBytes > FIRESTORE_MAX_DOC_BYTES) {
      sendJson(res, 413, {
        success: false,
        code: 'document-too-large',
        error: `Store state update (${Math.round(sizeBytes / 1024)} KB) exceeds the Firebase 1 MB document limit. Please upload media files instead of embedding raw base64 data.`,
      });
      return;
    }

    try {
      const db = getDb();
      await withTimeout(setDoc(doc(db, 'store_state', 'main'), cleaned, { merge: true }), 'Saving store state');
      const mergedState = {
        ...existingState,
        ...cleaned,
      };
      sendJson(res, 200, {
        success: true,
        state: mergedState,
        savedKeys: updateKeys,
        savedAt: cleaned.updatedAt,
      });
    } catch (err) {
      const c = classifyError(err, 'write', 'store_state/main');
      sendJson(res, c.status, {
        success: false,
        code: c.code,
        quotaExceeded: c.quotaExceeded,
        billingIssue: c.billingIssue,
        error: c.message,
      });
    }
    return;
  }

  sendJson(res, 405, { success: false, error: `Method ${method} not allowed.` });
}
