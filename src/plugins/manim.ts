// Manim animator plugin: the tutor writes a Manim Community scene, this renders it on this computer
// (python -m manim) into .data/manim/<id>/ and the chat shows it with [manim:<id>].
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { generateText } from 'ai';
import { modelChain } from '@/lib/models';
import { tool, jsonSchema } from 'ai';
import { python, manimStatus, withTex } from '@/lib/extensions';

export const MANIM_DIR = path.join(process.cwd(), '.data', 'manim');

// model-written code runs on the learner's computer: allow only what an animation needs
const BANNED = /\b(import\s+(?!manim\b|numpy\b|math\b|random\b|itertools\b|functools\b)\w+|from\s+(?!manim\b|numpy\b|math\b|random\b|itertools\b|functools\b)\w+\s+import|__import__|exec\s*\(|eval\s*\(|compile\s*\(|open\s*\(|subprocess|os\.|sys\.|shutil|pathlib|socket|requests|urllib|globals\s*\(|getattr\s*\(|setattr\s*\(|__\w+__)/;

type Job = { id: string; title: string; status: 'rendering' | 'fixing' | 'done' | 'failed'; progress: number; attempt: number; error?: string; at: number };
const jobs = new Map<string, Job>();
const metaPath = (id: string) => path.join(MANIM_DIR, id, 'meta.json');
const save = (j: Job) => { try { fs.writeFileSync(metaPath(j.id), JSON.stringify(j)); } catch {} };

/** check the code before it runs: '' when fine, else the reason */
export function checkCode(code: string, latex: boolean) {
  if (!/class\s+Main\s*\(\s*\w*Scene\s*\)/.test(code)) return 'The scene class must be named Main, e.g. class Main(Scene):';
  const bad = code.match(BANNED); if (bad) return `Not allowed in an animation: "${bad[0]}". Use only manim, numpy, math, random.`;
  if (!latex && /\b(MathTex|Tex|Matrix|DecimalNumber|Integer)\s*\(|include_numbers\s*=\s*True|add_coordinates\s*\(/.test(code)) return 'LaTeX is not installed here: use Text() instead of MathTex/Tex/DecimalNumber, and no numbered axes. Write formulas as Text("a² + b² = c²").';
  return '';
}

/** start a render in the background; the chat card polls its status */
export async function startManim(code: string, title = '') {
  const m = await manimStatus();
  if (!m.manim) return { ok: false as const, error: 'Manim is not installed on this computer (+ → Skills & plugins → Manim animator → Install).' };
  const why = checkCode(code, m.latex); if (why) return { ok: false as const, error: why };
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  fs.mkdirSync(path.join(MANIM_DIR, id), { recursive: true });
  const j: Job = { id, title: title.slice(0, 80), status: 'rendering', progress: 0, attempt: 1, at: Date.now() };
  jobs.set(id, j); save(j);
  runJob(j, code, m.latex).catch((e) => { j.status = 'failed'; j.error = String(e?.message || e); save(j); });
  return { ok: true as const, id };
}

export function jobStatus(id: string): Job | null {
  const j = jobs.get(id); if (j) return j;
  try { const d = JSON.parse(fs.readFileSync(metaPath(id), 'utf8')); if (d.status === 'rendering' || d.status === 'fixing') { d.status = 'failed'; d.error = 'Interrupted (the server restarted).'; } return d; } catch { return null; }
}
export const jobCode = (id: string) => { try { return fs.readFileSync(path.join(MANIM_DIR, id, 'scene.py'), 'utf8'); } catch { return ''; } };

export async function retryJob(id: string) {
  const j = jobStatus(id); const code = jobCode(id); if (!j || !code) return { error: 'not found' };
  const m = await manimStatus(); const nj: Job = { ...j, status: 'rendering', progress: 0, attempt: 1, error: undefined, at: Date.now() };
  jobs.set(id, nj); save(nj); runJob(nj, code, m.latex, j.error).catch(() => {});
  return { ok: true };
}

async function runJob(j: Job, code0: string, latex: boolean, lastError?: string) {
  let code = code0;
  if (lastError) { j.status = 'fixing'; save(j); code = (await fixCode(code, lastError, latex)) || code; }
  for (let attempt = 1; attempt <= 3; attempt++) {
    j.attempt = attempt; j.status = 'rendering'; j.progress = 0; save(j);
    const r = await render(j, code);
    if (r.ok) { j.status = 'done'; j.progress = 1; save(j); return; }
    j.error = r.error;
    if (attempt === 3) break;
    j.status = 'fixing'; save(j);
    const fixed = await fixCode(code, r.error, latex);
    if (!fixed || checkCode(fixed, latex)) break;
    code = fixed;
  }
  j.status = 'failed'; save(j);
}

async function render(j: Job, code: string): Promise<{ ok: boolean; error: string }> {
  const p = await python(); if (!p) return { ok: false, error: 'Python not found' };
  const dir = path.join(MANIM_DIR, j.id);
  fs.rmSync(path.join(dir, 'media'), { recursive: true, force: true });
  fs.writeFileSync(path.join(dir, 'scene.py'), /^\s*from manim import/.test(code) ? code : 'from manim import *\n' + code);
  const total = Math.max(1, (code.match(/self\.(play|wait)\s*\(/g) || []).length);
  return new Promise((res) => {
    const ch = spawn(p, ['-m', 'manim', 'render', '-qm', '--disable_caching', '--media_dir', 'media', '-o', 'out', 'scene.py', 'Main'], { cwd: dir, windowsHide: true, env: withTex() });
    let log = ''; const kill = setTimeout(() => ch.kill(), 240000);
    const on = (b: Buffer) => {
      const t = b.toString(); log = (log + t).slice(-20000);
      const all = [...t.matchAll(/Animation\s+(\d+)\b[^\r\n%]*?(\d{1,3})%/g)]; const last = all[all.length - 1];
      if (last) j.progress = Math.min(0.99, (Number(last[1]) + Number(last[2]) / 100) / total);
    };
    ch.stdout.on('data', on); ch.stderr.on('data', on);
    ch.on('error', (e) => { clearTimeout(kill); res({ ok: false, error: e.message }); });
    ch.on('close', (codeNum) => {
      clearTimeout(kill);
      const mp4 = findMp4(dir);
      if (codeNum === 0 && mp4) return res({ ok: true, error: '' });
      const tail = log.split(/\r?\n/).filter((l) => /Error|Exception|Traceback|line \d+|│/.test(l)).slice(-25).join('\n') || log.slice(-2000);
      res({ ok: false, error: tail.replace(/\x1b\[[0-9;]*m/g, '').slice(-2500) });
    });
  });
}

async function fixCode(code: string, error: string, latex: boolean) {
  for (const { model } of modelChain('default', 'chat').slice(0, 2)) {
    try {
      const { text } = await generateText({ model, maxOutputTokens: 6000, prompt: `This Manim Community scene failed to render. Fix it.
${MANIM_GUIDE}
${latex ? '' : 'LaTeX is NOT installed: no MathTex/Tex/DecimalNumber/numbered axes; use Text().'}
ERROR:
${error.slice(-2500)}
CODE:
${code}
Reply with ONLY the full corrected Python file, no explanation.` });
      const c = text.replace(/^[\s\S]*?```(?:python)?\s*\n/, '').replace(/```[\s\S]*$/, '').trim() || text.trim();
      if (/class\s+Main/.test(c)) return c;
    } catch {}
  }
  return null;
}

export function findMp4(dir: string): string | null {
  try {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name === 'partial_movie_files') continue; const r = findMp4(f); if (r) return r; }
      else if (e.name.endsWith('.mp4')) return f;
    }
  } catch {}
  return null;
}

export const MANIM_GUIDE = `Write a Manim Community (v0.18+) scene in Python: "from manim import *" then "class Main(Scene):" with construct(self).
Rules: 8–25 seconds; 3–6 clear beats with self.play(...) and self.wait(0.5–1); big readable text (font_size ≥ 28); keep everything inside the frame (x in [-7,7], y in [-4,4]) and arrange with .next_to / .to_edge / VGroup.arrange; clear or FadeOut old objects before new ones; colors BLUE, YELLOW, RED, GREEN, WHITE on the default black background.
Good tools: Axes + plot(lambda x: ...), NumberPlane, Dot, Line, Arrow, Vector, Circle, Square, Polygon, Brace, ValueTracker + always_redraw for things that move with a value, Transform/ReplacementTransform, Create, Write, FadeIn, Indicate, MoveAlongPath, Rotate. ThreeDScene (class Main(ThreeDScene)) with ThreeDAxes, Surface, set_camera_orientation for 3D.
Only import manim, numpy (as np), math, random. No files, no network, no images.`;

export const manimTool = (latex: boolean) => tool({
  description: `Make a short math/physics animation video (Manim) that the student watches in the chat. Use it when motion shows the idea better than words (limits, derivatives, vectors, waves, transformations, geometry, orbits…), or when the student asks for an animation.
${MANIM_GUIDE}
${latex ? 'LaTeX is installed: MathTex(r"...") works for formulas.' : 'LaTeX is NOT installed: never use MathTex, Tex, Matrix, DecimalNumber or numbered axes; write formulas with Text("f(x) = x²") and Unicode.'}
If the result is an error, fix the code and call again. On success the video renders in the background (the student sees a progress card, and it opens in the canvas when ready; failed renders are fixed automatically): put the returned marker alone on its own line in your reply, then explain what to watch for.`,
  inputSchema: jsonSchema<{ title: string; code: string }>({ type: 'object', properties: { title: { type: 'string' }, code: { type: 'string', description: 'Full Python file with class Main(Scene)' } }, required: ['title', 'code'], additionalProperties: false }),
  execute: async ({ title, code }) => { const r = await startManim(code, title); return r.ok ? { ok: true, marker: `[manim:${r.id}]` } : r; }
});
