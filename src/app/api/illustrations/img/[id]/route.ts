import fs from 'node:fs';
import { illustrationFile, validId } from '@/lib/illustrations';
// GET → the image (downloaded and cached the first time)
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params; if (!validId(id)) return new Response('bad id', { status: 400 });
  try {
    const f = await illustrationFile(id); if (!f) return new Response('not found', { status: 404 });
    const ext = f.path.split('.').pop(); const type = ext === 'svg' ? 'image/svg+xml' : ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
    return new Response(fs.readFileSync(f.path), { headers: { 'content-type': type, 'cache-control': 'public, max-age=2592000, immutable', ...(ext === 'svg' ? { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" } : {}) } });
  } catch (e) { return new Response(e instanceof Error ? e.message : 'error', { status: 502 }); }
}
