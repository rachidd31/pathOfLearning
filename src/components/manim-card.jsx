'use client';
// Manim animation: the card in the chat (progress while it renders, preview when done) and the canvas view.
import React, { useEffect, useRef, useState } from 'react';
import { Clapperboard, Maximize2, RotateCcw, Download, Code2, AlertTriangle } from 'lucide-react';

const btn = 'inline-flex items-center gap-1.5 border-2 border-black bg-white px-2.5 py-1 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] hover:bg-[var(--cs-accent)] disabled:opacity-40';
export const openVideo = (id, title) => window.dispatchEvent(new CustomEvent('cs-open-video', { detail: { id, title } }));

export function useManimJob(id) {
  const [j, setJ] = useState(null);
  useEffect(() => {
    let live = true; let t;
    const tick = async () => {
      try { const r = await fetch(`/api/manim/${id}?status=1`).then((x) => x.json()); if (!live) return; setJ(r); if (r.status === 'rendering' || r.status === 'fixing') t = setTimeout(tick, 1000); }
      catch (e) { if (live) t = setTimeout(tick, 3000); }
    };
    tick(); return () => { live = false; clearTimeout(t); };
  }, [id, j?.retry]);
  const retry = async () => { await fetch(`/api/manim/${id}`, { method: 'POST' }); setJ((x) => ({ ...x, status: 'rendering', progress: 0, error: '', retry: Date.now() })); };
  return [j, retry];
}

export function ManimCard({ id }) {
  const [j, retry] = useManimJob(id); const wasBusy = useRef(false);
  const busy = j && (j.status === 'rendering' || j.status === 'fixing');
  useEffect(() => { if (busy) wasBusy.current = true; else if (j?.status === 'done' && wasBusy.current) { wasBusy.current = false; openVideo(id, j.title); } }, [j?.status]);
  const pct = Math.round((j?.progress || 0) * 100);
  return (
    <div className="my-2 max-w-xl border-2 border-black bg-white shadow-[3px_3px_0_0_#000]" aria-busy={!!busy}>
      <div className="flex items-center gap-2 border-b-2 border-black bg-[var(--cs-second)] px-2.5 py-1.5">
        {busy ? <span className="cs-build-square" aria-hidden="true" /> : <Clapperboard size={14} />}
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-black uppercase">{j?.title || 'Animation'}</span>
        <span className="font-mono text-[10px] font-black uppercase">Manim</span>
      </div>
      {!j || busy ? (
        <div className="px-3 py-3">
          <div className="cs-shimmer font-mono text-[11px] font-black uppercase">{!j ? 'Starting…' : j.status === 'fixing' ? `Fixing the scene (try ${j.attempt + 1}/3)…` : `Rendering ${pct}%${j.attempt > 1 ? ` · try ${j.attempt}/3` : ''}`}</div>
          <div className="mt-2 h-2.5 border-2 border-black bg-neutral-100"><div className="h-full bg-[var(--cs-accent)] transition-[width] duration-500" style={{ width: `${Math.max(4, pct)}%` }} /></div>
          <p className="mt-1.5 text-xs text-neutral-500">It opens in the canvas when it is ready.</p>
        </div>
      ) : j.status === 'done' ? (
        <div className="flex items-center gap-3 p-2.5">
          <button type="button" onClick={() => openVideo(id, j.title)} className="relative w-44 shrink-0 border-2 border-black bg-black" title="Open in the canvas">
            <video src={`/api/manim/${id}`} muted loop autoPlay playsInline className="block w-full" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold">{j.title}</div>
            <div className="mt-2 flex flex-wrap gap-1.5"><button type="button" className={btn} onClick={() => openVideo(id, j.title)}><Maximize2 size={12} />Open</button></div>
          </div>
        </div>
      ) : (
        <div className="px-3 py-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-black uppercase text-red-700"><AlertTriangle size={13} />{j.status === 'missing' ? 'Animation not found' : 'Render failed'}</div>
          {j.error && <pre className="mt-1.5 max-h-28 overflow-auto whitespace-pre-wrap bg-neutral-100 p-1.5 text-[10px]">{j.error.slice(-900)}</pre>}
          {j.status !== 'missing' && <button type="button" className={`${btn} mt-2`} onClick={retry}><RotateCcw size={12} />Fix and retry</button>}
        </div>
      )}
    </div>);
}

export function VideoPanel({ id, title }) {
  const [j, retry] = useManimJob(id); const [code, setCode] = useState(null);
  const busy = j && (j.status === 'rendering' || j.status === 'fixing');
  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b-2 border-black px-3 py-2">
        <Clapperboard size={16} /><b className="min-w-0 flex-1 truncate">{j?.title || title || 'Animation'}</b>
        {j?.status === 'done' && <a className={btn} href={`/api/manim/${id}`} download={`${(j.title || 'animation').replace(/[^\w\- ]+/g, '')}.mp4`}><Download size={12} />MP4</a>}
        <button type="button" className={btn} aria-pressed={!!code} onClick={async () => setCode(code ? null : await fetch(`/api/manim/${id}?code=1`).then((x) => x.text()))}><Code2 size={12} />Code</button>
        {j && !busy && <button type="button" className={btn} onClick={retry}><RotateCcw size={12} />Render again</button>}
      </div>
      <div className="min-h-0 flex-1 overflow-auto bg-neutral-100 p-4">
        {j?.status === 'done' ? <video key={j.at} src={`/api/manim/${id}`} controls autoPlay loop playsInline className="mx-auto block w-full max-w-5xl border-2 border-black bg-black shadow-[4px_4px_0_0_#000]" />
          : <div className="mx-auto max-w-xl"><ManimCard id={id} /></div>}
        {code && <pre className="mx-auto mt-4 max-w-5xl overflow-auto border-2 border-black bg-black p-3 text-xs text-green-200">{code}</pre>}
      </div>
    </div>);
}
