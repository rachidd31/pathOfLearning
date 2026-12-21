'use client';
// Artifacts: every map or lens the learner opens becomes a card in the chat ("file" with a title and Open),
// and opens in a canvas on the right, like Claude's artifacts. The canvas can be resized with its left edge,
// expanded to the whole window, switched between this thread's artifacts, or closed (the card stays).
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ExternalLink, X, Maximize2, Minimize2, Expand, Shrink, ChevronDown, Plus, Trash2, GripVertical, Files } from 'lucide-react';

/** provided by the app: info(a) → { title, kind, Icon }, open(a), isOpen(a) */
export const ArtifactContext = createContext(null);

export function ArtifactCard({ a }) {
  const ctx = useContext(ArtifactContext); if (!ctx) return null;
  const { title, kind, Icon } = ctx.info(a); const open = ctx.isOpen(a);
  const st = ctx.status ? ctx.status(a) : 'ready'; const busy = st === 'building', failed = st === 'failed';
  return (
    <div className="my-1 flex max-w-md items-stretch border-2 border-black bg-white shadow-[3px_3px_0_0_#000]" data-learn-term={title} data-learn-kind="tab" aria-busy={busy}>
      <span className={`relative grid w-12 shrink-0 place-items-center border-r-2 border-black ${failed ? 'bg-red-200' : 'bg-[var(--cs-accent)]'}`}>
        {busy ? <span className="cs-build-square" aria-hidden="true" /> : <Icon size={20} />}
      </span>
      <div className="min-w-0 flex-1 px-3 py-2">
        <div className="truncate text-sm font-black leading-tight">{title}</div>
        {busy
          ? <div className="mt-0.5 flex items-center gap-2"><span className="cs-shimmer font-mono text-[10px] font-black uppercase">Creating {kind.toLowerCase()}…</span></div>
          : <div className={`font-mono text-[10px] font-bold uppercase ${failed ? 'text-red-700' : 'text-neutral-500'}`}>{failed ? 'Could not create it' : kind}</div>}
        {busy && <div className="mt-1.5 h-1.5 w-full overflow-hidden border border-black bg-white"><span className="cs-progress block h-full bg-black" /></div>}
      </div>
      {busy ? (
        <span className="flex items-center gap-1.5 border-l-2 border-black bg-neutral-100 px-3 font-mono text-[11px] font-black uppercase text-neutral-400" aria-label={`Creating ${title}`}>Wait</span>
      ) : failed && ctx.retry ? (
        <button type="button" onClick={() => ctx.retry(a)} className="flex items-center gap-1.5 border-l-2 border-black px-3 font-mono text-[11px] font-black uppercase hover:bg-[var(--cs-accent)]">Retry</button>
      ) : (
        <button type="button" onClick={() => ctx.open(a)} aria-label={`Open ${title}`}
          className={`flex items-center gap-1.5 border-l-2 border-black px-3 font-mono text-[11px] font-black uppercase ${open ? 'bg-black text-[var(--cs-accent)]' : 'hover:bg-[var(--cs-accent)]'}`}>
          <ExternalLink size={13} />Open
        </button>
      )}
    </div>
  );
}

const KEY = 'cs.canvasW';

/**
 * Full screen = the browser's full screen + the canvas alone (no sidebar, header or chat).
 * Uses the whole page as the full-screen element so menus and dialogs still show.
 */
export function useCanvasFullscreen(full, setFull) {
  const [fs, setFs] = useState(() => typeof document !== 'undefined' && document.documentElement.classList.contains('cs-canvas-fs')); const prev = useRef(false);
  useEffect(() => {
    const on = () => { const v = !!document.fullscreenElement; setFs(v); document.documentElement.classList.toggle('cs-canvas-fs', v); if (!v) setFull(prev.current); };
    document.addEventListener('fullscreenchange', on); return () => document.removeEventListener('fullscreenchange', on);
  }, [setFull]);
  const toggle = async () => {
    if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch (e) {} return; }
    prev.current = full; setFull(true);
    try { await document.documentElement.requestFullscreen(); } catch (e) { document.documentElement.classList.add('cs-canvas-fs'); setFs(true); }
  };
  // fallback exit when the browser refused real full screen
  const exitFallback = () => { document.documentElement.classList.remove('cs-canvas-fs'); setFs(false); setFull(prev.current); };
  return { fs, toggle: () => (fs && !document.fullscreenElement ? exitFallback() : toggle()) };
}

