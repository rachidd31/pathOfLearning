import { locateParts, validId } from '@/lib/illustrations';
import { withVisitor, redact } from '@/lib/visitor-key';
export const maxDuration = 120;
// POST { id, labels, hint? } → { points: { label: { x, y } | null } } (0–1 of the image)
export const POST = (req: Request) => withVisitor(req, () => handle(req));
async function handle(req: Request) {
  const { id, labels, hint } = (await req.json().catch(() => ({}))) as { id?: string; labels?: string[]; hint?: string };
  if (!id || !validId(id) || !Array.isArray(labels)) return Response.json({ error: 'bad request' }, { status: 400 });
  try { return Response.json({ points: await locateParts(id, labels, String(hint || '').slice(0, 200)) }); }
  catch (e) { return Response.json({ points: {}, error: redact(e) || 'failed' }); }
}
