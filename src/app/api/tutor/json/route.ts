import { generateText } from 'ai';
import { modelChain, type Tier, type Task } from '@/lib/models';
import { PROVIDERS, type ModelRef } from '@/lib/config';
import { DEMO } from '@/lib/demo-mode';
import { withVisitor, currentVisitor, redact, noKey } from '@/lib/visitor-key';

export const maxDuration = 120;

// Parse the model's text as JSON, forgiving the usual slips (fences, prose around it, trailing commas,
// a reply cut off before its closing brackets).
function parseLoose(text: string): unknown {
  let s = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '');
  const start = s.search(/[[{]/); if (start < 0) throw new SyntaxError('no JSON in the reply');
  s = s.slice(start);
  const end = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
  try { return JSON.parse(s.slice(0, end + 1)); } catch {}
  let t = s.slice(0, end + 1).replace(/,\s*([}\]])/g, '$1');
  try { return JSON.parse(t); } catch {}
  // cut off: drop the last partial value and close what is open
  t = s.replace(/,\s*"[^"]*"?\s*:?\s*("[^"]*)?$/, '').replace(/,\s*$/, '');
  const stack: string[] = []; let inStr = false, esc = false;
  for (const ch of t) {
    if (esc) { esc = false; continue; } if (ch === '\\') { esc = true; continue; }
    if (ch === '"') inStr = !inStr; else if (!inStr) { if (ch === '{' || ch === '[') stack.push(ch); else if (ch === '}' || ch === ']') stack.pop(); }
  }
  if (inStr) t += '"';
  t = t.replace(/,\s*$/, '') + stack.reverse().map((c) => (c === '{' ? '}' : ']')).join('');
  return JSON.parse(t.replace(/,\s*([}\]])/g, '$1'));
}

const okRef = (m?: { provider?: string; model?: string } | null): ModelRef | null =>
  m && typeof m.model === 'string' && /^[\w.:/@+-]{1,120}$/.test(m.model) && typeof m.provider === 'string' && m.provider in PROVIDERS ? (m as ModelRef) : null;

// POST { prompt, tier?, task?, model? (the thread's picked model, used as a fallback) } → the JSON value
export const POST = (req: Request) => withVisitor(req, () => handle(req));

async function handle(req: Request) {
  if (DEMO && !currentVisitor()) return noKey();
  const { prompt, tier, task, model, images, maxTokens } = (await req.json()) as { prompt: string; tier?: Tier; task?: Task; model?: ModelRef; images?: string[]; maxTokens?: number };
  // images (data URLs, e.g. scanned PDF pages) go with the prompt to a multimodal model
  const pics = Array.isArray(images) ? images.filter((x) => typeof x === 'string' && /^data:image\/(png|jpe?g|webp);base64,/.test(x)).slice(0, 8) : [];
  const input = pics.length
    ? { messages: [{ role: 'user' as const, content: [{ type: 'text' as const, text: prompt }, ...pics.map((img) => ({ type: 'image' as const, image: img }))] }] }
    : { prompt };
  const out = Math.min(Math.max(Number(maxTokens) || 6000, 1000), 16000);
  if (!prompt) return Response.json({ code: 'bad_request', message: 'prompt required' }, { status: 400 });
  const chain = modelChain(tier, task, okRef(model));
  if (!chain.length) return Response.json({ code: 'no_model', message: 'No model is set up. Add a provider in Settings → Models & services.' }, { status: 503 });
  const errors: string[] = [];
  for (const { ref, model: m } of chain.slice(0, 3)) {
    try {
      const { text } = await generateText({ model: m, instructions: 'Reply with ONLY valid JSON. No markdown fences, no commentary.', ...input, maxOutputTokens: out });
      return Response.json(parseLoose(text));
    } catch (e) {
      const msg = redact(e);
      errors.push(`${ref.model}: ${msg.slice(0, 160)}`);
      console.error('[tutor/json]', ref.provider, ref.model, msg);
    }
  }
  return Response.json({ code: 'error', message: errors.join(' | ') }, { status: 502 });
}
