'use client';
// Right-side panel for the item clicked in any concept map (2D or 3D).
// Shows what the map knows (detail, place, parent, children, links) and a tutor explanation, cached per item.
import React, { useEffect, useState } from 'react';
import { X, Sparkles, RotateCw } from 'lucide-react';

const RANK = { 1: 'Core idea', 2: 'Main part', 3: 'Supporting', 4: 'Detail' };
const KEY = 'cs.atlasExplain';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
const save = (k, v) => { try { const all = load(); all[k] = v; const keys = Object.keys(all); if (keys.length > 300) delete all[keys[0]]; localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {} };

const Row = ({ label, children }) => (
  <div><div className="mb-1 font-mono text-[10px] font-black uppercase tracking-wider text-neutral-500">{label}</div>{children}</div>
);
const Pill = ({ it, onPick, tone = 'bg-white' }) => (
  <button type="button" data-learn-term={it.label} data-learn-detail={it.detail} data-learn-kind="map item" onClick={() => onPick(it)} className={`border-2 border-black px-1.5 py-0.5 text-left text-xs font-bold shadow-[2px_2px_0_0_#000] hover:-translate-y-0.5 hover:bg-yellow-200 ${tone}`}>{it.label}</button>
);

export function DetailPanel({ item, items, format, concept, tutor, onPick, onClose }) {
  const byId = Object.fromEntries(items.map((x) => [x.id, x]));
  const parent = item.parent && byId[item.parent];
  const children = items.filter((x) => x.parent === item.id).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const siblings = parent ? items.filter((x) => x.parent === parent.id && x.id !== item.id).slice(0, 8) : [];
  const out = (item.links || []).map((l) => byId[l.to] && { it: byId[l.to], label: l.label }).filter(Boolean);
  const inn = items.flatMap((x) => (x.links || []).filter((l) => l.to === item.id).map((l) => ({ it: x, label: l.label })));
  const slot = item.slot && format.slots?.find((s) => s.id === item.slot);

  const ck = concept.id + '::' + item.label.toLowerCase();
  const [ex, setEx] = useState(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const explain = async (force) => {
    if (!tutor || busy) return;
    const cached = !force && load()[ck]; if (cached) { setEx(cached); return; }
    setBusy(true); setErr('');
    try {
      const j = await tutor.json(`Topic: "${concept.title}". Explain the part "${item.label}"${item.detail ? ` (${item.detail})` : ''}${parent ? `, which belongs to "${parent.label}"` : ''}, for a learner. Plain words, accurate, no fluff, in the language of the topic title.
Return ONLY JSON: {"what": "1-2 sentences: what it is", "why": "1 sentence: why it matters for ${concept.title}", "example": "1 concrete example", "analogy": "1 short analogy", "mistake": "1 common mistake or confusion", "check": "1 short question to test recall"}`, { task: 'lens' });
      const v = j && typeof j === 'object' ? Object.fromEntries(['what', 'why', 'example', 'analogy', 'mistake', 'check'].map((k) => [k, typeof j[k] === 'string' ? j[k].slice(0, 400) : ''])) : null;
      if (v && v.what) { setEx(v); save(ck, v); } else setErr('The tutor gave no explanation. Try again.');
    } catch (e) { setErr('Could not reach the tutor. Check your model in Settings.'); }
    setBusy(false);
  };
  useEffect(() => { setEx(null); setErr(''); setReveal(false); explain(false); }, [ck]);
  const [reveal, setReveal] = useState(false);
  useEffect(() => { const k = (e) => e.key === 'Escape' && !document.fullscreenElement && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);

  return (
    <aside aria-label="Concept details" className="absolute inset-y-0 right-0 z-20 flex w-[min(380px,92vw)] flex-col border-l-2 border-black bg-white shadow-[-6px_0_0_0_rgba(0,0,0,0.08)] md:static">
      <div className="flex items-center border-b-2 border-black">
        <span className="flex-1 px-3 py-2.5 font-mono text-[11px] font-black uppercase">Concept details</span>
        <button type="button" onClick={onClose} aria-label="Close details" title="Close (Esc)" className="self-stretch border-l-2 border-black px-3 hover:bg-red-200"><X size={16} /></button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 text-sm">
        <div>
          <div className="flex flex-wrap gap-1">
            <span className={`border-2 border-black px-1.5 font-mono text-[10px] font-black uppercase ${item.rank === 1 ? 'bg-black text-yellow-300' : item.rank === 2 ? 'bg-yellow-300' : 'bg-white'}`}>{RANK[item.rank] || 'Item'} · {item.rank}/4</span>
            {slot && <span className="border-2 border-black bg-blue-100 px-1.5 font-mono text-[10px] font-black uppercase">{format.name.replace(/ (Map|Chart|Diagram)$/, '')} · {slot.label}</span>}
            {item.group && item.group !== item.label && <span className="border-2 border-black bg-[var(--cs-bg)] px-1.5 font-mono text-[10px] font-black uppercase">{item.group}</span>}
            {item.date && <span className="border-2 border-black bg-[var(--cs-bg)] px-1.5 font-mono text-[10px] font-black uppercase">{item.date}</span>}
          </div>
          <h3 data-learn-term={item.label} data-learn-detail={item.detail} data-learn-kind="map item" className="mt-2 text-xl font-black leading-tight">{item.symbol ? <span className="mr-1.5 bg-black px-1 text-yellow-300">{item.symbol}</span> : null}{item.label}</h3>
          {item.detail && <p className="mt-1 leading-snug text-neutral-700">{item.detail}</p>}
          {slot?.hint && <p className="mt-1 text-xs text-neutral-500">{slot.hint}</p>}
        </div>

        <div className="border-2 border-black bg-[var(--cs-bg)] p-3 shadow-[3px_3px_0_0_#000]">
          <div className="mb-2 flex items-center gap-1.5">
            <Sparkles size={14} /><span className="flex-1 font-mono text-[10px] font-black uppercase">Explained</span>
            {ex && tutor && <button type="button" onClick={() => explain(true)} disabled={busy} title="Explain again" className="border border-black bg-white p-0.5 hover:bg-yellow-300 disabled:opacity-40"><RotateCw size={12} /></button>}
          </div>
          {busy && <div className="space-y-1.5" aria-live="polite">{[90, 75, 85].map((w) => <div key={w} className="h-3 animate-pulse bg-neutral-300" style={{ width: w + '%' }} />)}<span className="sr-only">Explaining…</span></div>}
          {!busy && ex && (
            <dl className="space-y-2">
              {[['What it is', ex.what], ['Why it matters', ex.why], ['Example', ex.example], ['Think of it as', ex.analogy], ['Watch out', ex.mistake]].filter(([, v]) => v).map(([k, v]) => (
                <div key={k}><dt className="font-mono text-[10px] font-black uppercase">{k}</dt><dd className="leading-snug">{v}</dd></div>))}
              {ex.check && (
                <div className="border-2 border-black bg-yellow-100 p-2">
                  <dt className="font-mono text-[10px] font-black uppercase">Check yourself</dt>
                  <dd className="font-semibold leading-snug">{ex.check}</dd>
                  {!reveal ? <button type="button" onClick={() => setReveal(true)} className="mt-1 font-mono text-[10px] font-black uppercase underline">Show the answer hint</button>
                    : <p className="mt-1 text-xs">Hint: {ex.what}</p>}
                </div>)}
            </dl>)}
          {!busy && !ex && (tutor
            ? <div><p className="text-xs text-neutral-600">{err || 'No explanation yet.'}</p><button type="button" onClick={() => explain(true)} className="mt-2 border-2 border-black bg-yellow-300 px-2 py-1 font-mono text-[10px] font-black uppercase shadow-[2px_2px_0_0_#000]">Explain it</button></div>
            : <p className="text-xs text-neutral-600">Connect a model in Settings to get explanations.</p>)}
        </div>

        {parent && <Row label="Part of"><Pill it={parent} onPick={onPick} tone="bg-yellow-100" /></Row>}
        {children.length > 0 && <Row label={`Inside it · ${children.length}`}><div className="flex flex-wrap gap-1.5">{children.map((c) => <Pill key={c.id} it={c} onPick={onPick} />)}</div></Row>}
        {(out.length > 0 || inn.length > 0) && <Row label="Connections">
          <ul className="space-y-1">
            {out.map(({ it, label }, i) => <li key={'o' + i} className="text-xs"><b>{item.label}</b> <span className="font-mono uppercase text-neutral-500">{label}</span> <button type="button" onClick={() => onPick(it)} className="font-bold underline">{it.label}</button></li>)}
            {inn.map(({ it, label }, i) => <li key={'i' + i} className="text-xs"><button type="button" onClick={() => onPick(it)} className="font-bold underline">{it.label}</button> <span className="font-mono uppercase text-neutral-500">{label}</span> <b>{item.label}</b></li>)}
          </ul>
        </Row>}
        {siblings.length > 0 && <Row label="Next to it"><div className="flex flex-wrap gap-1.5">{siblings.map((c) => <Pill key={c.id} it={c} onPick={onPick} />)}</div></Row>}
      </div>
    </aside>
  );
}
