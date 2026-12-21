'use client';
// Course pack: the documents the learner uploaded, turned into outline, definitions, key ideas and MCQs,
// with a page viewer (citations [p.14] in the chat open it). CourseCard is the progress/result card in the chat.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, X, Layers3, MessageCircle, FileText, Check, Plus, Trash2 } from 'lucide-react';
import { RichStatic } from '@/components/rich-text';
import { pageDataUrl } from '@/lib/course';
import { ScanSearch, RotateCcw, Tags } from 'lucide-react';

/** app provides: pack, page {d,n}|null, openPack(), openPage(d,n), closePage(), stop(), makeCards(opts), addCard(card), teach(text), addDocs(), remove() */
export const CourseContext = createContext(null);

const chip = 'inline-flex items-center border-[1.5px] border-black bg-[var(--cs-second)] px-1.5 font-mono text-[10px] font-black leading-4 shadow-[1px_1px_0_#000] hover:bg-[var(--cs-accent)]';
const btn = 'inline-flex items-center gap-1.5 border-2 border-black bg-white px-2.5 py-1 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] hover:bg-[var(--cs-accent)] active:translate-x-px active:translate-y-px active:shadow-none disabled:opacity-40';
const range = (p) => (!p?.length ? '' : p.length > 1 && p[1] !== p[0] ? `p.${p[0]}–${p[1]}` : `p.${p[0]}`);

const counts = (k) => ({
  pages: k.docs.reduce((a, d) => a + (d.numPages || 0), 0),
  chapters: k.outline.length, concepts: k.outline.reduce((a, c) => a + c.concepts.length, 0),
  defs: k.definitions.length, ideas: k.keyIdeas.length, mcqs: k.mcqs.length, keyed: k.mcqs.filter((m) => m.answer != null).length
});

function PageChip({ d, n, multi }) {
  const api = useContext(CourseContext);
  if (!n) return null;
  return <button type="button" className={chip} onClick={() => api?.openPage(d || 1, n)} title={`Open page ${n}`}>{multi ? `d${d} ` : ''}p.{n}</button>;
}

/* ---------- card in the chat ---------- */
export function CourseCard({ c }) {
  const api = useContext(CourseContext);
  const k = api?.pack && api.pack.id === c.id ? api.pack : c.snap;
  if (!k) return <p className="font-mono text-xs uppercase text-muted-foreground">Course removed</p>;
  const p = k.progress;
  if (k.status === 'reading') {
    const pct = p?.total ? Math.round((p.n / p.total) * 100) : 0;
    return (
      <div className="my-1 max-w-xl border-2 border-black bg-white shadow-[3px_3px_0_0_#000]" aria-busy="true">
        <div className="flex items-center gap-3 px-3 py-2.5">
          <span className="cs-build-square" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="cs-shimmer truncate font-mono text-[11px] font-black uppercase">{p ? `${p.stage} ${p.n}/${p.total}` : 'Opening…'}</div>
            <div className="truncate text-xs text-neutral-500">{p?.name}{p?.docs > 1 ? ` · document ${p.doc}/${p.docs}` : ''}</div>
          </div>
          <button type="button" className={btn} onClick={() => api?.stop()}>Stop</button>
        </div>
        <div className="h-1.5 border-t-2 border-black bg-neutral-100"><div className="h-full bg-[var(--cs-accent)] transition-[width]" style={{ width: pct + '%' }} /></div>
      </div>);
  }
  if (k.status === 'failed') return (
    <div className="my-1 max-w-xl border-2 border-black bg-red-100 px-3 py-2.5 shadow-[3px_3px_0_0_#000]">
      <div className="font-mono text-[11px] font-black uppercase">Could not read the documents</div>
      <div className="text-sm">{k.error || 'Unknown error'}</div>
    </div>);
  const n = counts(k);
  return (
    <div className="my-1 max-w-xl border-2 border-black bg-white shadow-[3px_3px_0_0_#000]">
      <div className="flex items-center gap-2 border-b-2 border-black bg-[var(--cs-accent)] px-3 py-1.5">
        <BookOpen size={14} /><span className="font-mono text-[10px] font-black uppercase tracking-wider">Course pack</span>
        <span className="truncate font-mono text-[10px] font-bold uppercase text-black/60">· {k.kind}</span>
      </div>
      <div className="px-3 py-2.5">
        <div className="font-bold">{k.title}</div>
        <div className="mt-0.5 text-xs text-neutral-600">{k.docs.length > 1 ? `${k.docs.length} documents · ` : ''}{n.pages} pages · {n.chapters} chapters · {n.concepts} concepts · {n.defs} definitions · {n.mcqs} MCQs{n.mcqs ? ` (${n.keyed} with answers)` : ''}</div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={() => api?.openPack()}><BookOpen size={13} />Open course pack</button>
          {(n.defs > 0 || n.keyed > 0) && <button type="button" className={btn} onClick={() => api?.makeCards()}><Layers3 size={13} />Make {n.defs + n.keyed} cards</button>}
          {k.outline[0] && <button type="button" className={btn} onClick={() => api?.teach(`Teach me "${k.outline[0].chapter}" from the course, step by step.`)}><MessageCircle size={13} />Start chapter 1</button>}
        </div>
      </div>
    </div>);
}

