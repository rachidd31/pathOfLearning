'use client';
// Skills & plugins: the + menu panel (browse, switch on/off, install, use) and the "/" menu in the composer.
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAui, useAuiState } from '@assistant-ui/react';
import { X, Search, Sparkles, Clapperboard, Brain, Globe, Download, RefreshCw, Slash, Puzzle, MousePointerClick, Shapes, NotebookPen } from 'lucide-react';

const ICONS = { Sparkles, Clapperboard, Brain, Globe, MousePointerClick, Shapes, NotebookPen };
const Icon = ({ name, size = 16 }) => { const C = ICONS[name] || Puzzle; return <C size={size} />; };

let cache = null; const subs = new Set();
const load = async () => { try { const r = await fetch('/api/extensions').then((x) => x.json()); cache = r.items || []; subs.forEach((f) => f(cache)); } catch (e) {} return cache; };
export function useExtensions() {
  const [items, setItems] = useState(cache);
  useEffect(() => { subs.add(setItems); if (!cache) load(); return () => { subs.delete(setItems); }; }, []);
  return [items || [], load];
}
const post = (body) => fetch('/api/extensions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((x) => x.json());

const btn = 'inline-flex items-center gap-1.5 border-2 border-black bg-white px-2.5 py-1 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] hover:bg-[var(--cs-accent)] disabled:opacity-40';

function Card({ x, onUse, reload }) {
  const [busy, setBusy] = useState(false); const [log, setLog] = useState(''); const [open, setOpen] = useState(false); const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);
  const toggle = async () => { setBusy(true); const r = await post({ action: x.on ? 'disable' : 'enable', id: x.id }); if (r.items) { cache = r.items; subs.forEach((f) => f(cache)); } setBusy(false); };
  const install = async (what = x.id) => {
    setBusy(true); setOpen(true); const r = await post({ action: 'install', id: what }); if (r.error) { setLog(r.error); setBusy(false); return; }
    setLog(r.log || '');
    timer.current = setInterval(async () => {
      const s = await post({ action: 'status', id: what }); setLog(s.log || '');
      if (!s.running) { clearInterval(timer.current); setBusy(false); await post({ action: 'recheck', id: x.id }); reload(); }
    }, 1500);
  };
  return (
    <div className={`border-2 border-black bg-white shadow-[2px_2px_0_0_#000] ${x.on ? '' : 'opacity-70'}`}>
      <div className="flex items-start gap-2.5 p-2.5">
        <div className={`grid size-9 shrink-0 place-items-center border-2 border-black ${x.kind === 'plugin' ? 'bg-[var(--cs-second)]' : 'bg-[var(--cs-accent)]'}`}><Icon name={x.icon} /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><b>{x.name}</b><code className="border border-black px-1 font-mono text-[10px]">/{x.id}</code>
            <span className={`font-mono text-[10px] font-black uppercase ${x.ready ? 'text-emerald-700' : 'text-amber-700'}`}>{x.ready ? '● ready' : '● setup needed'}</span></div>
          <p className="mt-0.5 text-sm text-neutral-700">{x.description}</p>
          {x.kind === 'plugin' && <p className="mt-0.5 font-mono text-[10px] text-neutral-500">{x.status}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" className={btn} aria-pressed={x.on} onClick={toggle} disabled={busy}>{x.on ? 'On' : 'Off'}</button>
            <button type="button" className={btn} onClick={() => onUse(x.id)} disabled={!x.on}><Slash size={12} />Use</button>
            {x.installable && <button type="button" className={btn} onClick={() => install()} disabled={busy}><Download size={12} />{busy ? 'Installing…' : 'Install'}</button>}
            {x.latexInstallable && <button type="button" className={btn} title="LaTeX (MiKTeX) for real math formulas in animations. Big download." onClick={() => install('latex')} disabled={busy}><Download size={12} />{busy ? 'Installing…' : 'Add formulas (LaTeX)'}</button>}
            {x.kind === 'plugin' && !x.ready && <button type="button" className={btn} onClick={async () => { setBusy(true); await post({ action: 'recheck', id: x.id }); await reload(); setBusy(false); }} disabled={busy}><RefreshCw size={12} />Check again</button>}
            {x.setup && !x.ready && <button type="button" className="font-mono text-[10px] font-black uppercase underline" onClick={() => setOpen((o) => !o)}>{open ? 'Hide' : 'How to set up'}</button>}
          </div>
          {open && (
            <div className="mt-2 border-2 border-black bg-neutral-50 p-2 text-xs">
              {x.setup && <p>Manual setup, in a terminal: <code className="bg-white px-1">{x.setup}</code>. For formulas, also install MiKTeX (Windows) or TeX Live, then click Check again.</p>}
              {log && <pre className="mt-1.5 max-h-40 overflow-auto whitespace-pre-wrap bg-black p-2 text-[10px] text-green-300">{log}</pre>}
            </div>)}
        </div>
      </div>
    </div>);
}

export function ExtensionsPanel({ onClose, onUse }) {
  const [items, reload] = useExtensions(); const [tab, setTab] = useState('plugin'); const [q, setQ] = useState('');
  const f = q.trim().toLowerCase();
  const list = items.filter((x) => x.kind === tab && (!f || `${x.id} ${x.name} ${x.description}`.toLowerCase().includes(f)));
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/40 p-3" role="dialog" aria-modal="true" aria-label="Skills and plugins" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex max-h-[88svh] w-full max-w-2xl flex-col border-2 border-black bg-white shadow-[6px_6px_0_0_#000]">
        <div className="flex items-center gap-2 border-b-2 border-black bg-[var(--cs-accent)] px-3 py-2">
          <Puzzle size={17} /><b className="flex-1">Skills & plugins</b>
          <button type="button" aria-label="Close" onClick={onClose} className="grid size-8 place-items-center border-2 border-black bg-white hover:bg-red-200"><X size={15} /></button>
        </div>
        <div role="tablist" className="flex border-b-2 border-black">
          {[['plugin', 'Plugins', 'tools the tutor can run'], ['skill', 'Skills', 'teaching recipes']].map(([id, l, h], i) => (
            <button key={id} role="tab" aria-selected={tab === id} type="button" onClick={() => setTab(id)} className={`flex flex-1 flex-col items-center py-1.5 ${i ? 'border-l-2 border-black' : ''} ${tab === id ? 'bg-black text-[var(--cs-accent)]' : 'hover:bg-yellow-100'}`}>
              <span className="font-mono text-[11px] font-black uppercase">{l} · {items.filter((x) => x.kind === id).length}</span><span className={`text-[11px] ${tab === id ? 'text-white' : 'text-neutral-500'}`}>{h}</span>
            </button>))}
        </div>
        <div className="flex items-center gap-2 border-b-2 border-black px-3 py-2"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" aria-label="Search skills and plugins" className="min-w-0 flex-1 text-sm outline-none" /></div>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
          {list.map((x) => <Card key={x.id} x={x} onUse={(id) => { onUse(id); onClose(); }} reload={reload} />)}
          {!list.length && <p className="text-sm text-neutral-600">{items.length ? 'Nothing matches.' : 'Loading…'}</p>}
        </div>
        <p className="border-t-2 border-black px-3 py-2 text-xs text-neutral-600">Type <b>/</b> in the message box to use one. The tutor also uses switched-on ones by itself when they fit. Add skills as folders with a SKILL.md in <code>/skills</code>.</p>
      </div>
    </div>);
}

