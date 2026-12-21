'use client';
// Settings → Appearance: a live, clickable preview of the app. Every control sits on the part it changes:
// sidebar colour on the sidebar, answer length and highlights on the tutor reply, choice buttons on the choices…
// Themes, text size and motion sit on the bar above the preview. Changes apply to the whole app at once.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Paintbrush, Check, RotateCcw, Plus, ArrowUp, MessageSquare, Layers, Bookmark, Minus, Type } from 'lucide-react';
import { THEMES, SWATCHES, themeOf, FONTS, MONOS, SIZE_MIN, SIZE_MAX, fontPx } from '@/lib/themes';
import { richHTML } from '@/lib/rich';

const REPLY = {
  telegraphic: '{{c:Entropy}} = how many ways a system can be arranged. Messy wins: far more {{t:microstates}}. Not {{x:a force toward disorder}}.',
  short: '{{c:Entropy}} counts how many ways a system can be arranged. A shuffled deck has far more {{t:microstates}} than a sorted one, so shuffling almost never sorts it. It is not {{x:a force toward disorder}}, just the odds.',
  detailed: '{{c:Entropy}} counts how many ways a system can be arranged without changing how it looks from outside.\n\n- Each exact arrangement is a {{t:microstate}}.\n- Boltzmann: \\( S = k_B \\ln W \\), with W the number of microstates.\n\nA shuffled deck has astronomically more arrangements than a sorted one, so shuffling almost never sorts it. It is not {{x:a force toward disorder}}: messy states simply outnumber tidy ones.'
};

/* small editing tag that sits on a part of the preview and opens its control */
function Spot({ label, className = '', children, align = 'left' }) {
  const [open, setOpen] = useState(false); const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const d = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const k = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    document.addEventListener('pointerdown', d); document.addEventListener('keydown', k, true);
    return () => { document.removeEventListener('pointerdown', d); document.removeEventListener('keydown', k, true); };
  }, [open]);
  return (
    <div ref={ref} className={`absolute ${open ? 'z-40' : 'z-20'} ${className}`}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 border-2 border-black bg-black px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[var(--cs-accent)] shadow-[2px_2px_0_0_var(--cs-accent)] hover:-translate-y-px">
        <Paintbrush size={10} />{label}
      </button>
      {open && <div className={`absolute top-[calc(100%+6px)] ${align === 'right' ? 'right-0' : 'left-0'} w-60 border-2 border-black bg-white p-2.5 text-black shadow-[4px_4px_0_0_#000]`}>{children}</div>}
    </div>
  );
}

function ColorPick({ value, options, onPick, onReset, label }) {
  return (
    <div>
      <div className="mb-1.5 font-mono text-[10px] font-black uppercase">{label}</div>
      <div className="grid grid-cols-5 gap-1.5">
        {options.map((c) => (
          <button key={c} type="button" aria-label={c} aria-pressed={value.toLowerCase() === c.toLowerCase()} onClick={() => onPick(c)} style={{ background: c }}
            className="grid aspect-square place-items-center border-2 border-black hover:-translate-y-px">{value.toLowerCase() === c.toLowerCase() && <Check size={13} />}</button>))}
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <input type="color" value={value} onChange={(e) => onPick(e.target.value)} aria-label={`Custom ${label}`} className="h-7 w-9 cursor-pointer border-2 border-black bg-white p-0" />
        <span className="flex-1 font-mono text-[10px] uppercase">{value}</span>
        <button type="button" onClick={onReset} className="flex items-center gap-1 border-2 border-black px-1.5 py-0.5 font-mono text-[9px] font-black uppercase hover:bg-[var(--cs-accent)]"><RotateCcw size={10} />Theme</button>
      </div>
    </div>
  );
}

