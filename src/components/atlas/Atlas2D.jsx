'use client';
// 2D renderers for the Visual Memory Atlas, grouped by layout family. Neo-brutalist: black 2px lines, hard shadows, flat colors.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FORMAT } from '@/lib/atlas/formats';
import { FIGURES } from '@/lib/atlas/figures';

export const RANK_STYLE = {
  1: 'bg-black text-yellow-300 text-sm font-black shadow-[3px_3px_0_0_var(--cs-accent)]',
  2: 'bg-yellow-300 text-black text-xs font-black shadow-[2px_2px_0_0_#000]',
  3: 'bg-white text-black text-xs font-bold shadow-[2px_2px_0_0_#000]',
  4: 'bg-white text-neutral-700 text-[11px] font-semibold border-dashed'
};
const PALETTE = ['#FACC15', '#60A5FA', '#86EFAC', '#FCA5A5', '#C4B5FD', '#FDBA74', '#67E8F9', '#F9A8D4'];

/** one item. In recall mode the label is hidden until clicked. */
export function Chip({ it, ctx, className = '', style }) {
  const hidden = ctx.recall && !ctx.revealed.has(it.id);
  return (
    <button type="button" data-zoom data-zoom-id={it.id} data-learn-term={hidden ? undefined : it.label} data-learn-detail={it.detail} data-learn-kind="map item" onClick={(e) => { e.stopPropagation(); ctx.onPick(it); }} title={hidden ? 'Click to reveal' : it.detail || it.label} style={style}
      className={`atlas-chip inline-flex max-w-full items-center gap-1 border-2 border-black px-2 py-1 text-left leading-tight transition-transform hover:-translate-y-0.5 ${RANK_STYLE[it.rank] || RANK_STYLE[3]} ${ctx.selected === it.id ? 'outline outline-2 outline-offset-2 outline-blue-600' : ''} ${className}`}>
      {hidden ? <span className="tracking-widest">· · ·</span> : <span className="line-clamp-3">{it.label}</span>}
    </button>
  );
}
const Box = ({ label, children, className = '', style }) => (
  <div data-zoom className={`flex flex-col gap-1 border-2 border-black bg-white/95 p-2 shadow-[3px_3px_0_0_#000] ${className}`} style={style}>
    {label && <div className="font-mono text-[10px] font-black uppercase tracking-wider">{label}</div>}
    <div className="flex flex-wrap gap-1">{children}</div>
  </div>
);
const Stage = ({ ratio = '16 / 10', children, className = '' }) => <div className={`relative w-full ${className}`} style={{ aspectRatio: ratio }}>{children}</div>;
const bySlot = (items, id) => items.filter((x) => x.slot === id);
const kids = (items, id) => items.filter((x) => x.parent === id).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
const root = (items) => items.find((x) => x.id === 'c') || items[0];

