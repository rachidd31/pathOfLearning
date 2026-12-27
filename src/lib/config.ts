// Server-only: models & services config.
// Saved to .data/config.json (gitignored) when running locally. Env vars still work and fill any gap.
// On Vercel the filesystem is read-only, so settings there come from env vars only.
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { DEMO } from './demo-mode';
import { currentVisitor } from './visitor-key';

export type Tier = 'quick' | 'default' | 'complex';
export type Task = 'chat' | 'concept' | 'roadmap' | 'lens' | 'memory';
export type ProviderId = 'anthropic' | 'openai' | 'google' | 'openrouter' | 'gateway' | 'ollama' | 'custom';
export type SearchId = 'none' | 'tavily' | 'brave' | 'exa';
export type ModelRef = { provider: ProviderId; model: string };

export const PROVIDERS: Record<ProviderId, { label: string; env?: string; baseEnv?: string; needsKey: boolean; defaultBase?: string; hint: string; embed: boolean; image: boolean; keyUrl?: string }> = {
  anthropic: { label: 'Anthropic', env: 'ANTHROPIC_API_KEY', needsKey: true, hint: 'Claude models.', embed: false, image: false, keyUrl: 'https://console.anthropic.com/settings/keys' },
  openai: { label: 'OpenAI', env: 'OPENAI_API_KEY', needsKey: true, hint: 'GPT models, embeddings, images.', embed: true, image: true, keyUrl: 'https://platform.openai.com/api-keys' },
  google: { label: 'Google Gemini', env: 'GOOGLE_GENERATIVE_AI_API_KEY', needsKey: true, hint: 'Gemini models, embeddings, images.', embed: true, image: true, keyUrl: 'https://aistudio.google.com/apikey' },
  openrouter: { label: 'OpenRouter', env: 'OPENROUTER_API_KEY', needsKey: true, defaultBase: 'https://openrouter.ai/api/v1', hint: 'Hundreds of models behind one key.', embed: false, image: false, keyUrl: 'https://openrouter.ai/keys' },
  gateway: { label: 'Vercel AI Gateway', env: 'AI_GATEWAY_API_KEY', needsKey: true, hint: 'One key for many providers, with fallbacks. Model ids look like anthropic/claude-sonnet-5.5.', embed: true, image: true, keyUrl: 'https://vercel.com/dashboard/ai-gateway' },
  ollama: { label: 'Ollama (local)', baseEnv: 'OLLAMA_BASE_URL', needsKey: false, defaultBase: 'http://localhost:11434/v1', hint: 'Free models on your own machine.', embed: true, image: false },
  custom: { label: 'OpenAI-compatible', env: 'CUSTOM_API_KEY', baseEnv: 'CUSTOM_BASE_URL', needsKey: false, hint: 'LM Studio, DeepSeek, Groq, Together… any /v1 endpoint.', embed: true, image: false }
};

export const SEARCH: Record<Exclude<SearchId, 'none'>, { label: string; env: string; keyUrl: string }> = {
  tavily: { label: 'Tavily', env: 'TAVILY_API_KEY', keyUrl: 'https://app.tavily.com' },
  brave: { label: 'Brave Search', env: 'BRAVE_API_KEY', keyUrl: 'https://api-dashboard.search.brave.com' },
  exa: { label: 'Exa', env: 'EXA_API_KEY', keyUrl: 'https://dashboard.exa.ai' }
};

export type Config = {
  providers: Partial<Record<ProviderId, { apiKey?: string; baseURL?: string }>>;
  llm: Record<Tier, ModelRef>;
  tasks: Record<Task, Tier>;
  embedding: ModelRef | null;
  image: ModelRef | null;
  search: { provider: SearchId; keys: Partial<Record<Exclude<SearchId, 'none'>, string>>; tutorCanSearch: boolean };
};

const DEFAULTS: Config = {
  providers: {},
  llm: {
    quick: { provider: 'anthropic', model: process.env.MODEL_QUICK || 'claude-haiku-5-5' },
    default: { provider: 'anthropic', model: process.env.MODEL_DEFAULT || 'claude-sonnet-5-5' },
    complex: { provider: 'anthropic', model: process.env.MODEL_COMPLEX || 'claude-opus-5-5' }
  },
  tasks: { chat: 'default', concept: 'complex', roadmap: 'default', lens: 'default', memory: 'quick' },
  embedding: null,
  image: null,
  search: { provider: 'none', keys: {}, tutorCanSearch: false }
};

