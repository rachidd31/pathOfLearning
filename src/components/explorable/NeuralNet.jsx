'use client';
// Neural network you can touch: drag weights and inputs, watch the forward pass, train it and watch the loss fall.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { C, T, Stage, Slider, Btn, Controls, fmt, clamp, rng } from './kit';

const ACT = {
  sigmoid: [(z) => 1 / (1 + Math.exp(-z)), (a) => a * (1 - a)],
  tanh: [Math.tanh, (a) => 1 - a * a],
  relu: [(z) => Math.max(0, z), (a) => (a > 0 ? 1 : 0)]
};
function init(layers, seed) {
  const r = rng(seed); const W = [], B = [];
  for (let l = 0; l < layers.length - 1; l++) { W.push(Array.from({ length: layers[l + 1] }, () => Array.from({ length: layers[l] }, () => +(r() * 2 - 1).toFixed(2)))); B.push(Array.from({ length: layers[l + 1] }, () => 0)); }
  return { W, B };
}
function forward(net, x, act) {
  const A = [x.slice()];
  net.W.forEach((Wl, l) => { const last = l === net.W.length - 1; const f = last ? ACT.sigmoid[0] : ACT[act][0]; A.push(Wl.map((row, j) => f(net.B[l][j] + row.reduce((s, w, i) => s + w * A[l][i], 0)))); });
  return A;
}
function trainStep(net, data, act, lr) {
  const gW = net.W.map((Wl) => Wl.map((r) => r.map(() => 0))), gB = net.B.map((b) => b.map(() => 0)); let loss = 0;
  for (const row of data) {
    const x = row.slice(0, net.W[0][0].length), y = row.slice(x.length); const A = forward(net, x, act); const L = net.W.length;
    let d = A[L].map((a, j) => { const e = a - (y[j] ?? 0); loss += e * e; return e * ACT.sigmoid[1](a); });
    for (let l = L - 1; l >= 0; l--) {
      d.forEach((dj, j) => { gB[l][j] += dj; A[l].forEach((ai, i) => { gW[l][j][i] += dj * ai; }); });
      if (l > 0) d = A[l].map((a, i) => net.W[l].reduce((s, row, j) => s + row[i] * d[j], 0) * ACT[act][1](a));
    }
  }
  const n = data.length || 1;
  return { net: { W: net.W.map((Wl, l) => Wl.map((r, j) => r.map((w, i) => w - (lr * gW[l][j][i]) / n))), B: net.B.map((b, l) => b.map((v, j) => v - (lr * gB[l][j]) / n)) }, loss: loss / n };
}
const lossOf = (net, data, act) => data.reduce((s, row) => { const x = row.slice(0, net.W[0][0].length), y = row.slice(x.length); const o = forward(net, x, act).at(-1); return s + o.reduce((a, v, j) => a + (v - (y[j] ?? 0)) ** 2, 0); }, 0) / (data.length || 1);

