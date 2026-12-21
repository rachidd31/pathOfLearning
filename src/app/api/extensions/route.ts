import { listExtensions, setOn, install, job, manimStatus } from '@/lib/extensions';

export const dynamic = 'force-dynamic';
// GET → { items } · POST { action: 'enable'|'disable'|'install'|'status'|'recheck', id }
export async function GET() { return Response.json({ items: await listExtensions() }); }
export async function POST(req: Request) {
  const { action, id } = (await req.json()) as { action: string; id: string };
  if (typeof id !== 'string' || !/^[\w-]{1,60}$/.test(id)) return Response.json({ error: 'bad id' }, { status: 400 });
  if (action === 'enable' || action === 'disable') { setOn(id, action === 'enable'); return Response.json({ ok: true, items: await listExtensions() }); }
  if (action === 'install') return Response.json(await install(id));
  if (action === 'status') return Response.json(job(id) || { running: false, log: '', code: null });
  if (action === 'recheck') { await manimStatus(true); return Response.json({ ok: true, items: await listExtensions() }); }
  return Response.json({ error: 'unknown action' }, { status: 400 });
}
