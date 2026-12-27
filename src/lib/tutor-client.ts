// Browser-side client for the tutor API.
// When the model fails (no API key) and the topic is one of the welcome examples, the demo tutor answers instead.
import { demoChat, demoJson } from './demo/tutor';
import { byokHeaders } from './byok-client';
// Same shape the app was written against: tutor(messages, opts) → {text}, tutor.json(prompt, opts), tutor.limits()
export type Msg = { role: 'user' | 'assistant'; content: string };
type Opts = { onText?: (p: { text: string; delta: string }) => void; images?: Blob[]; modelTier?: 'quick' | 'default' | 'complex'; task?: 'chat' | 'concept' | 'roadmap' | 'lens' | 'memory'; signal?: AbortSignal; model?: { provider: string; model: string } | null; pics?: string[]; maxTokens?: number };

const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(b); });

async function fail(res: Response): Promise<never> {
  let body: { code?: string; message?: string } = {};
  try { body = await res.json(); } catch {}
  if (body.code === 'no_key' && typeof window !== 'undefined') window.dispatchEvent(new Event('pol-ask-key')); // online demo: open the key screen
  throw { code: res.status === 429 ? 'rate_limited' : body.code || 'error', message: body.message || res.statusText };
}

let threadModel: { provider: string; model: string } | null = null; // the open thread's picked model: JSON tasks fall back to it
let demoOn = false; // set after the first failed call that the demo could answer: skips the useless retries

export function createTutor() {
  const real = async (messages: Msg[], opts: Opts = {}) => {
    const images = opts.images?.length ? await Promise.all(opts.images.map(toDataUrl)) : undefined;
    const res = await fetch('/api/tutor', { method: 'POST', headers: byokHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ messages, tier: opts.modelTier, task: opts.task, images, model: opts.model || undefined }), signal: opts.signal });
    if (!res.ok || !res.body) await fail(res);
    const reader = res.body!.getReader();
    const dec = new TextDecoder();
    let text = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const delta = dec.decode(value, { stream: true });
      text += delta;
      opts.onText?.({ text, delta });
    }
    if (!text.trim()) throw { code: 'error', message: 'the model sent an empty reply (try another model; details in the npm run dev terminal)' };
    return { text, truncated: false };
  };
  const realJson = async (prompt: string, opts: Opts = {}) => {
    const res = await fetch('/api/tutor/json', { method: 'POST', headers: byokHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ prompt, tier: opts.modelTier, task: opts.task, model: opts.model || threadModel || undefined, images: opts.pics, maxTokens: opts.maxTokens }), signal: opts.signal });
    if (!res.ok) await fail(res);
    return res.json();
  };
  // try the model; on failure use demo data for the example topics, else rethrow the real error
  const tutor = async (messages: Msg[], opts: Opts = {}) => {
    if (demoOn) { const d = await demoChat(messages, opts); if (d) return d; }
    // (the demo stops early when opts.signal is aborted)
    try { return await real(messages, opts); } catch (e) {
      if (opts.signal?.aborted) throw e;
      const d = await demoChat(messages, opts); if (d) { demoOn = true; return d; } throw e;
    }
  };
  tutor.json = async (prompt: string, opts: Opts = {}) => {
    if (demoOn) { const d = demoJson(prompt); if (d) return d; }
    try { return await realJson(prompt, opts); } catch (e) { const d = demoJson(prompt); if (d) { demoOn = true; return d; } throw e; }
  };
  tutor.limits = async () => ({ images: true, webSearch: false });
  tutor.isDemo = () => demoOn;
  tutor.setThreadModel = (m: { provider: string; model: string } | null) => { threadModel = m; };
  return tutor;
}
