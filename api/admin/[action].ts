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
  deleteDoc,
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

const FIRESTORE_QUOTA_COOLDOWN_MS = 15 * 60 * 1000;
const FIRESTORE_OP_TIMEOUT_MS = 8000;

let authFirebaseApp: FirebaseApp | null = null;
let authFirestoreDb: Firestore | null = null;
let authQuotaCooldownUntil = 0;
let lastAuthQuotaWarningAt = 0;

function isReadOnlyServerless(): boolean {
  return (
    process.env.VERCEL === '1' ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
    Boolean(process.env.NETLIFY)
  );
}

function loadFirebaseRuntimeConfig(): FirebaseRuntimeConfig {
  let fileConfig: Partial<FirebaseRuntimeConfig> = {};
  const candidatePaths: string[] = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '..', 'firebase-applet-config.json'),
  ];
  try {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    candidatePaths.push(
      path.resolve(currentDir, '..', '..', 'firebase-applet-config.json'),
      path.resolve(currentDir, '..', 'firebase-applet-config.json')
    );
  } catch {
    // Ignore import.meta.url resolution issues in unusual runtimes
  }

  for (const cfgPath of candidatePaths) {
    try {
      if (fs.existsSync(cfgPath)) {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as Partial<FirebaseRuntimeConfig>;
        if (parsed && typeof parsed === 'object' && parsed.projectId && parsed.apiKey) {
          fileConfig = parsed;
          break;
        }
      }
    } catch {
      // Try next candidate path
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

function getFirestoreDb(): Firestore {
  if (authFirestoreDb) return authFirestoreDb;
  const config = loadFirebaseRuntimeConfig();
  if (!authFirebaseApp) {
    const existing = getApps();
    authFirebaseApp = existing.length > 0 ? existing[0] : initializeApp(config);
  }
  if (typeof window === 'undefined') {
    setLogLevel('error');
  }
  authFirestoreDb = config.firestoreDatabaseId
    ? getFirestore(authFirebaseApp, config.firestoreDatabaseId)
    : getFirestore(authFirebaseApp);
  return authFirestoreDb;
}

function isFirestoreQuotaError(err: unknown): boolean {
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

function isFirestoreQuotaActive(): boolean {
  return Date.now() < authQuotaCooldownUntil;
}

function markFirestoreQuotaExceeded(err: unknown, context: string): boolean {
  if (!isFirestoreQuotaError(err)) return false;
  const now = Date.now();
  authQuotaCooldownUntil = now + FIRESTORE_QUOTA_COOLDOWN_MS;
  if (now - lastAuthQuotaWarningAt > 60_000) {
    lastAuthQuotaWarningAt = now;
    console.warn(`Firestore daily quota exceeded during ${context}; pausing auth DB requests briefly.`);
  }
  return true;
}

async function withAuthTimeout<T>(promise: Promise<T>, label: string, ms = FIRESTORE_OP_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

interface AdminAuthRecord {
  username: string;
  email: string;
  allowedEmails?: string[];
  role: string;
  displayName?: string;
  passwordHash: string;
  salt: string;
  emailVerified?: boolean;
  isSetupCompleted?: boolean;
  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  passwordUpdatedAt?: string;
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

interface AdminSessionRecord {
  tokenHash: string;
  email: string;
  username: string;
  role: string;
  displayName: string;
  createdAt: number;
  expiresAt: number;
}

interface ResetCodeRecord {
  requestedEmail: string;
  adminEmail: string;
  codeHash: string;
  expiresAt: number;
  used?: boolean;
  createdAt: string;
}

export interface AdminApiRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, unknown>;
  params?: Record<string, string | undefined>;
  ip?: string;
}

const SESSION_COOKIE_NAME = 'roshis_admin_session';
const MAX_BODY_BYTES = 64 * 1024;
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_LOCK_MS = 2 * 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;
const RESET_LOCK_MS = 5 * 60 * 1000;

// Short-lived in-memory caches (authoritative persistence is always Firestore)
const sessionCache = new Map<string, AdminSessionRecord>();
const loginAttemptTracker = new Map<string, { count: number; lockUntil: number }>();
const resetAttemptTracker = new Map<string, { count: number; lockUntil: number }>();

function getDb(): Firestore {
  return getFirestoreDb();
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function hashAdminPassword(password: string, customSalt?: string): { hash: string; salt: string } {
  const salt = customSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifyAdminPassword(password: string, storedHash: string, storedSalt: string): boolean {
  try {
    if (!storedHash || !storedSalt) return false;
    const computed = crypto.scryptSync(password, storedSalt, 64);
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (computed.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(computed, storedBuf);
  } catch {
    return false;
  }
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getLocalAdminAuthPath(): string {
  return path.resolve(process.cwd(), 'uploads', 'admin_auth.json');
}

function tryReadLocalAdminAuth(): AdminAuthRecord | null {
  try {
    const filePath = getLocalAdminAuthPath();
    if (!fs.existsSync(filePath)) return null;
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as AdminAuthRecord;
    if (parsed && parsed.passwordHash && parsed.salt && !parsed.deleted) {
      return parsed;
    }
  } catch {
    // Ignore local disk read issues (e.g. serverless environment)
  }
  return null;
}

function tryMirrorLocalAdminAuth(record: AdminAuthRecord): void {
  if (isReadOnlyServerless()) return;
  try {
    const filePath = getLocalAdminAuthPath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${filePath}.tmp_${Date.now()}`;
    fs.writeFileSync(tmpPath, JSON.stringify(record, null, 2), 'utf-8');
    fs.renameSync(tmpPath, filePath);
  } catch {
    // Ignore read-only filesystem errors cleanly
  }
}

function getLocalSessionsPath(): string {
  return path.resolve(process.cwd(), 'uploads', 'admin_sessions.json');
}

function readLocalSessionsMap(): Record<string, AdminSessionRecord> {
  if (isReadOnlyServerless()) return {};
  try {
    const filePath = getLocalSessionsPath();
    if (!fs.existsSync(filePath)) return {};
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Record<string, AdminSessionRecord>;
    if (!parsed || typeof parsed !== 'object') return {};
    const now = Date.now();
    const valid: Record<string, AdminSessionRecord> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === 'object' && typeof v.expiresAt === 'number' && v.expiresAt > now) {
        valid[k] = v;
      }
    }
    return valid;
  } catch {
    return {};
  }
}

function writeLocalSessionsMap(map: Record<string, AdminSessionRecord>): void {
  if (isReadOnlyServerless()) return;
  try {
    const filePath = getLocalSessionsPath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${filePath}.tmp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    fs.writeFileSync(tmpPath, JSON.stringify(map, null, 2), 'utf-8');
    fs.renameSync(tmpPath, filePath);
  } catch {
    // Ignore read-only filesystem errors cleanly
  }
}

function persistLocalSessionMirror(session: AdminSessionRecord): void {
  const map = readLocalSessionsMap();
  map[session.tokenHash] = session;
  writeLocalSessionsMap(map);
}

function removeLocalSessionMirror(tokenHash: string): void {
  const map = readLocalSessionsMap();
  if (tokenHash in map) {
    delete map[tokenHash];
    writeLocalSessionsMap(map);
  }
}

function clearAllLocalSessionMirrors(): void {
  writeLocalSessionsMap({});
}

type AdminAuthLookupStatus = 'found' | 'missing' | 'unavailable';

interface AdminAuthLookupResult {
  status: AdminAuthLookupStatus;
  admin: AdminAuthRecord | null;
  quotaExceeded?: boolean;
}

let cachedConfirmedAdminAuth: { data: AdminAuthRecord; expiresAt: number } | null = null;
let lastConfirmedMissingAt = 0;
const ADMIN_AUTH_CACHE_TTL_MS = 10 * 60 * 1000;
const ADMIN_AUTH_MISSING_CACHE_TTL_MS = 2 * 60 * 1000;

function getUnavailableAuthMessage(quotaExceeded?: boolean): string {
  if (quotaExceeded) {
    return 'Your existing Admin account is safely saved, but the daily free-tier database read limit has been reached. Please try logging in again after the quota resets (midnight Pacific).';
  }
  return 'Your existing Admin account is safely saved, but the authentication database is temporarily unreachable. Please try again in a moment.';
}

async function resolveAdminAuthState(forceRefresh = false): Promise<AdminAuthLookupResult> {
  const now = Date.now();
  if (!forceRefresh && cachedConfirmedAdminAuth && now < cachedConfirmedAdminAuth.expiresAt) {
    return { status: 'found', admin: cachedConfirmedAdminAuth.data };
  }

  // Only treat cached missing as authoritative briefly when Firestore is reachable
  if (!forceRefresh && !isFirestoreQuotaActive() && lastConfirmedMissingAt > 0 && now - lastConfirmedMissingAt < ADMIN_AUTH_MISSING_CACHE_TTL_MS) {
    return { status: 'missing', admin: null };
  }

  let readFailed = false;
  let quotaExceeded = isFirestoreQuotaActive();

  // Firestore is the primary authoritative store so preview and Vercel stay 100% in sync
  if (!quotaExceeded) {
    try {
      const db = getDb();
      const snap = await withAuthTimeout(getDoc(doc(db, 'system', 'admin_auth')), 'admin_auth read');
      if (snap.exists()) {
        const data = snap.data() as AdminAuthRecord;
        if (data && data.passwordHash && data.salt && !data.deleted) {
          lastConfirmedMissingAt = 0;
          cachedConfirmedAdminAuth = { data, expiresAt: Date.now() + ADMIN_AUTH_CACHE_TTL_MS };
          tryMirrorLocalAdminAuth(data);
          return { status: 'found', admin: data };
        }
        if (data && data.deleted) {
          cachedConfirmedAdminAuth = null;
          lastConfirmedMissingAt = Date.now();
          return { status: 'missing', admin: null };
        }
        // Unexpected shape — fail closed instead of assuming no account exists
        readFailed = true;
      } else {
        // Definitively confirmed from Firestore that no admin account document exists
        if (!cachedConfirmedAdminAuth && !tryReadLocalAdminAuth()) {
          lastConfirmedMissingAt = Date.now();
          return { status: 'missing', admin: null };
        }
      }
    } catch (err) {
      readFailed = true;
      if (markFirestoreQuotaExceeded(err, 'admin_auth read') || isFirestoreQuotaError(err)) {
        quotaExceeded = true;
      } else {
        console.warn('Firestore admin_auth read notice:', err);
      }
    }
  } else {
    readFailed = true;
  }

  // Preserve any previously confirmed in-memory record (never forget an existing Admin account)
  if (cachedConfirmedAdminAuth) {
    return { status: 'found', admin: cachedConfirmedAdminAuth.data };
  }

  // Fallback to local mirror (e.g. local dev or during Firestore quota cooldown)
  const local = tryReadLocalAdminAuth();
  if (local) {
    cachedConfirmedAdminAuth = { data: local, expiresAt: Date.now() + ADMIN_AUTH_CACHE_TTL_MS };
    return { status: 'found', admin: local };
  }

  // CRITICAL: When Firestore could not be read (quota/network error), NEVER report 'missing'.
  // Returning 'unavailable' ensures the normal Login screen stays active and prevents re-running setup.
  if (readFailed || quotaExceeded) {
    return { status: 'unavailable', admin: null, quotaExceeded };
  }

  return { status: 'missing', admin: null };
}

async function persistConfirmedAdminAuth(record: AdminAuthRecord): Promise<void> {
  const cleanRecord: AdminAuthRecord = {
    ...record,
    deleted: false,
    isSetupCompleted: true,
    updatedAt: new Date().toISOString(),
  };

  // Persist to Firestore FIRST so every URL/environment stays on the exact same login record.
  if (isFirestoreQuotaActive()) {
    throw new Error('QUOTA_EXCEEDED_WRITE');
  }
  const db = getDb();
  await withAuthTimeout(
    setDoc(doc(db, 'system', 'admin_auth'), cleanRecord, { merge: true }),
    'admin_auth write'
  );

  lastConfirmedMissingAt = 0;
  cachedConfirmedAdminAuth = { data: cleanRecord, expiresAt: Date.now() + ADMIN_AUTH_CACHE_TTL_MS };
  tryMirrorLocalAdminAuth(cleanRecord);
}

let cachedPendingAdminSetup: { data: PendingAdminRegistration | null; expiresAt: number } | null = null;
const resetCodeFallbackStore = new Map<string, ResetCodeRecord>();

async function getPendingAdminSetup(): Promise<PendingAdminRegistration | null> {
  if (cachedPendingAdminSetup && Date.now() < cachedPendingAdminSetup.expiresAt) {
    const cached = cachedPendingAdminSetup.data;
    return cached && cached.expiresAt > Date.now() ? cached : null;
  }
  if (isFirestoreQuotaActive()) {
    return null;
  }
  try {
    const db = getDb();
    const snap = await getDoc(doc(db, 'system', 'admin_pending_setup'));
    if (snap.exists()) {
      const data = snap.data() as PendingAdminRegistration;
      if (data && data.expiresAt > Date.now()) {
        cachedPendingAdminSetup = { data, expiresAt: Date.now() + ADMIN_AUTH_CACHE_TTL_MS };
        return data;
      }
    }
    cachedPendingAdminSetup = { data: null, expiresAt: Date.now() + ADMIN_AUTH_CACHE_TTL_MS };
  } catch (err) {
    if (!markFirestoreQuotaExceeded(err, 'pending setup read')) {
      console.warn('Pending setup read notice:', err);
    }
  }
  return null;
}

async function savePendingAdminSetup(pending: PendingAdminRegistration): Promise<void> {
  cachedPendingAdminSetup = { data: pending, expiresAt: Date.now() + ADMIN_AUTH_CACHE_TTL_MS };
  if (isFirestoreQuotaActive()) return;
  try {
    const db = getDb();
    await setDoc(doc(db, 'system', 'admin_pending_setup'), pending);
  } catch (err) {
    if (!markFirestoreQuotaExceeded(err, 'pending setup save')) {
      throw err;
    }
  }
}

async function clearPendingAdminSetup(): Promise<void> {
  cachedPendingAdminSetup = { data: null, expiresAt: Date.now() + ADMIN_AUTH_CACHE_TTL_MS };
  if (isFirestoreQuotaActive()) return;
  try {
    const db = getDb();
    await deleteDoc(doc(db, 'system', 'admin_pending_setup'));
  } catch (err) {
    markFirestoreQuotaExceeded(err, 'pending setup clear');
  }
}

async function createPersistedSession(
  admin: AdminAuthRecord,
  rememberMe: boolean
): Promise<{ token: string; session: AdminSessionRecord; maxAgeSeconds: number }> {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = sha256Hex(token);
  const durationMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 14 * 24 * 60 * 60 * 1000;
  const now = Date.now();

  const session: AdminSessionRecord = {
    tokenHash,
    email: admin.email,
    username: admin.username,
    role: admin.role || 'Super Admin',
    displayName: admin.displayName || admin.username,
    createdAt: now,
    expiresAt: now + durationMs,
  };

  sessionCache.set(tokenHash, session);
  persistLocalSessionMirror(session);
  if (!isFirestoreQuotaActive()) {
    try {
      const db = getDb();
      await withAuthTimeout(setDoc(doc(db, 'admin_sessions', tokenHash), session), 'create admin session');
    } catch (err) {
      if (!markFirestoreQuotaExceeded(err, 'create admin session')) {
        console.warn('Firestore session write notice:', err);
      }
    }
  }

  return { token, session, maxAgeSeconds: Math.floor(durationMs / 1000) };
}

async function loadPersistedSession(token: string): Promise<AdminSessionRecord | null> {
  if (!token || token.length < 32) return null;
  const tokenHash = sha256Hex(token);

  const cached = sessionCache.get(tokenHash);
  if (cached) {
    if (Date.now() <= cached.expiresAt) {
      return cached;
    }
    sessionCache.delete(tokenHash);
    removeLocalSessionMirror(tokenHash);
  }

  // Try Firestore first when available so sessions work across all server instances/devices
  if (!isFirestoreQuotaActive()) {
    try {
      const db = getDb();
      const snap = await withAuthTimeout(getDoc(doc(db, 'admin_sessions', tokenHash)), 'admin session lookup');
      if (snap.exists()) {
        const session = snap.data() as AdminSessionRecord;
        if (!session || Date.now() > session.expiresAt) {
          removeLocalSessionMirror(tokenHash);
          try {
            await withAuthTimeout(deleteDoc(doc(db, 'admin_sessions', tokenHash)), 'delete expired session');
          } catch {
            // Ignore cleanup failure
          }
          return null;
        }
        sessionCache.set(tokenHash, session);
        persistLocalSessionMirror(session);
        return session;
      }
    } catch (err) {
      if (!markFirestoreQuotaExceeded(err, 'admin session lookup')) {
        console.warn('Firestore session lookup notice:', err);
      }
    }
  }

  // Fallback to hashed local session mirror (survives restarts and transient Firestore cooldowns)
  const localMap = readLocalSessionsMap();
  const localSession = localMap[tokenHash];
  if (localSession && Date.now() <= localSession.expiresAt) {
    sessionCache.set(tokenHash, localSession);
    return localSession;
  }

  return null;
}

async function revokePersistedSession(token: string): Promise<void> {
  if (!token) return;
  const tokenHash = sha256Hex(token);
  sessionCache.delete(tokenHash);
  removeLocalSessionMirror(tokenHash);
  if (isFirestoreQuotaActive()) return;
  try {
    const db = getDb();
    await withAuthTimeout(deleteDoc(doc(db, 'admin_sessions', tokenHash)), 'revoke admin session');
  } catch (err) {
    markFirestoreQuotaExceeded(err, 'revoke admin session');
  }
}

function getAuthorizedAdminEmails(admin: AdminAuthRecord): string[] {
  const emails = new Set<string>();
  if (admin.email) emails.add(admin.email.trim().toLowerCase());
  if (Array.isArray(admin.allowedEmails)) {
    for (const e of admin.allowedEmails) {
      if (typeof e === 'string' && e.trim()) {
        emails.add(e.trim().toLowerCase());
      }
    }
  }
  return Array.from(emails);
}

function isAuthorizedAdminEmail(admin: AdminAuthRecord, candidateEmail: string): boolean {
  const clean = candidateEmail.trim().toLowerCase();
  if (!clean) return false;
  return getAuthorizedAdminEmails(admin).includes(clean);
}

function getHeaderValue(req: AdminApiRequest, name: string): string {
  const val = req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] || '';
  return typeof val === 'string' ? val : '';
}

function normalizeHost(rawHost: string): string {
  const trimmed = rawHost.trim().toLowerCase();
  if (!trimmed) return '';
  return trimmed.replace(/:443$/, '').replace(/:80$/, '');
}

function isSecureRequest(req: AdminApiRequest): boolean {
  if (process.env.VERCEL === '1') return true;
  const anyReq = req as AdminApiRequest & { secure?: boolean; protocol?: string };
  if (anyReq.secure === true || String(anyReq.protocol || '').toLowerCase() === 'https') return true;
  const forwardedProto = getHeaderValue(req, 'x-forwarded-proto').toLowerCase();
  if (forwardedProto.split(',').some((p) => p.trim() === 'https')) return true;
  const origin = getHeaderValue(req, 'origin').toLowerCase();
  if (origin.startsWith('https://')) return true;
  const referer = getHeaderValue(req, 'referer').toLowerCase();
  if (referer.startsWith('https://')) return true;
  if ((req.socket as { encrypted?: boolean } | undefined)?.encrypted) return true;
  if (String(process.env.APP_URL || '').toLowerCase().startsWith('https://')) return true;
  return false;
}

function buildSessionCookie(token: string, maxAgeSeconds: number, secure: boolean): string {
  if (secure) {
    return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSeconds}`;
  }
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}

function buildClearSessionCookie(secure: boolean): string[] {
  const cookies: string[] = [
    `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`,
  ];
  if (secure) {
    cookies.push(`${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0`);
    cookies.push(`${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0`);
  }
  return cookies;
}

function extractCookieValues(cookieHeader: string, targetName: string): string[] {
  const values: string[] = [];
  if (!cookieHeader) return values;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key !== targetName) continue;
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!rawValue) continue;
    try {
      const decoded = decodeURIComponent(rawValue).trim();
      if (decoded) values.push(decoded);
    } catch {
      values.push(rawValue);
    }
  }
  return values;
}

function extractSessionTokens(req: AdminApiRequest): string[] {
  const tokens: string[] = [];
  const seen = new Set<string>();
  const pushUnique = (val: string) => {
    const clean = val.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      tokens.push(clean);
    }
  };

  const authHeader = getHeaderValue(req, 'authorization');
  if (authHeader.startsWith('Bearer ')) {
    pushUnique(authHeader.slice(7));
  }

  const customHeader = getHeaderValue(req, 'x-admin-token');
  if (customHeader) {
    pushUnique(customHeader);
  }

  const cookieValues = extractCookieValues(getHeaderValue(req, 'cookie'), SESSION_COOKIE_NAME);
  for (const val of cookieValues) {
    pushUnique(val);
  }

  return tokens;
}

function getClientIp(req: AdminApiRequest): string {
  const forwarded = getHeaderValue(req, 'x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function collectAllowedHosts(req: AdminApiRequest): string[] {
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
      // Fall through to raw host normalization
    }
    hosts.add(normalizeHost(trimmed));
  };

  const forwardedHost = getHeaderValue(req, 'x-forwarded-host');
  if (forwardedHost) {
    for (const part of forwardedHost.split(',')) {
      addHost(part);
    }
  }
  addHost(getHeaderValue(req, 'host'));
  addHost(process.env.APP_URL);
  addHost(process.env.VERCEL_URL);
  addHost(process.env.VERCEL_PROJECT_PRODUCTION_URL);

  return Array.from(hosts).filter(Boolean);
}

function isSameOriginPostAllowed(req: AdminApiRequest): boolean {
  const origin = getHeaderValue(req, 'origin').trim();
  if (!origin) return true;

  const secFetchSite = getHeaderValue(req, 'sec-fetch-site').trim().toLowerCase();
  if (secFetchSite === 'same-origin' || secFetchSite === 'same-site') {
    return true;
  }

  try {
    const originHost = normalizeHost(new URL(origin).host);
    const allowedHosts = collectAllowedHosts(req);
    if (allowedHosts.includes(originHost)) {
      return true;
    }

    // Allow paired AI Studio preview/shared Run.app origins for this exact applet
    // (e.g., ais-dev-<id>.<region>.run.app and ais-pre-<id>.<region>.run.app)
    for (const allowed of allowedHosts) {
      const originMatch = originHost.match(/^ais-(?:dev|pre)-(.+\.run\.app)$/);
      const allowedMatch = allowed.match(/^ais-(?:dev|pre)-(.+\.run\.app)$/);
      if (originMatch && allowedMatch && originMatch[1] === allowedMatch[1]) {
        return true;
      }
    }

    // Custom X-Requested-With header cannot be sent cross-origin without an explicit CORS allow,
    // which we never emit for admin endpoints. Allow reverse-proxy host rewrites when present
    // and the browser did not flag a true cross-site request.
    const xRequestedWith = getHeaderValue(req, 'x-requested-with').trim().toLowerCase();
    if (xRequestedWith === 'xmlhttprequest' && secFetchSite !== 'cross-site') {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

async function parseJsonBody(req: AdminApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    if (!req.body.trim()) return {};
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  if (Buffer.isBuffer(req.body)) {
    const text = req.body.toString('utf-8').trim();
    return text ? (JSON.parse(text) as Record<string, unknown>) : {};
  }

  // Fallback stream reader for raw Node IncomingMessage
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('Request payload too large.'));
        return;
      }
      chunks.push(buf);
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
        reject(new Error('Invalid JSON request payload.'));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

function resolveAction(req: AdminApiRequest, explicitAction?: string): string {
  if (explicitAction) return explicitAction.trim().toLowerCase();

  const paramAction = req.params?.action;
  if (typeof paramAction === 'string' && paramAction.trim()) {
    return paramAction.trim().toLowerCase();
  }

  const queryAction = req.query?.action;
  if (typeof queryAction === 'string' && queryAction.trim()) {
    return queryAction.trim().toLowerCase();
  }
  if (Array.isArray(queryAction) && queryAction[0]) {
    return queryAction[0].trim().toLowerCase();
  }

  const url = req.url || '';
  const match = url.match(/\/api\/admin\/([^/?#]+)/i);
  if (match && match[1]) {
    return decodeURIComponent(match[1]).trim().toLowerCase();
  }

  return '';
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  payload: Record<string, unknown>,
  cookieHeader?: string | string[]
): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (cookieHeader) {
    res.setHeader('Set-Cookie', cookieHeader);
  }
  res.end(JSON.stringify(payload));
}

export async function handleAdminAuthAction(
  req: AdminApiRequest,
  res: ServerResponse,
  explicitAction?: string
): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  const action = resolveAction(req, explicitAction);
  const secure = isSecureRequest(req);

  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (method === 'POST' && !isSameOriginPostAllowed(req)) {
    sendJson(res, 403, {
      success: false,
      error: 'Cross-origin administrative authentication requests are not permitted.',
    });
    return;
  }

  try {
    // -------------------------------------------------------------
    // 1. GET /api/admin/setup-status
    // -------------------------------------------------------------
    if (action === 'setup-status' && method === 'GET') {
      const authState = await resolveAdminAuthState();
      if (authState.status === 'found' && authState.admin) {
        sendJson(res, 200, {
          setupCompleted: true,
          requiresVerification: false,
          adminUsername: authState.admin.username,
        });
        return;
      }

      if (authState.status === 'unavailable') {
        // Keep the normal Admin Login screen active whenever the database check cannot be completed
        sendJson(res, 200, {
          setupCompleted: true,
          requiresVerification: false,
          verificationUnavailable: true,
          quotaExceeded: Boolean(authState.quotaExceeded),
          message: getUnavailableAuthMessage(authState.quotaExceeded),
        });
        return;
      }

      const pending = await getPendingAdminSetup();
      sendJson(res, 200, {
        setupCompleted: false,
        requiresVerification: Boolean(pending && pending.expiresAt > Date.now()),
        pendingEmail: pending?.email,
        pendingUsername: pending?.username,
      });
      return;
    }

    // -------------------------------------------------------------
    // 2. POST /api/admin/setup
    // -------------------------------------------------------------
    if (action === 'setup' && method === 'POST') {
      const authState = await resolveAdminAuthState();
      if (authState.status === 'found') {
        sendJson(res, 403, {
          success: false,
          error: 'Administrator account setup is already completed and locked. Additional registrations are strictly prohibited.',
        });
        return;
      }
      if (authState.status === 'unavailable') {
        sendJson(res, 503, {
          success: false,
          verificationUnavailable: true,
          quotaExceeded: Boolean(authState.quotaExceeded),
          error: getUnavailableAuthMessage(authState.quotaExceeded),
        });
        return;
      }

      const body = await parseJsonBody(req);
      const { username, email, password, confirmPassword } = body;

      if (!username || !email || !password || !confirmPassword) {
        sendJson(res, 400, {
          success: false,
          error: 'All fields are required: username, email address, password, and confirm password.',
        });
        return;
      }

      const cleanUsername = String(username).trim();
      const cleanEmail = String(email).trim().toLowerCase();
      const cleanPassword = String(password);

      if (cleanUsername.length < 3 || cleanUsername.length > 30) {
        sendJson(res, 400, {
          success: false,
          error: 'Username must be between 3 and 30 characters in length.',
        });
        return;
      }

      if (!/^[a-zA-Z0-9_.-]+$/.test(cleanUsername)) {
        sendJson(res, 400, {
          success: false,
          error: 'Username may only contain letters, numbers, underscores, periods, and hyphens.',
        });
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleanEmail)) {
        sendJson(res, 400, {
          success: false,
          error: 'Please provide a valid administrative recovery email address.',
        });
        return;
      }

      if (cleanPassword.length < 6) {
        sendJson(res, 400, {
          success: false,
          error: 'Password must be at least 6 characters in length.',
        });
        return;
      }

      if (cleanPassword !== String(confirmPassword)) {
        sendJson(res, 400, {
          success: false,
          error: 'Password and Confirm Password do not match. Please re-enter them carefully.',
        });
        return;
      }

      const hashed = hashAdminPassword(cleanPassword);
      const verificationCode = crypto.randomInt(100000, 1000000).toString();
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = Date.now() + 24 * 60 * 60 * 1000;

      await savePendingAdminSetup({
        username: cleanUsername,
        email: cleanEmail,
        passwordHash: hashed.hash,
        salt: hashed.salt,
        verificationCode,
        verificationToken,
        createdAt: Date.now(),
        expiresAt,
      });

      sendJson(res, 200, {
        success: true,
        requiresVerification: true,
        email: cleanEmail,
        username: cleanUsername,
        verificationCode,
        verificationToken,
        message: `A security verification code has been prepared for ${cleanEmail}. Please verify ownership to finalize account setup.`,
      });
      return;
    }

    // -------------------------------------------------------------
    // 3. POST /api/admin/verify-setup-email
    // -------------------------------------------------------------
    if (action === 'verify-setup-email' && method === 'POST') {
      const authState = await resolveAdminAuthState();
      if (authState.status === 'found') {
        sendJson(res, 403, {
          success: false,
          error: 'Administrator account is already active and verified.',
        });
        return;
      }
      if (authState.status === 'unavailable') {
        sendJson(res, 503, {
          success: false,
          verificationUnavailable: true,
          quotaExceeded: Boolean(authState.quotaExceeded),
          error: getUnavailableAuthMessage(authState.quotaExceeded),
        });
        return;
      }

      const body = await parseJsonBody(req);
      const pending = await getPendingAdminSetup();
      if (!pending) {
        sendJson(res, 400, {
          success: false,
          error: 'No pending administrator setup found or verification period has expired. Please start setup again.',
        });
        return;
      }

      const cleanEmail = String(body.email || '').trim().toLowerCase();
      const cleanCode = String(body.verificationCode || '').trim();
      const cleanToken = String(body.verificationToken || '').trim();

      if (cleanEmail && cleanEmail !== pending.email.toLowerCase()) {
        sendJson(res, 400, {
          success: false,
          error: 'The provided email address does not match the pending administrator registration.',
        });
        return;
      }

      const codeMatches = Boolean(cleanCode) && safeEqualStrings(cleanCode, pending.verificationCode);
      const tokenMatches = Boolean(cleanToken) && safeEqualStrings(cleanToken, pending.verificationToken);

      if (!codeMatches && !tokenMatches) {
        sendJson(res, 400, {
          success: false,
          error: 'Invalid verification code. Please enter the 6-digit code correctly.',
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const confirmedAdmin: AdminAuthRecord = {
        username: pending.username,
        email: pending.email,
        allowedEmails: [pending.email],
        role: 'Super Admin',
        displayName: pending.username,
        passwordHash: pending.passwordHash,
        salt: pending.salt,
        emailVerified: true,
        isSetupCompleted: true,
        deleted: false,
        createdAt: nowIso,
        updatedAt: nowIso,
        passwordUpdatedAt: nowIso,
      };

      await persistConfirmedAdminAuth(confirmedAdmin);
      await clearPendingAdminSetup();

      const { token, maxAgeSeconds } = await createPersistedSession(confirmedAdmin, true);

      sendJson(
        res,
        200,
        {
          success: true,
          verified: true,
          token,
          user: {
            email: confirmedAdmin.email,
            username: confirmedAdmin.username,
            role: confirmedAdmin.role,
            displayName: confirmedAdmin.displayName || confirmedAdmin.username,
          },
          message: 'Email verified successfully! Your administrative account has been permanently created.',
        },
        buildSessionCookie(token, maxAgeSeconds, secure)
      );
      return;
    }

    // -------------------------------------------------------------
    // 4. POST /api/admin/resend-verification-email
    // -------------------------------------------------------------
    if (action === 'resend-verification-email' && method === 'POST') {
      const authState = await resolveAdminAuthState();
      if (authState.status === 'found') {
        sendJson(res, 403, {
          success: false,
          error: 'Administrator account is already active and verified.',
        });
        return;
      }
      if (authState.status === 'unavailable') {
        sendJson(res, 503, {
          success: false,
          verificationUnavailable: true,
          quotaExceeded: Boolean(authState.quotaExceeded),
          error: getUnavailableAuthMessage(authState.quotaExceeded),
        });
        return;
      }

      const pending = await getPendingAdminSetup();
      if (!pending) {
        sendJson(res, 400, {
          success: false,
          error: 'No active pending setup found. Please fill in the setup form.',
        });
        return;
      }

      const newCode = crypto.randomInt(100000, 1000000).toString();
      pending.verificationCode = newCode;
      pending.expiresAt = Date.now() + 24 * 60 * 60 * 1000;
      await savePendingAdminSetup(pending);

      sendJson(res, 200, {
        success: true,
        verificationCode: newCode,
        email: pending.email,
        message: `A new 6-digit verification code has been generated for ${pending.email}.`,
      });
      return;
    }

    // -------------------------------------------------------------
    // 5. POST /api/admin/login
    // -------------------------------------------------------------
    if (action === 'login' && method === 'POST') {
      const authState = await resolveAdminAuthState();
      if (authState.status === 'unavailable') {
        sendJson(res, 503, {
          success: false,
          verificationUnavailable: true,
          quotaExceeded: Boolean(authState.quotaExceeded),
          error: getUnavailableAuthMessage(authState.quotaExceeded),
        });
        return;
      }
      if (authState.status !== 'found' || !authState.admin) {
        sendJson(res, 400, {
          success: false,
          error: 'Administrator account has not been created yet. Please complete the first-time setup.',
          requiresSetup: true,
        });
        return;
      }
      const admin = authState.admin;

      const body = await parseJsonBody(req);
      const identifier = typeof body.identifier === 'string' ? body.identifier : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const rememberMe = Boolean(body.rememberMe);

      if (!identifier.trim() || !password) {
        sendJson(res, 400, {
          success: false,
          error: 'Both username/email and password are required.',
        });
        return;
      }

      const cleanId = identifier.trim().toLowerCase();
      const clientIp = getClientIp(req);
      const attemptKey = `${clientIp}:${cleanId}`;
      const attemptInfo = loginAttemptTracker.get(attemptKey);
      if (attemptInfo && attemptInfo.lockUntil > Date.now()) {
        const waitSeconds = Math.ceil((attemptInfo.lockUntil - Date.now()) / 1000);
        sendJson(res, 429, {
          success: false,
          error: `Too many unsuccessful login attempts. Please wait ${waitSeconds} seconds before trying again.`,
        });
        return;
      }

      let activeAdmin = admin;
      const checkMatch = (candidate: AdminAuthRecord) => {
        const emailMatches = isAuthorizedAdminEmail(candidate, cleanId);
        const usernameMatches = Boolean(candidate.username && candidate.username.trim().toLowerCase() === cleanId);
        const passwordMatches = verifyAdminPassword(password, candidate.passwordHash, candidate.salt);
        return (emailMatches || usernameMatches) && passwordMatches;
      };

      let credentialsValid = checkMatch(activeAdmin);

      // If cached credentials didn't match, force-refresh from Firestore once so every URL/instance
      // always verifies against the single latest saved Admin account before failing.
      if (!credentialsValid && !isFirestoreQuotaActive()) {
        const refreshedState = await resolveAdminAuthState(true);
        if (refreshedState.status === 'found' && refreshedState.admin) {
          activeAdmin = refreshedState.admin;
          credentialsValid = checkMatch(activeAdmin);
        }
      }

      if (!credentialsValid) {
        const count = (attemptInfo?.count || 0) + 1;
        const lockUntil = count >= LOGIN_MAX_ATTEMPTS ? Date.now() + LOGIN_LOCK_MS : 0;
        loginAttemptTracker.set(attemptKey, { count: count >= LOGIN_MAX_ATTEMPTS ? 0 : count, lockUntil });

        sendJson(res, 401, {
          success: false,
          error: 'Invalid administrative credentials. Please check your username or email and password.',
        });
        return;
      }

      loginAttemptTracker.delete(attemptKey);

      const { token, maxAgeSeconds } = await createPersistedSession(activeAdmin, rememberMe);

      sendJson(
        res,
        200,
        {
          success: true,
          token,
          user: {
            email: activeAdmin.email,
            username: activeAdmin.username,
            role: activeAdmin.role || 'Super Admin',
            displayName: activeAdmin.displayName || activeAdmin.username,
          },
        },
        buildSessionCookie(token, maxAgeSeconds, secure)
      );
      return;
    }

    // -------------------------------------------------------------
    // 6. GET /api/admin/session
    // -------------------------------------------------------------
    if (action === 'session' && method === 'GET') {
      const candidateTokens = extractSessionTokens(req);
      if (candidateTokens.length === 0) {
        sendJson(res, 401, {
          authenticated: false,
          error: 'No active administrative session found.',
        });
        return;
      }

      let activeToken = '';
      let session: AdminSessionRecord | null = null;
      for (const candidate of candidateTokens) {
        const loaded = await loadPersistedSession(candidate);
        if (loaded) {
          activeToken = candidate;
          session = loaded;
          break;
        }
      }

      if (!session) {
        sendJson(
          res,
          401,
          {
            authenticated: false,
            error: 'Invalid or expired administrative session.',
          },
          buildClearSessionCookie(secure)
        );
        return;
      }

      const authState = await resolveAdminAuthState();
      if (authState.status === 'missing') {
        await revokePersistedSession(activeToken);
        sendJson(
          res,
          401,
          {
            authenticated: false,
            error: 'Administrator account is not active.',
          },
          buildClearSessionCookie(secure)
        );
        return;
      }

      const admin = authState.admin;

      // Invalidate any session issued before the most recent password reset
      if (admin?.passwordUpdatedAt) {
        const passwordChangedAt = new Date(admin.passwordUpdatedAt).getTime();
        if (!Number.isNaN(passwordChangedAt) && session.createdAt < passwordChangedAt) {
          await revokePersistedSession(activeToken);
          sendJson(
            res,
            401,
            {
              authenticated: false,
              error: 'Your password was updated. Please sign in again.',
            },
            buildClearSessionCookie(secure)
          );
          return;
        }
      }

      sendJson(res, 200, {
        authenticated: true,
        user: {
          email: admin?.email || session.email,
          username: admin?.username || session.username,
          role: admin?.role || session.role || 'Super Admin',
          displayName: admin?.displayName || admin?.username || session.displayName,
        },
      });
      return;
    }

    // -------------------------------------------------------------
    // 7. POST /api/admin/logout
    // -------------------------------------------------------------
    if (action === 'logout' && method === 'POST') {
      const candidateTokens = extractSessionTokens(req);
      for (const token of candidateTokens) {
        await revokePersistedSession(token);
      }

      sendJson(
        res,
        200,
        {
          success: true,
          message: 'Logged out successfully.',
        },
        buildClearSessionCookie(secure)
      );
      return;
    }

    // -------------------------------------------------------------
    // 8. POST /api/admin/request-password-reset
    // -------------------------------------------------------------
    if (action === 'request-password-reset' && method === 'POST') {
      const clientIp = getClientIp(req);
      const resetAttempt = resetAttemptTracker.get(clientIp);
      if (resetAttempt && resetAttempt.lockUntil > Date.now()) {
        const waitSeconds = Math.ceil((resetAttempt.lockUntil - Date.now()) / 1000);
        sendJson(res, 429, {
          success: false,
          error: `Too many password recovery attempts. Please wait ${waitSeconds} seconds.`,
        });
        return;
      }

      const body = await parseJsonBody(req);
      const cleanEmail = String(body.email || '').trim().toLowerCase();
      if (!cleanEmail) {
        sendJson(res, 400, {
          success: false,
          error: 'Administrative recovery email address is required.',
        });
        return;
      }

      const authState = await resolveAdminAuthState();
      if (authState.status === 'unavailable') {
        sendJson(res, 503, {
          success: false,
          verificationUnavailable: true,
          quotaExceeded: Boolean(authState.quotaExceeded),
          error: getUnavailableAuthMessage(authState.quotaExceeded),
        });
        return;
      }
      if (authState.status !== 'found' || !authState.admin) {
        sendJson(res, 400, {
          success: false,
          error: 'Administrator account has not been set up yet.',
        });
        return;
      }
      const admin = authState.admin;

      if (!isAuthorizedAdminEmail(admin, cleanEmail)) {
        const count = (resetAttempt?.count || 0) + 1;
        const lockUntil = count >= RESET_MAX_ATTEMPTS ? Date.now() + RESET_LOCK_MS : 0;
        resetAttemptTracker.set(clientIp, { count: count >= RESET_MAX_ATTEMPTS ? 0 : count, lockUntil });

        sendJson(res, 404, {
          success: false,
          error: 'The provided email address does not match your registered administrator recovery email.',
        });
        return;
      }

      const resetCode = crypto.randomInt(100000, 1000000).toString();
      const resetToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = Date.now() + 15 * 60 * 1000;
      const codeHash = sha256Hex(resetCode);

      const resetRecord: ResetCodeRecord = {
        requestedEmail: cleanEmail,
        adminEmail: admin.email,
        codeHash,
        expiresAt,
        used: false,
        createdAt: new Date().toISOString(),
      };
      resetCodeFallbackStore.set(codeHash, resetRecord);
      if (!isFirestoreQuotaActive()) {
        try {
          const db = getDb();
          await setDoc(doc(db, 'system', `reset_${codeHash}`), resetRecord);
        } catch (err) {
          if (!markFirestoreQuotaExceeded(err, 'save reset code')) {
            console.warn('Reset code Firestore write notice:', err);
          }
        }
      }

      sendJson(res, 200, {
        success: true,
        message: 'A secure password recovery code has been generated.',
        email: cleanEmail,
        resetCode,
        resetToken,
        expiresInMinutes: 15,
      });
      return;
    }

    // -------------------------------------------------------------
    // 9. POST /api/admin/reset-password
    // -------------------------------------------------------------
    if (action === 'reset-password' && method === 'POST') {
      const clientIp = getClientIp(req);
      const resetAttempt = resetAttemptTracker.get(clientIp);
      if (resetAttempt && resetAttempt.lockUntil > Date.now()) {
        const waitSeconds = Math.ceil((resetAttempt.lockUntil - Date.now()) / 1000);
        sendJson(res, 429, {
          success: false,
          error: `Too many password reset attempts. Please wait ${waitSeconds} seconds.`,
        });
        return;
      }

      const body = await parseJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const resetCode = String(body.resetCode || '').trim();
      const newPassword = String(body.newPassword || '');
      const confirmNewPassword = body.confirmNewPassword !== undefined ? String(body.confirmNewPassword) : undefined;

      if (!email || !resetCode || !newPassword) {
        sendJson(res, 400, {
          success: false,
          error: 'Email, 6-digit reset code, and new password are required.',
        });
        return;
      }

      if (confirmNewPassword !== undefined && newPassword !== confirmNewPassword) {
        sendJson(res, 400, {
          success: false,
          error: 'New password and confirm password do not match.',
        });
        return;
      }

      if (newPassword.length < 6) {
        sendJson(res, 400, {
          success: false,
          error: 'New password must be at least 6 characters in length.',
        });
        return;
      }

      const authState = await resolveAdminAuthState();
      if (authState.status === 'unavailable') {
        sendJson(res, 503, {
          success: false,
          verificationUnavailable: true,
          quotaExceeded: Boolean(authState.quotaExceeded),
          error: getUnavailableAuthMessage(authState.quotaExceeded),
        });
        return;
      }
      if (authState.status !== 'found' || !authState.admin) {
        sendJson(res, 400, {
          success: false,
          error: 'Administrator record could not be found.',
        });
        return;
      }
      const currentAdmin = authState.admin;

      const codeHash = sha256Hex(resetCode);
      let tokenData: ResetCodeRecord | null = resetCodeFallbackStore.get(codeHash) || null;
      const resetDocRef = !isFirestoreQuotaActive() ? doc(getDb(), 'system', `reset_${codeHash}`) : null;

      if (!tokenData && resetDocRef) {
        try {
          const snap = await getDoc(resetDocRef);
          if (snap.exists()) {
            tokenData = snap.data() as ResetCodeRecord;
          }
        } catch (err) {
          if (!markFirestoreQuotaExceeded(err, 'read reset code')) {
            console.warn('Reset code read notice:', err);
          }
        }
      }

      if (!tokenData) {
        const count = (resetAttempt?.count || 0) + 1;
        const lockUntil = count >= RESET_MAX_ATTEMPTS ? Date.now() + RESET_LOCK_MS : 0;
        resetAttemptTracker.set(clientIp, { count: count >= RESET_MAX_ATTEMPTS ? 0 : count, lockUntil });

        sendJson(res, 400, {
          success: false,
          error: 'Invalid or already used password recovery code.',
        });
        return;
      }

      if (tokenData.used) {
        sendJson(res, 400, {
          success: false,
          error: 'Invalid or already used password recovery code.',
        });
        return;
      }

      if (Date.now() > tokenData.expiresAt) {
        sendJson(res, 400, {
          success: false,
          error: 'Password recovery code has expired. Please request a fresh recovery code.',
        });
        return;
      }

      const emailAuthorized =
        tokenData.requestedEmail.toLowerCase() === email ||
        tokenData.adminEmail.toLowerCase() === email ||
        isAuthorizedAdminEmail(currentAdmin, email);

      if (!emailAuthorized) {
        sendJson(res, 400, {
          success: false,
          error: 'Recovery code is not associated with this email address.',
        });
        return;
      }

      const newHash = hashAdminPassword(newPassword);
      const nowIso = new Date().toISOString();
      const updatedAdmin: AdminAuthRecord = {
        ...currentAdmin,
        passwordHash: newHash.hash,
        salt: newHash.salt,
        updatedAt: nowIso,
        passwordUpdatedAt: nowIso,
      };

      try {
        await persistConfirmedAdminAuth(updatedAdmin);
      } catch (saveErr) {
        const isQuota = saveErr instanceof Error && saveErr.message === 'QUOTA_EXCEEDED_WRITE';
        if (isQuota || markFirestoreQuotaExceeded(saveErr, 'reset password save')) {
          sendJson(res, 503, {
            success: false,
            verificationUnavailable: true,
            quotaExceeded: true,
            error: 'Could not update your password right now because the database quota limit has been reached. Your existing password remains unchanged.',
          });
          return;
        }
        throw saveErr;
      }
      resetCodeFallbackStore.set(codeHash, { ...tokenData, used: true });
      if (resetDocRef && !isFirestoreQuotaActive()) {
        try {
          await setDoc(resetDocRef, { used: true, usedAt: nowIso }, { merge: true });
        } catch (err) {
          markFirestoreQuotaExceeded(err, 'mark reset code used');
        }
      }

      // Clear local session cache and mirrored sessions; passwordUpdatedAt revokes all prior Firestore sessions globally
      sessionCache.clear();
      clearAllLocalSessionMirrors();
      resetAttemptTracker.delete(clientIp);

      sendJson(
        res,
        200,
        {
          success: true,
          message: 'Your administrative password has been updated successfully. Please log in with your new credentials.',
        },
        buildClearSessionCookie(secure)
      );
      return;
    }

    sendJson(res, 404, {
      success: false,
      error: `Unknown admin authentication action: ${action || '(empty)'}`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'An unexpected authentication error occurred.';
    console.error('Admin auth handler error:', err);
    sendJson(res, 500, {
      success: false,
      error: message.includes('JSON') || message.includes('payload') ? message : 'An unexpected internal error occurred during authentication.',
    });
  }
}

export async function verifyAdminSessionFromRequest(
  req: AdminApiRequest
): Promise<AdminSessionRecord | null> {
  try {
    const candidateTokens = extractSessionTokens(req);
    if (candidateTokens.length === 0) return null;

    const method = (req.method || 'GET').toUpperCase();
    const hasBearer = getHeaderValue(req, 'authorization').startsWith('Bearer ') || Boolean(getHeaderValue(req, 'x-admin-token').trim());
    if (!hasBearer && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !isSameOriginPostAllowed(req)) {
      return null;
    }

    let session: AdminSessionRecord | null = null;
    for (const token of candidateTokens) {
      const loaded = await loadPersistedSession(token);
      if (loaded) {
        session = loaded;
        break;
      }
    }
    if (!session) return null;

    // Verify session was not invalidated by a subsequent password change
    const authState = await resolveAdminAuthState();
    if (authState.status === 'found' && authState.admin?.passwordUpdatedAt) {
      const updatedMs = Date.parse(authState.admin.passwordUpdatedAt);
      if (!Number.isNaN(updatedMs) && session.createdAt < updatedMs) {
        return null;
      }
    }
    return session;
  } catch (err) {
    console.warn('Admin session verification notice:', err);
    return null;
  }
}

// Vercel Node.js Serverless Function default export
export default async function handler(req: AdminApiRequest, res: ServerResponse): Promise<void> {
  await handleAdminAuthAction(req, res);
}
