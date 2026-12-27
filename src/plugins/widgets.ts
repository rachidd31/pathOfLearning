// Interactive widgets: the tutor writes a small self-contained page (plain HTML/canvas) or a manim-web scene
// (Manim in the browser, draggable/clickable). Stored in .data/widgets/<id>/, served sandboxed by /api/widgets/<id>,
// (or a private Vercel Blob on a hosted demo, see lib/artifact-store), shown in the chat as a card and opened in the canvas. A page that throws is sent back to the model to fix.
import 'server-only';
import { tool, jsonSchema, generateText } from 'ai';
import { modelChain } from '@/lib/models';
import { readText, writeText } from '@/lib/artifact-store';
import { redact } from '@/lib/visitor-key';

export type WidgetKind = 'html' | 'manim-web';
export type WidgetMeta = { id: string; title: string; kind: WidgetKind; version: number; at: number; fixes: number };
export const validId = (id: string) => /^[a-z0-9]{4,30}$/.test(id);

export async function readWidget(id: string): Promise<(WidgetMeta & { code: string }) | null> {
  if (!validId(id)) return null;
  try {
    const meta = await readText(`widgets/${id}/meta.json`); if (!meta) return null;
    const m = JSON.parse(meta) as WidgetMeta; const code = await readText(`widgets/${id}/v${m.version}.txt`);
    return code === null ? null : { ...m, code };
  } catch { return null; }
}
async function write(m: WidgetMeta, code: string) {
  await writeText(`widgets/${m.id}/v${m.version}.txt`, code); // the code first: meta never points at a missing version
  await writeText(`widgets/${m.id}/meta.json`, JSON.stringify(m));
}
const clean = (code: string) => code.replace(/^\s*```[a-z]*\s*\n/i, '').replace(/\n```\s*$/, '').trim();

export async function saveWidget(kind: WidgetKind, title: string, code: string) {
  const c = clean(code);
  if (c.length > 250_000) return { ok: false as const, error: 'Too big (max 250 KB). Make it simpler.' };
  if (kind === 'html' && !/<(html|body|canvas|svg|div|script)/i.test(c)) return { ok: false as const, error: 'Send a full HTML page.' };
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  await write({ id, title: title.slice(0, 80) || 'Interactive', kind, version: 1, at: Date.now(), fixes: 0 }, c);
  return { ok: true as const, id };
}

/* ---------- the page served in the sandboxed iframe ---------- */
// browser extensions inject scripts into every frame and they fail in a sandbox: those errors are not the widget's
const REPORT = `<script>(function(){var ext=function(x){return /(chrome|moz|safari|edge)-extension:\\/\\//.test(String(x||''))};var s=function(m){if(ext(m))return;try{parent.postMessage({type:'cs-widget-error',message:String(m).slice(0,3000)},'*')}catch(e){}};
addEventListener('error',function(e){if(ext(e.filename))return;s((e.error&&e.error.stack)||e.message)});addEventListener('unhandledrejection',function(e){s((e.reason&&e.reason.stack)||e.reason)});
addEventListener('load',function(){setTimeout(function(){parent.postMessage({type:'cs-widget-ok'},'*')},600)});})();</script>`;