const FILE = path.join(process.cwd(), '.data', 'config.json');
export const writable = !DEMO && !process.env.VERCEL && process.env.SETTINGS_READONLY !== '1';

// env vars are the owner's keys: never used in demo mode, where every call runs on the visitor's key
const env = (name?: string) => (name && !DEMO ? process.env[name] : undefined);

// demo: the visitor's provider and model for every tier; nothing from the owner's file or env
function demoConfig(): Config {
  const v = currentVisitor();
  const ref: ModelRef = v ? { provider: v.provider, model: v.model } : DEFAULTS.llm.default;
  return {
    providers: v ? { [v.provider]: { apiKey: v.key } } : {},
    llm: { quick: ref, default: ref, complex: ref },
    tasks: { ...DEFAULTS.tasks },
    embedding: null,
    image: null,
    search: { provider: 'none', keys: {}, tutorCanSearch: false }
  };
}

export function readConfig(): Config {
  if (DEMO) return demoConfig();
  let saved: Partial<Config> = {};
  try { saved = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
  return {
    providers: { ...(saved.providers || {}) },
    llm: { ...DEFAULTS.llm, ...(saved.llm || {}) },
    tasks: { ...DEFAULTS.tasks, ...(saved.tasks || {}) },
    embedding: saved.embedding ?? DEFAULTS.embedding,
    image: saved.image ?? DEFAULTS.image,
    search: { ...DEFAULTS.search, ...(saved.search || {}), keys: { ...(saved.search?.keys || {}) } }
  };
}

export function writeConfig(next: Config) {
  if (!writable) throw new Error('read_only');
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(next, null, 2), { mode: 0o600 });
}

export function providerKey(cfg: Config, id: ProviderId): string | undefined {
  const p = PROVIDERS[id];
  return cfg.providers[id]?.apiKey || env(p.env) || undefined;
}
export function providerBase(cfg: Config, id: ProviderId): string | undefined {
  const p = PROVIDERS[id];
  return cfg.providers[id]?.baseURL || env(p.baseEnv) || p.defaultBase;
}
export function searchKey(cfg: Config, id: SearchId): string | undefined {
  if (id === 'none') return undefined;
  return cfg.search.keys[id] || env(SEARCH[id].env) || undefined;
}

const mask = (k?: string) => (k ? `${k.slice(0, 4)}…${k.slice(-4)}` : null);

/** Safe to send to the browser: never contains a key. */
/** a provider can be called: has its key (or, for keyless ones, a base URL) */
export function providerReady(cfg: Config, id: ProviderId): boolean {
  const p = PROVIDERS[id]; if (!p) return false;
  return p.needsKey ? !!providerKey(cfg, id) : !!(cfg.providers[id]?.baseURL || env(p.baseEnv));
}

export function publicConfig() {
  const cfg = readConfig();
  const providers = Object.fromEntries((Object.keys(PROVIDERS) as ProviderId[]).map((id) => {
    const p = PROVIDERS[id];
    const fileKey = cfg.providers[id]?.apiKey;
    const envKey = env(p.env);
    const key = fileKey || envKey;
    const base = providerBase(cfg, id);
    const ready = p.needsKey ? !!key : !!(cfg.providers[id]?.baseURL || env(p.baseEnv));
    return [id, { ...p, env: p.env || null, ready, keyMask: mask(key), keySource: fileKey ? 'saved' : envKey ? 'env' : null, baseURL: base || '' }];
  }));
  const search = {
    provider: cfg.search.provider, tutorCanSearch: cfg.search.tutorCanSearch,
    options: Object.fromEntries((Object.keys(SEARCH) as Exclude<SearchId, 'none'>[]).map((id) => {
      const k = searchKey(cfg, id);
      return [id, { ...SEARCH[id], ready: !!k, keyMask: mask(k), keySource: cfg.search.keys[id] ? 'saved' : k ? 'env' : null }];
    }))
  };
  return { writable, providers, llm: cfg.llm, tasks: cfg.tasks, embedding: cfg.embedding, image: cfg.image, search };
}
