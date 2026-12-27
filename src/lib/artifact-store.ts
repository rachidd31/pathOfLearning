// Server-only: where the tutor's artifacts (widgets, notes, interactive lessons) are kept.
// - On your own computer: files under .data/ (as before).
// - On a host with a read-only disk (Vercel) and a Vercel Blob store connected: private blobs, deleted after
//   ARTIFACT_TTL_DAYS (default 7), so the free storage never fills up. Every server instance sees them.
// - On Vercel with no Blob store: /tmp, which works only while the same server instance stays warm.
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { get, put } from '@vercel/blob';

const useBlob = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const ttlDays = Math.min(Math.max(Number(process.env.ARTIFACT_TTL_DAYS) || 7, 1), 730);

/** .data on your own computer; /tmp on Vercel, whose app folder is read-only */
export const dataDir = () => (process.env.VERCEL ? path.join('/tmp', 'pol-data') : path.join(process.cwd(), '.data'));

const safe = (key: string) => {
  if (!/^[a-z0-9-]+(\/[a-z0-9.-]+)+$/i.test(key) || key.includes('..')) throw new Error('bad artifact key');
  return key;
};

export async function readText(key: string): Promise<string | null> {
  safe(key);
  if (useBlob) {
    try {
      const r = await get(key, { access: 'private', useCache: false });
      return r && r.statusCode === 200 ? await new Response(r.stream).text() : null;
    } catch { return null; }
  }
  try { return fs.readFileSync(path.join(dataDir(), key), 'utf8'); } catch { return null; }
}

export async function writeText(key: string, text: string): Promise<void> {
  safe(key);
  if (useBlob) {
    await put(key, text, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'text/plain; charset=utf-8', ttlDays });
    return;
  }
  const f = path.join(dataDir(), key);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
}