export function widgetPage(w: WidgetMeta & { code: string }, origin: string) {
  if (w.kind === 'html') {
    const html = /<head[^>]*>/i.test(w.code) ? w.code.replace(/<head[^>]*>/i, (h) => h + REPORT) : REPORT + w.code;
    return { html, csp: "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; worker-src blob:; form-action 'none'" };
  }
  const lib = `${origin}/vendor/manim-web/manim-web.browser.js`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${REPORT}
<style>html,body{margin:0;height:100%;background:#111;color:#eee;font-family:system-ui,sans-serif;overflow:hidden}body{display:flex;flex-direction:column}#stage{position:relative;flex:1 1 0;min-height:0;overflow:hidden}#stage>canvas{position:absolute;left:0;top:0}#ui{flex:none;display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:0 8px}#ui:not(:empty){padding:6px 8px;border-top:1px solid #333}#ui button,#ui input{font:600 13px system-ui}</style></head>
<body><div id="stage"></div><div id="ui"></div><script type="module">
const container = document.getElementById('stage'); const ui = document.getElementById('ui');
const W = container.clientWidth || innerWidth, H = container.clientHeight || innerHeight;
// the Manim frame (x ∈ [-7,7], y ∈ [-4,4]) always fits, whatever the canvas shape
const FIT = W / H >= 14 / 8 ? { width: W, height: H, frameHeight: 8, frameWidth: 8 * W / H } : { width: W, height: H, frameWidth: 14, frameHeight: 14 * H / W };
try {
  const lib = await import(${JSON.stringify(lib)});
  // remember every scene, then keep its updaters running so sliders and dragged points redraw live
  const scenes = [];
  class Scene extends lib.Scene {
    // the canvas follows the stage size (controls added under it shrink it) and the 14×8 Manim frame always stays fully visible
    constructor(el, opts = {}) {
      super(el, { ...opts, autoResize: true });
      scenes.push(this);
      try { const c = this.camera; c.frameWidth = 14; c.frameHeight = 8; c.aspectMode = 'contain'; this.resize(container.clientWidth, container.clientHeight); } catch (e) {}
    }
    // forgive the Python habit play(anim, { runTime }) / run_time=: options become the duration, never an "animation"
    play(...args) {
      const anims = args.filter((x) => x && typeof x.begin === 'function');
      const opt = args.find((x) => x && typeof x.begin !== 'function' && typeof x === 'object');
      const rt = opt && (opt.runTime ?? opt.run_time ?? opt.duration);
      if (rt > 0) for (const an of anims) { try { an.duration = rt; } catch (e) {} }
      return anims.length ? super.play(...anims) : Promise.resolve();
    }
  }
  const M = { ...lib, Scene };
  await (async (M, container, ui, W, H, FIT) => {
${w.code}
  })(M, container, ui, W, H, FIT);
  for (const s of scenes) s.wait(1e9);
} catch (e) { parent.postMessage({ type: 'cs-widget-error', message: String((e && e.stack) || e).slice(0, 3000) }, '*'); }
</script></body></html>`;
  const o = origin, cdn = 'https://cdn.jsdelivr.net';
  return { html, csp: `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob: ${o} ${cdn}; style-src 'unsafe-inline' ${o} ${cdn}; img-src data: blob: ${o}; font-src data: ${o} ${cdn}; connect-src ${o} ${cdn} data: blob:; worker-src blob: ${o} ${cdn}; media-src data: blob:` };
}

/* ---------- guides for the model ---------- */
export const HTML_GUIDE = `ONE self-contained HTML page (inline <style> and <script>, no external files, no network, no fetch: it runs in a locked sandbox).
Make it something the student DOES: sliders, draggable points, buttons, inputs, a live readout of the numbers, and a one-line instruction at the top ("Drag the point and watch…").
Use <canvas> or inline <svg>; requestAnimationFrame for motion. Clear, big, mobile friendly (pointer events), readable on a white background, neo-brutalist touches (2px black borders, hard shadows) welcome.
Keep the physics/math correct; label axes and units. Under 400 lines.`;

export const MANIM_WEB_GUIDE = `Write the BODY of an async function (M, container, ui, W, H, FIT) — no imports. M is the manim-web module (Manim in TypeScript, runs in the browser, camelCase options).
Start: const scene = new M.Scene(container, { ...FIT, backgroundColor: '#111111' }); (FIT sizes the canvas and keeps the frame x ∈ [-7,7], y ∈ [-4,4] fully visible)
Objects: new M.Circle({ radius: 1, color: M.BLUE }), M.Square({ sideLength: 2 }), M.Dot({ point: [x, y, 0], color: M.YELLOW }), M.Line({ start: [..], end: [..] }), M.Arrow({ start, end }), M.Text({ text: 'Hi', fontSize: 36 }), M.MathTex({ latex: 'a^2+b^2=c^2' }), M.Polygon(...), M.NumberPlane(), M.Axes({ xRange: [-4, 4, 1], yRange: [-2, 6, 1], xLength: 8, yLength: 5 }); const g = axes.plot((x) => x * x, { color: M.YELLOW }); axes.coordsToPoint(x, y) → [x, y, 0].
Methods: obj.moveTo([x,y,0]), obj.shift([dx,dy,0]), obj.nextTo(other, M.UP), obj.toEdge(M.UP), obj.setColor(c), obj.scale(k), obj.addUpdater((m) => {...}), scene.add(...), scene.remove(...).
Animations: await scene.play(new M.Create(obj)); new M.Write(text); new M.FadeIn(obj); new M.FadeOut(obj); new M.Transform(a, b); await scene.wait(1). play() takes ONLY animations: set the time inside each one, new M.FadeIn(obj, { duration: 0.5 }) (no runTime/run_time argument).
Live values: const t = new M.ValueTracker(1); t.getValue(); M.alwaysRedraw(() => axes.plot((x) => t.getValue() * x * x, { color: M.BLUE })).
Interaction (the point of this plugin): const s = new M.Slider(scene, { min: 0, max: 5, value: 1, center: [0, -3.2, 0], length: 4, tracker: t, onChange: (v) => {...} }); scene.add(s); const p = new M.MovablePoint(scene, { point: [1, 1, 0], color: M.YELLOW, onChange: (pos) => {...} }); p.constrainToFunction((x) => x * x); scene.add(p); (Slider and MovablePoint must be added with scene.add, like any object; alwaysRedraw(...) results too.) new M.Draggable(mobject, scene, { onDrag: (m, p) => {...} }); new M.Clickable(mobject, scene, { onClick: () => {...} }).
HTML controls are fine too: append buttons/inputs/readouts to ui (a bar under the canvas; the canvas shrinks to make room, nothing overlaps).
The visible frame is exactly x ∈ [-7, 7], y ∈ [-4, 4]. Layout: keep a free strip for each control (an in-scene Slider at y ≈ -3.5 with nothing else below y = -2.9; titles at y ≈ 3.5); never place labels on top of a slider, a movable point or another label; prefer HTML controls in ui when there are more than two. Keep it simple and correct: first build the static picture, then the interaction, then an optional short intro animation. Tell the student what to drag or slide.`;

/* ---------- tools ---------- */
const describe = (k: WidgetKind) => k === 'html'
  ? `Build an interactive widget the student plays with in the canvas: a simulation, a manipulable diagram, a mini-lab, a calculator, a sorting/matching activity — any subject (physics, chemistry, biology, economics, geometry, code…). Use it when doing beats reading, or when the student asks for an interactive / simulation / "let me try".\n${HTML_GUIDE}`
  : `Build an interactive Manim scene that runs live in the browser (manim-web): math and physics with draggable points, sliders and animated transforms (functions, derivatives, vectors, geometry proofs, transformations, waves). Prefer it over manim_animation when the student should touch and explore rather than watch a video.\n${MANIM_WEB_GUIDE}`;
export const widgetTool = (kind: WidgetKind) => tool({
  description: `${describe(kind)}\nOn success put the returned marker alone on its own line in your reply (the student sees a card and it opens in the canvas), then say in one or two lines what to try. If it errors later, the app sends it back to be fixed automatically.`,
  inputSchema: jsonSchema<{ title: string; code: string }>({ type: 'object', properties: { title: { type: 'string' }, code: { type: 'string', description: kind === 'html' ? 'The full HTML page' : 'Body of async (M, container, ui, W, H, FIT) => { … }' } }, required: ['title', 'code'], additionalProperties: false }),
  execute: async ({ title, code }) => { const r = await saveWidget(kind, title, code); return r.ok ? { ok: true, marker: `[widget:${r.id}]` } : r; }
});

/** a page that threw: the model rewrites it, saved as a new version */
export async function fixWidget(id: string, error: string) {
  const w = await readWidget(id); if (!w) return { error: 'not found' };
  let last = '';
  for (const { model } of modelChain('default', 'chat').slice(0, 2)) {
    try {
      const { text } = await generateText({ model, maxOutputTokens: 12000, prompt: `This ${w.kind === 'html' ? 'interactive HTML page' : 'manim-web scene'} fails in the browser. Fix it and keep what it teaches.
${w.kind === 'html' ? HTML_GUIDE : MANIM_WEB_GUIDE}
ERROR:
${error.slice(-2500)}
CODE:
${w.code}
Reply with ONLY the full corrected ${w.kind === 'html' ? 'HTML page' : 'function body'}, no explanation.` });
      const fenced = text.match(/```[a-z]*\s*\n([\s\S]*?)```/i); const c = clean(fenced ? fenced[1] : text);
      if (c.length > 20) { const m: WidgetMeta = { ...w, version: w.version + 1, fixes: w.fixes + 1, at: Date.now() }; await write(m, c); return { ok: true, version: m.version }; }
    } catch (e) { last = redact(e); console.error('[widget fix]', last); }
  }
  return { error: `Could not fix it automatically${last ? `: ${last.slice(0, 200)}` : ' (no model answered)'}.` };
}
