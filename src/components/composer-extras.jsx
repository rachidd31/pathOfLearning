'use client';
// Composer additions, Claude-style: the + menu (files, time to goal, answer style, lenses, settings),
// the time-to-goal chip, and the per-thread model picker next to the send button.
// They read app state through ComposerBridge so the Thread component stays generic.
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ComposerPrimitive } from '@assistant-ui/react';
import { RoleIcon } from '@/components/tutor-role';
import { PRO } from '@/lib/professions';
import { Puzzle } from 'lucide-react';
import { Plus, Paperclip, BookOpen, Timer, PenLine, Settings2, EyeOff, ChevronRight, ChevronLeft, ChevronDown, Check, X, Search, Cpu, CalendarDays } from 'lucide-react';
import { GOALS, QUICK, chipLabel, bucketOf } from '@/lib/deadline';
import { byokHeaders } from '@/lib/byok-client';

export const ComposerBridge = createContext(null);

/* ---------- a small popover anchored above a button ---------- */
function usePopover() {
  const [open, setOpenRaw] = useState(false); const ref = useRef(null); const [down, setDown] = useState(false);
  // open downward when there is no room above (new-thread view, composer mid-screen), upward otherwise
  const setOpen = (v) => { const n = typeof v === 'function' ? v(open) : v; if (n && ref.current) setDown(ref.current.getBoundingClientRect().top < 480); setOpenRaw(n); };
  useEffect(() => {
    if (!open) return;
    const down = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key, true); };
  }, [open]);
  return { open, setOpen, ref, down };
}
const panel = (down) => `absolute ${down ? 'top-[calc(100%+8px)]' : 'bottom-[calc(100%+8px)]'} z-50 border-2 border-black bg-white shadow-[4px_4px_0_0_#000]`;
const row = 'flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-semibold hover:bg-yellow-200 focus:bg-yellow-200 focus:outline-none disabled:opacity-40';
const sub = 'ml-auto flex items-center gap-1 font-mono text-[10px] font-black uppercase text-neutral-500';
const iconBtn = 'grid size-8 place-items-center border-2 border-black bg-white hover:bg-yellow-300 aria-expanded:bg-black aria-expanded:text-yellow-300';

function Back({ title, onBack }) {
  return (
    <div className="flex items-center gap-1 border-b-2 border-black px-1 py-1">
      <button type="button" onClick={onBack} aria-label="Back" className="grid size-7 place-items-center hover:bg-yellow-200"><ChevronLeft size={16} /></button>
      <span className="font-mono text-[11px] font-black uppercase">{title}</span>
    </div>
  );
}

