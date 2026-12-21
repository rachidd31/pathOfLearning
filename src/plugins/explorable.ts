// Explorable lessons (Brilliant-style): the tutor writes a lesson as JSON (screens + widgets + questions);
// our own polished components draw it, so every lesson looks and moves the same and the model cannot break it.
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { tool, jsonSchema } from 'ai';

const DIR = path.join(process.cwd(), '.data', 'explorables');
export const validId = (id: string) => /^[a-z0-9]{4,30}$/.test(id);
const TYPES = ['neural-net', 'function-plot', 'vectors', 'probability', 'array-sort', 'graph-path'];

export function readLesson(id: string) { try { return JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8')); } catch { return null; } }
export function saveLesson(lesson: any) {
  if (!lesson || !Array.isArray(lesson.steps) || !lesson.steps.length) return { ok: false as const, error: 'lesson.steps must be a non-empty array' };
  const steps = lesson.steps.slice(0, 14);
  for (const [k, s] of steps.entries()) {
    if (s.widget && !TYPES.includes(s.widget.type)) return { ok: false as const, error: `step ${k + 1}: unknown widget type "${s.widget.type}". Use one of ${TYPES.join(', ')}.` };
    if (s.ask?.kind === 'choice' && (!Array.isArray(s.ask.options) || !Number.isInteger(s.ask.answer) || s.ask.answer < 0 || s.ask.answer >= s.ask.options.length)) return { ok: false as const, error: `step ${k + 1}: a choice needs options and a valid answer index` };
    if (s.ask?.kind === 'goal' && !s.ask.check) return { ok: false as const, error: `step ${k + 1}: a goal needs check {key, op, value}` };
  }
  const json = JSON.stringify({ title: String(lesson.title || 'Lesson').slice(0, 90), steps, at: Date.now() });
  if (json.length > 200_000) return { ok: false as const, error: 'lesson too big' };
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, id + '.json'), json);
  return { ok: true as const, id };
}

export const EXPLORABLE_GUIDE = `A lesson = { title, steps: [step…] } with 4–9 steps. Rhythm (like Brilliant): hook with the widget → the learner acts → predict → reveal → name the idea → a goal to reach → a final check. One idea per step, text ≤ 3 short sentences ($…$ math allowed). Ask something in most steps.
step = { title?, text, widget?, ask?, reveal? }
- widget stays on screen for the following steps (with what the learner did) until a step defines a new one.
- ask = { kind: "choice", q, options: [2–4 strings], answer: index, explain, hint? }  (predict before seeing is the best kind)
      | { kind: "goal", q: "Make the output above 0.9", check: { key, op: ">"|">="|"<"|"<="|"~"|"==", value } (or an array of them), explain, hint }
- reveal: true → after the right answer, the widget plays its animation (neural-net forward pass).
- PREDICT steps: put the widget being predicted IN that step with "hideUntilAnswered": true (it appears after the answer), so the learner cannot read the answer off an older chart. A step without its own widget shows the previous one dimmed as "previous experiment" while the question is open.
- The question must be about what the learner sees (or will see) in the widget of that step; never ask about a setup the widget does not show.
Widgets (pick what fits; numbers keep them on screen):
- { type: "neural-net", layers: [2,3,1], activation: "sigmoid"|"relu"|"tanh", inputs: [0.5,0.8], weights?: [[[w…]…]…] (per layer: [to][from]), biases?, editable?: "all"|"none"|["0.1.0"…] (layer.to.from), select?: "0.0.1" (pre-selected weight), data?: [[x1,x2,y]…] (enables Train buttons + loss curve; e.g. XOR, AND), lr?, labels?: { inputs: ["hours","sleep"], outputs: ["pass"] }, caption? }
   state keys: output, loss, steps (training steps done), weight (selected weight), inputs
- { type: "function-plot", fn: "a*x^2 + b" (or fns: [{ fn, label }…]), params: { a: { min, max, value, label? } }, x: [-5,5], y: [-5,5], tangentAt?: 1 (draggable point + tangent line), area?: [0, "b"] (shaded integral; numbers or param names), points?: [[x,y]…] }
   state keys: each param, x, y, slope, area. Math: + - * / ^, sin cos tan exp log sqrt abs sigmoid relu tanh, pi, e.
- { type: "vectors", vectors: [{ id: "a", x: 3, y: 1 }, { id: "b", x: 1, y: 2 }], show: ["sum","difference","projection"], range: 5 }
   state keys: ax, ay, alen, bx, by, blen, dot, angle (degrees), sumx, sumy
- { type: "probability", outcomes: ["Heads","Tails"], probs?: [0.5,0.5] } or { type: "probability", dice: 2, sides: 6 } (sum of dice)
   state keys: n (trials), maxDeviation, freq_<outcome>
- { type: "array-sort", array: [5,2,8,1,9,3], algorithm: "bubble"|"insertion"|"selection", mode: "watch"|"swap" (learner sorts by swapping) }
   state keys: sorted (true/false → use op "==" value true), swaps, comparisons, step
- { type: "graph-path", nodes: [{ id: "A", x: 10, y: 50 }…] (x,y in 0–100), edges: [["A","B",4]…], algorithm: "bfs"|"dfs"|"dijkstra", start, goal, mode: "watch"|"pick" (learner clicks a path) }
   state keys (pick): cost, reached, optimal, best · (watch): step, done, visited
Make goals reachable with the controls you gave, and numbers that tell a story (e.g. XOR data for "why hidden layers").`;

export const explorableTool = () => tool({
  description: `Build a Brilliant-style interactive lesson (screens with polished widgets: neural networks, function plots, vectors, probability, sorting, graph search) that opens in the canvas. Use it when the student should learn by doing a concept that one of the widgets fits, or asks for an interactive lesson / "like Brilliant".
${EXPLORABLE_GUIDE}
On success put the returned marker alone on its own line in your reply, then one line on what they will do.`,
  inputSchema: jsonSchema<{ lesson: any }>({ type: 'object', properties: { lesson: { type: 'object', description: 'The lesson JSON: { title, steps: [...] }' } }, required: ['lesson'] }),
  execute: async ({ lesson }) => { const l = typeof lesson === 'string' ? (() => { try { return JSON.parse(lesson); } catch { return null; } })() : lesson; const r = saveLesson(l); return r.ok ? { ok: true, marker: `[explore:${r.id}]` } : r; }
});
