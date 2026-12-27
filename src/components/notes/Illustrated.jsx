'use client';
// Illustration blocks for notes: labelled diagram, hub (organ in the middle + boxes with arrows), strip of stages,
// sticker. Images come from /api/illustrations (Servier Medical Art / Wikimedia Commons), parts are located by the
// vision model once (/api/illustrations/locate) and the arrows are drawn by hand (roughjs).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import rough from 'roughjs';
import { Ink, INK } from './ink';
import { byokHeaders } from '@/lib/byok-client';

const COLORS = [INK.red, INK.blue, INK.green, INK.purple, INK.orange, INK.pink];
const PRINT = "'Patrick Hand', 'Caveat', cursive";
const src = (img) => `/api/illustrations/img/${img.id}`;

function usePoints(img, labels, hint) {
  const [pts, setPts] = useState(null); const key = img ? img.id + '|' + labels.join('|') : '';
  useEffect(() => {
    if (!img || !labels.length) { setPts({}); return; } let live = true;
    fetch('/api/illustrations/locate', { method: 'POST', headers: byokHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ id: img.id, labels, hint }) })
      .then((r) => r.json()).then((j) => live && setPts(j.points || {})).catch(() => live && setPts({}));
    return () => { live = false; };
  }, [key]);
  return pts;
}