/* ---------------- zones: a figure with labelled callouts ---------------- */
// Figures are real icon silhouettes (see src/lib/atlas/figures.js). Anchors are in % of the figure box.
const ZONES = {
  body: { tint: '#FACC15', at: { head: [50, 18], chest: [50, 40], arms: [24, 32], stomach: [50, 56], legs: [44, 84] } },
  head: { tint: '#60A5FA', at: { brain: [42, 30], eyes: [76, 38], ears: [48, 52], nose: [86, 47], mouth: [80, 66] } },
  heart: { tint: '#F87171', at: { aorta: [56, 20], ra: [30, 48], la: [72, 42], rv: [36, 72], lv: [66, 70] } },
  hand: { tint: '#FACC15', at: { palm: [55, 70], thumb: [12, 86], index: [24, 26], middle: [46, 8], ring: [70, 14], pinky: [90, 32] } },
  tree: { tint: '#86EFAC', at: { fruits: [78, 14], leaves: [20, 30], branches: [42, 42], trunk: [52, 72], roots: [50, 94] } },
  compass: { tint: '#FACC15', at: { N: [50, 4], E: [97, 50], S: [50, 96], W: [3, 50], center: [50, 50] } }
};
function Figure({ fig, tint }) {
  const v = fig.vb;
  return (
    <svg viewBox={`${-v * 0.04} ${-v * 0.04} ${v * 1.12} ${v * 1.12}`} className="h-full w-full overflow-visible" aria-hidden="true">
      <g style={{ color: '#000' }} transform={`translate(${v * 0.03} ${v * 0.03})`} dangerouslySetInnerHTML={{ __html: fig.body }} />
      <g style={{ color: tint }} stroke="#000" strokeWidth={v * 0.014} strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: fig.body }} />
    </svg>
  );
}
function Zones({ fid, items, ctx }) {
  const Z = ZONES[fid]; const f = FORMAT[fid]; const fig = FIGURES[fid];
  const stage = useRef(null); const figBox = useRef(null); const boxRefs = useRef({}); const [lines, setLines] = useState([]);
  const k = (a) => (a / 100 + 0.04) / 1.12; // icon % -> figure box fraction (the svg has 4% padding)
  const slots = f.slots.map((s, i) => ({ ...s, n: i + 1, a: Z.at[s.id] || [50, 50] }));
  const L = [], R = [];
  [...slots].sort((x, y) => x.a[0] - y.a[0]).forEach((s) => (s.a[0] < 50 || (s.a[0] === 50 && L.length <= R.length) ? L : R).push(s));
  if (!L.length || !R.length) { const all = [...L, ...R]; L.length = 0; R.length = 0; all.forEach((s, i) => (i % 2 ? R : L).push(s)); }
  L.sort((x, y) => x.a[1] - y.a[1]); R.sort((x, y) => x.a[1] - y.a[1]);
  // leader lines are measured from the real box positions (offset* ignores the zoom transform)
  useLayoutEffect(() => {
    const measure = () => {
      const st = stage.current, fb = figBox.current; if (!st || !fb) return;
      const off = (el) => { let x = 0, y = 0; while (el && el !== st) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return [x, y]; };
      const [fx, fy] = off(fb); const fs = fb.offsetWidth;
      setLines(slots.map((s) => { const el = boxRefs.current[s.id]; if (!el) return null; const [bx, by] = off(el); const left = L.includes(s);
        const px = fx + k(s.a[0]) * fs, py = fy + k(s.a[1]) * fs; const sx = left ? bx + el.offsetWidth : bx, sy = by + 14;
        return { id: s.id, n: s.n, sx, sy, px, py, mx: left ? Math.max(sx + 16, Math.min(px - 20, fx - 30)) : Math.min(sx - 16, Math.max(px + 20, fx + fs + 30)) }; }).filter(Boolean));
    };
    measure(); const ro = new ResizeObserver(measure); ro.observe(stage.current); return () => ro.disconnect();
  }, [fid, items]);
  const col = (list) => (
    <div className="flex flex-col justify-center gap-5 py-4">
      {list.map((s) => { const its = bySlot(items, s.id); return (
        <div key={s.id} ref={(el) => (boxRefs.current[s.id] = el)}>
          <Box label={<span className="flex items-center gap-1.5"><span className="grid h-4 w-4 place-items-center bg-black text-[9px] text-yellow-300">{s.n}</span>{s.label}</span>}>
            {its.length ? its.map((it) => <Chip key={it.id} it={it} ctx={ctx} />) : <span className="text-[10px] text-neutral-400">empty</span>}
          </Box>
        </div>); })}
    </div>);
  return (
    <div ref={stage} className="relative mx-auto grid w-[1100px] grid-cols-[290px_1fr_290px] items-center gap-6" style={{ minHeight: 640 }}>
      {col(L)}
      <div className="relative mx-auto my-6 aspect-square w-full max-w-[440px]">
        <div className="absolute -inset-4 rounded-full border-2 border-black bg-white shadow-[6px_6px_0_0_#000]" />
        <div ref={figBox} className="absolute inset-0">{fig && <Figure fig={fig} tint={Z.tint} />}</div>
      </div>
      {col(R)}
      <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        {lines.map((l) => <polyline key={l.id} points={`${l.sx},${l.sy} ${l.mx},${l.sy} ${l.px},${l.py}`} fill="none" stroke="#000" strokeWidth="2" />)}
      </svg>
      {lines.map((l) => <span key={'d' + l.id} className="pointer-events-none absolute grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-black bg-black font-mono text-[11px] font-black text-yellow-300 shadow-[2px_2px_0_0_var(--cs-accent)]" style={{ left: l.px, top: l.py }}>{l.n}</span>)}
      {fig && <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[9px] text-neutral-500">Figure: {fig.credit}</span>}
    </div>
  );
}

/* ---------------- levels: pyramid, funnel, nested, iceberg, rabbit hole ---------------- */
function Levels({ fid, items, ctx }) {
  const f = FORMAT[fid]; const L = f.slots; const n = L.length;
  if (fid === 'nested') return (
    <Stage ratio="1 / 1" className="mx-auto max-w-2xl">
      {[...L].reverse().map((s, k) => { const i = n - 1 - k; const size = 100 - i * (70 / n) - 0; const inset = (100 - size) / 2; return (
        <div key={s.id} className="absolute rounded-full border-2 border-black" style={{ left: inset + '%', top: inset + '%', width: size + '%', height: size + '%', background: PALETTE[(n - 1 - i) % PALETTE.length] + (i === 0 ? '' : '55') }} />); })}
      {L.map((s, i) => { const y = 50 - (100 - i * (70 / n)) / 2 + 3; return (
        <div key={s.id} className="absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-1" style={{ top: (i === 0 ? 44 : y + 1) + '%', width: (i === 0 ? 30 : 60) + '%' }}>
          <span className="font-mono text-[10px] font-black uppercase">{s.label}</span>
          <div className="flex flex-wrap justify-center gap-1">{bySlot(items, s.id).map((it) => <Chip key={it.id} it={it} ctx={ctx} />)}</div>
        </div>); })}
    </Stage>
  );
  const water = fid === 'iceberg' || fid === 'icebergdepth';
  const width = (i) => fid === 'pyramid' ? 30 + (i / Math.max(1, n - 1)) * 70 : fid === 'funnel' ? 100 - (i / Math.max(1, n - 1)) * 60 : water ? (i === 0 ? 40 : 60 + i * 8) : 70 - i * 8;
  return (
    <div className={`mx-auto flex max-w-3xl flex-col items-center gap-0 ${water ? 'bg-gradient-to-b from-white via-[#DBEAFE] to-[#1E3A8A] p-3' : ''}`}>
      {L.map((s, i) => (
        <div key={s.id} className={`relative flex min-h-[64px] flex-col items-center justify-center gap-1 border-2 border-black px-3 py-2 ${i ? '-mt-[2px]' : ''} ${water && i === 1 ? 'mt-6' : ''}`}
          style={{ width: Math.min(100, width(i)) + '%', background: water ? (i === 0 ? '#fff' : `rgba(255,255,255,${0.9 - i * 0.15})`) : PALETTE[i % PALETTE.length], clipPath: fid === 'pyramid' ? 'polygon(6% 0,94% 0,100% 100%,0 100%)' : fid === 'funnel' ? 'polygon(0 0,100% 0,94% 100%,6% 100%)' : undefined, borderRadius: fid === 'rabbithole' ? '999px' : 0 }}>
          {water && i === 1 && <div className="absolute -top-5 left-0 right-0 border-t-2 border-dashed border-blue-700"><span className="bg-white px-1 font-mono text-[9px] font-black uppercase text-blue-700">water line</span></div>}
          <span className="font-mono text-[10px] font-black uppercase">{s.label}</span>
          <div className="flex flex-wrap justify-center gap-1">{bySlot(items, s.id).map((it) => <Chip key={it.id} it={it} ctx={ctx} />)}</div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- grids ---------------- */
function Grid({ fid, items, meta, ctx }) {
  const f = FORMAT[fid];
  if (fid === 'tier') return (
    <div className="mx-auto max-w-4xl border-2 border-black shadow-[4px_4px_0_0_#000]">
      {f.slots.map((s, i) => (
        <div key={s.id} className="flex min-h-[60px] border-b-2 border-black last:border-b-0">
          <div className="flex w-16 shrink-0 items-center justify-center border-r-2 border-black text-2xl font-black" style={{ background: ['#FCA5A5', '#FDBA74', '#FDE047', '#86EFAC', '#93C5FD'][i] }}>{s.id}</div>
          <div className="flex flex-1 flex-wrap content-center gap-1.5 bg-[var(--cs-bg)] p-2">{bySlot(items, s.id).map((it) => <Chip key={it.id} it={it} ctx={ctx} />)}<span className="ml-auto self-center font-mono text-[9px] font-bold uppercase text-neutral-400">{s.label.split('·')[1]}</span></div>
        </div>
      ))}
    </div>
  );
  if (fid === 'matrix' || fid === 'alignment') {
    const k = fid === 'matrix' ? 2 : 3; const ax = meta.axes || {};
    const xs = fid === 'matrix' ? (ax.x || ['Low', 'High']) : (ax.x || ['Lawful', 'Neutral', 'Chaotic']); const ys = fid === 'matrix' ? (ax.y || ['High', 'Low']) : (ax.y || ['Good', 'Neutral', 'Evil']);
    const cell = (r, c) => fid === 'matrix' ? bySlot(items, [['q2', 'q1'], ['q3', 'q4']][r][c]) : items.filter((x, i) => (x.row ?? Math.floor((i % 9) / 3)) === r && (x.col ?? (i % 3)) === c);
    return (
      <div className="mx-auto max-w-4xl">
        <div className="mb-1 flex pl-10">{(fid === 'matrix' ? [xs[0], xs[1]] : xs).map((x) => <div key={x} className="flex-1 text-center font-mono text-[11px] font-black uppercase">{x}</div>)}</div>
        {Array.from({ length: k }).map((_, r) => (
          <div key={r} className="flex">
            <div className="flex w-10 shrink-0 items-center justify-center"><span className="-rotate-90 whitespace-nowrap font-mono text-[11px] font-black uppercase">{fid === 'matrix' ? ys[r] : ys[r]}</span></div>
            {Array.from({ length: k }).map((_, c) => (
              <div key={c} className={`-ml-[2px] -mt-[2px] flex min-h-[110px] flex-1 flex-wrap content-start gap-1 border-2 border-black p-2`} style={{ background: PALETTE[(r * k + c) % PALETTE.length] + '55' }}>
                {cell(r, c).map((it) => <Chip key={it.id} it={it} ctx={ctx} />)}
              </div>))}
          </div>))}
      </div>
    );
  }
  if (fid === 'periodic') {
    const groups = [...new Set(items.map((x) => x.group || 'General'))].slice(0, 8);
    return (
      <div className="flex gap-2 overflow-visible pb-2">
        {groups.map((g, gi) => (
          <div key={g} className="flex w-28 shrink-0 flex-col gap-2">
            <div className="truncate border-2 border-black bg-black px-1 py-0.5 text-center font-mono text-[10px] font-black uppercase text-white" title={g}>{g}</div>
            {items.filter((x) => (x.group || 'General') === g).map((it, i) => { const hidden = ctx.recall && !ctx.revealed.has(it.id); return (
              <button key={it.id} type="button" data-zoom data-zoom-id={it.id} onClick={() => ctx.onPick(it)} className={`atlas-chip aspect-square border-2 border-black p-1 text-left shadow-[2px_2px_0_0_#000] ${ctx.selected === it.id ? 'outline outline-2 outline-blue-600' : ''}`} style={{ background: PALETTE[gi % PALETTE.length] }}>
                <div className="flex justify-between font-mono text-[9px] font-black"><span>{i + 1}</span><span>R{it.rank}</span></div>
                <div className="text-center text-2xl font-black leading-none">{it.symbol}</div>
                <div className="mt-1 line-clamp-2 text-center text-[9px] font-bold leading-tight">{hidden ? '· · ·' : it.label}</div>
              </button>); })}
          </div>))}
      </div>
    );
  }
  // bingo
  const cells = items.filter((x) => x.id !== 'c').slice(0, 24); const c = root(items);
  const all = [...cells.slice(0, 12), c, ...cells.slice(12)];
  return (
    <div className="mx-auto max-w-2xl">
      <div className="grid grid-cols-5 border-2 border-black">{'BINGO'.split('').map((l) => <div key={l} className="border-2 border-black bg-black py-1 text-center text-xl font-black text-yellow-300">{l}</div>)}</div>
      <div className="grid grid-cols-5">
        {Array.from({ length: 25 }).map((_, i) => { const it = all[i]; return (
          <div key={i} className={`-mt-[2px] flex aspect-square items-center justify-center border-2 border-black p-1 ${i === 12 ? 'bg-yellow-300' : 'bg-white'}`}>
            {it ? <Chip it={i === 12 ? { ...it, rank: 1 } : it} ctx={ctx} className="!shadow-none" /> : <span className="font-mono text-[10px] text-neutral-300">—</span>}
          </div>); })}
      </div>
    </div>
  );
}

/* ---------------- node-link graphs ---------------- */
function layoutGraph(items, kind, opts = {}) {
  const pos = {}; const c = root(items); const edges = [];
  items.forEach((x) => { if (x.parent && items.some((p) => p.id === x.parent)) edges.push([x.parent, x.id, x.label.match(/^(Yes|No):/i)?.[1]]); });
  items.forEach((x) => (x.links || []).forEach((l) => items.some((y) => y.id === l.to) && edges.push([x.id, l.to, l.label])));
  if (!edges.length) items.forEach((x) => x !== c && edges.push([c.id, x.id]));
  const ch = {}; edges.forEach(([a, b]) => (ch[a] = ch[a] || []).push(b));
  if (kind === 'radial' || kind === 'bubble') {
    pos[c.id] = [50, 50];
    const lvl1 = (ch[c.id] || []); lvl1.forEach((id, i) => { const a = (i / lvl1.length) * 2 * Math.PI - Math.PI / 2; pos[id] = [50 + 28 * Math.cos(a), 50 + 30 * Math.sin(a)];
      (ch[id] || []).forEach((k, j, arr) => { const b = a + ((j - (arr.length - 1) / 2) * 0.32); pos[k] = [50 + 44 * Math.cos(b), 50 + 44 * Math.sin(b)]; }); });
  } else if (kind === 'force') {
    const ids = items.map((x) => x.id); ids.forEach((id, i) => { const a = i * 2.4; pos[id] = [50 + Math.cos(a) * (10 + i * 2), 50 + Math.sin(a) * (10 + i * 2)]; });
    for (let it = 0; it < 220; it++) {
      const f = Object.fromEntries(ids.map((id) => [id, [0, 0]]));
      ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => { const dx = pos[a][0] - pos[b][0], dy = pos[a][1] - pos[b][1]; const d2 = Math.max(4, dx * dx + dy * dy); const k = 60 / d2; f[a][0] += dx * k; f[a][1] += dy * k; f[b][0] -= dx * k; f[b][1] -= dy * k; }));
      edges.forEach(([a, b]) => { if (!pos[a] || !pos[b]) return; const dx = pos[b][0] - pos[a][0], dy = pos[b][1] - pos[a][1]; f[a][0] += dx * 0.02; f[a][1] += dy * 0.02; f[b][0] -= dx * 0.02; f[b][1] -= dy * 0.02; });
      ids.forEach((id) => { f[id][0] += (50 - pos[id][0]) * 0.01; f[id][1] += (50 - pos[id][1]) * 0.01; pos[id][0] = Math.max(6, Math.min(94, pos[id][0] + Math.max(-3, Math.min(3, f[id][0])))); pos[id][1] = Math.max(5, Math.min(95, pos[id][1] + Math.max(-3, Math.min(3, f[id][1])))); });
    }
  } else if (kind === 'flow') {
    const seq = [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)); const cols = seq.length > 8 ? 2 : 1; const rows = Math.ceil(seq.length / cols);
    seq.forEach((x, i) => { const col = Math.floor(i / rows), r = i % rows; pos[x.id] = [cols === 1 ? 50 : 27 + col * 46, 6 + (r / Math.max(1, rows - 1)) * 88]; });
    edges.length = 0; seq.slice(1).forEach((x, i) => edges.push([seq[i].id, x.id]));
  } else { // tree (top-down), layered
    const depth = {}; const order = []; const q = [[c.id, 0]]; const seen = new Set([c.id]);
    while (q.length) { const [id, d] = q.shift(); depth[id] = d; order.push(id); (ch[id] || []).forEach((k) => { if (!seen.has(k)) { seen.add(k); q.push([k, d + 1]); } }); }
    items.forEach((x) => { if (!seen.has(x.id)) { depth[x.id] = 1; order.push(x.id); } });
    const D = Math.max(...Object.values(depth)) + 1;
    // tidy tree: leaves get consecutive slots, a parent sits above the middle of its children
    const tch = {}; order.forEach((id) => { const p = items.find((x) => x.id === id)?.parent; if (id !== c.id) { const par = depth[id] === 1 || !p || !(p in depth) ? c.id : p; (tch[par] = tch[par] || []).push(id); } });
    let leaf = 0; const X = {};
    const place = (id) => { const k = (tch[id] || []).filter((x) => x !== id); if (!k.length) { X[id] = leaf++; return X[id]; } const xs = k.map(place); X[id] = (Math.min(...xs) + Math.max(...xs)) / 2; return X[id]; };
    place(c.id); items.forEach((x) => { if (X[x.id] === undefined) X[x.id] = leaf++; });
    const L = Math.max(1, leaf);
    items.forEach((x) => { const y = 8 + ((depth[x.id] ?? 1) / Math.max(1, D - 1)) * 84; pos[x.id] = [((X[x.id] + 0.5) / L) * 100, opts.bottomUp ? 100 - y : y]; });
    pos.__leaves = L;
  }
  return { pos, edges };
}
function Graph({ fid, items, ctx }) {
  const f = FORMAT[fid];
  const { pos, edges } = useMemo(() => layoutGraph(items, f.layout, f), [items, fid]);
  const nodeW = pos.__leaves ? '110px' : '22%';
  const scroller = useRef(null);
  useEffect(() => { const el = scroller.current; if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; }, [fid, pos.__leaves]);
  const big = fid === 'bubble' || fid === 'network';
  const links = items.reduce((m, x) => { m[x.id] = edges.filter((e) => e[0] === x.id || e[1] === x.id).length; return m; }, {});
  return (
    <div ref={scroller} className="overflow-visible"><div style={{ minWidth: pos.__leaves ? pos.__leaves * 118 : undefined }}>
    <Stage ratio={fid === 'flowchart' ? '4 / 5' : pos.__leaves ? `${pos.__leaves * 118} / 600` : '16 / 11'} className={fid === 'flowchart' ? 'mx-auto max-w-2xl' : ''}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#000" /></marker></defs>
        {edges.map(([a, b], i) => pos[a] && pos[b] && <line key={i} x1={pos[a][0]} y1={pos[a][1]} x2={pos[b][0]} y2={pos[b][1]} stroke="#000" strokeWidth="0.45" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 2 }} markerEnd={['concept', 'flowchart', 'decision', 'familytree'].includes(fid) ? 'url(#arr)' : undefined} />)}
      </svg>
      {(f.linkLabels || f.yesNo) && edges.map(([a, b, l], i) => l && pos[a] && pos[b] && <span key={'l' + i} className="absolute -translate-x-1/2 -translate-y-1/2 border border-black bg-[var(--cs-bg)] px-1 font-mono text-[9px] font-black uppercase" style={{ left: (pos[a][0] + pos[b][0]) / 2 + '%', top: (pos[a][1] + pos[b][1]) / 2 + '%' }}>{l}</span>)}
      {items.map((it) => pos[it.id] && (
        <div key={it.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: pos[it.id][0] + '%', top: pos[it.id][1] + '%', maxWidth: nodeW }}>
          {big ? (
            <button type="button" data-zoom data-zoom-id={it.id} onClick={() => ctx.onPick(it)} className={`atlas-chip flex items-center justify-center rounded-full border-2 border-black p-2 text-center text-[11px] font-black leading-tight shadow-[2px_2px_0_0_#000] ${ctx.selected === it.id ? 'outline outline-2 outline-blue-600' : ''}`}
              style={{ width: 56 + (5 - it.rank) * 14 + (links[it.id] || 0) * 3, height: 56 + (5 - it.rank) * 14 + (links[it.id] || 0) * 3, background: it.rank === 1 ? '#000' : PALETTE[(it.order || 0) % PALETTE.length], color: it.rank === 1 ? '#FACC15' : '#000' }}>
              <span className="line-clamp-3">{ctx.recall && !ctx.revealed.has(it.id) ? '· · ·' : it.label}</span>
            </button>
          ) : <Chip it={it} ctx={ctx} className={fid === 'flowchart' && it.decision ? 'rotate-0 !bg-blue-200' : ''} />}
        </div>))}
    </Stage></div></div>
  );
}