const seg = (on) => `px-2 py-1 font-mono text-[10px] font-black uppercase ${on ? 'bg-black text-[var(--cs-accent)]' : 'bg-white hover:bg-[var(--cs-accent)]'}`;
function Switch({ on, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-5 w-9 border-2 border-black ${on ? 'bg-[var(--cs-accent)]' : 'bg-neutral-200'}`}>
      <span className={`absolute top-px size-3.5 border-2 border-black ${on ? 'left-[17px] bg-black' : 'left-px bg-white'}`} />
    </button>
  );
}

/* base text size: − slider + (the whole app scales with it) */
function SizeControl({ settings, set }) {
  const v = fontPx(settings); const put = (x) => set({ fontPx: Math.round(Math.min(SIZE_MAX, Math.max(SIZE_MIN, x)) * 2) / 2 });
  return (
    <span className="flex items-center gap-1.5">
      <button type="button" aria-label="Smaller text" onClick={() => put(v - 0.5)} className="grid size-6 place-items-center border-2 border-black bg-white hover:bg-[var(--cs-accent)]"><Minus size={11} /></button>
      <input type="range" min={SIZE_MIN} max={SIZE_MAX} step={0.5} value={v} onChange={(e) => put(parseFloat(e.target.value))} aria-label="Text size" className="w-28 accent-black" />
      <button type="button" aria-label="Bigger text" onClick={() => put(v + 0.5)} className="grid size-6 place-items-center border-2 border-black bg-white hover:bg-[var(--cs-accent)]"><Plus size={11} /></button>
      <span className="w-11 text-right font-mono text-[10px] font-black tabular-nums">{v}px</span>
      {v !== 16 && <button type="button" onClick={() => set({ fontPx: 16 })} className="font-mono text-[9px] font-black uppercase underline">reset</button>}
    </span>
  );
}

function FontPanel({ settings, set }) {
  const cur = settings.font || ''; const mono = settings.mono || '';
  return (
    <div>
      <div className="mb-1.5 font-mono text-[10px] font-black uppercase">Text font</div>
      <div className="max-h-60 space-y-1 overflow-y-auto pr-1">
        {FONTS.map((f) => (
          <button key={f.id || 'sys'} type="button" aria-pressed={cur === f.id} onClick={() => set({ font: f.id })}
            className={`flex w-full items-center gap-2 border-2 border-black px-2 py-1 text-left ${cur === f.id ? 'bg-[var(--cs-accent)]' : 'bg-white hover:bg-[var(--cs-accent)]'}`}>
            <span className="w-8 text-lg font-bold leading-none" style={{ fontFamily: f.stack }}>Aa</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-bold" style={{ fontFamily: f.stack }}>{f.name}</span><span className="block text-[10px] text-neutral-600">{f.note}</span></span>
            {cur === f.id && <Check size={13} />}
          </button>))}
      </div>
      <div className="mb-1.5 mt-3 font-mono text-[10px] font-black uppercase">Label font</div>
      <div className="grid grid-cols-2 gap-1">
        {MONOS.map((f) => (
          <button key={f.id || 'sys'} type="button" aria-pressed={mono === f.id} onClick={() => set({ mono: f.id })} style={{ fontFamily: f.stack }}
            className={`truncate border-2 border-black px-1.5 py-1 text-[10px] font-bold uppercase ${mono === f.id ? 'bg-[var(--cs-accent)]' : 'bg-white hover:bg-[var(--cs-accent)]'}`}>{f.name}</button>))}
      </div>
      <div className="mb-1.5 mt-3 font-mono text-[10px] font-black uppercase">Size</div>
      <SizeControl settings={settings} set={set} />
    </div>
  );
}

export function AppearancePreview({ settings, set }) {
  const t = themeOf(settings.theme); const base = THEMES.find((x) => x.id === t.id) || THEMES[0];
  const custom = ['accent', 'second', 'bg', 'sidebar'].some((k) => t[k].toLowerCase() !== base[k].toLowerCase());
  const setColor = (k, v) => set({ theme: { ...t, [k]: v } });
  const resetColor = (k) => set({ theme: { ...t, [k]: base[k] } });
  const hl = settings.highlight !== false; const len = settings.length || 'telegraphic';
  const html = useMemo(() => richHTML(REPLY[len] || REPLY.telegraphic, { marks: hl }), [len, hl]);

  return (
    <div className="space-y-3">
      {/* bar above the preview: whole-app things */}
      <div className="border-2 border-black bg-white p-3 shadow-[3px_3px_0_0_#000]">
        <div className="mb-2 flex items-center gap-2"><span className="font-mono text-[11px] font-black uppercase">Theme</span>{custom && <span className="border border-black bg-[var(--cs-accent)] px-1 font-mono text-[9px] font-black uppercase">Custom · based on {base.name}</span>}</div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8" role="radiogroup" aria-label="Theme">
          {THEMES.map((x) => { const on = x.id === t.id && !custom; return (
            <button key={x.id} type="button" role="radio" aria-checked={on} onClick={() => set({ theme: { ...x } })} title={x.name}
              className={`border-2 border-black text-left ${on ? 'shadow-[3px_3px_0_0_#000] -translate-y-px' : 'hover:-translate-y-px'}`}>
              <span className="flex h-7">{[x.sidebar, x.bg, x.accent, x.second].map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}</span>
              <span className={`block truncate border-t-2 border-black px-1 py-0.5 font-mono text-[9px] font-black uppercase ${on ? 'bg-black text-white' : 'bg-white'}`}>{x.name}</span>
            </button>); })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t-2 border-dashed border-black pt-2.5">
          <span className="flex items-center gap-2 font-mono text-[10px] font-black uppercase">Text size <SizeControl settings={settings} set={set} /></span>
          <label className="flex items-center gap-2 font-mono text-[10px] font-black uppercase">Font
            <select value={settings.font || ''} onChange={(e) => set({ font: e.target.value })} aria-label="Text font" className="h-7 border-2 border-black bg-white px-1 text-xs font-bold normal-case">
              {FONTS.map((f) => <option key={f.id || 'sys'} value={f.id}>{f.name}</option>)}
            </select>
          </label>
          <span className="flex items-center gap-2 font-mono text-[10px] font-black uppercase">Reduce motion <Switch label="Reduce motion" on={!!settings.reduceMotion} onChange={(v) => set({ reduceMotion: v })} /></span>
          <span className="ml-auto font-mono text-[9px] font-bold uppercase text-neutral-500">Click the black tags in the preview to change each part</span>
        </div>
      </div>

      {/* the preview */}
      <div className="relative flex h-[420px] overflow-hidden border-2 border-black shadow-[5px_5px_0_0_#000]" style={{ background: t.bg }} aria-label="Preview of the app">
        {/* sidebar */}
        <aside className="relative flex w-[30%] min-w-[170px] flex-col gap-2 border-r-2 border-black p-2.5" style={{ background: t.sidebar }}>
          <div className="flex items-center gap-1.5 pb-1"><span className="grid size-6 place-items-center border-2 border-black font-mono text-[8px] font-black" style={{ background: t.accent }}>P</span><span className="font-mono text-[10px] font-black uppercase">Path of Learning</span></div>
          <div className="flex items-center gap-1.5 border-2 border-black bg-black px-2 py-1.5 font-mono text-[10px] font-black uppercase text-white" style={{ boxShadow: `3px 3px 0 0 ${t.accent}` }}><Plus size={11} />New thread</div>
          <div className="flex items-center gap-1.5 border-2 border-black bg-white px-2 py-1.5 font-mono text-[10px] font-black uppercase shadow-[3px_3px_0_0_#000]"><Layers size={11} /><span className="flex-1">Talents</span>6/12</div>
          <div className="flex items-center gap-1.5 border-2 border-black bg-white px-2 py-1.5 font-mono text-[10px] font-black uppercase shadow-[3px_3px_0_0_#000]"><Bookmark size={11} /><span className="flex-1">Saved</span>3</div>
          <div className="mt-1 border-2 border-black px-2 py-1 text-[11px] font-bold" style={{ background: t.accent }}>Entropy Study</div>
          <div className="px-2 text-[11px]">Marketing Study</div>
          <Spot label="Sidebar" className="right-2 top-2" align="right">
            <ColorPick label="Sidebar colour" value={t.sidebar} options={SWATCHES.sidebar} onPick={(c) => setColor('sidebar', c)} onReset={() => resetColor('sidebar')} />
          </Spot>
        </aside>

        {/* main */}
        <section className="relative flex min-w-0 flex-1 flex-col">
          <header className="relative flex items-center gap-2 border-b-2 border-black bg-white px-3 py-2">
            <span className="bg-black px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-white">Concept</span>
            <span className="font-mono text-[11px] font-black uppercase">Entropy</span>
            <span className="border-2 border-black px-1.5 font-mono text-[9px] font-black uppercase shadow-[2px_2px_0_0_#000]" style={{ background: t.accent }}>→ Second law · 2 stops</span>
            <span className="px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-white" style={{ background: t.second }}>You are here</span>
            <Spot label="Accent" className="right-[88px] top-1.5" align="right">
              <ColorPick label="Accent (highlights, active)" value={t.accent} options={SWATCHES.accent} onPick={(c) => setColor('accent', c)} onReset={() => resetColor('accent')} />
            </Spot>
            <Spot label="Second" className="right-2 top-1.5" align="right">
              <ColorPick label="Second colour (links, terms)" value={t.second} options={SWATCHES.second} onPick={(c) => setColor('second', c)} onReset={() => resetColor('second')} />
            </Spot>
          </header>

          <div className="relative min-h-0 flex-1 space-y-3 overflow-y-auto p-4 pb-2">
            <div className="flex justify-end"><span className="border-2 border-black px-2.5 py-1 text-[0.75rem] font-bold shadow-[2px_2px_0_0_#000]" style={{ background: t.accent }}>What is entropy?</span></div>
            <div className="relative border-l-4 border-black pl-3 pt-6">
              {/* the reply's own controls */}
              <div className="absolute left-3 top-0 z-10 flex items-center gap-2">
                <span role="radiogroup" aria-label="Answer length" className="flex border-2 border-black shadow-[2px_2px_0_0_#000]">
                  {[['telegraphic', 'Telegraphic'], ['short', 'Short'], ['detailed', 'Detailed']].map(([v, l], i) => <button key={v} type="button" role="radio" aria-checked={len === v} onClick={() => set({ length: v })} className={seg(len === v) + (i ? ' border-l-2 border-black' : '')}>{l}</button>)}
                </span>
                <span className="flex items-center gap-1.5 border-2 border-black bg-white px-1.5 py-0.5 font-mono text-[9px] font-black uppercase shadow-[2px_2px_0_0_#000]">Highlights <Switch label="Highlight key words" on={hl} onChange={(v) => set({ highlight: v })} /></span>
                <span className="flex items-center gap-1.5 border-2 border-black bg-white px-1.5 py-0.5 font-mono text-[9px] font-black uppercase shadow-[2px_2px_0_0_#000]" title="A one-question check after the tutor teaches something. Measures which techniques work for you.">Checks <Switch label="Quick check questions" on={settings.checks !== false} onChange={(v) => set({ checks: v })} /></span>
              </div>
              <div className="mt-1 whitespace-pre-wrap text-[0.8125rem] leading-relaxed [&_.katex]:text-[1em]" dangerouslySetInnerHTML={{ __html: html }} />
              {hl && <p className="mt-1.5 flex flex-wrap gap-x-2 font-mono text-[9px] uppercase text-neutral-500"><span><mark className="hl hl-c">core</mark> core idea</span><span><mark className="hl hl-t">term</mark> new term</span><span><mark className="hl hl-x">trap</mark> common mistake</span></p>}
            </div>
            <Spot label="Font & size" className="right-3 top-3" align="right">
              <FontPanel settings={settings} set={set} />
            </Spot>
            <Spot label="Background" className="bottom-2 right-3" align="right">
              <ColorPick label="Page background" value={t.bg} options={SWATCHES.bg} onPick={(c) => setColor('bg', c)} onReset={() => resetColor('bg')} />
            </Spot>
          </div>

          {/* choice buttons + composer */}
          <div className="px-4 pb-3">
            <div className="mb-2 flex min-h-[30px] flex-wrap items-center justify-center gap-1.5">
              {settings.showChoices
                ? ['Why messy wins', 'Show the formula', 'Football example'].map((c) => <span key={c} className="border-2 border-black bg-white px-2 py-1 font-mono text-[9px] font-black uppercase shadow-[2px_2px_0_0_#000]">{c}</span>)
                : <span className="border-2 border-dashed border-neutral-400 px-2 py-1 font-mono text-[9px] font-bold uppercase text-neutral-400">Choice buttons hidden</span>}
              <span className="ml-1 flex items-center gap-1.5 border-2 border-black bg-white px-1.5 py-0.5 font-mono text-[9px] font-black uppercase">Choices <Switch label="Choice buttons" on={!!settings.showChoices} onChange={(v) => set({ showChoices: v })} /></span>
            </div>
            <div className="flex items-center gap-2 border-2 border-black bg-white px-2 py-1.5" style={{ boxShadow: `4px 4px 0 0 ${t.second}` }}>
              <span className="grid size-6 place-items-center border-2 border-black"><Plus size={12} /></span>
              <span className="flex-1 font-mono text-[10px] uppercase text-neutral-400">Send a message…</span>
              <MessageSquare size={12} className="text-neutral-400" />
              <span className="grid size-6 place-items-center bg-black text-white"><ArrowUp size={12} /></span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
