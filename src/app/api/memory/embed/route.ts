import { embedMany } from 'ai';
import { readConfig } from '@/lib/config';
import { embeddingModelFor } from '@/lib/models';
import { redact } from '@/lib/visitor-key';

export const dynamic = 'force-dynamic';

// POST { texts: string[] } → { vectors: number[][] | null }. null when no embedding model is set (memory falls back to keywords).
export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return Response.json({ vectors: null }, { status: 403 });
  const { texts } = (await req.json()) as { texts: string[] };
  const cfg = readConfig();
  if (!cfg.embedding || !Array.isArray(texts) || !texts.length) return Response.json({ vectors: null });
  try {
    const { embeddings } = await embedMany({ model: embeddingModelFor(cfg.embedding, cfg), values: texts.slice(0, 16).map((t) => String(t).slice(0, 2000)) });
    return Response.json({ vectors: embeddings });
  } catch (e) {
    console.error('[embed]', redact(e));
    return Response.json({ vectors: null });
  }
}