/* ---------------- circular & linear ---------------- */
function Cycle({ items, ctx }) {
  const seq = items.filter((x) => x.id !== 'c').sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).slice(0, 10); const c = root(items);
  return (
    <Stage ratio="1 / 1" className="mx-auto max-w-2xl">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full"><defs><marker id="ca" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" /></marker></defs>
        {seq.map((_, i) => { const a0 = (i / seq.length) * 2 * Math.PI - Math.PI / 2 + 0.25, a1 = ((i + 1) / seq.length) * 2 * Math.PI - Math.PI / 2 - 0.25; return <path key={i} d={`M${50 + 36 * Math.cos(a0)} ${50 + 36 * Math.sin(a0)} A36 36 0 0 1 ${50 + 36 * Math.cos(a1)} ${50 + 36 * Math.sin(a1)}`} fill="none" stroke="#000" strokeWidth="1.5" markerEnd="url(#ca)" />; })}
      </svg>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"><Chip it={c} ctx={ctx} /></div>
      {seq.map((it, i) => { const a = (i / seq.length) * 2 * Math.PI - Math.PI / 2; return (
        <div key={it.id} className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1" style={{ left: 50 + 38 * Math.cos(a) + '%', top: 50 + 38 * Math.sin(a) + '%', maxWidth: '26%' }}>
          <span className="flex size-6 shrink-0 items-center justify-center border-2 border-black bg-black font-mono text-[11px] font-black text-yellow-300">{i + 1}</span><Chip it={it} ctx={ctx} />
        </div>); })}
    </Stage>
  );
}
function Spiral({ items, ctx }) {
  const seq = [...items].sort((a, b) => (a.rank === 1 ? -1 : b.rank === 1 ? 1 : (a.order ?? 0) - (b.order ?? 0))); const n = seq.length;
  const p = (i) => { const t = i / Math.max(1, n - 1); const a = t * 3.2 * 2 * Math.PI - Math.PI / 2; const r = 4 + t * 42; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; };
  let d = ''; for (let k = 0; k <= 200; k++) { const [x, y] = p((k / 200) * (n - 1)); d += (k ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2); }
  return (
    <Stage ratio="1 / 1" className="mx-auto max-w-2xl">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full"><path d={d} fill="none" stroke="#000" strokeWidth="1.2" /></svg>
      {seq.map((it, i) => { const [x, y] = p(i); return <div key={it.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: x + '%', top: y + '%', maxWidth: '24%' }}><Chip it={it} ctx={ctx} /></div>; })}
    </Stage>
  );
}
function Line({ fid, items, meta, ctx }) {
  if (fid === 'spectrum') {
    const ends = meta.ends || ['Low', 'High']; const its = items.filter((x) => x.id !== 'c');
    return (
      <div className="mx-auto max-w-5xl py-6">
        <div className="relative h-3 border-2 border-black" style={{ background: 'linear-gradient(90deg,#60A5FA,#FACC15,#F87171)' }} />
        <div className="mt-1 flex justify-between font-mono text-xs font-black uppercase"><span>{ends[0]}</span><span>{ends[1]}</span></div>
        <div className="relative mt-4" style={{ height: Math.max(160, its.length * 22) }}>
          {its.map((it, i) => <div key={it.id} className="absolute -translate-x-1/2" style={{ left: Math.max(6, Math.min(94, (it.value ?? i / its.length) * 100)) + '%', top: (i % 6) * 26 }}><Chip it={it} ctx={ctx} /></div>)}
        </div>
      </div>
    );
  }
  const ev = items.filter((x) => x.date || x.id !== 'c').sort((a, b) => (parseFloat(a.date) || 9e9) - (parseFloat(b.date) || 9e9) || (a.order ?? 0) - (b.order ?? 0));
  return (
    <div className="overflow-visible pb-4">
      <div className="relative flex min-w-max items-stretch gap-3 px-4 pt-2">
        <div className="absolute left-0 right-0 top-1/2 h-1 -translate-y-1/2 bg-black" />
        {ev.map((it, i) => (
          <div key={it.id} className={`relative z-10 flex w-36 flex-col items-center gap-1 ${i % 2 ? 'justify-start pt-[110px]' : 'justify-end pb-[110px]'}`} style={{ minHeight: 260 }}>
            <span className="border-2 border-black bg-black px-1.5 font-mono text-xs font-black text-yellow-300">{it.date || '#' + (i + 1)}</span>
            <Chip it={it} ctx={ctx} />
            <span className={`absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 border-2 border-black ${it.rank <= 2 ? 'bg-yellow-300' : 'bg-white'}`} />
          </div>))}
      </div>
    </div>
  );
}
function Venn({ items, meta, ctx }) {
  const sets = meta.sets || ['A', 'B'];
  return (
    <Stage ratio="16 / 10" className="mx-auto max-w-4xl">
      <div className="absolute left-[8%] top-[6%] h-[88%] w-[52%] rounded-full border-2 border-black bg-blue-300/50" />
      <div className="absolute right-[8%] top-[6%] h-[88%] w-[52%] rounded-full border-2 border-black bg-yellow-300/50" />
      <div className="absolute left-[10%] top-[1%] font-mono text-sm font-black uppercase">{sets[0]}</div>
      <div className="absolute right-[10%] top-[1%] font-mono text-sm font-black uppercase">{sets[1]}</div>
      {[['A', 13, 26], ['AB', 41, 18], ['B', 64, 26]].map(([s, x, w]) => (
        <div key={s} className="absolute flex flex-col items-center gap-1" style={{ left: x + '%', width: w + '%', top: '22%' }}>
          {bySlot(items, s).map((it) => <Chip key={it.id} it={it} ctx={ctx} />)}
        </div>))}
    </Stage>
  );
}
function Bridge({ items, meta, ctx }) {
  const its = items.filter((x) => x.id !== 'c').sort((a, b) => (a.order ?? 0) - (b.order ?? 0)); const pairs = [];
  for (let i = 0; i + 1 < its.length && pairs.length < 6; i += 2) pairs.push([its[i], its[i + 1]]);
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-3 inline-block border-2 border-black bg-black px-2 py-1 font-mono text-xs font-black uppercase text-yellow-300">Relating factor: {meta.relation || 'is related to'}</div>
      <div className="flex flex-wrap items-end">
        {pairs.map(([a, b], i) => (
          <React.Fragment key={i}>
            <div className="flex flex-col items-center gap-0"><Chip it={a} ctx={ctx} /><div className="my-1 h-0.5 w-full bg-black" /><Chip it={b} ctx={ctx} /></div>
            {i < pairs.length - 1 && <svg viewBox="0 0 60 40" className="h-14 w-14 shrink-0"><path d="M2 38 Q30 -10 58 38" fill="none" stroke="#000" strokeWidth="3" /><text x="30" y="34" textAnchor="middle" fontSize="9" fontWeight="900" fontFamily="monospace">as</text></svg>}
          </React.Fragment>))}
      </div>
    </div>
  );
}
function Radar({ items, meta, ctx }) {
  const crit = (meta.criteria || []).slice(0, 8); const n = crit.length || 5; const its = items.filter((x) => x.scores).slice(0, 3);
  const use = its.length ? its : items.filter((x) => x.rank <= 2).slice(0, 3).map((x, i) => ({ ...x, scores: crit.map((_, k) => 1 + ((x.label.length * (k + 3) + i) % 5)) }));
  const pt = (k, v) => { const a = (k / n) * 2 * Math.PI - Math.PI / 2; return [50 + v * 38 * Math.cos(a), 50 + v * 38 * Math.sin(a)]; };
  return (
    <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-[1fr_220px]">
      <svg viewBox="0 0 100 100" className="w-full">
        {[0.25, 0.5, 0.75, 1].map((v) => <polygon key={v} points={crit.map((_, k) => pt(k, v).join(',')).join(' ')} fill="none" stroke="#000" strokeOpacity={v === 1 ? 1 : 0.2} strokeWidth="0.5" />)}
        {use.map((it, i) => <polygon key={it.id} points={crit.map((_, k) => pt(k, (it.scores[k] || 0) / 5).join(',')).join(' ')} fill={PALETTE[i + 1]} fillOpacity="0.45" stroke="#000" strokeWidth="0.8" />)}
        {crit.map((c, k) => { const [x, y] = pt(k, 1.15); return <text key={c} x={x} y={y} textAnchor="middle" fontSize="3.2" fontWeight="900" fontFamily="monospace">{c.toUpperCase()}</text>; })}
      </svg>
      <div className="flex flex-col gap-2">{use.map((it, i) => <div key={it.id} className="flex items-center gap-2"><span className="size-4 border-2 border-black" style={{ background: PALETTE[i + 1] }} /><Chip it={it} ctx={ctx} /></div>)}</div>
    </div>
  );
}
function Sankey({ items, ctx }) {
  const c = root(items); const l1 = items.filter((x) => x.parent === c.id); const l2 = items.filter((x) => l1.some((p) => p.id === x.parent));
  const cols = [[c], l1, l2].filter((x) => x.length); const pos = {};
  cols.forEach((col, ci) => { const tot = col.reduce((s, x) => s + (x.value || 0.3), 0); let y = 4; col.forEach((x) => { const h = Math.max(4, ((x.value || 0.3) / tot) * 88); pos[x.id] = [4 + ci * (62 / Math.max(1, cols.length - 1)), y, h]; y += h + 92 / col.length / 8; }); });
  return (
    <Stage ratio="16 / 10">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        {items.filter((x) => x.parent && pos[x.parent] && pos[x.id]).map((x, i) => { const [x0, y0, h0] = pos[x.parent], [x1, y1, h1] = pos[x.id]; const w = Math.min(h1, h0); return <path key={x.id} d={`M${x0 + 3} ${y0 + h0 / 2} C${(x0 + x1) / 2} ${y0 + h0 / 2} ${(x0 + x1) / 2} ${y1 + h1 / 2} ${x1} ${y1 + h1 / 2}`} fill="none" stroke={PALETTE[i % PALETTE.length]} strokeOpacity="0.75" strokeWidth={Math.max(1.5, w * 0.8)} />; })}
        {Object.entries(pos).map(([id, [x, y, h]]) => <rect key={id} x={x} y={y} width="3" height={h} fill="#000" />)}
      </svg>
      {Object.entries(pos).map(([id, [x, y, h]]) => { const it = items.find((i) => i.id === id); return <div key={id} className="absolute -translate-y-1/2" style={{ left: x + 4 + '%', top: y + h / 2 + '%', maxWidth: '24%' }}><Chip it={it} ctx={ctx} /></div>; })}
    </Stage>
  );
}
function Subway({ items, ctx }) {
  const lines = {}; items.filter((x) => x.id !== 'c').forEach((x) => (lines[x.group || 'Main line'] = lines[x.group || 'Main line'] || []).push(x));
  const L = Object.entries(lines).slice(0, 5);
  return (
    <div className="space-y-5 overflow-visible pb-2">
      {L.map(([name, st], li) => (
        <div key={name} className="flex min-w-max items-center">
          <span className="mr-3 w-28 shrink-0 truncate border-2 border-black px-1.5 py-0.5 font-mono text-[10px] font-black uppercase" style={{ background: PALETTE[li % PALETTE.length] }} title={name}>{name}</span>
          {st.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((it, i) => { const transfer = L.some(([n2, s2]) => n2 !== name && s2.some((y) => y.label === it.label)); return (
            <React.Fragment key={it.id}>
              {i > 0 && <span className="h-2 w-10 border-y-2 border-black" style={{ background: PALETTE[li % PALETTE.length] }} />}
              <div className="flex flex-col items-center gap-1"><span className={`size-5 rounded-full border-[3px] border-black ${transfer ? 'bg-white ring-2 ring-black' : 'bg-white'}`} /><Chip it={it} ctx={ctx} className="max-w-[130px]" /></div>
            </React.Fragment>); })}
        </div>))}
    </div>
  );
}
function Bracket({ items, ctx }) {
  const seeds = [...items].sort((a, b) => a.rank - b.rank || (a.order ?? 0) - (b.order ?? 0)).slice(0, 8);
  while (seeds.length < 8 && seeds.length) seeds.push(null);
  const order = [0, 7, 3, 4, 1, 6, 2, 5].map((i) => seeds[i]);
  const rounds = [order]; while (rounds[rounds.length - 1].length > 1) { const r = rounds[rounds.length - 1]; const nx = []; for (let i = 0; i < r.length; i += 2) { const a = r[i], b = r[i + 1]; nx.push(!a ? b : !b ? a : (a.rank < b.rank || (a.rank === b.rank && (a.order ?? 0) <= (b.order ?? 0)) ? a : b)); } rounds.push(nx); }
  return (
    <div className="flex gap-4 overflow-visible pb-2">
      {rounds.map((r, ri) => (
        <div key={ri} className="flex min-w-[150px] flex-col justify-around gap-2">
          <div className="font-mono text-[10px] font-black uppercase">{['Round 1', 'Semis', 'Final', 'Champion'][ri]}</div>
          {r.map((it, i) => <div key={i} className={`border-2 border-black p-1 ${ri === rounds.length - 1 ? 'bg-yellow-300 shadow-[3px_3px_0_0_#000]' : 'bg-white'}`}>{it ? <Chip it={it} ctx={ctx} className="!shadow-none" /> : <span className="font-mono text-[10px] text-neutral-400">bye</span>}</div>)}
        </div>))}
    </div>
  );
}
function Cloud({ items, ctx }) {
  const its = [...items].sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  const shuffled = its.map((x, i) => [x, (i * 7919) % its.length]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  return (
    <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-4 gap-y-2 p-4">
      {shuffled.map((it, i) => { const v = it.value ?? (5 - it.rank) / 4; const hidden = ctx.recall && !ctx.revealed.has(it.id); return (
        <button key={it.id} type="button" data-zoom data-zoom-id={it.id} onClick={() => ctx.onPick(it)} className={`atlas-chip font-black leading-none hover:underline ${ctx.selected === it.id ? 'underline decoration-blue-600 decoration-4' : ''}`}
          style={{ fontSize: 14 + v * 36, color: ['#000', '#2563EB', '#000', '#CA8A04', '#000', '#DB2777'][i % 6], transform: i % 5 === 3 ? 'rotate(-8deg)' : undefined }}>{hidden ? '· · ·' : it.label}</button>); })}
    </div>
  );
}

export function Atlas2D({ fid, data, ctx }) {
  const f = FORMAT[fid]; const { items, meta } = data;
  switch (f.family) {
    case 'zones': return <Zones fid={fid} items={items} ctx={ctx} />;
    case 'levels': return <Levels fid={fid} items={items} ctx={ctx} />;
    case 'grid': return <Grid fid={fid} items={items} meta={meta} ctx={ctx} />;
    case 'graph': return <Graph fid={fid} items={items} ctx={ctx} />;
    case 'cycle': return <Cycle items={items} ctx={ctx} />;
    case 'spiral': return <Spiral items={items} ctx={ctx} />;
    case 'line': return <Line fid={fid} items={items} meta={meta} ctx={ctx} />;
    case 'venn': return <Venn items={items} meta={meta} ctx={ctx} />;
    case 'bridge': return <Bridge items={items} meta={meta} ctx={ctx} />;
    case 'radar': return <Radar items={items} meta={meta} ctx={ctx} />;
    case 'sankey': return <Sankey items={items} ctx={ctx} />;
    case 'subway': return <Subway items={items} ctx={ctx} />;
    case 'bracket': return <Bracket items={items} ctx={ctx} />;
    case 'cloud': return <Cloud items={items} ctx={ctx} />;
    default: return <div className="p-6 font-mono text-xs font-black uppercase">This map is 3D only.</div>;
  }
}