/** redraws hand-drawn arrows whenever the layout moves */
function useArrows(wrap, svg, compute, deps) {
  useLayoutEffect(() => {
    const draw = () => {
      const w = wrap.current, s = svg.current; if (!w || !s) return; const R = w.getBoundingClientRect();
      s.setAttribute('width', R.width); s.setAttribute('height', R.height); s.innerHTML = ''; const rc = rough.svg(s);
      for (const a of compute(R) || []) {
        const o = { stroke: a.color, strokeWidth: 1.8, roughness: 0.9, bowing: 1.2, seed: a.seed || 3 };
        s.appendChild(rc.line(a.x1, a.y1, a.x2, a.y2, o));
        s.appendChild(rc.circle(a.x2, a.y2, 7, { ...o, fill: a.color, fillStyle: 'solid', strokeWidth: 1 }));
      }
    };
    if (!wrap.current) return; draw(); const ro = new ResizeObserver(draw); ro.observe(wrap.current); const t = setTimeout(draw, 400); document.fonts?.ready.then(draw);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, deps);
}

function Missing({ q }) {
  return <div style={{ border: '2px dashed #9CA3AF', padding: 18, textAlign: 'center', color: '#6B7280', fontSize: 20 }}>🖼 no picture found for “{q}”</div>;
}

const imgPoint = (imgEl, R, p) => { const r = imgEl.getBoundingClientRect(); return [r.left - R.left + p.x * r.width, r.top - R.top + p.y * r.height]; };

/* ---------- labelled diagram ---------- */
export function Diagram({ b, dark }) {
  const labels = (b.labels || []).map(String).slice(0, 12); const pts = usePoints(b.img, labels, b.caption || b.image);
  const wrap = useRef(null), svg = useRef(null), imgEl = useRef(null); const [ok, setOk] = useState(true); const [loaded, setLoaded] = useState(0);
  const found = labels.map((l, i) => ({ l, i, p: pts?.[l] })).filter((x) => x.p);
  const left = found.filter((x) => x.p.x < 0.5).sort((a, c) => a.p.y - c.p.y), right = found.filter((x) => x.p.x >= 0.5).sort((a, c) => a.p.y - c.p.y);
  const lost = pts ? labels.filter((l) => !pts[l]) : [];
  useArrows(wrap, svg, (R) => {
    if (!imgEl.current) return []; return [...left, ...right].map((x) => {
      const el = wrap.current.querySelector(`[data-lab="${x.i}"]`); if (!el) return null; const r = el.getBoundingClientRect(); const isL = x.p.x < 0.5;
      const [x2, y2] = imgPoint(imgEl.current, R, x.p); return { x1: isL ? r.right - R.left + 4 : r.left - R.left - 4, y1: r.top - R.top + r.height / 2, x2, y2, color: COLORS[x.i % COLORS.length], seed: x.i + 1 };
    }).filter(Boolean);
  }, [pts, loaded]);
  if (!b.img) return <Missing q={b.image} />;
  const big = b.size === 'l';
  const col = (list, side) => (
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-around', gap: 10, alignItems: side === 'L' ? 'flex-end' : 'flex-start', textAlign: side === 'L' ? 'right' : 'left', minWidth: 0 }}>
      {list.map((x) => <span key={x.i} data-lab={x.i} style={{ color: COLORS[x.i % COLORS.length], fontSize: 22, lineHeight: '24px', fontWeight: 700 }}><Ink text={x.l} dark={dark} /></span>)}
    </div>);
  return (
    <figure style={{ margin: '14px 0' }} data-block>
      <div ref={wrap} style={{ position: 'relative', display: 'grid', gridTemplateColumns: `1fr minmax(0, ${big ? 460 : 360}px) 1fr`, gap: 26, alignItems: 'stretch' }}>
        {col(left, 'L')}
        <div style={{ display: 'grid', placeItems: 'center' }}>{ok ? <img ref={imgEl} src={src(b.img)} alt={b.img.title || b.image} onLoad={() => setLoaded((x) => x + 1)} onError={() => setOk(false)} style={{ width: '100%', maxHeight: big ? 520 : 400, objectFit: 'contain', mixBlendMode: dark ? 'normal' : 'multiply' }} /> : <Missing q={b.image} />}</div>
        {col(right, 'R')}
        <svg ref={svg} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible' }} aria-hidden="true" />
      </div>
      {pts === null && <div style={{ textAlign: 'center', fontSize: 18, color: INK.grey }}>placing the labels…</div>}
      {lost.length > 0 && <div style={{ textAlign: 'center', fontSize: 19, color: INK.grey }}>also: {lost.join(' · ')}</div>}
      {b.caption && <figcaption style={{ textAlign: 'center', fontSize: 20, color: INK.grey }}><Ink text={b.caption} dark={dark} /></figcaption>}
    </figure>);
}

/* ---------- hub: picture in the middle, boxes around, arrows to the parts ---------- */
export function Hub({ b, dark }) {
  const items = (b.items || []).slice(0, 8); const labels = items.map((it) => String(it.label || it.title || '')).filter(Boolean);
  const pts = usePoints(b.img, labels, b.image); const wrap = useRef(null), svg = useRef(null), imgEl = useRef(null); const [ok, setOk] = useState(true); const [loaded, setLoaded] = useState(0);
  const outer = useRef(null); const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => { const el = outer.current; if (!el) return; const f = () => setNarrow(el.clientWidth < 680); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  // boxes go on the side of their part; the order follows the part's height to avoid crossing arrows
  const placed = items.map((it, i) => ({ it, i, p: pts?.[String(it.label || it.title || '')] || null }));
  const side = (x, k) => (x.p ? (x.p.x < 0.5 ? 'L' : 'R') : (k % 2 ? 'R' : 'L'));
  let L = placed.filter((x, k) => side(x, k) === 'L'), Rr = placed.filter((x, k) => side(x, k) === 'R');
  while (L.length - Rr.length > 1) Rr.push(L.pop()); while (Rr.length - L.length > 1) L.push(Rr.pop());
  const byY = (a, c) => (a.p?.y ?? 0.5) - (c.p?.y ?? 0.5); L.sort(byY); Rr.sort(byY);
  useArrows(wrap, svg, (R) => {
    if (!imgEl.current || narrow) return [];
    return [...L.map((x) => [x, 'L']), ...Rr.map((x) => [x, 'R'])].map(([x, s]) => {
      const el = wrap.current.querySelector(`[data-hub="${x.i}"]`); if (!el) return null; const r = el.getBoundingClientRect();
      if (!x.p) return null; const [x2, y2] = imgPoint(imgEl.current, R, x.p);
      return { x1: s === 'L' ? r.right - R.left + 2 : r.left - R.left - 2, y1: r.top - R.top + Math.min(r.height / 2, 26), x2, y2, color: COLORS[x.i % COLORS.length], seed: x.i + 2 };
    }).filter(Boolean);
  }, [pts, loaded, narrow]);
  if (!b.img) return <Missing q={b.image} />;
  const box = (x) => { const c = COLORS[x.i % COLORS.length]; return (
    <div key={x.i} data-hub={x.i} style={{ border: `2px ${x.p || pts === null ? 'solid' : 'dashed'} ${c}`, borderRadius: 10, padding: '6px 12px', background: dark ? 'rgba(255,255,255,.05)' : '#fff', boxShadow: `3px 3px 0 ${c}33`, transform: `rotate(${((x.i % 3) - 1) * 0.6}deg)` }}>
      <div style={{ fontFamily: PRINT, fontSize: 21, lineHeight: '24px', color: c }}><Ink text={x.it.title || x.it.label} dark={dark} /></div>
      {x.it.text && <div style={{ fontSize: 18, lineHeight: '22px' }}><Ink text={x.it.text} dark={dark} /></div>}
    </div>); };
  const pin = (n, c, extra) => <span style={{ display: 'inline-grid', placeItems: 'center', width: 24, height: 24, borderRadius: 12, background: c, color: '#fff', fontFamily: PRINT, fontSize: 16, lineHeight: 1, boxShadow: '0 0 0 2px #fff', ...extra }}>{n}</span>;
  if (narrow) return (
    <figure ref={outer} style={{ margin: '18px 0' }} data-block>
      <div style={{ position: 'relative', width: 'min(100%, 420px)', margin: '0 auto' }}>
        {ok ? <img ref={imgEl} src={src(b.img)} alt={b.img.title || b.image} onError={() => setOk(false)} style={{ display: 'block', width: '100%', maxHeight: 440, objectFit: 'contain', mixBlendMode: dark ? 'normal' : 'multiply' }} /> : <Missing q={b.image} />}
        {ok && items.map((it, i) => { const p = pts?.[String(it.label || it.title || '')]; return p ? <span key={i} style={{ position: 'absolute', left: `${p.x * 100}%`, top: `${p.y * 100}%`, transform: 'translate(-50%,-50%)' }}>{pin(i + 1, COLORS[i % COLORS.length])}</span> : null; })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginTop: 12 }}>
        {items.map((it, i) => { const c = COLORS[i % COLORS.length]; return (
          <div key={i} style={{ border: `2px solid ${c}`, borderRadius: 10, padding: '6px 10px', background: dark ? 'rgba(255,255,255,.05)' : '#fff' }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontFamily: PRINT, fontSize: 21, lineHeight: '24px', color: c }}>{pts?.[String(it.label || it.title || '')] ? pin(i + 1, c, { flex: 'none' }) : null}<Ink text={it.title || it.label} dark={dark} /></div>
            {it.text && <div style={{ fontSize: 18, lineHeight: '22px' }}><Ink text={it.text} dark={dark} /></div>}
          </div>); })}
      </div>
      {b.caption && <figcaption style={{ textAlign: 'center', fontSize: 20, color: INK.grey, marginTop: 6 }}><Ink text={b.caption} dark={dark} /></figcaption>}
    </figure>);
  return (
    <figure ref={outer} style={{ margin: '18px 0' }} data-block>
      <div ref={wrap} style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(260px, 1.25fr) minmax(0, 1fr)', gap: 30, alignItems: 'stretch' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-around', gap: 12 }}>{L.map(box)}</div>
        <div style={{ display: 'grid', placeItems: 'center', minHeight: 300 }}>{ok ? <img ref={imgEl} src={src(b.img)} alt={b.img.title || b.image} onLoad={() => setLoaded((x) => x + 1)} onError={() => setOk(false)} style={{ width: '100%', maxHeight: 520, objectFit: 'contain', mixBlendMode: dark ? 'normal' : 'multiply' }} /> : <Missing q={b.image} />}</div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-around', gap: 12 }}>{Rr.map(box)}</div>
        <svg ref={svg} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible' }} aria-hidden="true" />
      </div>
      {b.caption && <figcaption style={{ textAlign: 'center', fontSize: 20, color: INK.grey, marginTop: 6 }}><Ink text={b.caption} dark={dark} /></figcaption>}
    </figure>);
}

