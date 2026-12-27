import { readNote, writeNote, validId } from '@/plugins/notes';

// GET → the note · POST { strokes } → save the student's pen strokes
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params; if (!validId(id)) return Response.json({ error: 'bad id' }, { status: 400 });
  const n = await readNote(id); return n ? Response.json(n) : Response.json({ missing: true }, { status: 404 });
}
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params; if (!validId(id)) return Response.json({ error: 'bad id' }, { status: 400 });
  const n = await readNote(id); if (!n) return Response.json({ error: 'not found' }, { status: 404 });
  const { strokes, paper } = (await req.json().catch(() => ({}))) as { strokes?: unknown; paper?: string };
  if (Array.isArray(strokes)) { const s = JSON.stringify(strokes); if (s.length > 3_000_000) return Response.json({ error: 'too many strokes' }, { status: 413 }); n.strokes = strokes.slice(0, 3000); }
  if (paper && ['lined', 'grid', 'dots', 'plain', 'dark'].includes(paper)) n.paper = paper;
  await writeNote(id, n); return Response.json({ ok: true });
}
