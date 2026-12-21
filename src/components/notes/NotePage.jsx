'use client';
// Handwritten notes (Notability look): paper, handwriting fonts, pen colors, hand-drawn highlights/circles/boxes
// (rough-notation + roughjs), a "being written" reveal, and a pen layer (perfect-freehand) the student draws on.
import React, { useEffect, useMemo, useRef, useState, useLayoutEffect } from 'react';
import { annotate, annotationGroup } from 'rough-notation';
import rough from 'roughjs';
import { getStroke } from 'perfect-freehand';
import katex from 'katex';
import { Diagram, Hub, Strip, Sticker } from './Illustrated';
import { INK, Ink, TOKENS } from './ink';
export { INK, Ink };

const HL = { yellow: '#FFE66D', green: '#B9F6CA', pink: '#FFC1DA', blue: '#BFE3FF', orange: '#FFD0A6' };
const PAPERS = {
  lined: { backgroundColor: '#FFFEF8', backgroundImage: 'linear-gradient(to right, transparent 63px, #F4A4A4 63px, #F4A4A4 65px, transparent 65px), repeating-linear-gradient(to bottom, transparent 0 31px, #C9DDF2 31px 32px)' },
  grid: { backgroundColor: '#FFFFFF', backgroundImage: 'linear-gradient(#E3ECF7 1px, transparent 1px), linear-gradient(90deg, #E3ECF7 1px, transparent 1px)', backgroundSize: '24px 24px' },
  dots: { backgroundColor: '#FFFDF7', backgroundImage: 'radial-gradient(#C8CCD6 1.2px, transparent 1.3px)', backgroundSize: '24px 24px' },
  plain: { backgroundColor: '#FFFEFA' },
  dark: { backgroundColor: '#1F2430', backgroundImage: 'radial-gradient(#3A4150 1.2px, transparent 1.3px)', backgroundSize: '24px 24px' }
};
const HAND = "'Caveat', 'Segoe Print', cursive"; const PRINT = "'Patrick Hand', 'Caveat', cursive";
const BOX = {
  definition: { label: 'Definition', color: INK.blue, tint: '#EEF4FF' }, mnemonic: { label: 'Mnemonic', color: INK.purple, tint: '#F5EEFF' },
  warning: { label: '⚠ Red flag', color: INK.red, tint: '#FFF0F0' }, tip: { label: 'Tip', color: INK.green, tint: '#EDFBF2' },
  highyield: { label: '★ High yield', color: INK.orange, tint: '#FFF6EA' }, trap: { label: 'Exam trap', color: INK.pink, tint: '#FFF0F6' },
  example: { label: 'Example', color: INK.grey, tint: '#F6F7F9' }, formula: { label: 'Formula', color: INK.ink, tint: '#F7F7F2' }
};