/* ---------- strip of stages ---------- */
function Ring({ color, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => { const s = ref.current; if (!s) return; const W = s.clientWidth || 170; s.innerHTML = ''; const rc = rough.svg(s); s.appendChild(rc.ellipse(W / 2, W / 2, W - 8, W - 8, { stroke: color, strokeWidth: 2.4, roughness: 1.1, seed: 4 })); }, [color]);
  return <div style={{ position: 'relative', width: 170, height: 170, margin: '0 auto' }}><svg ref={ref} width="170" height="170" style={{ position: 'absolute', inset: 0 }} aria-hidden="true" /><div style={{ position: 'absolute', inset: 16, borderRadius: '50%', overflow: 'hidden', display: 'grid', placeItems: 'center', background: '#fff' }}>{children}</div></div>;
}
export function Strip({ b, dark }) {
  const panels = (b.panels || []).slice(0, 6);
  return (
    <div data-block style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(190px, 1fr))`, gap: 14, margin: '14px 0' }}>
      {panels.map((p, i) => { const c = COLORS[i % COLORS.length]; return (
        <div key={i} style={{ border: '2px solid #1E2A4A22', borderRadius: 8, padding: '8px 10px', background: dark ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.65)' }}>
          <div style={{ fontFamily: PRINT, fontSize: 24, color: '#fff', background: c, display: 'inline-block', padding: '0 10px', transform: 'rotate(-2deg)', marginBottom: 6 }}><Ink text={p.title || `Step ${i + 1}`} /></div>
          <Ring color={c}>{p.img ? <img src={src(p.img)} alt={p.img.title || p.image} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <span style={{ fontSize: 18, color: INK.grey, textAlign: 'center', padding: 8 }}>{p.image}</span>}</Ring>
          <ul style={{ listStyle: 'none', margin: '6px 0 0', padding: 0, fontSize: 20, lineHeight: '24px' }}>{(p.items || []).map((t, k) => <li key={k} style={{ display: 'flex', gap: 6 }}><span style={{ color: c }}>→</span><span><Ink text={t} dark={dark} /></span></li>)}</ul>
        </div>); })}
    </div>);
}

/* ---------- sticker ---------- */
export function Sticker({ b, dark }) {
  if (!b.img) return null; const s = b.size === 'm' ? 170 : 110;
  return (
    <div data-block style={{ display: 'flex', justifyContent: b.side === 'left' ? 'flex-start' : 'flex-end', margin: '-8px 0 4px' }}>
      <figure style={{ margin: 0, width: s, textAlign: 'center', transform: `rotate(${b.side === 'left' ? -4 : 4}deg)` }}>
        <img src={src(b.img)} alt={b.img.title || b.image} style={{ width: s, height: s, objectFit: 'contain', filter: 'drop-shadow(3px 4px 0 rgba(0,0,0,.12))' }} />
        {b.caption && <figcaption style={{ fontSize: 18, color: dark ? '#D1D5DB' : INK.grey }}><Ink text={b.caption} dark={dark} /></figcaption>}
      </figure>
    </div>);
}