/* ---------- figure: the document's own picture, cropped, with arrows to its parts ---------- */
function layout(labels, side, h, fs) {
  const L = labels.filter((l) => (side === 'L' ? l.x < 0.5 : l.x >= 0.5)).map((l) => ({ ...l, ty: l.y * h })).sort((a, b) => a.ty - b.ty);
  const gap = fs * 1.9;
  for (let i = 1; i < L.length; i++) if (L[i].ty < L[i - 1].ty + gap) L[i].ty = L[i - 1].ty + gap;
  const over = L.length ? L[L.length - 1].ty - (h - fs) : 0;
  if (over > 0) for (let i = L.length - 1; i >= 0; i--) { L[i].ty -= over; if (i && L[i - 1].ty > L[i].ty - gap) L[i - 1].ty = L[i].ty - gap; }
  return L.map((l) => ({ ...l, ty: Math.max(fs, l.ty) }));
}

export function FigureView({ d = 1, n, compact = false }) {
  const api = useContext(CourseContext);
  const [f, setF] = useState(null); const [err, setErr] = useState(''); const [show, setShow] = useState(true); const [hot, setHot] = useState(-1); const [busy, setBusy] = useState(false);
  const load = (redo) => { setBusy(true); setErr(''); api?.figure(d, n, { redo }).then((x) => { setF(x); setBusy(false); }).catch((e) => { setErr(e?.message || 'failed'); setBusy(false); }); };
  useEffect(() => { if (api?.pack) load(false); }, [d, n, !!api?.pack]);
  if (!api?.pack) return <span className="font-mono text-xs">[figure p.{n}]</span>;
  if (!f) return (
    <div className="my-2 flex max-w-xl items-center gap-3 border-2 border-dashed border-black bg-white px-3 py-2.5" aria-busy={busy}>
      {busy ? <><span className="cs-build-square" aria-hidden="true" /><span className="cs-shimmer font-mono text-[11px] font-black uppercase">Cutting out the figure on p.{n}…</span></>
        : <><span className="text-sm">Figure p.{n}: {err || 'not loaded'}</span><button type="button" className={btn} onClick={() => load(true)}>Retry</button></>}
    </div>);
  const { w, h } = f; const fs = Math.max(16, Math.round(Math.max(w, h) * 0.045)); const M = Math.round(Math.max(w * 0.6, fs * 11));
  const all = show ? [...layout(f.labels, 'L', h, fs).map((l) => ({ ...l, s: 'L' })), ...layout(f.labels, 'R', h, fs).map((l) => ({ ...l, s: 'R' }))] : [];
  const has = { L: all.some((l) => l.s === 'L'), R: all.some((l) => l.s === 'R') };
  const col = (side) => Math.max(M * 0.5, Math.max(0, ...all.filter((l) => l.s === side).map((l) => l.text.length)) * fs * 0.56 + fs * 1.6);
  const left = has.L ? col('L') : 0, right = has.R ? col('R') : 0; const W = left + w + right;
  return (
    <figure className={`my-2 border-2 border-black bg-white shadow-[3px_3px_0_0_#000] ${compact ? '' : 'max-w-2xl'}`}>
      <div className="flex items-center gap-2 border-b-2 border-black bg-[var(--cs-second)] px-2.5 py-1">
        <Tags size={13} /><span className="min-w-0 flex-1 truncate font-mono text-[10px] font-black uppercase">{f.title || 'Figure'}</span>
        <PageChip d={d} n={n} multi={api.pack.docs.length > 1} />
        <button type="button" className="font-mono text-[10px] font-black uppercase underline" onClick={() => setShow((v) => !v)}>{show ? 'Hide labels' : 'Labels'}</button>
        <button type="button" aria-label="Label again" title="Label again" onClick={() => load(true)} className="grid size-6 place-items-center border-[1.5px] border-black bg-white hover:bg-[var(--cs-accent)]"><RotateCcw size={12} /></button>
      </div>
      <svg viewBox={`0 0 ${W} ${h}`} className="block h-auto w-full" role="img" aria-label={`${f.title}: ${f.labels.map((l) => l.text).join(', ')}`}>
        <image href={f.img} x={left} y={0} width={w} height={h} />
        {all.map((l, i) => {
          const px = left + l.x * w, py = l.y * h; const tx = l.s === 'L' ? left - fs * 0.6 : left + w + fs * 0.6; const on = hot === i;
          return (
            <g key={i} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(-1)} style={{ cursor: 'default' }}>
              <polyline points={`${tx + (l.s === 'L' ? fs * 0.3 : -fs * 0.3)},${l.ty} ${l.s === 'L' ? left : left + w},${l.ty} ${px},${py}`} fill="none" stroke="#fff" strokeWidth={fs * 0.32} strokeLinejoin="round" />
              <polyline points={`${tx + (l.s === 'L' ? fs * 0.3 : -fs * 0.3)},${l.ty} ${l.s === 'L' ? left : left + w},${l.ty} ${px},${py}`} fill="none" stroke={on ? '#e11d48' : '#000'} strokeWidth={fs * 0.12} strokeLinejoin="round" />
              <circle cx={px} cy={py} r={fs * 0.32} fill={on ? '#e11d48' : 'var(--cs-accent, #facc15)'} stroke="#000" strokeWidth={fs * 0.1} />
              <text x={tx} y={l.ty} dy="0.35em" textAnchor={l.s === 'L' ? 'end' : 'start'} fontSize={fs} fontWeight={on ? 800 : 600} fill={on ? '#e11d48' : '#000'} fontFamily="var(--cs-font, system-ui)">{l.text}</text>
            </g>);
        })}
      </svg>
    </figure>);
}

