// Public online demo: visitors bring their own model API key.
// Turned on at build time with NEXT_PUBLIC_DEMO_MODE=1 (read by both the browser and the server).
// In demo mode the server never uses its own keys (env or .data/config.json): every model call runs on the
// visitor's key, sent with that one request and kept in memory only for it.

export const DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === '1';

export type DemoProviderId = 'anthropic' | 'openai' | 'google' | 'openrouter' | 'gateway';

// Only providers with a fixed, well-known address. Ollama and "OpenAI-compatible" are left out on purpose:
// they take a base URL, which would let a visitor make this server call any address.
export const DEMO_PROVIDERS: { id: DemoProviderId; label: string; model: string; keyUrl: string; keyStart: string }[] = [
  { id: 'anthropic', label: 'Anthropic (Claude)', model: 'claude-sonnet-5-6', keyUrl: 'https://console.anthropic.com/settings/keys', keyStart: 'sk-ant-' },
  { id: 'openai', label: 'OpenAI', model: 'gpt-6.2-sol', keyUrl: 'https://platform.openai.com/api-keys', keyStart: 'sk-' },
  { id: 'google', label: 'Google Gemini', model: 'gemini-3.8-flash', keyUrl: 'https://aistudio.google.com/apikey', keyStart: 'AIza' },
  { id: 'openrouter', label: 'OpenRouter', model: 'anthropic/claude-sonnet-5.6', keyUrl: 'https://openrouter.ai/keys', keyStart: 'sk-or-' },
  { id: 'gateway', label: 'Vercel AI Gateway', model: 'anthropic/claude-sonnet-5.6', keyUrl: 'https://vercel.com/dashboard/ai-gateway', keyStart: '' }
];

export const isDemoProvider = (id: unknown): id is DemoProviderId => DEMO_PROVIDERS.some((p) => p.id === id);

// request headers that carry the visitor's choice (never a query string: URLs end up in logs)
export const KEY_HEADERS = { provider: 'x-pol-provider', model: 'x-pol-model', key: 'x-pol-key' } as const;
