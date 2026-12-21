import { searchIllustrations } from '@/lib/illustrations';
export const dynamic = 'force-dynamic';
// GET ?q=heart → [{ id, title, source, license, credit }]
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q') || '';
  try { const list = await searchIllustrations(q.slice(0, 80)); return Response.json({ items: list.map(({ id, title, source, license, credit, page }) => ({ id, title, source, license, credit, page })) }); }
  catch (e) { return Response.json({ items: [], error: e instanceof Error ? e.message : 'search failed' }); }
}