/* ---------- page viewer ---------- */
function PageView({ k, page, onClose }) {
  const api = useContext(CourseContext);
  const doc = k.docs[page.d - 1]; const [url, setUrl] = useState(null); const [err, setErr] = useState(false); const [fig, setFig] = useState(false);
  useEffect(() => { setFig(false); }, [page.d, page.n]);
  useEffect(() => {
    let live = true; setUrl(null); setErr(false);
    if (doc?.id) pageDataUrl(doc.id, page.n).then((u) => { if (live) { setUrl(u); setErr(!u); } }).catch(() => live && setErr(true));
    return () => { live = false; };
  }, [doc?.id, page.n]);
  if (!doc) return null;
  const go = (n) => api.openPage(page.d, Math.max(1, Math.min(doc.numPages, n)));
  return (
    <div className="flex h-full min-h-0 flex-col border-l-2 border-black bg-neutral-100">
      <div className="flex items-center gap-1.5 border-b-2 border-black bg-white px-2 py-1.5">
        <FileText size={14} /><span className="min-w-0 flex-1 truncate font-mono text-[11px] font-black uppercase">{doc.name} · p.{page.n}/{doc.numPages}</span>
        <button type="button" aria-pressed={fig} title="Cut out the figure and label its parts" onClick={() => setFig((v) => !v)} className={`${btn} aria-pressed:bg-black aria-pressed:text-[var(--cs-accent)]`}><ScanSearch size={13} />Figure</button>
        <button type="button" aria-label="Previous page" className="grid size-7 place-items-center border-2 border-black bg-white hover:bg-[var(--cs-accent)] disabled:opacity-40" disabled={page.n <= 1} onClick={() => go(page.n - 1)}><ChevronLeft size={14} /></button>
        <button type="button" aria-label="Next page" className="grid size-7 place-items-center border-2 border-black bg-white hover:bg-[var(--cs-accent)] disabled:opacity-40" disabled={page.n >= doc.numPages} onClick={() => go(page.n + 1)}><ChevronRight size={14} /></button>
        <button type="button" aria-label="Close page" className="grid size-7 place-items-center border-2 border-black bg-white hover:bg-[var(--cs-accent)]" onClick={onClose}><X size={14} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        {fig ? <FigureView d={page.d} n={page.n} compact /> : url ? <img src={url} alt={`Page ${page.n} of ${doc.name}`} className="mx-auto w-full max-w-3xl border-2 border-black bg-white shadow-[3px_3px_0_0_#000]" />
          : err ? <p className="p-4 text-sm">This page could not be shown (the file is no longer in this browser).</p>
          : <div className="flex items-center gap-2 p-4"><span className="cs-build-square" /><span className="cs-shimmer font-mono text-[11px] font-black uppercase">Rendering page…</span></div>}
      </div>
    </div>);
}

