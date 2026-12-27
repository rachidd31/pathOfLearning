// Server-only: the demo visitor's own API key, for the length of one request.
// The key arrives in request headers, lives in an AsyncLocalStorage slot while that request runs,
// and is never written to disk, a database, a cache or a log.
import 'server-only';
import { AsyncLocalStorage } from 'node:async_hooks';
import { DEMO, KEY_HEADERS, isDemoProvider, type DemoProviderId } from './demo-mode';

export type Visitor = { provider: DemoProviderId; model: string; key: string };

const slot = new AsyncLocalStorage<Visitor | null>();

function fromHeaders(req: Request): Visitor | null {
  const provider = req.headers.get(KEY_HEADERS.provider) || '';
  const model = (req.headers.get(KEY_HEADERS.model) || '').trim();
  const key = (req.headers.get(KEY_HEADERS.key) || '').trim();
  if (!isDemoProvider(provider)) return null;
  if (!/^[\w.:/@+-]{1,120}$/.test(model)) return null;
  // printable ASCII, no spaces: what every provider's keys look like
  if (!/^[\x21-\x7e]{8,400}$/.test(key)) return null;
  return { provider, model, key };
}

/** run a route handler with the visitor's key available to readConfig() (demo mode only) */
export function withVisitor<T>(req: Request, fn: () => T): T {
  if (!DEMO) return fn();
  return slot.run(fromHeaders(req), fn);
}

export const currentVisitor = (): Visitor | null => (DEMO ? slot.getStore() ?? null : null);

/** a message safe to log: the visitor's key (and anything key-shaped) cut out */
export function redact(msg: unknown): string {
  let s = msg instanceof Error ? msg.message : String(msg ?? '');
  const v = currentVisitor();
  if (v?.key) s = s.split(v.key).join('[key]');
  return s.replace(/(sk-[\w-]{6,}|AIza[\w-]{10,}|vck_[\w-]{6,})/g, '[key]').slice(0, 500);
}

/** the answer when a demo request comes without a usable key */
export const noKey = () => Response.json({ code: 'no_key', message: 'Add your own API key to use the tutor (the key button, top right).' }, { status: 401 });