function FullscreenBtn({ full, setFull, cls }) {
  const { fs, toggle } = useCanvasFullscreen(full, setFull);
  return <button type="button" aria-label={fs ? 'Exit full screen' : 'Full screen'} title={fs ? 'Exit full screen (Esc)' : 'Full screen'} onClick={toggle} className={cls}>{fs ? <Shrink size={14} /> : <Expand size={14} />}</button>;
}
/**
 * Split view: chat on the left, the canvas on the right. `open` shows the canvas; `full` makes it fill the window.
 * Width is a fraction of the row, dragged on the canvas' left edge, remembered per browser.
 */
export function CanvasSplit({ chat, canvas, open, full, setFull }) {
  const row = useRef(null);
  const [w, setW] = useState(() => { try { const v = parseFloat(localStorage.getItem(KEY)); return v >= 0.25 && v <= 0.8 ? v : 0.55; } catch (e) { return 0.55; } });
  const [drag, setDrag] = useState(false);
  useEffect(() => { try { localStorage.setItem(KEY, String(w)); } catch (e) {} }, [w]);
  useEffect(() => {
    if (!full) return;
    const k = (e) => { if (e.key === 'Escape' && !document.querySelector('[role="dialog"],[role="menu"]')) setFull(false); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [full, setFull]);
  const start = (e) => {
    e.preventDefault(); setDrag(true);
    const r = row.current.getBoundingClientRect();
    const move = (ev) => setW(Math.min(0.8, Math.max(0.25, (r.right - ev.clientX) / r.width)));
    const up = () => { setDrag(false); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  const key = (e) => { if (e.key === 'ArrowLeft') setW((x) => Math.min(0.8, x + 0.03)); if (e.key === 'ArrowRight') setW((x) => Math.max(0.25, x - 0.03)); };
  return (
    <div ref={row} className={`relative flex min-h-0 flex-1 ${drag ? 'cursor-col-resize select-none' : ''}`}>
      <div className={`min-w-0 flex-1 flex-col ${open && full ? 'hidden' : 'flex'} ${open ? 'max-md:hidden' : ''}`}>{chat}</div>
      {open && (
        <div className="relative flex min-w-0 flex-col border-l-2 border-black max-md:!w-full" style={{ width: full ? '100%' : `${w * 100}%` }}>
          {!full && (
            <div role="separator" aria-orientation="vertical" aria-label="Resize canvas" tabIndex={0} onPointerDown={start} onKeyDown={key}
              className="group absolute -left-[7px] top-0 z-30 hidden h-full w-3 cursor-col-resize md:block">
              <span className={`absolute left-1/2 top-1/2 grid h-12 w-3 -translate-x-1/2 -translate-y-1/2 place-items-center border-2 border-black ${drag ? 'bg-black text-[var(--cs-accent)]' : 'bg-white group-hover:bg-[var(--cs-accent)]'}`}><GripVertical size={10} /></span>
            </div>
          )}
          {canvas}
          {drag && <div className="absolute inset-0 z-20" />}
        </div>
      )}
    </div>
  );
}

/** canvas title bar: switch between this thread's artifacts, new lens, expand, close */
export function CanvasBar({ list, current, onPick, onRemove, onNew, onList, full, setFull, onClose }) {
  const ctx = useContext(ArtifactContext); const strip = useRef(null);
  if (!ctx || !current) return null;
  const btn = 'grid h-8 w-8 shrink-0 place-items-center border-2 border-black bg-white hover:bg-[var(--cs-accent)]';
  return (
    <div className="flex shrink-0 items-end gap-2 border-b-2 border-black bg-[var(--cs-bg)] pl-1.5 pr-2 pt-1.5">
      <div ref={strip} role="tablist" aria-label="Open in canvas" className="-mb-0.5 flex min-w-0 flex-1 items-end gap-1 overflow-hidden">
        {list.map((a) => { const i = ctx.info(a); const on = a.id === current.id;
          // short label: just the lens name; add the topic only when two tabs share a name
          const [name, topic] = String(i.title).split(' · ');
          const twin = list.some((b) => b.id !== a.id && String(ctx.info(b).title).split(' · ')[0] === name);
          const label = twin && topic ? `${name} · ${topic}` : name;
          return (
          <div key={a.id} title={`${i.title} · ${i.kind}`}
            onAuxClick={(e) => { if (e.button === 1) { e.preventDefault(); onRemove(a); } }}
            className={`@container group flex max-w-[160px] flex-1 basis-[130px] items-center overflow-hidden border-2 border-black ${on ? 'min-w-[54px] border-b-white bg-white' : 'min-w-[30px]'} ${on ? '' : 'mb-0.5 bg-[var(--cs-bg)] hover:bg-[var(--cs-accent)]'}`}>
            <button type="button" role="tab" aria-selected={on} aria-label={i.title} onClick={() => onPick(a)}
              className={`flex min-w-0 flex-1 items-center gap-1.5 py-1 pl-1 text-left ${on ? 'pb-1.5' : ''}`}>
              <span className={`grid size-5 shrink-0 place-items-center border border-black ${on ? 'bg-[var(--cs-accent)]' : 'bg-white'}`}><i.Icon size={11} /></span>
              <span className={`hidden min-w-0 truncate text-xs @min-[78px]:block ${on ? 'font-black' : 'font-semibold'}`}>{label}</span>
            </button>
            <button type="button" aria-label={`Close ${i.title}`} title="Close tab (the card stays in the chat)" onClick={() => onRemove(a)}
              className={`mr-0.5 grid size-5 shrink-0 place-items-center hover:bg-red-200 ${on ? '' : 'hidden @min-[78px]:group-hover:grid @min-[78px]:group-focus-within:grid'}`}><X size={12} /></button>
          </div>); })}
      </div>
      <div className="flex shrink-0 items-center gap-1.5 pb-1.5">
        {onList && <button type="button" aria-label="All files in this thread" title="All files in this thread" onClick={onList} className={btn}><Files size={14} /></button>}
        {onNew && <button type="button" aria-label="Open another lens" title="Open another lens" onClick={onNew} className={btn}><Plus size={15} /></button>}
        <button type="button" aria-label={full ? 'Exit full width' : 'Full width'} title={full ? 'Exit full width (Esc)' : 'Full width'} onClick={() => setFull(!full)} className={btn}>{full ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</button>
        <FullscreenBtn full={full} setFull={setFull} cls={btn} />
        <button type="button" aria-label="Close canvas" title="Hide the canvas (tabs stay)" onClick={onClose} className={btn + ' hover:!bg-red-200'}><X size={15} /></button>
      </div>
    </div>
  );
}

/** Right panel listing every file (map / lens) made in this thread. */
export function ArtifactPanel({ items, onClose, onNew, full, setFull }) {
  const ctx = useContext(ArtifactContext); if (!ctx) return null;
  const btn = 'grid h-8 w-8 shrink-0 place-items-center border-2 border-black bg-white hover:bg-[var(--cs-accent)]';
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b-2 border-black bg-white px-3 py-2">
        <Files size={16} />
        <div className="min-w-0 flex-1"><div className="text-sm font-black leading-tight">Files in this thread</div><div className="font-mono text-[9px] font-bold uppercase text-neutral-500">{items.length} {items.length === 1 ? 'file' : 'files'}</div></div>
        {onNew && <button type="button" aria-label="Open another lens" title="Open another lens" onClick={onNew} className={btn}><Plus size={15} /></button>}
        {setFull && <button type="button" aria-label={full ? 'Exit full width' : 'Full width'} title={full ? 'Exit full width' : 'Full width'} onClick={() => setFull(!full)} className={btn}>{full ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</button>}
        {setFull && <FullscreenBtn full={full} setFull={setFull} cls={btn} />}
        <button type="button" aria-label="Close panel" title="Close panel" onClick={onClose} className={btn + ' hover:!bg-red-200'}><X size={15} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--cs-bg)] p-3">
        {!items.length && (
          <div className="border-2 border-dashed border-black bg-white p-6 text-center">
            <Files size={26} className="mx-auto" />
            <p className="mt-2 font-black">No files yet.</p>
            <p className="mt-1 text-sm text-neutral-600">Open a map or a lens (+ in the message box, or right-click a concept). It shows up here.</p>
          </div>)}
        <ul className="space-y-2">
          {items.map((a, k) => { const i = ctx.info(a); const on = ctx.isOpen(a); const st = ctx.status ? ctx.status(a) : 'ready'; return (
            <li key={k}>
              <button type="button" disabled={st === 'building'} onClick={() => (st === 'failed' && ctx.retry ? ctx.retry(a) : ctx.open(a))} className={`flex w-full items-center gap-3 disabled:cursor-wait border-2 border-black p-2 text-left shadow-[3px_3px_0_0_#000] hover:-translate-y-px ${on ? 'bg-[var(--cs-accent)]' : 'bg-white hover:bg-[var(--cs-accent)]'}`}>
                <span className="grid size-9 shrink-0 place-items-center border-2 border-black bg-white">{st === 'building' ? <span className="cs-build-square" /> : <i.Icon size={16} />}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-black">{i.title}</span><span className="block font-mono text-[9px] font-bold uppercase text-neutral-600">{st === 'building' ? 'Creating…' : st === 'failed' ? 'Failed' : i.kind}{on ? ' · open' : ''}</span></span>
                <ExternalLink size={14} className="shrink-0" />
              </button>
            </li>); })}
        </ul>
      </div>
    </div>
  );
}