/* ---------- + menu ---------- */
export function ComposerPlus() {
  const b = useContext(ComposerBridge); const { open, setOpen, ref, down } = usePopover(); const [view, setView] = useState('root');
  useEffect(() => { if (!open) setView('root'); }, [open]);
  if (!b) return null;
  const d = b.deadline; const style = b.settings?.length;
  const close = () => setOpen(false);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label="Add files, time to goal and more" aria-haspopup="menu" aria-expanded={open} title="Add files, set a deadline, change style…" onClick={() => setOpen((o) => !o)} className={iconBtn}><Plus size={16} /></button>
      {open && (
        <div role="menu" className={panel(down) + ' left-0 w-72'}>
          {view === 'root' && b.aside && (
            <div className="py-1">
              <ComposerPrimitive.AddAttachment asChild>
                <button type="button" role="menuitem" onClick={() => setTimeout(close, 0)} className={row}><Paperclip size={16} />Add photos</button>
              </ComposerPrimitive.AddAttachment>
              <button type="button" role="menuitem" onClick={() => { close(); b.openExtensions?.(); }} className={row}><Puzzle size={16} />Skills & plugins<span className={sub}>type /<ChevronRight size={14} /></span></button>
              <div className="border-t-2 border-black px-3 py-1.5 text-xs text-neutral-500">Side chat: nothing here is saved.</div>
            </div>
          )}
          {view === 'root' && !b.aside && (
            <div className="py-1">
              <ComposerPrimitive.AddAttachment asChild>
                <button type="button" role="menuitem" onClick={() => setTimeout(close, 0)} className={row}><Paperclip size={16} />Add photos & files</button>
              </ComposerPrimitive.AddAttachment>
              {b.role && <button type="button" role="menuitem" onClick={() => { close(); b.openRoles(); }} className={row}><RoleIcon id={b.role} size={16} />Tutor: {PRO[b.role]?.name}<span className={sub}>{b.roleAuto ? 'auto' : 'chosen'}{b.bridging ? ' · bridge' : ''}<ChevronRight size={14} /></span></button>}
              <button type="button" role="menuitem" onClick={() => { close(); b.openExtensions?.(); }} className={row}><Puzzle size={16} />Lenses, skills & plugins<span className={sub}>type /<ChevronRight size={14} /></span></button>
              <button type="button" role="menuitem" onClick={() => { close(); b.openAside?.(); }} className={row}><EyeOff size={16} />Side chat<span className={sub}>incognito · /aside</span></button>
              <button type="button" role="menuitem" onClick={() => { close(); b.addCourse?.(); }} className={row}><BookOpen size={16} />Learn from documents<span className={sub}>{b.courseTitle ? 'add more' : 'PDF · scans'}</span></button>
              <div className="my-1 border-t-2 border-black" />
              <button type="button" role="menuitem" onClick={() => setView('time')} className={row}><Timer size={16} />Time to goal<span className={sub}>{d?.at ? chipLabel(d).split(' · ')[1] : 'none'}<ChevronRight size={14} /></span></button>
              <button type="button" role="menuitem" onClick={() => setView('style')} className={row}><PenLine size={16} />Answer style<span className={sub}>{style}<ChevronRight size={14} /></span></button>
              <div className="my-1 border-t-2 border-black" />
              <button type="button" role="menuitem" onClick={() => { close(); b.openSettings('conversation'); }} className={row}><Settings2 size={16} />Tutor settings…</button>
            </div>
          )}
          {view === 'time' && <TimePanel b={b} onBack={() => setView('root')} onDone={close} />}
          {view === 'style' && (
            <div>
              <Back title="Answer style" onBack={() => setView('root')} />
              <div className="py-1">
                {[['telegraphic', 'Telegraphic', 'Few words, straight to the point'], ['short', 'Short', 'A few sentences'], ['detailed', 'Detailed', 'Fuller explanations, still no fluff']].map(([v, l, h]) => (
                  <button key={v} type="button" role="menuitemradio" aria-checked={style === v} onClick={() => { b.setSettings((s) => ({ ...s, length: v })); close(); }} className={row}>
                    <span className="grid size-4 place-items-center">{style === v && <Check size={14} />}</span><span className="flex-1"><span className="block">{l}</span><span className="block text-xs font-normal text-neutral-500">{h}</span></span>
                  </button>))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TimePanel({ b, onBack, onDone }) {
  const d = b.deadline || {}; const [goal, setGoal] = useState(d.goal || 'exam'); const [custom, setCustom] = useState('');
  const set = (at) => { b.setDeadline({ goal, at, note: d.note || '' }); onDone(); };
  return (
    <div>
      <Back title="Time to goal" onBack={onBack} />
      <div className="flex flex-wrap gap-1 border-b-2 border-black p-2" role="radiogroup" aria-label="What is coming">
        {GOALS.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={goal === k} onClick={() => setGoal(k)} className={`border-2 border-black px-2 py-0.5 font-mono text-[10px] font-black uppercase ${goal === k ? 'bg-black text-yellow-300' : 'bg-white hover:bg-yellow-100'}`}>{l}</button>)}
      </div>
      <div className="max-h-[min(18rem,40vh)] overflow-y-auto py-1">
        {QUICK.map((q) => (
          <button key={q.id} type="button" role="menuitem" onClick={() => set(q.at())} className={row}>
            <span className="flex-1"><span className="block">{q.label}</span><span className="block text-xs font-normal text-neutral-500">{q.hint}</span></span>
            <span className="font-mono text-[9px] font-black uppercase text-neutral-400">{bucketOf(q.at()).name}</span>
          </button>))}
        <div className="flex items-center gap-1.5 px-3 py-2">
          <CalendarDays size={16} />
          <input type="datetime-local" aria-label="Pick a date and time" value={custom} onChange={(e) => setCustom(e.target.value)} className="h-8 min-w-0 flex-1 border-2 border-black px-1 text-xs" />
          <button type="button" disabled={!custom} onClick={() => set(new Date(custom).getTime())} className="h-8 border-2 border-black bg-yellow-300 px-2 font-mono text-[10px] font-black uppercase disabled:opacity-40">Set</button>
        </div>
        {d.at && <button type="button" role="menuitem" onClick={() => { b.setDeadline(null); onDone(); }} className={row + ' text-red-700'}><X size={16} />No deadline</button>}
      </div>
    </div>
  );
}

/** chip shown next to + while a deadline is set */
export function DeadlineChip() {
  const b = useContext(ComposerBridge); const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 60000); return () => clearInterval(t); }, []);
  if (!b?.deadline?.at) return null;
  const urgent = b.deadline.at - Date.now() < 36e5 * 36;
  return (
    <span className={`inline-flex h-8 items-center gap-1 border-2 border-black pl-2 font-mono text-[10px] font-black uppercase ${urgent ? 'bg-red-300' : 'bg-yellow-200'}`} title={`${bucketOf(b.deadline.at).name} mode · ${new Date(b.deadline.at).toLocaleString()}`}>
      <Timer size={13} />{chipLabel(b.deadline)}
      <button type="button" aria-label="Remove deadline" onClick={() => b.setDeadline(null)} className="grid h-full w-6 place-items-center border-l-2 border-black hover:bg-white"><X size={12} /></button>
    </span>
  );
}

/* ---------- model picker ---------- */
const FAMILY = [['Claude', /claude|anthropic/i], ['Gemini', /gemini|google/i], ['GPT', /gpt|openai|o\d|codex/i], ['Kimi', /kimi|moonshot/i], ['Qwen', /qwen/i], ['GLM', /glm/i]];
const familyOf = (id) => (FAMILY.find(([, r]) => r.test(id)) || ['Other'])[0];
let cache = null; // { at, models: [{provider, providerLabel, model}], main }

async function loadModels() {
  if (cache && Date.now() - cache.at < 5 * 6e4) return cache;
  const cfg = await fetch('/api/settings').then((r) => r.json());
  const ready = Object.entries(cfg.providers || {}).filter(([, p]) => p.ready);
  const lists = await Promise.all(ready.map(async ([id, p]) => {
    try { const r = await fetch('/api/settings/test', { method: 'POST', headers: byokHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ kind: 'provider', id }) }).then((x) => x.json()); return (r.models || []).map((m) => ({ provider: id, providerLabel: p.label, model: m })); } catch (e) { return []; }
  }));
  cache = { at: Date.now(), models: lists.flat(), main: cfg.llm?.default };
  return cache;
}