/* small hand-drawn arrow (roughjs) */
function RoughArrow({ dir = 'down', color = INK.ink, len = 40 }) {
  const ref = useRef(null);
  useEffect(() => {
    const svg = ref.current; if (!svg) return; svg.innerHTML = ''; const rc = rough.svg(svg); const o = { stroke: color, strokeWidth: 2, roughness: 1.4, bowing: 2, seed: 3 };
    if (dir === 'down') { svg.appendChild(rc.line(20, 2, 20, len - 4, o)); svg.appendChild(rc.line(20, len - 4, 12, len - 14, o)); svg.appendChild(rc.line(20, len - 4, 28, len - 14, o)); }
    else { svg.appendChild(rc.line(2, 20, len - 4, 20, o)); svg.appendChild(rc.line(len - 4, 20, len - 14, 12, o)); svg.appendChild(rc.line(len - 4, 20, len - 14, 28, o)); }
  }, [dir, color, len]);
  return <svg ref={ref} width={dir === 'down' ? 40 : len} height={dir === 'down' ? len : 40} className="shrink-0" aria-hidden="true" />;
}
/* rough frame drawn over a measured element (tables) */
function RoughGrid({ children, color = INK.ink }) {
  const wrap = useRef(null); const svg = useRef(null);
  useLayoutEffect(() => {
    const draw = () => {
      const w = wrap.current, s = svg.current; if (!w || !s) return; const r = w.getBoundingClientRect(); s.setAttribute('width', r.width); s.setAttribute('height', r.height); s.innerHTML = ''; const rc = rough.svg(s); const o = { stroke: color, strokeWidth: 1.6, roughness: 1.2, seed: 5 };
      s.appendChild(rc.rectangle(2, 2, r.width - 4, r.height - 4, o));
      const rows = [...w.querySelectorAll('tr')]; rows.slice(1).forEach((tr) => { const y = tr.getBoundingClientRect().top - r.top; s.appendChild(rc.line(4, y, r.width - 4, y, { ...o, strokeWidth: rows.indexOf(tr) === 1 ? 2.2 : 1.1 })); });
      const cells = rows[0] ? [...rows[0].children] : []; cells.slice(1).forEach((td) => { const x = td.getBoundingClientRect().left - r.left; s.appendChild(rc.line(x, 4, x, r.height - 4, { ...o, strokeWidth: 1.1 })); });
    };
    draw(); const ro = new ResizeObserver(draw); ro.observe(wrap.current); const t = wrap.current.querySelector('table'); if (t) ro.observe(t); document.fonts?.ready.then(draw); const t2 = setTimeout(draw, 900); return () => { ro.disconnect(); clearTimeout(t2); };
  }, [color]);
  return <div ref={wrap} style={{ position: 'relative' }}>{children}<svg ref={svg} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible' }} aria-hidden="true" /></div>;
}
function Squiggle({ color = INK.grey }) {
  const ref = useRef(null);
  useLayoutEffect(() => { const s = ref.current; if (!s) return; const w = s.parentElement.clientWidth; s.setAttribute('width', w); s.innerHTML = ''; const rc = rough.svg(s); let d = 'M 4 10'; for (let x = 4; x < w - 10; x += 16) d += ` q 8 -8 16 0`; s.appendChild(rc.path(d, { stroke: color, strokeWidth: 1.6, roughness: 0.6, seed: 2 })); }, [color]);
  return <svg ref={ref} height="20" className="my-2 block" aria-hidden="true" />;
}

