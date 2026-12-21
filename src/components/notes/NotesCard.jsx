'use client';
// Notes: card in the chat + the note in the canvas (paper picker, replay, pen tools, print/PDF, flashcards).
import React, { useEffect, useRef, useState } from 'react';
import { NotebookPen, Maximize2, RotateCcw, Printer, Layers3, Eraser, Undo2, Trash2, MousePointer2 } from 'lucide-react';
import NotePage, { PENS, noteCards } from './NotePage';
import '@fontsource/caveat/400.css';
import '@fontsource/caveat/700.css';
import '@fontsource/patrick-hand/400.css';

export const openNotes = (id, title) => window.dispatchEvent(new CustomEvent('cs-open-notes', { detail: { id, title } }));
export function useNote(id) {
  const [n, setN] = useState(null);
  useEffect(() => { let live = true; fetch(`/api/notes/${id}`).then((x) => x.json()).then((r) => live && setN(r)).catch(() => live && setN({ missing: true })); return () => { live = false; }; }, [id]);
  return [n, setN];
}
const btn = 'inline-flex items-center gap-1.5 border-2 border-black bg-white px-2 py-1 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] hover:bg-[var(--cs-accent,#FACC15)] aria-pressed:bg-black aria-pressed:text-[var(--cs-accent,#FACC15)]';

export function NotesCard({ id }) {
  const [n] = useNote(id);
  useEffect(() => { if (!n || n.missing) return; const k = 'cs.notesOpened.' + id; try { if (Date.now() - n.at < 120000 && !sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); openNotes(id, n.title); } } catch (e) {} }, [n?.at]);
  if (n?.missing) return <p className="font-mono text-xs uppercase text-neutral-500">Note not found</p>;
  return (
    <div className="my-2 flex max-w-xl items-center gap-3 border-2 border-black bg-white p-2.5 shadow-[3px_3px_0_0_#000]">
      <button type="button" onClick={() => n && openNotes(id, n.title)} title="Open the note" className="relative grid size-14 shrink-0 place-items-center overflow-hidden border-2 border-black" style={{ background: '#FFFEF8', backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0 7px, #C9DDF2 7px 8px)' }}><NotebookPen size={22} /></button>
      <div className="min-w-0 flex-1">
        <div className="font-mono text-[10px] font-black uppercase text-neutral-500">Handwritten notes{n?.blocks ? ` · ${n.blocks.length} blocks` : ''}</div>
        <div className="truncate text-xl" style={{ fontFamily: "'Caveat', cursive" }}>{n?.title || 'Loading…'}</div>
      </div>
      <button type="button" className={btn} disabled={!n} onClick={() => openNotes(id, n.title)}><Maximize2 size={12} />Open</button>
    </div>);
}

export function NotesPanel({ id, figure = undefined, standalone = false }) {
  const [n, setN] = useNote(id); const [replay, setReplay] = useState(0); const [pen, setPen] = useState(null); const [strokes, setStrokes] = useState(null);
  const saveT = useRef(0);
  useEffect(() => { if (n && !n.missing && strokes === null) setStrokes(n.strokes || []); }, [n]);
  useEffect(() => { if (strokes === null) return; clearTimeout(saveT.current); saveT.current = setTimeout(() => fetch(`/api/notes/${id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ strokes }) }).catch(() => {}), 800); }, [strokes]);
  if (!n) return <div className="p-6 font-mono text-xs uppercase">Loading…</div>;
  if (n.missing) return <div className="p-6">Note not found.</div>;
  const setPaper = (p) => { setN({ ...n, paper: p }); fetch(`/api/notes/${id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ paper: p }) }).catch(() => {}); };
  const cards = noteCards(n);
  return (
    <div className="flex h-full min-h-0 flex-col bg-[#E9E6DF]">
      <div className="cs-note-toolbar flex flex-wrap items-center gap-1.5 border-b-2 border-black bg-white px-3 py-2">
        <NotebookPen size={16} /><b className="mr-2 min-w-0 truncate" style={{ fontFamily: "'Caveat', cursive", fontSize: 22 }}>{n.title}</b>
        <select value={n.paper || 'lined'} onChange={(e) => setPaper(e.target.value)} aria-label="Paper" className="border-2 border-black bg-white px-1 py-0.5 font-mono text-[11px] font-black uppercase">
          {['lined', 'grid', 'dots', 'plain', 'dark'].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <button type="button" className={btn} onClick={() => setReplay((r) => r + 1)} title="Write it again"><RotateCcw size={12} />Replay</button>
        <span className="mx-1 h-6 w-px bg-black" />
        <button type="button" className={btn} aria-pressed={!pen} onClick={() => setPen(null)} title="Read"><MousePointer2 size={12} /></button>
        {PENS.map(([k, c]) => <button key={k} type="button" aria-pressed={pen === k} aria-label={`${k} pen`} title={k === 'marker' ? 'Highlighter' : `${k} pen`} onClick={() => setPen(k)} className="grid size-7 place-items-center border-2 border-black bg-white aria-pressed:shadow-[inset_0_0_0_3px_#000]"><span className="block rounded-full" style={{ width: k === 'marker' ? 16 : 12, height: k === 'marker' ? 8 : 12, background: c }} /></button>)}
        <button type="button" className={btn} aria-pressed={pen === 'eraser'} onClick={() => setPen('eraser')} title="Eraser"><Eraser size={12} /></button>
        <button type="button" className={btn} onClick={() => setStrokes((s) => (s || []).slice(0, -1))} title="Undo" disabled={!strokes?.length}><Undo2 size={12} /></button>
        <button type="button" className={btn} onClick={() => confirm('Erase all your pen marks on this note?') && setStrokes([])} title="Clear my ink" disabled={!strokes?.length}><Trash2 size={12} /></button>
        <span className="ml-auto flex gap-1.5">
          {!standalone && cards.length > 0 && <button type="button" className={btn} onClick={() => window.dispatchEvent(new CustomEvent('cs-notes-cards', { detail: { title: n.title, cards } }))}><Layers3 size={12} />{cards.length} cards</button>}
          <button type="button" className={btn} onClick={() => (standalone ? window.print() : window.open(`/notes/${id}?print=1`, '_blank'))}><Printer size={12} />PDF</button>
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        <NotePage note={n} replay={replay} pen={pen} strokes={strokes || []} setStrokes={setStrokes} figure={figure} />
      </div>
    </div>);
}