export function ModelPicker() {
  const b = useContext(ComposerBridge); const { open, setOpen, ref, down } = usePopover();
  const [data, setData] = useState(null); const [q, setQ] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { if (open && !data) loadModels().then(setData).catch(() => setErr('Could not load models. Check Settings → Providers.')); }, [open, data]);
  const groups = useMemo(() => {
    const out = {}; (data?.models || []).filter((m) => !q || m.model.toLowerCase().includes(q.toLowerCase())).forEach((m) => { (out[familyOf(m.model)] = out[familyOf(m.model)] || []).push(m); });
    const rank = (f) => { const i = FAMILY.findIndex(([x]) => x === f); return i < 0 ? 99 : i; };
    return Object.entries(out).sort((a, c) => rank(a[0]) - rank(c[0]));
  }, [data, q]);
  if (!b) return null;
  const cur = b.model; const multi = new Set((data?.models || []).map((m) => m.provider)).size > 1;
  const pick = (m) => { b.setModel(m); setOpen(false); setQ(''); };
  const name = cur ? cur.model : 'Default model';
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)} title={cur ? `This thread uses ${cur.model}` : 'This thread uses the Main model from Settings'}
        className="flex h-8 max-w-[190px] items-center gap-1.5 border-2 border-black bg-white px-2 font-mono text-[10px] font-black uppercase hover:bg-yellow-300 aria-expanded:bg-black aria-expanded:text-yellow-300">
        <Cpu size={13} className="shrink-0" /><span className="truncate normal-case">{name}</span><ChevronDown size={12} className="shrink-0" />
      </button>
      {open && (
        <div className={panel(down) + ' right-0 flex max-h-[min(420px,45vh)] w-80 flex-col'}>
          <div className="flex items-center gap-1.5 border-b-2 border-black px-2"><Search size={14} /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search models…" aria-label="Search models" className="h-9 min-w-0 flex-1 text-sm outline-none" /></div>
          <div role="listbox" aria-label="Model for this thread" className="min-h-0 flex-1 overflow-y-auto py-1">
            <button type="button" role="option" aria-selected={!cur} onClick={() => pick(null)} className={row}>
              <span className="grid size-4 place-items-center">{!cur && <Check size={14} />}</span>
              <span className="flex-1"><span className="block">Default</span><span className="block text-xs font-normal text-neutral-500">Main model from Settings{data?.main ? `: ${data.main.model}` : ''}</span></span>
            </button>
            {!data && !err && <p className="px-3 py-2 font-mono text-[10px] font-black uppercase text-neutral-500">Loading models…</p>}
            {err && <p className="px-3 py-2 text-xs text-red-700">{err}</p>}
            {data && !data.models.length && <p className="px-3 py-2 text-xs text-neutral-600">No provider connected yet.</p>}
            {groups.map(([fam, list]) => (
              <div key={fam}>
                <div className="sticky top-0 border-y-2 border-black bg-[var(--cs-bg)] px-3 py-0.5 font-mono text-[10px] font-black uppercase">{fam} · {list.length}</div>
                {list.map((m) => { const on = cur && cur.provider === m.provider && cur.model === m.model; return (
                  <button key={m.provider + m.model} type="button" role="option" aria-selected={!!on} onClick={() => pick({ provider: m.provider, model: m.model })} className={row + ' py-1.5'}>
                    <span className="grid size-4 place-items-center">{on && <Check size={14} />}</span>
                    <span className="min-w-0 flex-1 truncate font-mono text-xs">{m.model}</span>
                    {multi && <span className="font-mono text-[9px] uppercase text-neutral-400">{m.providerLabel}</span>}
                  </button>); })}
              </div>))}
          </div>
          <button type="button" onClick={() => { setOpen(false); b.openSettings('llm'); }} className="border-t-2 border-black px-3 py-2 text-left font-mono text-[10px] font-black uppercase hover:bg-yellow-200">Manage models in Settings →</button>
        </div>
      )}
    </div>
  );
}
