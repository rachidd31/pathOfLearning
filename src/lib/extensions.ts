// Skills (SKILL.md teaching recipes in /skills) and plugins (tools the tutor can call) in one registry:
// listed in the + menu and the "/" menu, switched on/off, and set up (plugins that need software on this computer).
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { listSkills } from '@/lib/skills';
import { readConfig, searchKey } from '@/lib/config';

const FILE = path.join(process.cwd(), '.data', 'extensions.json');
type Saved = { disabled: string[] };
export function readExt(): Saved { try { return { disabled: [], ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch { return { disabled: [] }; } }
function writeExt(s: Saved) { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(s, null, 2)); }
export const isOn = (id: string) => !readExt().disabled.includes(id);
export function setOn(id: string, on: boolean) { const s = readExt(); s.disabled = s.disabled.filter((x) => x !== id); if (!on) s.disabled.push(id); writeExt(s); }

/* ---------- python + manim on this computer ---------- */
const run = (cmd: string, args: string[], timeout = 15000) => new Promise<{ ok: boolean; out: string }>((res) => {
  execFile(cmd, args, { timeout, windowsHide: true }, (err, stdout, stderr) => res({ ok: !err, out: String(stdout || '') + String(stderr || '') }));
});
let py: { cmd: string; at: number } | null = null;
export async function python() {
  if (py && Date.now() - py.at < 60_000) return py.cmd || null;
  const cands = process.env.PYTHON ? [process.env.PYTHON] : process.platform === 'win32' ? ['py', 'python', 'python3', ...winPythons()] : ['python3', 'python'];
  for (const c of cands) { const r = await run(c, ['--version']); if (r.ok && /Python 3/.test(r.out)) { py = { cmd: c, at: Date.now() }; return c; } }
  py = { cmd: '', at: Date.now() }; return null;
}
// Windows: a Python installed after the server started is not on its PATH yet: look where installers put it
function winPythons() {
  const out: string[] = [];
  for (const base of [path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python'), 'C:\\Program Files', 'C:\\Program Files\\Python']) {
    try { for (const d of fs.readdirSync(base)) if (/^Python3\d+/i.test(d)) out.push(path.join(base, d, 'python.exe')); } catch {}
  }
  return out.filter((f) => fs.existsSync(f)).sort().reverse();
}
/** folder of latex(.exe) when it is not on PATH yet (MiKTeX just installed) */
export function texDir(): string | null {
  if (process.platform !== 'win32') return null;
  for (const d of [path.join(process.env.LOCALAPPDATA || '', 'Programs', 'MiKTeX', 'miktex', 'bin', 'x64'), 'C:\\Program Files\\MiKTeX\\miktex\\bin\\x64']) if (fs.existsSync(path.join(d, 'latex.exe'))) return d;
  return null;
}
export const withTex = () => { const d = texDir(); return d ? { ...process.env, PATH: `${d}${path.delimiter}${process.env.PATH || ''}` } : process.env; };
let manimCheck: { at: number; v: { python: string | null; manim: string | null; latex: boolean } } | null = null;
export async function manimStatus(fresh = false) {
  if (!fresh && manimCheck && Date.now() - manimCheck.at < 30_000) return manimCheck.v;
  const p = await python(); let manim: string | null = null; let latex = false;
  if (p) { const r = await run(p, ['-m', 'manim', '--version'], 30000); if (r.ok) manim = (r.out.match(/v?\d+\.\d+(\.\d+)?/) || ['installed'])[0]; }
  latex = (await run('latex', ['--version'])).ok || !!texDir();
  manimCheck = { at: Date.now(), v: { python: p, manim, latex } }; return manimCheck.v;
}
const jobs: Record<string, { running: boolean; log: string; code: number | null }> = {};
function step(j: { log: string }, cmd: string, args: string[], env?: NodeJS.ProcessEnv) {
  return new Promise<number>((res) => {
    j.log += `\n$ ${cmd} ${args.join(' ')}\n`;
    const ch = spawn(cmd, args, { windowsHide: true, env: env || process.env });
    const add = (b: Buffer) => { j.log = (j.log + b.toString()).slice(-8000); };
    ch.stdout.on('data', add); ch.stderr.on('data', add);
    ch.on('close', (code) => res(code ?? -1)); ch.on('error', (e) => { j.log += e.message + '\n'; res(-1); });
  });
}
/** one click: Python (Windows: winget) → pip install manim; or 'latex': MiKTeX (Windows: winget) for formulas */
export async function install(id: string) {
  if (id !== 'manim' && id !== 'latex') return { error: 'nothing to install' };
  if (jobs[id]?.running) return jobs[id];
  const j: { running: boolean; log: string; code: number | null } = (jobs[id] = { running: true, log: '', code: null });
  (async () => {
    try {
      if (id === 'latex') {
        if (process.platform !== 'win32') { j.log += 'Install TeX Live with your package manager (e.g. sudo apt install texlive texlive-latex-extra dvisvgm), then click Check again.'; j.code = 1; return; }
        let c = await step(j, 'winget', ['install', '-e', '--id', 'MiKTeX.MiKTeX', '--accept-package-agreements', '--accept-source-agreements', '--silent']);
        const d = texDir(); if (d) { await step(j, path.join(d, 'initexmf.exe'), ['--set-config-value=[MPM]AutoInstall=1']); c = 0; }
        j.code = c; return;
      }
      let p = await python();
      if (!p && process.platform === 'win32') { py = null; await step(j, 'winget', ['install', '-e', '--id', 'Python.Python.3.12', '--accept-package-agreements', '--accept-source-agreements', '--silent']); py = null; p = await python(); }
      if (!p) { j.log += '\nPython 3 was not found. Install it from python.org (tick "Add to PATH"), restart npm run dev, then click Install again.'; j.code = 1; return; }
      j.code = await step(j, p, ['-m', 'pip', 'install', '--upgrade', 'manim']);
    } finally { j.running = false; manimCheck = null; }
  })();
  return j;
}
export const job = (id: string) => jobs[id] || null;

/* ---------- registry ---------- */
export type Ext = { id: string; kind: 'skill' | 'plugin'; name: string; description: string; icon: string; on: boolean; ready: boolean; status: string; setup?: string; installable?: boolean; latexInstallable?: boolean };

export async function listExtensions(): Promise<Ext[]> {
  const off = new Set(readExt().disabled);
  const skills: Ext[] = listSkills().map((s) => ({ id: s.name, kind: 'skill', name: s.name.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase()), description: s.description, icon: 'Sparkles', on: !off.has(s.name), ready: true, status: 'ready' }));
  const m = await manimStatus();
  const cfg = readConfig();
  const searchOk = cfg.search.provider !== 'none' && !!searchKey(cfg, cfg.search.provider);
  const plugins: Ext[] = [
    { id: 'manim', kind: 'plugin', name: 'Manim animator', icon: 'Clapperboard', description: 'Math and physics animations in the 3Blue1Brown style, rendered as short videos in the chat. Runs Manim Community on this computer.',
      on: !off.has('manim'), ready: !!m.manim, installable: !m.manim, latexInstallable: !!m.manim && !m.latex,
      status: !m.python ? `Needs Python 3: click Install${process.platform === 'win32' ? ' (installs Python with winget, then manim)' : ''}` : !m.manim ? 'Needs the manim package: click Install' : `Manim ${m.manim} · ${m.latex ? 'LaTeX found (formulas on)' : 'no LaTeX (formulas as plain text)'}`,
      setup: 'python -m pip install manim' },
    { id: 'notes', kind: 'plugin', name: 'Handwritten notes', icon: 'NotebookPen', description: 'Notability-style study notes: paper, handwriting, colored pens, highlights, boxes, mnemonics, tables, pathways, post-its. Draw on them, print to PDF, turn boxes into cards.', on: !off.has('notes'), ready: true, status: 'ready (built in)' },
    { id: 'explore', kind: 'plugin', name: 'Interactive lessons', icon: 'Sparkles', description: 'Brilliant-style lessons: screens with polished widgets (neural networks, functions, vectors, probability, sorting, graphs), predictions and goals.', on: !off.has('explore'), ready: true, status: 'ready (built in)' },
    { id: 'manim-web', kind: 'plugin', name: 'Manim web (interactive)', icon: 'MousePointerClick', description: 'Manim scenes that run live in the browser: drag points, move sliders, watch the math react. No install.', on: !off.has('manim-web'), ready: true, status: 'ready (built in)' },
    { id: 'widget', kind: 'plugin', name: 'Interactive widget', icon: 'Shapes', description: 'Simulations, mini-labs and manipulable diagrams for any subject, made on the fly and opened in the canvas.', on: !off.has('widget'), ready: true, status: 'ready (built in)' },
    { id: 'memory', kind: 'plugin', name: 'Memory workspace', icon: 'Brain', description: 'Save cards and QCM into folders, make and change games (Med Mnemonic).', on: !off.has('memory'), ready: true, status: 'ready' },
    { id: 'search', kind: 'plugin', name: 'Web search', icon: 'Globe', description: 'Lets the tutor look up current facts and sources.', on: !off.has('search'), ready: searchOk, status: searchOk ? `ready (${cfg.search.provider})` : 'Needs a search key: Settings → Models & services' }
  ];
  return [...plugins, ...skills];
}