export default function NeuralNet({ spec = {}, onState, run = 0 }) {
  const layers = (spec.layers || [2, 3, 1]).map((n) => clamp(n | 0, 1, 6)).slice(0, 5);
  const act = ACT[spec.activation] ? spec.activation : 'sigmoid';
  const data = Array.isArray(spec.data) ? spec.data.slice(0, 40) : null;
  const [net, setNet] = useState(() => (spec.weights ? { W: spec.weights, B: spec.biases || spec.weights.map((Wl) => Wl.map(() => 0)) } : init(layers, spec.seed || 7)));
  const [x, setX] = useState(() => (spec.inputs || Array(layers[0]).fill(0.5)).slice(0, layers[0]));
  const [sel, setSel] = useState(spec.select ? spec.select.split('.').map(Number) : null); // [l, j, i]
  const [pulse, setPulse] = useState(-1); const [pt, setPt] = useState(0); /* pulse = layer whose signals travel, pt = 0..1 along the edges */ const [hist, setHist] = useState(() => (data ? [lossOf(net, data, act)] : [])); const [steps, setSteps] = useState(0);
  const A = useMemo(() => forward(net, x, act), [net, x, act]);
  const out = A.at(-1); const loss = data ? lossOf(net, data, act) : null;
  const editable = spec.editable === 'none' ? () => false : Array.isArray(spec.editable) ? (k) => spec.editable.includes(k) : () => true;
  useEffect(() => { onState?.({ output: out[0], outputs: out, loss: loss ?? undefined, steps, inputs: x, weight: sel ? net.W[sel[0]][sel[1]][sel[2]] : undefined }); }, [out[0], loss, steps, x.join(), sel && net.W[sel[0]][sel[1]][sel[2]]]);
  const timer = useRef(0);
  const forwardAnim = () => {
    cancelAnimationFrame(timer.current); const t0 = performance.now(); const per = 520; const L = layers.length - 1;
    const tick = (t) => { const e = (t - t0) / per; const l = Math.floor(e); if (l >= L) { setPulse(L); setPt(1); timer.current = requestAnimationFrame((t2) => (t2 - t0 > (L + 0.8) * per ? (setPulse(-1), setPt(0)) : tick(t2))); return; } setPulse(l); setPt(e - l); timer.current = requestAnimationFrame(tick); };
    timer.current = requestAnimationFrame(tick);
  };
  const run0 = useRef(run); useEffect(() => { if (run !== run0.current) { run0.current = run; forwardAnim(); } }, [run]);
  useEffect(() => () => cancelAnimationFrame(timer.current), []);
  const train = (n) => { if (!data) return; let cur = net, l = 0; const h = []; for (let k = 0; k < n; k++) { const r = trainStep(cur, data, act, spec.lr || 1); cur = r.net; l = r.loss; if (k % Math.max(1, n / 20 | 0) === 0) h.push(l); } setNet(cur); setSteps((s) => s + n); setHist((p) => [...p, ...h, lossOf(cur, data, act)].slice(-120)); };
  const reset = () => { const n = spec.weights ? { W: spec.weights, B: spec.biases || spec.weights.map((Wl) => Wl.map(() => 0)) } : init(layers, (spec.seed || 7) + steps); setNet(n); setSteps(0); setHist(data ? [lossOf(n, data, act)] : []); };
  // geometry
  const Wd = 640, Hd = 300, R = 19; const xs = layers.map((_, l) => 70 + (l * (Wd - 140)) / Math.max(1, layers.length - 1));
  const ys = (n) => Array.from({ length: n }, (_, j) => Hd / 2 + (j - (n - 1) / 2) * Math.min(64, (Hd - 60) / Math.max(1, n - 1)));
  const maxA = Math.max(1, ...A.flat().map(Math.abs));
  const names = spec.labels || {};
  const setW = (v) => setNet((p) => ({ ...p, W: p.W.map((Wl, l) => Wl.map((r, j) => r.map((w, i) => (sel && l === sel[0] && j === sel[1] && i === sel[2] ? v : w)))) }));
  return (
    <Stage caption={spec.caption || (data ? `${steps} training steps · loss ${fmt(loss, 3)}` : 'Click a connection to change its weight')} h={Hd}>
      <svg viewBox={`0 0 ${Wd} ${Hd}`} className="block w-full" role="img" aria-label="Neural network">
        {net.W.map((Wl, l) => Wl.map((row, j) => row.map((w, i) => {
          const x1 = xs[l] + R, y1 = ys(layers[l])[i], x2 = xs[l + 1] - R, y2 = ys(layers[l + 1])[j]; const on = sel && sel[0] === l && sel[1] === j && sel[2] === i; const k = `${l}.${j}.${i}`; const can = editable(k);
          const moving = pulse === l && pt < 1; const ease = 1 - Math.pow(1 - pt, 2);
          return (
            <g key={k} onClick={() => can && setSel([l, j, i])} style={{ cursor: can ? 'pointer' : 'default' }}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="14" />
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? C.ink : w >= 0 ? C.blue : C.red} strokeWidth={on ? 5 : 1 + Math.min(5, Math.abs(w) * 2.2)} strokeOpacity={on ? 1 : 0.25 + Math.min(0.7, Math.abs(w) * 0.4)} style={{ transition: `stroke-width ${T()}, stroke-opacity ${T()}` }} />
              {moving && <circle cx={x1 + (x2 - x1) * ease} cy={y1 + (y2 - y1) * ease} r={3 + 3 * Math.min(1, Math.abs(w) * A[l][i])} fill={C.yellow} stroke={C.ink} strokeWidth="1.5" />}
              {on && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 8} textAnchor="middle" fontSize="13" fontWeight="900" fontFamily="ui-monospace,monospace" paintOrder="stroke" stroke="#fff" strokeWidth="4">w = {fmt(w)}</text>}
            </g>);
        })))}
        {layers.map((n, l) => ys(n).map((y, j) => {
          const a = A[l][j]; const k = clamp(Math.abs(a) / maxA, 0, 1); const lit = pulse >= 0 && (pulse === l || (pulse === l - 1 && pt > 0.85));
          return (
            <g key={`${l}-${j}`} transform={`translate(${xs[l]},${y})`}>
              <circle r={R + (lit ? 5 : 0)} fill={`rgba(250,204,21,${0.08 + 0.92 * k})`} stroke={C.ink} strokeWidth={lit ? 3.5 : 2.5} style={{ transition: `r ${T(250)}, fill ${T()}` }} />
              <text y="4.5" textAnchor="middle" fontSize="12" fontWeight="800" fontFamily="ui-monospace,monospace">{fmt(a)}</text>
              {(l === 0 || l === layers.length - 1) && <text x={l === 0 ? -R - 8 : R + 8} y="4.5" textAnchor={l === 0 ? 'end' : 'start'} fontSize="12" fontWeight="700" fill="#555">{l === 0 ? names.inputs?.[j] || `x${j + 1}` : names.outputs?.[j] || (layers.at(-1) > 1 ? `y${j + 1}` : 'output')}</text>}
            </g>);
        }))}
        {layers.map((n, l) => <text key={`h${l}`} x={xs[l]} y={18} textAnchor="middle" fontSize="11" fontWeight="900" fontFamily="ui-monospace,monospace" fill="#888">{l === 0 ? 'INPUT' : l === layers.length - 1 ? 'OUTPUT' : `HIDDEN ${l}`}</text>)}
        {hist.length > 1 && (() => { const w = 130, h = 50, x0 = Wd - w - 8, y0 = Hd - h - 8; const mx = Math.max(...hist), mn = Math.min(...hist); return (
          <g><rect x={x0} y={y0} width={w} height={h} fill="#fff" stroke={C.ink} strokeWidth="2" /><text x={x0 + 4} y={y0 + 11} fontSize="9" fontWeight="900" fontFamily="ui-monospace,monospace">LOSS</text>
            <polyline fill="none" stroke={C.red} strokeWidth="2" points={hist.map((v, i) => `${x0 + 4 + (i * (w - 8)) / (hist.length - 1)},${y0 + h - 4 - ((v - mn) / (mx - mn || 1)) * (h - 16)}`).join(' ')} /></g>); })()}
      </svg>
      <Controls>
        {x.map((v, i) => (spec.inputEditable === false ? null : <Slider key={i} label={names.inputs?.[i] || `x${i + 1}`} value={v} min={spec.inputRange?.[0] ?? 0} max={spec.inputRange?.[1] ?? 1} onChange={(nv) => setX((p) => p.map((q, k) => (k === i ? nv : q)))} />))}
        {sel && <Slider label={`w ${sel.join('.')}`} value={net.W[sel[0]][sel[1]][sel[2]]} min={-3} max={3} color={C.ink} onChange={setW} />}
        <Btn onClick={forwardAnim}>▶ Forward pass</Btn>
        {data && <><Btn onClick={() => train(1)}>Train 1</Btn><Btn onClick={() => train(50)}>Train 50</Btn><Btn onClick={() => train(500)}>Train 500</Btn><Btn onClick={reset}>Reset</Btn></>}
        <span className="ml-auto font-mono text-xs font-black">output = {fmt(out[0], 3)}</span>
      </Controls>
    </Stage>);
}
