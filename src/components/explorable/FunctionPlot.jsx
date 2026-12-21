'use client';
// Function you can shape: sliders for parameters, a point to drag along the curve (tangent/slope), shaded area.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { C, T, Stage, Slider, Controls, fmt, clamp, safeCompile } from './kit';

const COLORS = [C.blue, C.red, C.green, C.purple, C.orange];
export default function FunctionPlot({ spec = {}, onState }) {
  const fns = (spec.fns || [{ fn: spec.fn || 'x^2', label: spec.label }]).slice(0, 4).map((f, i) => ({ ...f, f: safeCompile(f.fn), color: f.color || COLORS[i] }));
  const P = spec.params || {};
  const [vals, setVals] = useState(() => Object.fromEntries(Object.entries(P).map(([k, p]) => [k, p.value ?? p.min ?? 0])));
  const [xr, yr] = [spec.x || [-5, 5], spec.y || [-5, 5]];
  const [x0, setX0] = useState(spec.tangentAt ?? (spec.point ? spec.point : (xr[0] + xr[1]) / 2));
  const Wd = 640, Hd = 340, pad = 28;
  const sx = (x) => pad + ((x - xr[0]) / (xr[1] - xr[0])) * (Wd - 2 * pad), sy = (y) => Hd - pad - ((y - yr[0]) / (yr[1] - yr[0])) * (Hd - 2 * pad);
  const ix = (px) => xr[0] + ((px - pad) / (Wd - 2 * pad)) * (xr[1] - xr[0]);
  const ev = (f, x) => f({ ...vals, x });
  const paths = useMemo(() => fns.map((F) => { let d = '', pen = false; for (let k = 0; k <= 400; k++) { const x = xr[0] + (k / 400) * (xr[1] - xr[0]); const y = ev(F.f, x); if (!Number.isFinite(y) || y < yr[0] - (yr[1] - yr[0]) * 2 || y > yr[1] + (yr[1] - yr[0]) * 2) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`; pen = true; } return d; }), [JSON.stringify(vals), spec.fn, JSON.stringify(spec.fns)]);
  const F0 = fns[0]; const y0 = ev(F0.f, x0); const h = 1e-4; const slope = (ev(F0.f, x0 + h) - ev(F0.f, x0 - h)) / (2 * h);
  const area = useMemo(() => { if (!spec.area) return null; const [a, b] = spec.area.map((v) => (typeof v === 'string' ? vals[v] ?? Number(v) : v)); const n = 400; let s = 0; for (let k = 0; k < n; k++) { const x = a + ((k + 0.5) / n) * (b - a); s += ev(F0.f, x); } return { a, b, v: (s * (b - a)) / n }; }, [JSON.stringify(vals), spec.area]);
  useEffect(() => { onState?.({ ...vals, x: x0, y: y0, slope, area: area?.v }); }, [JSON.stringify(vals), x0, y0, slope, area?.v]);
  const svg = useRef(null); const drag = useRef(false);
  const move = (e) => { if (!drag.current || !svg.current) return; const r = svg.current.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * Wd; setX0(clamp(+ix(px).toFixed(2), xr[0], xr[1])); };
  const ticks = (a, b) => { const st = Math.pow(10, Math.floor(Math.log10((b - a) / 2))); const out = []; for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) out.push(+v.toFixed(6)); return out.length > 14 ? out.filter((_, i) => i % 2 === 0) : out; };
  const showPoint = spec.tangent !== false && (spec.tangentAt !== undefined || spec.point !== undefined || spec.tangent);
  return (
    <Stage caption={spec.caption || fns.map((f) => f.label || `y = ${f.fn}`).join('   ·   ')} h={Hd}>
      <svg ref={svg} viewBox={`0 0 ${Wd} ${Hd}`} className="block w-full touch-none select-none" onPointerMove={move} onPointerUp={() => (drag.current = false)} onPointerLeave={() => (drag.current = false)}>
        {ticks(xr[0], xr[1]).map((v) => <line key={'gx' + v} x1={sx(v)} x2={sx(v)} y1={pad} y2={Hd - pad} stroke="#eee" />)}
        {ticks(yr[0], yr[1]).map((v) => <line key={'gy' + v} y1={sy(v)} y2={sy(v)} x1={pad} x2={Wd - pad} stroke="#eee" />)}
        {xr[0] <= 0 && xr[1] >= 0 && <line x1={sx(0)} x2={sx(0)} y1={pad} y2={Hd - pad} stroke={C.ink} strokeWidth="1.5" />}
        {yr[0] <= 0 && yr[1] >= 0 && <line y1={sy(0)} y2={sy(0)} x1={pad} x2={Wd - pad} stroke={C.ink} strokeWidth="1.5" />}
        {ticks(xr[0], xr[1]).map((v) => v !== 0 && <text key={'tx' + v} x={sx(v)} y={clamp(sy(0) + 14, 14, Hd - 6)} textAnchor="middle" fontSize="10" fill="#777" fontFamily="ui-monospace,monospace">{v}</text>)}
        {ticks(yr[0], yr[1]).map((v) => v !== 0 && <text key={'ty' + v} x={clamp(sx(0) - 5, 22, Wd)} y={sy(v) + 3} textAnchor="end" fontSize="10" fill="#777" fontFamily="ui-monospace,monospace">{v}</text>)}
        {area && <path d={`M${sx(area.a)},${sy(0)} ${Array.from({ length: 81 }, (_, k) => { const x = area.a + (k / 80) * (area.b - area.a); return `L${sx(x)},${sy(clamp(ev(F0.f, x), yr[0] - 50, yr[1] + 50))}`; }).join(' ')} L${sx(area.b)},${sy(0)} Z`} fill={C.yellow} fillOpacity="0.45" stroke="none" />}
        {paths.map((d, i) => <path key={i} d={d} fill="none" stroke={fns[i].color} strokeWidth="3.5" strokeLinejoin="round" />)}
        {(spec.points || []).map(([px, py], i) => <circle key={'p' + i} cx={sx(px)} cy={sy(py)} r="6" fill={C.ink} />)}
        {showPoint && Number.isFinite(y0) && <>
          <line x1={sx(x0 - 2)} y1={sy(y0 - 2 * slope)} x2={sx(x0 + 2)} y2={sy(y0 + 2 * slope)} stroke={C.ink} strokeWidth="2" strokeDasharray="6 4" />
          <circle cx={sx(x0)} cy={sy(y0)} r="10" fill={C.yellow} stroke={C.ink} strokeWidth="3" style={{ cursor: 'ew-resize', transition: `r ${T(200)}` }} onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); }} />
          <text x={sx(x0) + 14} y={sy(y0) - 12} fontSize="12" fontWeight="900" fontFamily="ui-monospace,monospace" paintOrder="stroke" stroke="#fff" strokeWidth="4">x={fmt(x0)} y={fmt(y0)} slope={fmt(slope)}</text>
        </>}
        {area && <text x={Wd - pad} y={pad + 4} textAnchor="end" fontSize="13" fontWeight="900" fontFamily="ui-monospace,monospace" paintOrder="stroke" stroke="#fff" strokeWidth="4">area = {fmt(area.v, 3)}</text>}
      </svg>
      {Object.keys(P).length > 0 && <Controls>{Object.entries(P).map(([k, p]) => <Slider key={k} label={p.label || k} value={vals[k]} min={p.min ?? -5} max={p.max ?? 5} step={p.step ?? 0.05} onChange={(v) => setVals((s) => ({ ...s, [k]: v }))} />)}</Controls>}
    </Stage>);
}