function Block({ b, dark }) {
  const ink = dark ? '#F3F4F6' : INK.ink;
  switch (b.type) {
    case 'heading': return b.level === 2
      ? <h3 style={{ fontFamily: PRINT, fontSize: 26, lineHeight: '32px', color: INK[b.color] || INK.blue, margin: '8px 0 0' }}><span data-note="underline" data-color={INK[b.color] || INK.blue}><Ink text={b.text} dark={dark} /></span></h3>
      : <h2 style={{ fontFamily: PRINT, fontSize: 34, lineHeight: '48px', color: INK[b.color] || INK.red, margin: '16px 0 0' }}><Ink text={b.text} dark={dark} /></h2>;
    case 'text': return <p style={{ margin: 0, color: ink }}><Ink text={b.text} dark={dark} /></p>;
    case 'bullets': return (
      <ul style={{ margin: 0, paddingLeft: 4, listStyle: 'none', color: ink }}>
        {(b.items || []).map((it, i) => { const t = typeof it === 'string' ? it : it.text; const sub = typeof it === 'object' ? it.sub : null; return (
          <li key={i} style={{ display: 'flex', gap: 10 }}><span style={{ color: INK[b.color] || INK.blue, fontWeight: 700 }}>{b.marker || (b.numbered ? `${i + 1}.` : '•')}</span>
            <span><Ink text={t} dark={dark} />{sub && <ul style={{ listStyle: 'none', paddingLeft: 18, margin: 0 }}>{sub.map((s, k) => <li key={k} style={{ display: 'flex', gap: 8 }}><span style={{ color: INK.grey }}>–</span><span><Ink text={s} dark={dark} /></span></li>)}</ul>}</span></li>); })}
      </ul>);
    case 'box': { const st = BOX[b.style] || BOX.definition; return (
      <div className="relative" style={{ margin: '18px 4px 10px', padding: '14px 18px 10px', background: dark ? 'rgba(255,255,255,.06)' : st.tint, color: ink, transform: `rotate(${b.tilt ?? ((b.style || '').length % 3 - 1) * 0.35}deg)` }} data-note="box" data-color={st.color} data-block>
        <span style={{ position: 'absolute', zIndex: 3, top: -14, left: 12, background: st.color, color: '#fff', fontFamily: PRINT, fontSize: 17, lineHeight: '24px', padding: '0 10px', transform: 'rotate(-2deg)', boxShadow: '2px 2px 0 rgba(0,0,0,.15)' }}>{b.label || st.label}</span>
        {b.title && <div style={{ fontFamily: PRINT, fontSize: 24, color: st.color }}><Ink text={b.title} dark={dark} /></div>}
        {b.text && <div><Ink text={b.text} dark={dark} /></div>}
        {b.items && <Block b={{ type: 'bullets', items: b.items, color: Object.keys(INK).find((k) => INK[k] === st.color) }} dark={dark} />}
      </div>); }
    case 'mnemonic': return (
      <div style={{ margin: '18px 4px 10px', padding: '12px 18px', background: dark ? 'rgba(255,255,255,.06)' : '#F5EEFF', color: ink }} data-note="box" data-color={INK.purple} data-block>
        <div style={{ fontFamily: PRINT, fontSize: 18, color: INK.purple }}>{b.title || 'Mnemonic'} · <span style={{ letterSpacing: 4, fontSize: 26 }}>{b.word}</span></div>
        {(b.items || []).map((t, i) => <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}><span style={{ fontFamily: PRINT, fontSize: 32, lineHeight: '34px', width: 30, color: [INK.red, INK.blue, INK.green, INK.orange, INK.purple, INK.pink][i % 6] }}>{(b.word || '')[i] || '•'}</span><span><Ink text={t} dark={dark} /></span></div>)}
      </div>);
    case 'table': return (
      <div style={{ margin: '12px 4px' }} data-block><RoughGrid color={dark ? '#E5E7EB' : INK.ink}>
        <table style={{ width: '100%', borderCollapse: 'collapse', color: ink }}>
          <thead><tr>{(b.headers || []).map((h, i) => <th key={i} style={{ fontFamily: PRINT, fontSize: 21, color: INK.blue, textAlign: 'left', padding: '6px 12px', fontWeight: 400 }}><Ink text={h} dark={dark} /></th>)}</tr></thead>
          <tbody>{(b.rows || []).map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k} style={{ padding: '4px 12px', verticalAlign: 'top' }}><Ink text={c} dark={dark} /></td>)}</tr>)}</tbody>
        </table></RoughGrid></div>);
    case 'flow': { const right = b.direction === 'right'; return (
      <div style={{ display: 'flex', flexDirection: right ? 'row' : 'column', alignItems: 'center', flexWrap: right ? 'wrap' : 'nowrap', gap: 2, margin: '12px 0' }} data-block>
        {(b.steps || b.nodes || []).map((n, i, a) => { const t = typeof n === 'string' ? n : n.text; const c = INK[n.color] || [INK.blue, INK.purple, INK.green, INK.orange, INK.red][i % 5]; return (
          <React.Fragment key={i}>
            <span data-note="box" data-color={c} style={{ padding: '2px 14px', color: ink, background: dark ? 'transparent' : '#fff', textAlign: 'center', maxWidth: 360 }}><Ink text={t} dark={dark} /></span>
            {i < a.length - 1 && <span style={{ display: 'flex', alignItems: 'center', gap: 4, flexDirection: right ? 'row' : 'row' }}><RoughArrow dir={right ? 'right' : 'down'} color={dark ? '#E5E7EB' : INK.ink} len={right ? 46 : 38} />{b.labels?.[i] && <span style={{ fontSize: 18, color: INK.grey }}>{b.labels[i]}</span>}</span>}
          </React.Fragment>); })}
      </div>); }
    case 'compare': return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 12, margin: '14px 4px', color: ink }} data-block>
        {[b.left, null, b.right].map((side, i) => side === null ? <div key={i} style={{ fontFamily: PRINT, fontSize: 28, color: INK.red, alignSelf: 'center' }}>vs</div> : (
          <div key={i} data-note="bracket" data-color={i ? INK.green : INK.blue} style={{ padding: '4px 10px' }}>
            <div style={{ fontFamily: PRINT, fontSize: 24, color: i ? INK.green : INK.blue }}><Ink text={side?.title} dark={dark} /></div>
            <Block b={{ type: 'bullets', items: side?.items || [], color: i ? 'green' : 'blue' }} dark={dark} />
          </div>))}
      </div>);
    case 'sticky': return (
      <div data-block style={{ width: 'min(260px, 70%)', margin: '6px -14px 10px auto', padding: '10px 14px', background: '#FFF59D', color: '#3B3B3B', transform: `rotate(${b.tilt ?? 2.5}deg)`, boxShadow: '3px 4px 0 rgba(0,0,0,.12)', fontSize: 21, lineHeight: '26px' }}>
        <Ink text={b.text} />
      </div>);
    case 'formula': { let h = ''; try { h = katex.renderToString(b.tex || '', { displayMode: true, throwOnError: false }); } catch (e) {} return <div data-note="box" data-color={INK.ink} data-block style={{ margin: '10px auto', padding: '2px 16px', width: 'fit-content', color: ink }} dangerouslySetInnerHTML={{ __html: h }} />; }
    case 'divider': return <Squiggle color={dark ? '#9CA3AF' : INK.grey} />;
    case 'figure': return b.render ? b.render(b) : null;
    case 'diagram': return <Diagram b={b} dark={dark} />;
    case 'hub': return <Hub b={b} dark={dark} />;
    case 'strip': return <Strip b={b} dark={dark} />;
    case 'sticker': return <Sticker b={b} dark={dark} />;
    default: return b.text ? <p style={{ margin: 0, color: ink }}><Ink text={b.text} dark={dark} /></p> : null;
  }
}

