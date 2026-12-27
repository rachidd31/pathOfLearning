import { generateText, embed, generateImage } from 'ai';
import { readConfig, providerKey, providerBase, PROVIDERS, type ProviderId, type SearchId, type Tier } from '@/lib/config';
import { languageModel, embeddingModelFor, imageModelFor } from '@/lib/models';
import { webSearch } from '@/lib/search';
import { withVisitor, redact } from '@/lib/visitor-key';
import { DEMO, isDemoProvider } from '@/lib/demo-mode';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Body = { kind: 'provider' | 'llm' | 'embedding' | 'image' | 'search'; id?: string };

async function listModels(id: ProviderId): Promise<string[]> {
  const cfg = readConfig();
  const key = providerKey(cfg, id);
  const base = providerBase(cfg, id);
  const get = async (url: string, headers: Record<string, string> = {}) => {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`${PROVIDERS[id].label} answered ${r.status}${r.status === 401 || r.status === 403 ? ' (check the key)' : ''}`);
    return r.json();
  };
  if (PROVIDERS[id].needsKey && !key) throw new Error('No API key yet');
  switch (id) {
    case 'anthropic': return ((await get('https://api.anthropic.com/v1/models?limit=100', { 'x-api-key': key!, 'anthropic-version': '2023-06-01' })).data || []).map((m: { id: string }) => m.id);
    case 'openai': return ((await get('https://api.openai.com/v1/models', { authorization: `Bearer ${key}` })).data || []).map((m: { id: string }) => m.id).sort();
    case 'google': return ((await get(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${encodeURIComponent(key!)}`)).models || []).map((m: { name: string }) => m.name.replace(/^models\//, ''));
    case 'gateway': return ((await get('https://ai-gateway.vercel.sh/v1/models', { authorization: `Bearer ${key}` })).data || []).map((m: { id: string }) => m.id);
    default: return ((await get(`${base}/models`, key ? { authorization: `Bearer ${key}` } : {})).data || []).map((m: { id: string }) => m.id);
  }
}

export const POST = (req: Request) => withVisitor(req, () => handle(req));
async function handle(req: Request) {
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return Response.json({ ok: false, message: 'forbidden' }, { status: 403 });
  const { kind, id } = (await req.json()) as Body;
  const cfg = readConfig();
  const t0 = Date.now();
  try {
    if (kind === 'provider') {
      if (!id || !(id in PROVIDERS)) throw new Error('Unknown provider');
      if (DEMO && !isDemoProvider(id)) throw new Error('Not available in the online demo');
      const models = await listModels(id as ProviderId);
      return Response.json({ ok: true, ms: Date.now() - t0, models: models.slice(0, 400), message: `${models.length} models available` });
    }
    if (kind === 'llm') {
      const tier = (id || 'default') as Tier;
      const ref = cfg.llm[tier];
      const { text } = await generateText({ model: languageModel(ref, cfg), prompt: 'Reply with the single word: ready', maxOutputTokens: 10 });
      return Response.json({ ok: true, ms: Date.now() - t0, message: `${ref.model} answered “${text.trim().slice(0, 30)}”` });
    }
    if (kind === 'embedding') {
      if (!cfg.embedding) throw new Error('No embedding model chosen');
      const { embedding } = await embed({ model: embeddingModelFor(cfg.embedding, cfg), value: 'calculus is the mathematics of change' });
      return Response.json({ ok: true, ms: Date.now() - t0, message: `${embedding.length} dimensions` });
    }
    if (kind === 'image') {
      if (!cfg.image) throw new Error('No image model chosen');
      const { image } = await generateImage({ model: imageModelFor(cfg.image, cfg), prompt: 'A flat yellow square with a thick black border, minimal' });
      return Response.json({ ok: true, ms: Date.now() - t0, message: 'Image generated', image: `data:${image.mediaType || 'image/png'};base64,${image.base64}` });
    }
    if (kind === 'search') {
      const hits = await webSearch('who invented calculus', (id || cfg.search.provider) as SearchId);
      return Response.json({ ok: true, ms: Date.now() - t0, message: `${hits.length} results: ${hits.slice(0, 2).map((h) => h.title).join(' · ')}` });
    }
    throw new Error('Unknown test');
  } catch (e) {
    return Response.json({ ok: false, ms: Date.now() - t0, message: redact(e).slice(0, 300) || 'Failed' });
  }
}
