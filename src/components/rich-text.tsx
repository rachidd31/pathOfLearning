'use client';
// Text part renderer for the assistant-ui Thread: math, bold, bullets, code, learning highlights,
// plus the message's SVG diagram. A click on a highlight opens the learning menu (star, save, review…).
import { createContext, useContext, useMemo, type FC, type MouseEvent, type KeyboardEvent } from 'react';
import { useAuiState } from '@assistant-ui/react';
import { richHTML, cleanSvg } from '@/lib/rich';
import { ArtifactCard } from '@/components/artifacts';
import { ProbeCard } from '@/components/probe-card';
import { CourseCard, FigureView } from '@/components/course-panel';
import { ManimCard } from '@/components/manim-card';
import { WidgetCard } from '@/components/widget-card';
import { ExploreCard } from '@/components/explorable/ExploreCard';
import { NotesCard } from '@/components/notes/NotesCard';
import { slashForTerm } from '@/components/extensions';

/** true when the learner wants highlights (Settings → Conversation) */
export const HighlightContext = createContext(true);

// a highlighted term → the "/" list in the composer, for that term
const openMenu = (el: HTMLElement, _x?: number, _y?: number) => slashForTerm(el.dataset.learnTerm || el.textContent || '');

export const RichText: FC<{ text: string }> = ({ text }) => {
  const marks = useContext(HighlightContext);
  const custom = useAuiState((s) => (s.message.metadata as { custom?: { v?: string; note?: boolean; artifact?: { tabId: string; tool: string; conceptId: string; term: string }; probe?: any; course?: any } } | undefined)?.custom);
  // [fig p.9] lines become the document's figure, cropped and labelled
  // [manim:id] lines become the rendered animation video
  const parts = useMemo(() => String(text || '').split(/\[(?:fig\s+(?:d(\d+)\s*)?p\.?\s*(\d+)|((?:manim|widget|explore|notes):[a-z0-9]{4,30}))\]/i), [text]);
  const html = useMemo(() => parts.length > 1 ? '' : richHTML(text, { marks }), [text, marks, parts.length]);
  const svg = useMemo(() => cleanSvg(custom?.v), [custom?.v]);
  if (custom?.artifact) return <ArtifactCard a={custom.artifact} />;
  if (custom?.probe) return <ProbeCard p={custom.probe} />;
  if (custom?.course) return <CourseCard c={custom.course} />;
  if (custom?.note) return <p className="text-muted-foreground text-xs font-mono uppercase">{text}</p>;
  const click = (e: MouseEvent<HTMLDivElement>) => {
    const c = (e.target as HTMLElement).closest('.cs-cite') as HTMLElement | null;
    if (c) { window.dispatchEvent(new CustomEvent('cs-open-page', { detail: { d: Number(c.dataset.d) || 1, n: Number(c.dataset.p) || 1 } })); return; }
    const m = (e.target as HTMLElement).closest('mark.hl') as HTMLElement | null; if (m) openMenu(m, e.clientX, e.clientY); };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const m = (e.target as HTMLElement).closest('mark.hl') as HTMLElement | null;
    if (m && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const r = m.getBoundingClientRect(); openMenu(m, r.left, r.bottom + 4); }
  };
  return (
    <>
      {parts.length > 1 ? parts.map((p, i) => i % 4 === 0
        ? (p?.trim() ? <div key={i} onClick={click} onKeyDown={key} className="leading-relaxed whitespace-pre-wrap [&_b]:font-semibold [&_.katex-display]:my-2 [&_.katex-display]:overflow-x-auto" dangerouslySetInnerHTML={{ __html: richHTML(p.replace(/^\n+|\n+$/g, ''), { marks }) }} /> : null)
        : i % 4 === 3 ? (p ? (p.startsWith('widget:') ? <WidgetCard key={i} id={p.slice(7)} /> : p.startsWith('explore:') ? <ExploreCard key={i} id={p.slice(8)} /> : p.startsWith('notes:') ? <NotesCard key={i} id={p.slice(6)} /> : <ManimCard key={i} id={p.replace(/^manim:/, '')} />)
          : parts[i - 1] ? <FigureView key={i} d={Number(parts[i - 2]) || 1} n={Number(parts[i - 1])} /> : null) : null)
        : <div onClick={click} onKeyDown={key} className="leading-relaxed whitespace-pre-wrap [&_b]:font-semibold [&_.katex-display]:my-2 [&_.katex-display]:overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />}
      {svg && <div className="mt-3 rounded-lg border bg-white p-2 text-black [&_svg]:h-auto [&_svg]:max-h-80 [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />}
    </>
  );
};

/** Same look as a chat answer, outside a chat message (saved answers). */
export const RichStatic: FC<{ text: string; marks?: boolean }> = ({ text, marks = true }) => {
  const html = useMemo(() => richHTML(text, { marks }), [text, marks]);
  return <div className="leading-relaxed whitespace-pre-wrap [&_b]:font-semibold [&_.katex-display]:my-2 [&_.katex-display]:overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />;
};
