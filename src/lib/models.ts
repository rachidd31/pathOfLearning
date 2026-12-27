import 'server-only';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createOpenAI } from '@ai-sdk/openai';
import { createGoogle } from '@ai-sdk/google';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createGateway } from 'ai';
import { DEMO } from './demo-mode';
import { readConfig, providerKey, providerBase, providerReady, PROVIDERS, type Config, type ModelRef, type ProviderId, type Task, type Tier } from './config';

export type { Tier, Task };

function provider(cfg: Config, id: ProviderId) {
  const apiKey = providerKey(cfg, id);
  const baseURL = providerBase(cfg, id);
  // demo: a provider SDK given no key would fall back to the owner's env key (or, for the AI Gateway, the
  // deployment's own Vercel credentials): refuse instead, and allow only the fixed-address providers
  if (DEMO && (!apiKey || id === 'ollama' || id === 'custom')) throw new Error('no visitor key for ' + id);
  switch (id) {
    case 'anthropic': return createAnthropic({ apiKey });
    case 'openai': return createOpenAI({ apiKey });
    case 'google': return createGoogle({ apiKey });
    case 'gateway': return createGateway({ apiKey });
    case 'openrouter': return createOpenAICompatible({ name: 'openrouter', apiKey, baseURL: baseURL! });
    case 'ollama': return createOpenAICompatible({ name: 'ollama', apiKey: apiKey || 'ollama', baseURL: baseURL! });
    case 'custom': return createOpenAICompatible({ name: 'custom', apiKey, baseURL: baseURL! });
  }
}

type LM = Parameters<typeof import('ai').generateText>[0]['model'];
export const languageModel = (ref: ModelRef, cfg = readConfig()): LM => (provider(cfg, ref.provider) as unknown as { languageModel: (id: string) => LM }).languageModel(ref.model);

export function embeddingModelFor(ref: ModelRef, cfg = readConfig()) {
  const p = provider(cfg, ref.provider) as { embeddingModel?: (id: string) => unknown };
  if (!p.embeddingModel) throw new Error(`${ref.provider} has no embedding models`);
  return p.embeddingModel(ref.model) as Parameters<typeof import('ai').embed>[0]['model'];
}

export function imageModelFor(ref: ModelRef, cfg = readConfig()) {
  const p = provider(cfg, ref.provider) as { imageModel?: (id: string) => unknown };
  if (!p.imageModel) throw new Error(`${ref.provider} has no image models`);
  return p.imageModel(ref.model) as Parameters<typeof import('ai').generateImage>[0]['model'];
}

/**
 * Models to try for a request, best first, skipping providers that are not set up:
 * the task's tier (Settings → Task models), the thread's picked model, then the other tiers.
 * So a missing Anthropic key does not break concept cards when the chat runs on another provider.
 */
export function modelChain(tier?: Tier, task?: Task, picked?: ModelRef | null) {
  const cfg = readConfig();
  const t: Tier = task && cfg.tasks[task] ? cfg.tasks[task] : tier && tier in cfg.llm ? tier : 'default';
  const refs: ModelRef[] = [cfg.llm[t], ...(picked ? [picked] : []), cfg.llm.default, cfg.llm.complex, cfg.llm.quick];
  const seen = new Set<string>(); const out: { ref: ModelRef; model: LM }[] = [];
  for (const r of refs) {
    const k = r.provider + ':' + r.model; if (seen.has(k) || !(r.provider in PROVIDERS) || !providerReady(cfg, r.provider)) continue; seen.add(k);
    try { out.push({ ref: r, model: languageModel(r, cfg) }); } catch {}
  }
  return out;
}

/** Model for a request: a task picks its tier from settings; otherwise the tier given; otherwise default. */
export function modelFor(tier?: Tier, task?: Task) {
  const cfg = readConfig();
  const t: Tier = task && cfg.tasks[task] ? cfg.tasks[task] : tier && tier in cfg.llm ? tier : 'default';
  return languageModel(cfg.llm[t], cfg);
}
