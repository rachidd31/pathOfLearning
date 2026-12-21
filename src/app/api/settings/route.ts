import { publicConfig, readConfig, writeConfig, writable, PROVIDERS, SEARCH, type Config, type ProviderId, type SearchId, type Tier, type Task } from '@/lib/config';

export const dynamic = 'force-dynamic';

// Only accept changes from this machine when running locally (keys are written to disk).
function sameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  return !origin || origin === new URL(req.url).origin;
}

export async function GET() {
  return Response.json(publicConfig());
}

type Patch = {
  providers?: Partial<Record<ProviderId, { apiKey?: string | null; baseURL?: string | null }>>;
  llm?: Partial<Config['llm']>;
  tasks?: Partial<Config['tasks']>;
  embedding?: Config['embedding'];
  image?: Config['image'];
  search?: { provider?: SearchId; tutorCanSearch?: boolean; keys?: Partial<Record<Exclude<SearchId, 'none'>, string | null>> };
};

const isRef = (r: unknown): r is { provider: ProviderId; model: string } =>
  !!r && typeof r === 'object' && (r as { provider: string }).provider in PROVIDERS && typeof (r as { model: unknown }).model === 'string' && (r as { model: string }).model.length < 200;

export async function PUT(req: Request) {
  if (!writable) return Response.json({ code: 'read_only', message: 'Settings are read-only here. Set environment variables instead.' }, { status: 403 });
  if (!sameOrigin(req)) return Response.json({ code: 'forbidden' }, { status: 403 });
  const p = (await req.json()) as Patch;
  const cfg = readConfig();
  for (const [id, v] of Object.entries(p.providers || {}) as [ProviderId, { apiKey?: string | null; baseURL?: string | null }][]) {
    if (!(id in PROVIDERS) || !v) continue;
    const cur = { ...(cfg.providers[id] || {}) };
    if (v.apiKey === null) delete cur.apiKey; else if (typeof v.apiKey === 'string' && v.apiKey.trim()) cur.apiKey = v.apiKey.trim().slice(0, 500);
    if (v.baseURL === null) delete cur.baseURL; else if (typeof v.baseURL === 'string' && /^https?:\/\//.test(v.baseURL.trim())) cur.baseURL = v.baseURL.trim().replace(/\/+$/, '').slice(0, 300);
    cfg.providers[id] = cur;
  }
  for (const [t, r] of Object.entries(p.llm || {})) if (t in cfg.llm && isRef(r)) cfg.llm[t as Tier] = { provider: r.provider, model: r.model.trim() };
  for (const [t, v] of Object.entries(p.tasks || {})) if (t in cfg.tasks && ['quick', 'default', 'complex'].includes(v as string)) cfg.tasks[t as Task] = v as Tier;
  if ('embedding' in p) cfg.embedding = p.embedding === null ? null : isRef(p.embedding) ? p.embedding : cfg.embedding;
  if ('image' in p) cfg.image = p.image === null ? null : isRef(p.image) ? p.image : cfg.image;
  if (p.search) {
    if (p.search.provider && (p.search.provider === 'none' || p.search.provider in SEARCH)) cfg.search.provider = p.search.provider;
    if (typeof p.search.tutorCanSearch === 'boolean') cfg.search.tutorCanSearch = p.search.tutorCanSearch;
    for (const [id, k] of Object.entries(p.search.keys || {})) {
      if (!(id in SEARCH)) continue;
      if (k === null) delete cfg.search.keys[id as Exclude<SearchId, 'none'>];
      else if (typeof k === 'string' && k.trim()) cfg.search.keys[id as Exclude<SearchId, 'none'>] = k.trim().slice(0, 500);
    }
  }
  writeConfig(cfg);
  return Response.json(publicConfig());
}
