'use client';
// Vectors you drag by the tip: sum, difference, dot product, angle, projection.
import React, { useEffect, useRef, useState } from 'react';
import { C, Stage, fmt, clamp } from './kit';

export default function Vectors({ spec = {}, onState }) {
  const init = (spec.vectors || [{ id: 'a', x: 3, y: 1 }, { id: 'b', x: 1, y: 2 }]).slice(0, 3);
  const [v, setV] = useState(() => Object.fromEntries(init.map((q) => [q.id, [q.x, q.y]])));
  const R = spec.range || 5; const Wd = 640, Hd = 340; const u = Math.min((Wd - 40) / (2 * R * (Wd / Hd)), (Hd - 40) / (2 * R)) ; const S = Math.min(Wd, Hd) / (2 * R + 1);
  const cx = Wd / 2, cy = Hd / 2; const P = ([x, y]) => [cx + x * S, cy - y * S];
  const show = new Set(spec.show || ['sum']);
  const ids = init.map((q) => q.id); const a = v[ids[0]], b = v[ids[1]] || [0, 0];
  const sum = [a[0] + b[0], a[1] + b[1]], diff = [a[0] - b[0], a[1] - b[1]], dot = a[0] * b[0] + a[1] * b[1];
  const la = Math.hypot(...a), lb = Math.hypot(...b); const ang = la && lb ? (Math.acos(clamp(dot / (la * lb), -1, 1)) * 180) / Math.PI : 0;
  const proj = lb ? [(dot / (lb * lb)) * b[0], (dot / (lb * lb)) * b[1]] : [0, 0];
  useEffect(() => { onState?.({ ...Object.fromEntries(ids.flatMap((k) => [[k + 'x', v[k][0]], [k + 'y', v[k][1]], [k + 'len', Math.hypot(...v[k])]])), dot, angle: ang, sumx: sum[0], sumy: sum[1] }); }, [JSON.stringify(v)]);
  const svg = useRef(null); const drag = useRef(null);
  const move = (e) => { if (!drag.current) return; const r = svg.current.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * Wd, py = ((e.clientY - r.top) / r.height) * Hd; const snap = spec.snap === false ? 0.01 : 0.5; const q = (n) => Math.round(n / snap) * snap; setV((s) => ({ ...s, [drag.current]: [clamp(q((px - cx) / S), -R, R), clamp(q((cy - py) / S), -R, R)] })); };
  const COL = [C.blue, C.red, C.green];
  const arrow = (from, to, color, w = 4, dash) => { const [x1, y1] = P(from), [x2, y2] = P(to); const ang = Math.atan2(y2 - y1, x2 - x1); const hx = x2 - 14 * Math.cos(ang), hy = y2 - 14 * Math.sin(ang); return <g><line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={w} strokeDasharray={dash} /><polygon points={`${x2},${y2} ${hx - 7 * Math.sin(ang)},${hy + 7 * Math.cos(ang)} ${hx + 7 * Math.sin(ang)},${hy - 7 * Math.cos(ang)}`} fill={color} /></g>; };
  return (
    <Stage caption={spec.caption || `Drag the arrow tips · a·b = ${fmt(dot)} · angle = ${fmt(ang, 0)}°`} h={Hd}>
      <svg ref={svg} viewBox={`0 0 ${Wd} ${Hd}`} className="block w-full touch-none select-none" onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerLeave={() => (drag.current = null)}>
        {Array.from({ length: 2 * Math.ceil(Wd / S / 2) + 1 }, (_, i) => i - Math.ceil(Wd / S / 2)).map((k) => <line key={'x' + k} x1={cx + k * S} x2={cx + k * S} y1={0} y2={Hd} stroke={k ? '#eee' : C.ink} strokeWidth={k ? 1 : 1.5} />)}
        {Array.from({ length: 2 * Math.ceil(Hd / S / 2) + 1 }, (_, i) => i - Math.ceil(Hd / S / 2)).map((k) => <line key={'y' + k} y1={cy + k * S} y2={cy + k * S} x1={0} x2={Wd} stroke={k ? '#eee' : C.ink} strokeWidth={k ? 1 : 1.5} />)}
        {show.has('sum') && ids.length > 1 && <>{arrow(a, sum, C.red, 2, '6 4')}{arrow([0, 0], sum, C.purple, 4)}<text x={P(sum)[0] + 8} y={P(sum)[1] - 8} fontSize="13" fontWeight="900" fill={C.purple}>a+b</text></>}
        {show.has('difference') && ids.length > 1 && <>{arrow(b, a, C.orange, 3, '6 4')}<text x={(P(a)[0] + P(b)[0]) / 2 + 6} y={(P(a)[1] + P(b)[1]) / 2} fontSize="13" fontWeight="900" fill={C.orange}>a−b</text></>}
        {show.has('projection') && ids.length > 1 && <>{arrow([0, 0], proj, C.yellow, 6)}<line x1={P(a)[0]} y1={P(a)[1]} x2={P(proj)[0]} y2={P(proj)[1]} stroke="#888" strokeDasharray="4 3" /></>}
        {ids.map((k, i) => <g key={k}>{arrow([0, 0], v[k], COL[i])}<circle cx={P(v[k])[0]} cy={P(v[k])[1]} r="11" fill="#fff" fillOpacity="0.01" stroke={COL[i]} strokeWidth="2.5" style={{ cursor: 'grab' }} onPointerDown={(e) => { drag.current = k; e.currentTarget.setPointerCapture?.(e.pointerId); }} /><text x={P(v[k])[0] + 12} y={P(v[k])[1] + 16} fontSize="14" fontWeight="900" fill={COL[i]}>{k} ({fmt(v[k][0], 1)}, {fmt(v[k][1], 1)})</text></g>)}
      </svg>
    </Stage>);
}
