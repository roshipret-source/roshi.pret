import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setLogLevel, type Firestore } from 'firebase/firestore';

interface FirebaseRuntimeConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
}

interface ApiRequest extends IncomingMessage {
  query?: Record<string, unknown>;
}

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
    candidates.push(path.resolve(dir, '..', '..', 'firebase-applet-config.json'));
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

function resolveMediaId(req: ApiRequest): string {
  const q = req.query?.mediaId;
  if (typeof q === 'string' && q.trim()) return q.trim();
  if (Array.isArray(q) && typeof q[0] === 'string' && q[0].trim()) return q[0].trim();
  try {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    const match = pathname.match(/\/api\/media\/([^/?#]+)/);
    if (match && match[1]) return decodeURIComponent(match[1]).trim();
  } catch {}
  return '';
}

export default async function handler(req: ApiRequest, res: ServerResponse): Promise<void> {
  const mediaId = resolveMediaId(req).replace(/[^a-zA-Z0-9_-]/g, '_');
  if (!mediaId) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Media ID is required.' }));
    return;
  }

  try {
    const db = getDb();
    const metaSnap = await getDoc(doc(db, 'media_assets', mediaId));
    if (!metaSnap.exists()) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Media asset not found in Firebase storage.' }));
      return;
    }
    const meta = metaSnap.data() as { chunkCount?: number; mimeType?: string };
    const chunkCount = meta.chunkCount || 1;
    const snaps = await Promise.all(
      Array.from({ length: chunkCount }, (_, i) => getDoc(doc(db, 'media_assets', mediaId, 'chunks', String(i))))
    );
    let b64 = '';
    for (const s of snaps) {
      if (s.exists()) b64 += String(s.data()?.data || '');
    }
    const buf = Buffer.from(b64, 'base64');
    res.statusCode = 200;
    res.setHeader('Content-Type', meta.mimeType || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.end(buf);
  } catch (err) {
    console.error('[GET /api/media]', mediaId, err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Failed to load media asset.' }));
  }
}
