import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getFirestore, doc, setDoc, setLogLevel, type Firestore } from 'firebase/firestore';

interface FirebaseRuntimeConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
}

interface ApiRequest extends IncomingMessage {
  body?: unknown;
}

const CHUNK_SIZE_CHARS = 600 * 1024;
const MAX_BODY_BYTES = 8 * 1024 * 1024;

let fbApp: FirebaseApp | null = null;
let fbDb: Firestore | null = null;

function loadConfig(): FirebaseRuntimeConfig {
  let fileConfig: Partial<FirebaseRuntimeConfig> = {};
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '..', 'firebase-applet-config.json'),
  ];
  try {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    candidates.push(path.resolve(dir, '..', 'firebase-applet-config.json'));
  } catch {}
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf-8')) as Partial<FirebaseRuntimeConfig>;
        if (parsed.projectId && parsed.apiKey) {
          fileConfig = parsed;
          break;
        }
      }
    } catch {}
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
    throw new Error('Firebase configuration missing.');
  }
  return { projectId, apiKey, appId, authDomain, firestoreDatabaseId: firestoreDatabaseId || undefined };
}

function getDb(): Firestore {
  if (fbDb) return fbDb;
  const cfg = loadConfig();
  if (!fbApp) {
    const existing = getApps();
    fbApp = existing.length > 0 ? existing[0] : initializeApp(cfg);
  }
  if (typeof window === 'undefined') setLogLevel('error');
  fbDb = cfg.firestoreDatabaseId ? getFirestore(fbApp, cfg.firestoreDatabaseId) : getFirestore(fbApp);
  return fbDb;
}

function sendJson(res: ServerResponse, status: number, payload: Record<string, unknown>): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') return JSON.parse(req.body) as Record<string, unknown>;
  return await new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Uploaded file is too large for serverless JSON upload (max ~5 MB). Please compress or use Firebase Storage.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
    });
    req.on('error', reject);
  });
}

export default async function handler(req: ApiRequest, res: ServerResponse): Promise<void> {
  if ((req.method || 'GET').toUpperCase() !== 'POST') {
    sendJson(res, 405, { success: false, error: 'Method not allowed.' });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid upload payload.';
    sendJson(res, msg.includes('too large') ? 413 : 400, { success: false, error: msg });
    return;
  }

  const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
  if (!dataUrl || !dataUrl.includes(',')) {
    sendJson(res, 400, { success: false, error: 'Valid dataUrl is required.' });
    return;
  }

  const rawFileName = typeof body.fileName === 'string' ? body.fileName : 'media';
  const cleanBase = rawFileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'media';
  const mimeType = typeof body.fileType === 'string' && body.fileType ? body.fileType : 'image/webp';
  const base64Data = dataUrl.split(',')[1] || '';
  const sizeBytes = Buffer.byteLength(base64Data, 'base64');
  const mediaId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${cleanBase}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  const permanentUrl = `/api/media/${encodeURIComponent(mediaId)}`;

  try {
    const db = getDb();
    const chunkCount = Math.ceil(base64Data.length / CHUNK_SIZE_CHARS);
    await setDoc(doc(db, 'media_assets', mediaId), {
      id: mediaId,
      fileName: rawFileName,
      storedFileName: `${mediaId}.bin`,
      mimeType,
      sizeBytes,
      uploadedAt: new Date().toISOString(),
      chunkCount,
      url: permanentUrl,
      ...(typeof body.entityType === 'string' ? { entityType: body.entityType } : {}),
      ...(typeof body.entityId === 'string' ? { entityId: body.entityId } : {}),
    });
    const chunkWrites = [];
    for (let i = 0; i < chunkCount; i++) {
      chunkWrites.push(
        setDoc(doc(db, 'media_assets', mediaId, 'chunks', String(i)), {
          chunkIndex: i,
          data: base64Data.substring(i * CHUNK_SIZE_CHARS, (i + 1) * CHUNK_SIZE_CHARS),
        })
      );
    }
    await Promise.all(chunkWrites);
    sendJson(res, 200, {
      success: true,
      url: permanentUrl,
      fileName: mediaId,
      sizeBytes,
      uploadedAt: new Date().toISOString(),
    });
  } catch (err) {
    const anyErr = err as { code?: string; message?: string } | null;
    const code = String(anyErr?.code || 'unknown').toLowerCase();
    const raw = anyErr?.message || String(err);
    const lower = `${code} ${raw}`.toLowerCase();
    const billingIssue = lower.includes('billing') || lower.includes('blaze') || lower.includes('payment required');
    const quotaExceeded = code === 'resource-exhausted' || lower.includes('quota exceeded') || lower.includes('free daily');
    console.error('[Firebase Error][upload]', JSON.stringify({ code, mediaId, error: raw, billingIssue, quotaExceeded }));
    sendJson(res, billingIssue ? 402 : quotaExceeded ? 429 : 503, {
      success: false,
      code,
      billingIssue,
      quotaExceeded,
      error: billingIssue
        ? `Firebase billing issue blocked media upload (${code}): ${raw}. Please check your Firebase Blaze/billing status.`
        : quotaExceeded
          ? `Firebase daily quota limit reached (${code}). Media upload was NOT saved.`
          : `Failed to store uploaded media in Firebase (${code}): ${raw}`,
    });
  }
}
