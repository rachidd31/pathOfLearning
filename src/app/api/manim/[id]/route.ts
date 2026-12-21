import fs from 'node:fs';
import path from 'node:path';
import { MANIM_DIR, findMp4, jobStatus, jobCode, retryJob } from '@/plugins/manim';

// GET the rendered video of an animation (supports Range for seeking)
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[a-z0-9]{4,30}$/.test(id)) return new Response('bad id', { status: 400 });
  const u = new URL(req.url);
  if (u.searchParams.has('status')) return Response.json(jobStatus(id) || { status: 'missing' });
  if (u.searchParams.has('code')) return new Response(jobCode(id), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const f = findMp4(path.join(MANIM_DIR, id)); if (!f) return new Response('not found', { status: 404 });
  const size = fs.statSync(f).size; const range = req.headers.get('range')?.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const start = Number(range[1] || 0); const end = range[2] ? Number(range[2]) : size - 1;
    return new Response(fs.readFileSync(f).subarray(start, end + 1), { status: 206, headers: { 'content-type': 'video/mp4', 'content-range': `bytes ${start}-${end}/${size}`, 'accept-ranges': 'bytes', 'content-length': String(end - start + 1) } });
  }
  return new Response(fs.readFileSync(f), { headers: { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-length': String(size), 'cache-control': 'private, max-age=86400' } });
}

// POST → render again (the model fixes the last error first)
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[a-z0-9]{4,30}$/.test(id)) return Response.json({ error: 'bad id' }, { status: 400 });
  return Response.json(await retryJob(id));
}
