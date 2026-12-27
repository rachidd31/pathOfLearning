// Browser side of "bring your own key" for the online demo.
// The visitor's key lives only in this browser (sessionStorage, or localStorage if they ask to be remembered).
// It goes to this site's own /api routes in request headers, and the server uses it in memory for that one call.
import { DEMO, DEMO_PROVIDERS, KEY_HEADERS, isDemoProvider, type DemoProviderId } from './demo-mode';

export type VisitorKey = { provider: DemoProviderId; model: string; key: string };
const SLOT = 'pol-visitor-key';
const subs = new Set<(k: VisitorKey | null) => void>();

const parse = (raw: string | null): VisitorKey | null => {
  try {
    const v = raw ? JSON.parse(raw) : null;
    return v && isDemoProvider(v.provider) && typeof v.model === 'string' && typeof v.key === 'string' && v.key ? v : null;
  } catch { return null; }
};

export function getVisitorKey(): VisitorKey | null {
  if (!DEMO || typeof window === 'undefined') return null;
  return parse(sessionStorage.getItem(SLOT)) || parse(localStorage.getItem(SLOT));
}

export function setVisitorKey(k: VisitorKey, remember: boolean) {
  const clean = { provider: k.provider, model: k.model.trim(), key: k.key.trim() };
  forgetVisitorKey(false);
  (remember ? localStorage : sessionStorage).setItem(SLOT, JSON.stringify(clean));
  subs.forEach((f) => f(clean));
}

export function forgetVisitorKey(notify = true) {
  sessionStorage.removeItem(SLOT);
  localStorage.removeItem(SLOT);
  if (notify) subs.forEach((f) => f(null));
}

export const isRemembered = () => typeof window !== 'undefined' && !!parse(localStorage.getItem(SLOT));

export function onVisitorKey(f: (k: VisitorKey | null) => void) { subs.add(f); return () => { subs.delete(f); }; }

// Headers for a same-origin /api call. Empty outside the demo, so the local app sends nothing extra.
export function byokHeaders(base: Record<string, string> = {}): Record<string, string> {
  const k = getVisitorKey();
  if (!k) return base;
  return { ...base, [KEY_HEADERS.provider]: k.provider, [KEY_HEADERS.model]: k.model, [KEY_HEADERS.key]: k.key };
}

export const providerInfo = (id: string) => DEMO_PROVIDERS.find((p) => p.id === id);
