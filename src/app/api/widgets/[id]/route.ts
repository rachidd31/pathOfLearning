import { readWidget, widgetPage, fixWidget, validId } from '@/plugins/widgets';
import { withVisitor } from '@/lib/visitor-key';

export const maxDuration = 120;
// GET → the sandboxed page (CSP header) · ?meta=1 → metadata · ?code=1 → source
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params; if (!validId(id)) return new Response('bad id', { status: 400 });
  const w = await readWidget(id); const u = new URL(req.url);
  if (u.searchParams.has('meta')) return Response.json(w ? { id: w.id, title: w.title, kind: w.kind, version: w.version, at: w.at, fixes: w.fixes } : { missing: true });
  if (!w) return new Response('not found', { status: 404 });
  if (u.searchParams.has('code')) return new Response(w.code, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const { html, csp } = widgetPage(w, u.origin);
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': csp, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}
// POST { error } → the model fixes the page (new version)
type Ctx = { params: Promise<{ id: string }> };
export const POST = (req: Request, ctx: Ctx) => withVisitor(req, () => fix(req, ctx));
async function fix(req: Request, ctx: Ctx) {
  const { id } = await ctx.params; if (!validId(id)) return Response.json({ error: 'bad id' }, { status: 400 });
  const { error } = (await req.json().catch(() => ({}))) as { error?: string };
  return Response.json(await fixWidget(id, String(error || 'It does not work.')));
}
