import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  type Firestore,
} from 'firebase/firestore';

interface FirebaseConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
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

let cachedFirebaseApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;

// Short-lived in-memory caches (authoritative persistence is always Firestore)
const sessionCache = new Map<string, AdminSessionRecord>();
const loginAttemptTracker = new Map<string, { count: number; lockUntil: number }>();
const resetAttemptTracker = new Map<string, { count: number; lockUntil: number }>();

function loadFirebaseConfig(): FirebaseConfig {
  try {
    const req = createRequire(import.meta.url);
    const loaded = req('../../firebase-applet-config.json');
    if (loaded && loaded.projectId && loaded.apiKey) {
      return loaded as FirebaseConfig;
    }
  } catch {
    // Fallback to filesystem lookup below
  }

  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '..', 'firebase-applet-config.json'),
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(fs.readFileSync(candidate, 'utf-8'));
        if (parsed && parsed.projectId && parsed.apiKey) {
          return parsed as FirebaseConfig;
        }
      }
    } catch {
      // Try next candidate
    }
  }

  throw new Error('Firebase configuration could not be loaded for admin authentication.');
}

function getDb(): Firestore {
  if (cachedDb) return cachedDb;
  const config = loadFirebaseConfig();
  if (!cachedFirebaseApp) {
    const existing = getApps();
    cachedFirebaseApp = existing.length > 0 ? existing[0] : initializeApp(config);
  }
  cachedDb =
    config.firestoreDatabaseId && config.firestoreDatabaseId !== '(default)'
      ? getFirestore(cachedFirebaseApp, config.firestoreDatabaseId)
      : getFirestore(cachedFirebaseApp);
  return cachedDb;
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
  // Skip disk writes on Vercel / read-only serverless runtimes
  if (process.env.VERCEL === '1') return;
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

async function getConfirmedAdminAuth(): Promise<AdminAuthRecord | null> {
  // Firestore is the primary authoritative store so preview and Vercel stay 100% in sync
  try {
    const db = getDb();
    const snap = await getDoc(doc(db, 'system', 'admin_auth'));
    if (snap.exists()) {
      const data = snap.data() as AdminAuthRecord;
      if (data && data.passwordHash && data.salt && !data.deleted) {
        return data;
      }
      if (data && data.deleted) {
        return null;
      }
    }
  } catch (err) {
    console.warn('Firestore admin_auth read notice:', err);
  }

  // Fallback to local mirror (e.g. local dev if Firestore was temporarily unreachable)
  const local = tryReadLocalAdminAuth();
  if (local) {
    try {
      const db = getDb();
      await setDoc(doc(db, 'system', 'admin_auth'), { ...local, updatedAt: local.updatedAt || new Date().toISOString() }, { merge: true });
    } catch {
      // Ignore sync error
    }
    return local;
  }

  return null;
}

async function persistConfirmedAdminAuth(record: AdminAuthRecord): Promise<void> {
  const cleanRecord: AdminAuthRecord = {
    ...record,
    deleted: false,
    isSetupCompleted: true,
    updatedAt: new Date().toISOString(),
  };
  const db = getDb();
  await setDoc(doc(db, 'system', 'admin_auth'), cleanRecord, { merge: true });
  tryMirrorLocalAdminAuth(cleanRecord);
}

async function getPendingAdminSetup(): Promise<PendingAdminRegistration | null> {
  try {
    const db = getDb();
    const snap = await getDoc(doc(db, 'system', 'admin_pending_setup'));
    if (snap.exists()) {
      const data = snap.data() as PendingAdminRegistration;
      if (data && data.expiresAt > Date.now()) {
        return data;
      }
    }
  } catch (err) {
    console.warn('Pending setup read notice:', err);
  }
  return null;
}

async function savePendingAdminSetup(pending: PendingAdminRegistration): Promise<void> {
  const db = getDb();
  await setDoc(doc(db, 'system', 'admin_pending_setup'), pending);
}

async function clearPendingAdminSetup(): Promise<void> {
  try {
    const db = getDb();
    await deleteDoc(doc(db, 'system', 'admin_pending_setup'));
  } catch {
    // Ignore if already deleted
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

  const db = getDb();
  await setDoc(doc(db, 'admin_sessions', tokenHash), session);
  sessionCache.set(tokenHash, session);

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
  }

  try {
    const db = getDb();
    const snap = await getDoc(doc(db, 'admin_sessions', tokenHash));
    if (!snap.exists()) return null;
    const session = snap.data() as AdminSessionRecord;
    if (!session || Date.now() > session.expiresAt) {
      try {
        await deleteDoc(doc(db, 'admin_sessions', tokenHash));
      } catch {
        // Ignore cleanup failure
      }
      return null;
    }
    sessionCache.set(tokenHash, session);
    return session;
  } catch (err) {
    console.warn('Firestore session lookup notice:', err);
    return null;
  }
}

async function revokePersistedSession(token: string): Promise<void> {
  if (!token) return;
  const tokenHash = sha256Hex(token);
  sessionCache.delete(tokenHash);
  try {
    const db = getDb();
    await deleteDoc(doc(db, 'admin_sessions', tokenHash));
  } catch {
    // Ignore cleanup errors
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

function isSecureRequest(req: AdminApiRequest): boolean {
  if (process.env.VERCEL === '1') return true;
  const forwardedProto = getHeaderValue(req, 'x-forwarded-proto').toLowerCase();
  if (forwardedProto.split(',')[0].trim() === 'https') return true;
  if ((req.socket as { encrypted?: boolean } | undefined)?.encrypted) return true;
  return false;
}

function buildSessionCookie(token: string, maxAgeSeconds: number, secure: boolean): string {
  if (secure) {
    return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSeconds}`;
  }
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}

function buildClearSessionCookie(secure: boolean): string {
  if (secure) {
    return `${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0`;
  }
  return `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}

function parseCookies(cookieHeader: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const value = part.slice(eqIndex + 1).trim();
    if (key) result[key] = decodeURIComponent(value);
  }
  return result;
}

function extractSessionToken(req: AdminApiRequest): string {
  const authHeader = getHeaderValue(req, 'authorization');
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  const customHeader = getHeaderValue(req, 'x-admin-token').trim();
  if (customHeader) return customHeader;

  const cookies = parseCookies(getHeaderValue(req, 'cookie'));
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME].trim();
  }

  return '';
}

function getClientIp(req: AdminApiRequest): string {
  const forwarded = getHeaderValue(req, 'x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function isSameOriginPostAllowed(req: AdminApiRequest): boolean {
  const origin = getHeaderValue(req, 'origin').trim();
  if (!origin) return true;

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = getHeaderValue(req, 'x-forwarded-host').split(',')[0].trim().toLowerCase();
    const host = getHeaderValue(req, 'host').trim().toLowerCase();
    if (originHost === host || (forwardedHost && originHost === forwardedHost)) {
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
  cookieHeader?: string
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
      const admin = await getConfirmedAdminAuth();
      if (admin) {
        sendJson(res, 200, {
          setupCompleted: true,
          requiresVerification: false,
          adminUsername: admin.username,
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
      const existingAdmin = await getConfirmedAdminAuth();
      if (existingAdmin) {
        sendJson(res, 403, {
          success: false,
          error: 'Administrator account setup is already completed and locked. Additional registrations are strictly prohibited.',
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
      const existingAdmin = await getConfirmedAdminAuth();
      if (existingAdmin) {
        sendJson(res, 403, {
          success: false,
          error: 'Administrator account is already active and verified.',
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
      const admin = await getConfirmedAdminAuth();
      if (!admin) {
        sendJson(res, 400, {
          success: false,
          error: 'Administrator account has not been created yet. Please complete the first-time setup.',
          requiresSetup: true,
        });
        return;
      }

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

      const clientIp = getClientIp(req);
      const attemptInfo = loginAttemptTracker.get(clientIp);
      if (attemptInfo && attemptInfo.lockUntil > Date.now()) {
        const waitSeconds = Math.ceil((attemptInfo.lockUntil - Date.now()) / 1000);
        sendJson(res, 429, {
          success: false,
          error: `Too many unsuccessful login attempts. Please wait ${waitSeconds} seconds before trying again.`,
        });
        return;
      }

      const cleanId = identifier.trim().toLowerCase();
      const emailMatches = isAuthorizedAdminEmail(admin, cleanId);
      const usernameMatches = Boolean(admin.username && admin.username.trim().toLowerCase() === cleanId);
      const passwordMatches = verifyAdminPassword(password, admin.passwordHash, admin.salt);

      if ((!emailMatches && !usernameMatches) || !passwordMatches) {
        const count = (attemptInfo?.count || 0) + 1;
        const lockUntil = count >= LOGIN_MAX_ATTEMPTS ? Date.now() + LOGIN_LOCK_MS : 0;
        loginAttemptTracker.set(clientIp, { count: count >= LOGIN_MAX_ATTEMPTS ? 0 : count, lockUntil });

        sendJson(res, 401, {
          success: false,
          error: 'Invalid administrative credentials. Please check your username or email and password.',
        });
        return;
      }

      loginAttemptTracker.delete(clientIp);

      const { token, maxAgeSeconds } = await createPersistedSession(admin, rememberMe);

      sendJson(
        res,
        200,
        {
          success: true,
          token,
          user: {
            email: admin.email,
            username: admin.username,
            role: admin.role || 'Super Admin',
            displayName: admin.displayName || admin.username,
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
      const token = extractSessionToken(req);
      if (!token) {
        sendJson(res, 401, {
          authenticated: false,
          error: 'No active administrative session found.',
        });
        return;
      }

      const session = await loadPersistedSession(token);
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

      const admin = await getConfirmedAdminAuth();
      if (!admin) {
        await revokePersistedSession(token);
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

      // Invalidate any session issued before the most recent password reset
      if (admin.passwordUpdatedAt) {
        const passwordChangedAt = new Date(admin.passwordUpdatedAt).getTime();
        if (!Number.isNaN(passwordChangedAt) && session.createdAt < passwordChangedAt) {
          await revokePersistedSession(token);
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
          email: admin.email,
          username: admin.username,
          role: admin.role || session.role || 'Super Admin',
          displayName: admin.displayName || admin.username,
        },
      });
      return;
    }

    // -------------------------------------------------------------
    // 7. POST /api/admin/logout
    // -------------------------------------------------------------
    if (action === 'logout' && method === 'POST') {
      const token = extractSessionToken(req);
      if (token) {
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

      const admin = await getConfirmedAdminAuth();
      if (!admin) {
        sendJson(res, 400, {
          success: false,
          error: 'Administrator account has not been set up yet.',
        });
        return;
      }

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

      const db = getDb();
      const resetRecord: ResetCodeRecord = {
        requestedEmail: cleanEmail,
        adminEmail: admin.email,
        codeHash,
        expiresAt,
        used: false,
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'system', `reset_${codeHash}`), resetRecord);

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

      const currentAdmin = await getConfirmedAdminAuth();
      if (!currentAdmin) {
        sendJson(res, 400, {
          success: false,
          error: 'Administrator record could not be found.',
        });
        return;
      }

      const db = getDb();
      const codeHash = sha256Hex(resetCode);
      const resetDocRef = doc(db, 'system', `reset_${codeHash}`);
      const snap = await getDoc(resetDocRef);

      if (!snap.exists()) {
        const count = (resetAttempt?.count || 0) + 1;
        const lockUntil = count >= RESET_MAX_ATTEMPTS ? Date.now() + RESET_LOCK_MS : 0;
        resetAttemptTracker.set(clientIp, { count: count >= RESET_MAX_ATTEMPTS ? 0 : count, lockUntil });

        sendJson(res, 400, {
          success: false,
          error: 'Invalid or already used password recovery code.',
        });
        return;
      }

      const tokenData = snap.data() as ResetCodeRecord;
      if (!tokenData || tokenData.used) {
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

      await persistConfirmedAdminAuth(updatedAdmin);
      await setDoc(resetDocRef, { used: true, usedAt: nowIso }, { merge: true });

      // Clear local session cache; passwordUpdatedAt revokes all prior Firestore sessions globally
      sessionCache.clear();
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

// Vercel Node.js Serverless Function default export
export default async function handler(req: AdminApiRequest, res: ServerResponse): Promise<void> {
  await handleAdminAuthAction(req, res);
}