/* ---------- the canvas tab ---------- */
const TABS = [['outline', 'Outline'], ['defs', 'Definitions'], ['ideas', 'Key ideas'], ['mcqs', 'MCQs']];

export function CoursePanel() {
  const api = useContext(CourseContext); const k = api?.pack;
  const [tab, setTab] = useState('outline'); const [q, setQ] = useState(''); const [onlyKeyed, setOnlyKeyed] = useState(false); const [reveal, setReveal] = useState({});
  const n = useMemo(() => (k ? counts(k) : null), [k]);
  if (!k) return (
    <div className="grid h-full place-items-center p-6 text-center">
      <div className="max-w-sm">
        <BookOpen className="mx-auto" size={28} />
        <p className="mt-2 font-bold">No course in this chat yet</p>
        <p className="mt-1 text-sm text-neutral-600">Add your PDFs or page photos: the tutor reads them, builds the outline, finds definitions and MCQs, and teaches from them with page citations.</p>
        <button type="button" className={`${btn} mt-3`} onClick={() => api?.addDocs()}><Plus size={13} />Add documents</button>
      </div>
    </div>);
  const multi = k.docs.length > 1; const f = q.trim().toLowerCase(); const has = (s) => !f || String(s).toLowerCase().includes(f);
  const list = (
    <div className="min-h-0 flex-1 overflow-auto p-3">
      {tab === 'outline' && (k.outline.length ? k.outline.filter((c) => has(c.chapter) || c.concepts.some((x) => has(x.title))).map((c, i) => (
        <section key={c.id} className="mb-3 border-2 border-black bg-white shadow-[2px_2px_0_0_#000]">
          <div className="flex items-center gap-2 border-b-2 border-black bg-neutral-50 px-2.5 py-1.5">
            <span className="font-mono text-[10px] font-black">{String(i + 1).padStart(2, '0')}</span>
            <span className="min-w-0 flex-1 truncate font-bold">{c.chapter}</span>
            {c.pages?.[0] && <PageChip d={c.d} n={c.pages[0]} multi={multi} />}<span className="font-mono text-[10px] text-neutral-500">{range(c.pages)}</span>
            <button type="button" className={btn} onClick={() => api.teach(`Teach me "${c.chapter}" from the course, step by step.`)}>Teach</button>
          </div>
          <ul className="flex flex-wrap gap-1.5 p-2.5">
            {c.concepts.filter((x) => has(x.title) || has(c.chapter)).map((x) => (
              <li key={x.id} className="flex items-center gap-1 border-[1.5px] border-black bg-white px-1.5 py-0.5 text-sm">
                <button type="button" className="hover:underline" title="Ask the tutor about it" onClick={() => api.teach(`Explain "${x.title}" from the course.`)}>{x.title}</button>
                {x.pages?.[0] && <PageChip d={x.d} n={x.pages[0]} multi={multi} />}
              </li>))}
          </ul>
        </section>)) : <p className="text-sm text-neutral-600">No chapters found.</p>)}
      {tab === 'defs' && (k.definitions.filter((x) => has(x.term) || has(x.def)).map((x) => (
        <div key={x.id} className="mb-2 border-2 border-black bg-white p-2.5 shadow-[2px_2px_0_0_#000]">
          <div className="flex items-center gap-2"><b className="min-w-0 flex-1">{x.term}</b><PageChip d={x.d} n={x.page} multi={multi} />
            <button type="button" className={btn} title="Add as a card draft" onClick={() => api.addCard({ type: 'definition', front: x.term, back: x.def, d: x.d, page: x.page })}><Layers3 size={12} />Card</button></div>
          <div className="mt-1 text-sm"><RichStatic text={x.def} marks={false} /></div>
        </div>)))}
      {tab === 'ideas' && (k.keyIdeas.filter((x) => has(x.text)).map((x) => (
        <div key={x.id} className="mb-2 flex items-start gap-2 border-2 border-black bg-white p-2.5 shadow-[2px_2px_0_0_#000]">
          <div className="min-w-0 flex-1 text-sm"><RichStatic text={x.text} marks={false} /></div><PageChip d={x.d} n={x.page} multi={multi} />
        </div>)))}
      {tab === 'mcqs' && (
        <>
          <label className="mb-2 flex items-center gap-2 font-mono text-[11px] font-black uppercase"><input type="checkbox" checked={onlyKeyed} onChange={(e) => setOnlyKeyed(e.target.checked)} />Only with answers ({n.keyed}/{n.mcqs})</label>
          {k.mcqs.filter((m) => (!onlyKeyed || m.answer != null) && (has(m.q) || m.options.some(has))).map((m, i) => (
            <div key={m.id} className="mb-2 border-2 border-black bg-white p-2.5 shadow-[2px_2px_0_0_#000]">
              <div className="flex items-start gap-2">
                <span className="font-mono text-[10px] font-black">{m.num ? `Q${m.num}` : `#${i + 1}`}</span>
                <div className="min-w-0 flex-1 text-sm font-semibold"><RichStatic text={m.q} marks={false} /></div>
                <PageChip d={m.d} n={m.page} multi={multi} />
              </div>
              <ol className="mt-1.5 space-y-1">
                {m.options.map((o, j) => {
                  const ok = reveal[m.id] && m.answer === j;
                  return <li key={j} className={`flex items-start gap-2 border-[1.5px] border-black px-2 py-0.5 text-sm ${ok ? 'bg-emerald-200' : 'bg-white'}`}><span className="font-mono text-[11px] font-black">{'ABCDEF'[j]}</span><span className="min-w-0 flex-1"><RichStatic text={o} marks={false} /></span>{ok && <Check size={14} />}</li>;
                })}
              </ol>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {m.answer != null ? <button type="button" className={btn} onClick={() => setReveal((r) => ({ ...r, [m.id]: !r[m.id] }))}>{reveal[m.id] ? 'Hide answer' : 'Show answer'}</button>
                  : <span className="font-mono text-[10px] font-black uppercase text-neutral-500">No answer in the document</span>}
                {m.fromKey && <span className="font-mono text-[10px] font-black uppercase text-neutral-500">from the answer key</span>}
                {m.answer != null && <button type="button" className={btn} onClick={() => api.addCard({ type: 'qcm', front: m.q, options: m.options, answer: m.answer, d: m.d, page: m.page })}><Layers3 size={12} />Card</button>}
                <button type="button" className={btn} onClick={() => api.teach(`Help me with this question from the course${m.page ? ` [p.${m.page}]` : ''}: ${m.q}\n${m.options.map((o, j) => `${'ABCDEF'[j]}) ${o}`).join('\n')}\nGuide me, don't give the answer right away.`)}><MessageCircle size={12} />Work on it</button>
              </div>
            </div>))}
        </>)}
    </div>);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b-2 border-black bg-white px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <BookOpen size={16} /><b className="min-w-0 flex-1 truncate">{k.title}</b>
          <span className="border-[1.5px] border-black bg-[var(--cs-second)] px-1.5 font-mono text-[10px] font-black uppercase">{k.kind}</span>
          {k.status === 'reading' && <span className="cs-shimmer font-mono text-[10px] font-black uppercase">{k.progress ? `${k.progress.stage} ${k.progress.n}/${k.progress.total}` : 'Reading…'}</span>}
          <button type="button" className={btn} onClick={() => api.makeCards()} disabled={!(n.defs + n.keyed)}><Layers3 size={13} />Make {n.defs + n.keyed} cards</button>
          <button type="button" className={btn} onClick={() => api.addDocs()} disabled={k.status === 'reading'}><Plus size={13} />Add</button>
          <button type="button" aria-label="Remove the course from this chat" title="Remove the course from this chat" className={btn} onClick={() => api.remove()}><Trash2 size={13} /></button>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-neutral-600">
          {k.docs.map((d, i) => <button key={i} type="button" className="hover:underline" onClick={() => d.id && api.openPage(i + 1, 1)}>{multi ? `d${i + 1} · ` : ''}{d.name} ({d.numPages} p{d.scanned ? `, ${d.scanned} scanned` : ''})</button>)}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {TABS.map(([id, label]) => {
            const c = id === 'outline' ? n.chapters : id === 'defs' ? n.defs : id === 'ideas' ? n.ideas : n.mcqs;
            return <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className="border-2 border-black px-2 py-0.5 font-mono text-[11px] font-black uppercase aria-pressed:bg-black aria-pressed:text-[var(--cs-accent)] hover:bg-[var(--cs-accent)] aria-pressed:hover:bg-black">{label} <span className="opacity-60">{c}</span></button>;
          })}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter…" aria-label="Filter the course pack" className="ml-auto w-36 border-2 border-black px-2 py-0.5 text-sm outline-none focus:bg-yellow-50" />
        </div>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className={`flex min-h-0 flex-col ${api.page ? 'hidden w-1/2 md:flex' : 'w-full'}`}>{list}</div>
        {api.page && <div className="min-h-0 w-full md:w-1/2"><PageView k={k} page={api.page} onClose={api.closePage} /></div>}
      </div>
    </div>);
}
