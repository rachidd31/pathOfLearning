'use client';
// Tutor class picker: who teaches (profession) + who learns (the learner's own fields, for transfer by analogy).
import React, { useMemo, useState } from 'react';
import { Stethoscope, Bone, HeartPulse, Pill, Scissors, Syringe, Brain, Microscope, FlaskConical, Atom, TestTube, Telescope, Cog, Zap, Building2, Sigma, ChartBar, BrainCircuit, Code, Binary, ShieldCheck, Server, Calculator, TrendingUp, Megaphone, Rocket, Landmark, Scale, Users, ScrollText, Lightbulb, Languages, PenLine, Palette, Music, School, Target, Dumbbell, GraduationCap } from 'lucide-react';
const Icons = { Stethoscope, Bone, HeartPulse, Pill, Scissors, Syringe, Brain, Microscope, FlaskConical, Atom, TestTube, Telescope, Cog, Zap, Building2, Sigma, ChartBar, BrainCircuit, Code, Binary, ShieldCheck, Server, Calculator, TrendingUp, Megaphone, Rocket, Landmark, Scale, Users, ScrollText, Lightbulb, Languages, PenLine, Palette, Music, School, Target, Dumbbell, GraduationCap };
import { X, Search, Wand2, ArrowRightLeft, ArrowRight } from 'lucide-react';
import { DOMAINS, PROFESSIONS, PRO } from '@/lib/professions';

export const RoleIcon = ({ id, size = 16, ...p }) => { const C = Icons[PRO[id]?.icon] || Icons.GraduationCap; return <C size={size} {...p} />; };

const tile = 'flex items-center gap-2 border-2 border-black px-2 py-1.5 text-left text-sm font-semibold';

