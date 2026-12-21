'use client';
// The concept map page: pick one of 41 visual memory formats (or the roadmap), see it in 2D or 3D, recall from it.
import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { FORMATS, FORMAT, GROUPS } from '@/lib/atlas/formats';
import { baseItems, arrange, fillPrompt, cleanFill, recommend } from '@/lib/atlas/fill';
import { Atlas2D } from './Atlas2D';
import { ZoomStage } from './ZoomStage';
import { DetailPanel } from './DetailPanel';
import { Maximize2, Minimize2 } from 'lucide-react';

const Atlas3D = lazy(() => import('./Atlas3D'));
const btn = 'inline-flex h-8 items-center gap-1.5 border-2 border-black px-2.5 font-mono text-[11px] font-black uppercase active:translate-y-0.5';

function Gallery({ current, recs, onPick, onClose }) {
  const [q, setQ] = useState('');
  const top = new Set(recs.slice(0, 5).map((r) => r.id));
  const match = (f) => !q || (f.name + ' ' + f.subjects.join(' ') + ' ' + (f.group || '')).toLowerCase().includes(q.toLowerCase());
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-[var(--cs-bg)]">
      <div className="flex items-center gap-2 border-b-2 border-black bg-white px-3 py-2">
        <span className="font-mono text-xs font-black uppercase">Visual memory atlas · {FORMATS.length - 1} formats</span>
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: timeline, biology, 3D…" aria-label="Search formats" className="ml-auto h-8 w-64 border-2 border-black bg-[var(--cs-bg)] px-2 text-sm font-semibold focus:bg-white focus:outline-none" />
        <button type="button" onClick={onClose} className={btn + ' bg-white hover:bg-red-200'} aria-label="Close gallery">×</button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {[null, ...GROUPS].map((g) => { const list = FORMATS.filter((f) => f.group === g && (match(f) || (q.toLowerCase() === '3d' && f.dims.includes('3d')))); if (!list.length) return null; return (
          <section key={g || 'base'} className="mb-5">
            <h3 className="mb-2 font-mono text-[11px] font-black uppercase tracking-widest">{g || 'Default'}</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {list.map((f) => (
                <button key={f.id} data-fid={f.id} type="button" onClick={() => onPick(f.id)} className={`flex flex-col items-start gap-1 border-2 border-black p-2.5 text-left shadow-[3px_3px_0_0_#000] hover:-translate-y-0.5 ${current === f.id ? 'bg-yellow-300' : 'bg-white'}`}>
                  <div className="flex w-full items-center gap-1">
                    <span className="font-mono text-[10px] font-black text-neutral-500">{FORMATS.indexOf(f) || '•'}</span>
                    <span className="flex-1 text-sm font-black leading-tight">{f.name}</span>
                    {top.has(f.id) && <span title="Recommended for this concept" className="font-black text-blue-600">★</span>}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {f.dims.map((d) => <span key={d} className={`border border-black px-1 font-mono text-[9px] font-black uppercase ${d === '3d' ? 'bg-black text-yellow-300' : 'bg-white'}`}>{d}</span>)}
                    <span className={`border border-black px-1 font-mono text-[9px] font-black uppercase ${f.basis === 'established' ? 'bg-emerald-200' : 'bg-pink-200'}`}>{f.basis}</span>
                  </div>
                  <span className="line-clamp-2 text-[11px] text-neutral-600">{f.structure}</span>
                </button>))}
            </div>
          </section>); })}
      </div>
    </div>
  );
}

