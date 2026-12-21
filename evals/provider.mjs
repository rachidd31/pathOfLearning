// promptfoo provider: sends a conversation to the running app (/api/tutor) exactly like the UI does.
// Uses the real rulebook (src/lib/tutor-rules.js), real tools (update_state, load_skill) and your model settings.
import fs from 'node:fs';
import path from 'node:path';

const src = fs.readFileSync(path.resolve(import.meta.dirname, '../src/lib/tutor-rules.js'), 'utf8');
const { RULES } = await import('data:text/javascript,' + encodeURIComponent(src));
const URL_ = process.env.EVAL_URL || 'http://localhost:3000';

const ctx = (turn, extra = '') => `[CONTEXT — not from the student]
Screen: chat. Interests: football, music. Ride: turn=${turn}.
Student settings (set by the student): reply language=same as the student; answer length=telegraphic.${extra ? '\n' + extra : ''}
[STUDENT]`;

export default class TutorProvider {
  id() { return 'concept-surgeon-tutor'; }
  async callApi(prompt, context) {
    const history = context?.vars?.history || []; // [{role, content}] earlier turns
    const msgs = [...history.map((m) => ({ ...m }))];
    const last = ctx(history.filter((m) => m.role === 'user').length + 1, context?.vars?.context) + '\n' + prompt; // vars.context: extra lines, e.g. active talents
    msgs.push({ role: 'user', content: last });
    msgs[0] = { role: 'user', content: RULES + '\n\n---\n' + msgs[0].content };
    const t0 = Date.now();
    const r = await fetch(URL_ + '/api/tutor', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: msgs, task: 'chat' }) });
    if (!r.ok) return { error: `HTTP ${r.status}: ${await r.text()}` };
    const output = await r.text();
    return { output, metadata: { ms: Date.now() - t0 } };
  }
}
