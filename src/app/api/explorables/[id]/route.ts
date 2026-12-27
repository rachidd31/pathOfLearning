import { readLesson, validId } from '@/plugins/explorable';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params; if (!validId(id)) return Response.json({ error: 'bad id' }, { status: 400 });
  const l = await readLesson(id); return l ? Response.json(l) : Response.json({ missing: true }, { status: 404 });
}