export function AtlasView({ concept, roadNodes, renderRoadmap, tutor, cache, setCache, pick, setPick }) {
  const recs = useMemo(() => recommend(concept, roadNodes), [concept.id, roadNodes.length]);
  const fid = pick || 'roadmap'; const f = FORMAT[fid] || FORMAT.roadmap;
  const [dim, setDim] = useState(f.dims[0]);
  useEffect(() => setDim(f.dims.includes(dim) ? dim : f.dims[0]), [fid]);
  const [gallery, setGallery] = useState(false);
  const [guide, setGuide] = useState(() => { try { return localStorage.getItem('cs.atlasGuide') !== '0' && window.innerWidth >= 1024; } catch (e) { return true; } });
  useEffect(() => { try { localStorage.setItem('cs.atlasGuide', guide ? '1' : '0'); } catch (e) {} }, [guide]);
  const [recall, setRecall] = useState(false); const [revealed, setRevealed] = useState(new Set()); const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const key = concept.id + '::' + fid;
  const base = useMemo(() => arrange(fid, baseItems(concept, roadNodes)), [fid, concept.id, roadNodes]);
  const data = cache[key] ? arrange(fid, cache[key].items, cache[key].meta) : base;
  const fill = async (force) => {
    if (!tutor || fid === 'roadmap' || busy || (cache[key] && !force)) return;
    setBusy(true); setErr('');
    try { const j = await tutor.json(fillPrompt(fid, concept, roadNodes), { task: 'lens' }); const c = cleanFill(j); if (c.items.length >= 3) setCache((p) => ({ ...p, [key]: { ...c, at: Date.now() } })); else setErr('The tutor returned too little. Showing the map from the concept data.'); }
    catch (e) { setErr('Could not fill with the tutor. Showing the map from the concept data.'); }
    setBusy(false);
  };
  useEffect(() => { setRevealed(new Set()); setSel(null); fill(false); }, [key]);
  const ctx = { recall, revealed, selected: sel?.id, onPick: (it) => { setSel(it); if (recall) setRevealed((s) => new Set(s).add(it.id)); } };
  const total = data.items.length;
  const selItem = sel && data.items.find((x) => x.id === sel.id);
  const showDetail = fid !== 'roadmap' && !!selItem && (!recall || revealed.has(selItem.id));
  // full screen: the whole map page (toolbar + map + guide) fills the screen; Esc leaves
  const rootRef = React.useRef(null); const [full, setFull] = useState(false);
  useEffect(() => { const on = () => setFull(document.fullscreenElement === rootRef.current); document.addEventListener('fullscreenchange', on); return () => document.removeEventListener('fullscreenchange', on); }, []);
  const toggleFull = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else rootRef.current?.requestFullscreen?.().catch(() => {}); };

  return (
    <div ref={rootRef} className={`relative flex overflow-hidden bg-[var(--cs-bg)] ${full ? 'h-screen w-screen' : '-m-4 h-[calc(100svh-110px)] [.cs-canvas-fs_&]:h-[calc(100svh-46px)] min-h-[420px]'}`}>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b-2 border-black bg-white px-3 py-2">
          <button type="button" onClick={() => setGallery(true)} className={btn + ' bg-black text-yellow-300 shadow-[2px_2px_0_0_var(--cs-accent)]'} title="All formats">▦ {f.name}</button>
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
            <span className="shrink-0 font-mono text-[10px] font-black uppercase text-neutral-500">Fits {concept.title.slice(0, 18)}:</span>
            {recs.slice(0, 3).map((r) => <button key={r.id} type="button" title={r.why} onClick={() => setPick(r.id)} className={`shrink-0 border-2 border-black px-1.5 py-0.5 font-mono text-[10px] font-black uppercase ${fid === r.id ? 'bg-yellow-300' : 'bg-white hover:bg-yellow-100'}`}>★ {FORMAT[r.id].name.replace(/ (Map|Chart|Diagram)$/, '')}</button>)}
            {fid !== 'roadmap' && <button type="button" onClick={() => setPick('roadmap')} className="shrink-0 border-2 border-black bg-white px-1.5 py-0.5 font-mono text-[10px] font-black uppercase hover:bg-yellow-100">Roadmap</button>}
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            {f.dims.length > 1 && <div role="radiogroup" aria-label="2D or 3D" className="flex border-2 border-black">{f.dims.map((d, i) => <button key={d} role="radio" aria-checked={dim === d} type="button" onClick={() => setDim(d)} className={`px-2 py-1 font-mono text-[11px] font-black uppercase ${i ? 'border-l-2 border-black' : ''} ${dim === d ? 'bg-black text-yellow-300' : 'bg-white'}`}>{d}</button>)}</div>}
            {f.dims.length === 1 && fid !== 'roadmap' && <span className={`border-2 border-black px-2 py-1 font-mono text-[11px] font-black uppercase ${dim === '3d' ? 'bg-black text-yellow-300' : 'bg-white'}`}>{dim} only</span>}
            {fid !== 'roadmap' && <button type="button" aria-pressed={recall} onClick={() => { setRecall((r) => !r); setRevealed(new Set()); }} className={btn + (recall ? ' bg-blue-600 text-white' : ' bg-white hover:bg-yellow-300')} title="Hide labels and recall them">{recall ? `Recall ${revealed.size}/${total}` : 'Recall'}</button>}
            {fid !== 'roadmap' && tutor && <button type="button" onClick={() => fill(true)} disabled={busy} className={btn + ' bg-white hover:bg-yellow-300 disabled:opacity-50'} title="Fill this map again with the tutor">{busy ? 'Filling…' : '↻ Refill'}</button>}
            <button type="button" onClick={toggleFull} aria-pressed={full} title={full ? 'Exit full screen (Esc)' : 'Full screen'} className={btn + (full ? ' bg-black text-yellow-300' : ' bg-white hover:bg-yellow-300')}>{full ? <Minimize2 size={14} /> : <Maximize2 size={14} />}{full ? 'Exit' : 'Full screen'}</button>
            <button type="button" onClick={() => setGuide((g) => !g)} aria-expanded={guide} className={btn + (guide ? ' bg-black text-yellow-300' : ' bg-white hover:bg-yellow-300')}>Guide</button>
          </div>
        </div>
        {err && <div className="border-b-2 border-black bg-yellow-100 px-3 py-1 font-mono text-[10px] font-black uppercase">{err}</div>}
        <div className="relative min-h-0 flex-1 bg-[var(--cs-bg)]">
          {fid !== 'roadmap' && dim === '3d'
            ? <div className="relative isolate z-0 h-full p-3"><Suspense fallback={<div className="p-6 font-mono text-xs font-black uppercase">Loading 3D…</div>}><Atlas3D fid={fid} f={f} data={data} ctx={ctx} /></Suspense></div>
            : <ZoomStage resetKey={key + dim + (cache[key]?.at || '')} selectedId={sel?.id}>{fid === 'roadmap' ? renderRoadmap() : <Atlas2D fid={fid} data={data} ctx={ctx} />}</ZoomStage>}
          {busy && <div className="pointer-events-none absolute right-4 top-4 z-10 border-2 border-black bg-yellow-300 px-2 py-1 font-mono text-[10px] font-black uppercase shadow-[2px_2px_0_0_#000]">Tutor is filling the map…</div>}
        </div>
        {gallery && <Gallery current={fid} recs={recs} onPick={(id) => { setPick(id); setGallery(false); }} onClose={() => setGallery(false)} />}
      </div>
      {showDetail ? <DetailPanel item={selItem} items={data.items} format={f} concept={concept} tutor={tutor} onPick={ctx.onPick} onClose={() => setSel(null)} /> : guide && (
        <aside className="absolute inset-y-0 right-0 z-20 flex w-[min(340px,92vw)] flex-col border-l-2 border-black bg-white md:static">
          <div className="flex items-center border-b-2 border-black"><span className="flex-1 px-3 py-2.5 font-mono text-[11px] font-black uppercase">How to use this map</span><button type="button" onClick={() => setGuide(false)} aria-label="Close guide" className="self-stretch border-l-2 border-black px-3 font-black hover:bg-red-200">×</button></div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            <div>
              <h3 className="text-lg font-black leading-tight">{f.name}</h3>
              <div className="mt-1 flex flex-wrap gap-1">
                <span className={`border border-black px-1.5 font-mono text-[10px] font-black uppercase ${f.basis === 'established' ? 'bg-emerald-200' : 'bg-pink-200'}`}>{f.basis === 'established' ? 'Established technique' : 'Creative adaptation'}</span>
                {f.dims.map((d) => <span key={d} className="border border-black px-1.5 font-mono text-[10px] font-black uppercase">{d}</span>)}
              </div>
              <p className="mt-1 text-xs text-neutral-600">{f.science}</p>
            </div>
            {[['Structure', f.structure], ['Organise', f.organize], ['Importance', f.importance], ['Recall', f.retrieve]].map(([k, v]) => <div key={k}><div className="font-mono text-[10px] font-black uppercase">{k}</div><p className="leading-snug">{v}</p></div>)}
            <div><div className="font-mono text-[10px] font-black uppercase">Best for</div><div className="mt-1 flex flex-wrap gap-1">{f.subjects.map((s) => <span key={s} className="border border-black bg-[var(--cs-bg)] px-1.5 text-[11px] font-bold">{s}</span>)}</div></div>
            {f.combos?.length > 0 && <div><div className="font-mono text-[10px] font-black uppercase">Pairs well with</div><div className="mt-1 flex flex-wrap gap-1">{f.combos.map((c) => FORMAT[c] && <button key={c} type="button" onClick={() => setPick(c)} className="border-2 border-black bg-white px-1.5 font-mono text-[10px] font-black uppercase hover:bg-yellow-300">{FORMAT[c].name}</button>)}</div></div>}
            {recs.find((r) => r.id === fid)?.why && <p className="border-2 border-black bg-blue-50 p-2 text-xs"><b>Why it fits:</b> {recs.find((r) => r.id === fid).why}</p>}
            {fid !== 'roadmap' && <p className="font-mono text-[10px] font-bold uppercase text-neutral-500">{cache[key] ? 'Filled by the tutor' : 'Built from the concept data'} · {total} items</p>}
          </div>
        </aside>
      )}
    </div>
  );
}