/* the picked /command lives here (a blue chip in the composer) until the message is sent */
// one picked command per composer: 'main' (the lesson chat) and 'aside' (the side chat)
export const SlashScope = createContext('main');
const slashToks = { main: null, aside: null }; const tokSubs = new Set();
const setTokIn = (scope, v) => { slashToks[scope] = v; tokSubs.forEach((f) => f(scope, v)); };
/** called when a message is sent: returns the picked command (and clears it) */
/* app commands that run here instead of going to the tutor (/map, /eli5, /save…), registered by the app */
let localCmds = []; const cmdSubs = new Set();
export const setLocalCommands = (list) => { localCmds = list; cmdSubs.forEach((f) => f(list)); };
const findLocal = (id) => localCmds.find((x) => x.id === id);
/** a click on a highlighted term: open the / list for that term */
let pendingTerm = '';
export const slashForTerm = (term) => { pendingTerm = String(term || '').trim().slice(0, 120); window.dispatchEvent(new CustomEvent('cs-slash-term', { detail: pendingTerm })); };
/** composer send: run an app command here; true when it was one */
export const runLocalSlash = (tok, text) => { const c = tok && findLocal(tok); if (!c) return false; if (c.disabled) { c.onDisabled?.(); return true; } c.run(String(text || '').trim()); return true; };
export const takeSlash = (scope = 'main') => { const t = slashToks[scope]; if (t) setTokIn(scope, null); return t; };

