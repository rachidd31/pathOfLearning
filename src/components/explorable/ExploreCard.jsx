'use client';
// Lesson card in the chat + the lesson in the canvas.
import React, { useEffect, useState } from 'react';
import { Sparkles, Maximize2 } from 'lucide-react';
import LessonPlayer from './LessonPlayer';

export const openExplore = (id, title) => window.dispatchEvent(new CustomEvent('cs-open-explore', { detail: { id, title } }));
function useLesson(id) {
  const [l, setL] = useState(null);
  useEffect(() => { let live = true; fetch(`/api/explorables/${id}`).then((x) => x.json()).then((r) => live && setL(r)).catch(() => live && setL({ missing: true })); return () => { live = false; }; }, [id]);
  return l;
}
export function ExploreCard({ id }) {
  const l = useLesson(id);
  useEffect(() => { if (!l || l.missing) return; const k = 'cs.exploreOpened.' + id; try { if (Date.now() - l.at < 120000 && !sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); openExplore(id, l.title); } } catch (e) {} }, [l?.at]);
  if (l?.missing) return <p className="font-mono text-xs uppercase text-neutral-500">Lesson not found</p>;
  const n = l?.steps?.length || 0;
  return (
    <div className="my-2 flex max-w-xl items-center gap-3 border-2 border-black bg-white p-2.5 shadow-[3px_3px_0_0_#000]">
      <button type="button" onClick={() => l && openExplore(id, l.title)} className="grid size-14 shrink-0 place-items-center border-2 border-black bg-[var(--cs-accent,#FACC15)] hover:brightness-95" title="Open the lesson"><Sparkles size={24} /></button>
      <div className="min-w-0 flex-1">
        <div className="font-mono text-[10px] font-black uppercase text-neutral-500">Interactive lesson{n ? ` · ${n} steps` : ''}</div>
        <div className="truncate font-semibold">{l?.title || 'Loading…'}</div>
        {n > 0 && <div className="mt-1 flex gap-1">{l.steps.map((_, k) => <span key={k} className="h-1.5 flex-1 border border-black bg-white" />)}</div>}
      </div>
      <button type="button" disabled={!l} onClick={() => openExplore(id, l.title)} className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-2.5 py-1 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] hover:bg-[var(--cs-accent)]"><Maximize2 size={12} />Start</button>
    </div>);
}
export function ExplorePanel({ id }) {
  const l = useLesson(id);
  if (!l) return <div className="p-6 font-mono text-xs uppercase">Loading…</div>;
  if (l.missing) return <div className="p-6">Lesson not found.</div>;
  return <div className="h-full overflow-y-auto bg-[var(--cs-bg,#fafaf5)]"><LessonPlayer lesson={l} onDone={(s) => window.dispatchEvent(new CustomEvent('cs-explore-done', { detail: { id, title: l.title, ...s } }))} /></div>;
}