export function RolePicker({ value, auto, onChange, background = [], setBackground, note = '', setNote, bridge = true, setBridge, onClose, field }) {
  const [q, setQ] = useState(''); const [tab, setTab] = useState('tutor');
  const f = q.trim().toLowerCase();
  const groups = useMemo(() => DOMAINS.map(([d, label]) => [label, PROFESSIONS.filter((p) => p.domain === d && (!f || `${p.name} ${label} ${p.voice}`.toLowerCase().includes(f)))]).filter(([, l]) => l.length), [f]);
  const current = value === 'auto' || !value ? auto : value;
  const bridgeLine = background.length && PRO[current] ? `New idea in ${PRO[current].name.toLowerCase()} terms ≈ “${PRO[background[0]].patterns[0]}” from your field — then where it breaks.` : '';
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/40 p-3" role="dialog" aria-modal="true" aria-label="Tutor class" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex max-h-[90svh] w-full max-w-3xl flex-col border-2 border-black bg-white shadow-[6px_6px_0_0_#000]">
        <div className="flex items-center gap-2 border-b-2 border-black bg-[var(--cs-accent)] px-3 py-2">
          <RoleIcon id={current} size={18} /><b className="flex-1">Tutor class: {PRO[current]?.name}{value === 'auto' || !value ? ' (auto)' : ''}</b>
          <button type="button" aria-label="Close" onClick={onClose} className="grid size-8 place-items-center border-2 border-black bg-white hover:bg-red-200"><X size={15} /></button>
        </div>
        <div role="tablist" className="flex border-b-2 border-black">
          {[['tutor', 'Who teaches you', <span key="t" className="inline-flex items-center gap-1"><RoleIcon id={current} size={13} />{PRO[current]?.name}{value === 'auto' || !value ? ' (auto)' : ''}</span>],
            ['me', 'Who you are', background.length ? background.map((id) => <span key={id} className="inline-flex items-center gap-1"><RoleIcon id={id} size={13} />{PRO[id]?.name}</span>) : <span key="n" className="opacity-60">Not set</span>]].map(([id, l, picked], i) => (
            <button key={id} role="tab" aria-selected={tab === id} type="button" onClick={() => setTab(id)} className={`flex flex-1 flex-col items-center gap-0.5 px-2 py-2 ${i ? 'border-l-2 border-black' : ''} ${tab === id ? 'bg-black text-[var(--cs-accent)]' : 'hover:bg-yellow-100'}`}>
              <span className="font-mono text-[11px] font-black uppercase">{l}</span>
              <span className={`flex flex-wrap justify-center gap-x-2 text-xs font-semibold ${tab === id ? 'text-white' : 'text-black'}`}>{picked}</span>
            </button>
          ))}
        </div>
        {background.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 border-b-2 border-black bg-[var(--cs-second)] px-3 py-1.5 text-sm font-semibold">
            <span className="font-mono text-[10px] font-black uppercase">{bridge ? 'Bridge' : 'Bridge off'}</span>
            <span className={bridge ? '' : 'line-through opacity-50'}>{background.map((id) => PRO[id]?.name).join(' + ')}</span>
            <ArrowRight size={14} className={bridge ? '' : 'opacity-40'} />
            <span className={bridge ? '' : 'line-through opacity-50'}>{PRO[current]?.name}</span>
          </div>)}
        <div className="flex items-center gap-2 border-b-2 border-black px-3 py-2">
          <Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a profession…" aria-label="Search a profession" className="min-w-0 flex-1 text-sm outline-none" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {tab === 'tutor' && (
            <>
              <button type="button" aria-pressed={value === 'auto' || !value} onClick={() => onChange('auto')} className={`${tile} mb-3 w-full ${value === 'auto' || !value ? 'bg-black text-[var(--cs-accent)]' : 'bg-white hover:bg-yellow-100'}`}>
                <Wand2 size={16} /><span className="flex-1">Auto: the right expert for the subject{field ? ` (${field})` : ''}</span><span className="font-mono text-[10px] font-black uppercase">now: {PRO[auto]?.name}</span>
              </button>
              {groups.map(([label, list]) => (
                <section key={label} className="mb-3">
                  <h3 className="mb-1.5 font-mono text-[10px] font-black uppercase text-neutral-500">{label}</h3>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {list.map((p) => (
                      <button key={p.id} type="button" aria-pressed={value === p.id} title={`${p.voice}\nMoves: ${p.moves.join(' · ')}`} onClick={() => onChange(p.id)} className={`${tile} ${value === p.id ? 'bg-[var(--cs-accent)] shadow-[2px_2px_0_0_#000]' : 'bg-white hover:bg-yellow-100'}`}>
                        <RoleIcon id={p.id} /><span className="min-w-0 flex-1"><span className="block">{p.name}</span><span className="block truncate text-xs font-normal text-neutral-500">{p.voice}</span></span>
                      </button>))}
                  </div>
                </section>))}
            </>)}
          {tab === 'me' && (
            <>
              <p className="mb-2 text-sm text-neutral-600">Pick your own fields. The tutor builds bridges from what you already master (a doctor learning computer science gets “a cache ≈ short-term memory” style links).</p>
              <label className="mb-3 flex items-center gap-2 border-2 border-black bg-yellow-50 px-2.5 py-2 text-sm font-semibold">
                <input type="checkbox" className="size-4 accent-black" checked={bridge} onChange={(e) => setBridge(e.target.checked)} />
                <ArrowRightLeft size={15} /> Bridge from my field (learning transfer)
              </label>
              {bridgeLine && bridge && <p className="mb-3 border-l-4 border-black bg-neutral-50 px-2 py-1 text-xs">{bridgeLine}</p>}
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="More about you, e.g. ER doctor 8 years, I code a bit in Python" aria-label="More about your background" className="mb-3 w-full border-2 border-black px-2 py-1.5 text-sm outline-none focus:bg-yellow-50" />
              {groups.map(([label, list]) => (
                <section key={label} className="mb-3">
                  <h3 className="mb-1.5 font-mono text-[10px] font-black uppercase text-neutral-500">{label}</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {list.map((p) => { const on = background.includes(p.id); return (
                      <button key={p.id} type="button" aria-pressed={on} title={`Patterns you own: ${p.patterns.join(' · ')}`} onClick={() => setBackground(on ? background.filter((x) => x !== p.id) : [...background, p.id].slice(-4))} className={`flex items-center gap-1.5 border-2 border-black px-2 py-1 text-sm font-semibold ${on ? 'bg-[var(--cs-second)] shadow-[2px_2px_0_0_#000]' : 'bg-white hover:bg-yellow-100'}`}>
                        <RoleIcon id={p.id} size={14} />{p.name}
                      </button>); })}
                  </div>
                </section>))}
            </>)}
        </div>
        <div className="flex items-center gap-2 border-t-2 border-black px-3 py-2 text-xs text-neutral-600">
          <span className="flex-1">The class applies to this chat. Your background applies everywhere.</span>
          <button type="button" onClick={onClose} className="border-2 border-black bg-black px-3 py-1 font-mono text-[11px] font-black uppercase text-[var(--cs-accent)]">Done</button>
        </div>
      </div>
    </div>);
}