/** "/" menu above the composer: shows while the message is just "/word" */
export function SlashMenu() {
  const scope = useContext(SlashScope); const aside = scope === 'aside';
  const aui = useAui(); const text = useAuiState((s) => s.composer.text);
  const [ext] = useExtensions(); const [hi, setHi] = useState(0); const [closed, setClosed] = useState('');
  const [cmds, setCmds] = useState(localCmds); useEffect(() => { cmdSubs.add(setCmds); return () => { cmdSubs.delete(setCmds); }; }, []);
  const items = useMemo(() => aside ? ext : [...cmds.map((c) => ({ on: true, ready: true, local: true, ...c })), ...ext.filter((x) => !cmds.some((c) => c.id === x.id))], [cmds, ext, aside]);
  const [term, setTerm] = useState('');
  // "Use" in the Skills & plugins panel: the chip goes in the composer the panel was opened from
  useEffect(() => { const f = (e) => { if ((e.detail?.scope || 'main') !== scope) return; setTok(e.detail.id); aui.composer.setText(''); setTimeout(() => anchor.current?.closest('.aui-composer-root')?.querySelector('.aui-composer-input')?.focus(), 30); }; window.addEventListener('cs-slash-use', f); return () => window.removeEventListener('cs-slash-use', f); }, [scope]);
  useEffect(() => { if (aside) return; const f = (e) => { setTerm(e.detail || ''); aui.composer.setText('/'); setClosed(''); setTimeout(() => anchor.current?.closest('.aui-composer-root')?.querySelector('.aui-composer-input')?.focus(), 0); }; window.addEventListener('cs-slash-term', f); return () => window.removeEventListener('cs-slash-term', f); }, []);
  const [tok, setTokState] = useState(slashToks[scope]); const setTok = (v) => setTokIn(scope, v);
  useEffect(() => { const f = (sc, v) => { if (sc === scope) setTokState(v); }; tokSubs.add(f); return () => { tokSubs.delete(f); }; }, [scope]);
  // keys belong to this composer only (the lesson chat and the side chat can both be on screen)
  const anchor = useRef(null); const mine = (e) => e.target instanceof HTMLTextAreaElement && e.target.classList.contains('aui-composer-input') && !!anchor.current?.closest('.aui-composer-root')?.contains(e.target);
  // "/manim " typed by hand also becomes the chip
  useEffect(() => { const t = /^\/([\w-]+)\s([\s\S]*)$/.exec(text || ''); if (t && items.some((x) => x.id === t[1] && x.on)) { setTok(t[1]); aui.composer.setText(t[2]); } }, [text, items]);
  // Backspace in an empty box removes the chip
  useEffect(() => {
    if (!tok) return;
    const k = (e) => { if (e.key === 'Backspace' && mine(e) && !e.target.value) setTok(null); };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, [tok]);
  const m = /^\/([\w-]*)$/.exec(text || '');
  useEffect(() => { if (!m && term) { setTerm(''); pendingTerm = ''; } }, [!!m]);
  // a picked app command with an empty box: Enter runs it on the thread's topic
  useEffect(() => {
    if (!tok || !findLocal(tok)) return;
    const k = (e) => { if (e.key === 'Enter' && !e.shiftKey && mine(e) && !e.target.value.trim()) { e.preventDefault(); e.stopPropagation(); const t = tok; setTok(null); runLocalSlash(t, ''); } };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, [tok]);
  const RANK = { lens: 0, action: 1, plugin: 2, skill: 3 };
  const list = useMemo(() => (m ? items.filter((x) => x.on && (`${x.id} ${x.name}`.toLowerCase().includes(m[1].toLowerCase()))).sort((a, b) => (RANK[a.kind] ?? 4) - (RANK[b.kind] ?? 4) || (a.disabled ? 1 : 0) - (b.disabled ? 1 : 0)) : []), [items, m?.[1]]);
  const open = !!m && list.length > 0 && closed !== text;
  useEffect(() => { setHi(0); }, [m?.[1]]);
  const pick = (x) => {
    const t = term; setTerm(''); pendingTerm = '';
    if (x.local && t) { aui.composer.setText(''); setClosed(''); runLocalSlash(x.id, t); return; }
    setTok(x.id); aui.composer.setText(x.local ? '' : t); setClosed(''); setTimeout(() => anchor.current?.closest('.aui-composer-root')?.querySelector('.aui-composer-input')?.focus(), 0); };
  useEffect(() => {
    if (!open) return;
    const k = (e) => {
      if (!mine(e)) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => (h + 1) % list.length); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => (h - 1 + list.length) % list.length); }
      else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); pick(list[hi] || list[0]); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setClosed(text); }
    };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, [open, list, hi, text]);
  const chip = tok ? (
    <div className="flex items-center gap-1.5 px-2.5 pt-1">
      <span className="inline-flex items-center gap-1 border-2 border-blue-600 bg-blue-50 px-1.5 py-0.5 font-mono text-sm font-black text-blue-600">
        {(() => { const x = items.find((y) => y.id === tok); return x?.Icon ? <x.Icon size={13} /> : <Icon name={x?.icon} size={13} />; })()}/{tok}
        <button type="button" aria-label={`Remove /${tok}`} onClick={() => setTok(null)} className="ml-0.5 hover:text-black"><X size={12} /></button>
      </span>
      <span className="text-xs text-neutral-500">{items.find((x) => x.id === tok)?.name}{findLocal(tok) ? ' · type a topic or press Enter for the current one' : ''}</span>
    </div>) : null;
  const mark = <span ref={anchor} hidden />;
  if (!open) return <>{mark}{chip}</>;
  return (<>{mark}{chip}
    <div role="listbox" aria-label="Skills and plugins" className="absolute bottom-[calc(100%+6px)] left-0 z-50 max-h-72 w-[min(420px,100%)] overflow-y-auto border-2 border-black bg-white shadow-[4px_4px_0_0_#000]">
      <div className="border-b-2 border-black bg-neutral-50 px-2.5 py-1 font-mono text-[10px] font-black uppercase text-neutral-500">{term ? <>For “{term.slice(0, 40)}” · pick one</> : aside ? 'Skills & plugins · ↑↓ Enter' : 'Lenses, actions, skills & plugins · ↑↓ Enter'}</div>
      {list.map((x, i) => (
        <button key={x.id} type="button" role="option" aria-selected={i === hi} onMouseEnter={() => setHi(i)} onMouseDown={(e) => { e.preventDefault(); pick(x); }}
          className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left ${i === hi ? 'bg-[var(--cs-accent)]' : ''}`}>
          {x.Icon ? <x.Icon size={14} /> : <Icon name={x.icon} size={14} />}<span className="font-mono text-xs font-black">/{x.id}</span>
          <span className="min-w-0 flex-1 truncate text-xs text-neutral-600">{x.description}</span>
          <span className="font-mono text-[9px] font-black uppercase text-neutral-400">{x.kind}{x.ready ? '' : ' · setup'}{x.disabled ? ' · locked' : ''}</span>
        </button>))}
    </div></>);
}