/* ---------- pen layer ---------- */
const outline = (pts, size, w) => { const s = getStroke(pts.map(([x, y, p]) => [x * w, y * w, p]), { size, thinning: 0.55, smoothing: 0.5, streamline: 0.45, simulatePressure: pts.every((p) => p[2] === 0.5) }); if (!s.length) return ''; return s.reduce((d, [x0, y0], i, a) => { const [x1, y1] = a[(i + 1) % a.length]; d.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); return d; }, ['M', ...s[0], 'Q']).concat('Z').join(' '); };
export const PENS = [['ink', INK.ink, 4], ['red', INK.red, 4], ['blue', INK.blue, 4], ['green', INK.green, 4], ['marker', '#FFD43B', 22]];

export default function NotePage({ note, paper: paperOverride, replay = 0, pen = null, strokes = [], setStrokes, animate = true, figure }) {
  const page = useRef(null); const [w, setW] = useState(820); const paper = paperOverride || note.paper || 'lined'; const dark = paper === 'dark';
  useLayoutEffect(() => { const el = page.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth); return () => ro.disconnect(); }, []);
  // reveal: blocks appear one after the other, then the marks are drawn by hand
  const [shown, setShown] = useState(animate ? 0 : 999); const blocks = note.blocks || [];
  useEffect(() => { if (!animate) { setShown(999); return; } setShown(0); let k = 0; const t = setInterval(() => { k++; setShown(k); if (k > blocks.length) clearInterval(t); }, 260); return () => clearInterval(t); }, [replay, note]);
  const [fontsOk, setFontsOk] = useState(0);
  useEffect(() => { let live = true; document.fonts?.ready.then(() => live && setFontsOk((x) => x + 1)); return () => { live = false; }; }, []);
  const marks = useRef([]);
  useEffect(() => {
    if (shown < blocks.length) return; marks.current.forEach((a) => a.remove()); marks.current = [];
    const els = [...page.current.querySelectorAll('[data-note]')];
    const list = els.map((el) => {
      const type = el.dataset.note; const isBlock = el.hasAttribute('data-block');
      const color = el.dataset.color || (type === 'highlight' ? HL[note.highlight || 'yellow'] : type === 'underline' ? INK.red : type === 'circle' ? INK.blue : type === 'crossed-off' ? INK.red : INK.purple);
      return annotate(el, { type, color, animate, animationDuration: isBlock ? 420 : 300, strokeWidth: type === 'highlight' ? 1 : isBlock ? 2 : 2, padding: type === 'circle' ? 6 : type === 'box' ? (isBlock ? 2 : 3) : type === 'bracket' ? [2, 6] : 2, iterations: type === 'highlight' ? 1 : 2, multiline: type === 'highlight' || type === 'underline', brackets: type === 'bracket' ? ['left'] : undefined });
    });
    marks.current = list; if (list.length) annotationGroup(list).show();
    return () => { list.forEach((a) => a.remove()); };
  }, [shown >= blocks.length, replay, note, w, fontsOk]);
  // pen
  const cur = useRef(null); const [live, setLive] = useState(null);
  const pt = (e) => { const r = page.current.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width, e.pressure || 0.5]; };
  const down = (e) => { if (!pen) return; e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); if (pen === 'eraser') { erase(e); return; } cur.current = { pen, pts: [pt(e)] }; setLive(cur.current); };
  const move = (e) => { if (!pen) return; if (pen === 'eraser') { if (e.buttons) erase(e); return; } if (!cur.current) return; cur.current = { ...cur.current, pts: [...cur.current.pts, pt(e)] }; setLive(cur.current); };
  const up = () => { if (cur.current && cur.current.pts.length > 1) setStrokes?.((s) => [...s, cur.current]); cur.current = null; setLive(null); };
  const erase = (e) => { const [x, y] = pt(e); setStrokes?.((s) => s.filter((st) => !st.pts.some(([a, b]) => Math.hypot(a - x, b - y) < 0.012))); };
  const penOf = (k) => PENS.find((p) => p[0] === k) || PENS[0];
  return (
    <div ref={page} className="cs-note relative mx-auto w-full" style={{ maxWidth: 860, ...PAPERS[paper], padding: '28px 40px 56px 84px', fontFamily: HAND, fontSize: 24, lineHeight: '32px', color: dark ? '#F3F4F6' : INK.ink, boxShadow: '0 1px 0 rgba(0,0,0,.05), 6px 8px 0 rgba(0,0,0,.08)', minHeight: 600, printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
      <header style={{ marginBottom: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
          <h1 style={{ fontFamily: PRINT, fontSize: 44, lineHeight: '56px', margin: 0, color: dark ? '#fff' : INK.ink }}><span data-note="highlight" data-color={HL[note.highlight || 'yellow']}>{note.title}</span></h1>
          <span style={{ fontSize: 20, color: INK.grey, whiteSpace: 'nowrap' }}>{note.date || new Date(note.at || Date.now()).toLocaleDateString()}</span>
        </div>
        {note.subtitle && <div style={{ fontSize: 22, color: INK.grey }}><Ink text={note.subtitle} dark={dark} /></div>}
      </header>
      {blocks.map((b, i) => (
        <div key={i} style={{ clipPath: i < shown ? 'inset(-40px -40px -40px -40px)' : 'inset(-40px 100% -40px -40px)', opacity: i < shown ? 1 : 0, transition: 'clip-path 620ms cubic-bezier(.3,.7,.2,1), opacity 200ms', marginBottom: 6 }}>
          <Block b={b.type === 'figure' ? { ...b, render: figure } : b} dark={dark} />
        </div>))}
      <div style={{ clear: 'both' }} />
      {note.credits?.length > 0 && <footer style={{ marginTop: 24, fontFamily: 'system-ui, sans-serif', fontSize: 11, lineHeight: '16px', color: '#8A8F99' }}>Images: {note.credits.join(' · ')}</footer>}
      <svg className="absolute inset-0 h-full w-full" style={{ pointerEvents: pen ? 'auto' : 'none', cursor: pen === 'eraser' ? 'cell' : pen ? 'crosshair' : 'default', touchAction: pen ? 'none' : 'auto' }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}>
        {[...strokes, ...(live ? [live] : [])].map((s, i) => { const [, color, size] = penOf(s.pen); return <path key={i} d={outline(s.pts, size, w)} fill={color} fillOpacity={s.pen === 'marker' ? 0.6 : 1} style={{ mixBlendMode: s.pen === 'marker' ? 'multiply' : 'normal' }} />; })}
      </svg>
    </div>);
}

/** boxes worth turning into flashcards */
export function noteCards(note) {
  const out = [];
  for (const b of note.blocks || []) {
    const strip = (t) => String(t || '').replace(TOKENS, (m) => m.replace(/^(==|__|\(\(|\[\[|~~|\*\*|\$)|(==|__|\)\)|\]\]|~~|\*\*|\$)$/g, '').replace(/^\{\w+\|/, '').replace(/\}$/, ''));
    if (b.type === 'box' && ['definition', 'highyield', 'warning', 'trap', 'formula'].includes(b.style || 'definition')) out.push({ type: b.style === 'trap' ? 'trap' : 'definition', front: strip(b.title || (b.text || '').split(/[.:]/)[0]), back: strip([b.text, ...(b.items || []).map((x) => (typeof x === 'string' ? x : x.text))].filter(Boolean).join('\n')) });
    if (b.type === 'mnemonic') out.push({ type: 'qa', front: `Mnemonic ${b.word}${b.title ? ` (${strip(b.title)})` : ''}`, back: (b.items || []).map((t, i) => `${(b.word || '')[i] || '•'} — ${strip(t)}`).join('\n'), hint: b.word });
  }
  return out.filter((c) => c.front && c.back);
}
