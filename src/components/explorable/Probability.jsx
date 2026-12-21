'use client';
// Chance you can run: flip/roll many times and watch frequencies approach the expected values.
import React, { useEffect, useMemo, useState } from 'react';
import { C, T, Stage, Btn, Controls, fmt, rng } from './kit';

export default function Probability({ spec = {}, onState }) {
  const dice = spec.dice ? Math.max(1, Math.min(3, spec.dice | 0)) : 0; const sides = spec.sides || 6;
  const base = useMemo(() => {
    if (dice) { const out = {}; const rec = (k, s) => { if (k === dice) { out[s] = (out[s] || 0) + 1; return; } for (let f = 1; f <= sides; f++) rec(k + 1, s + f); }; rec(0, 0); const tot = Math.pow(sides, dice); const keys = Object.keys(out).map(Number).sort((a, b) => a - b); return { labels: keys.map(String), probs: keys.map((k) => out[k] / tot) }; }
    const labels = (spec.outcomes || ['Heads', 'Tails']).slice(0, 12); const p = spec.probs && spec.probs.length === labels.length ? spec.probs : labels.map(() => 1 / labels.length); const s = p.reduce((a, b) => a + b, 0) || 1; return { labels, probs: p.map((x) => x / s) };
  }, [dice, sides, JSON.stringify(spec.outcomes), JSON.stringify(spec.probs)]);
  const [counts, setCounts] = useState(() => base.labels.map(() => 0)); const [last, setLast] = useState(null); const [r] = useState(() => rng(spec.seed || Date.now() % 100000));
  const n = counts.reduce((a, b) => a + b, 0);
  const draw = () => { let t = r(), i = 0; while (i < base.probs.length - 1 && t > base.probs[i]) { t -= base.probs[i]; i++; } return i; };
  const run = (k) => { const c = counts.slice(); let l = 0; for (let j = 0; j < k; j++) { l = draw(); c[l]++; } setCounts(c); setLast(l); };
  const freq = counts.map((c) => (n ? c / n : 0)); const dev = n ? Math.max(...freq.map((f, i) => Math.abs(f - base.probs[i]))) : 1;
  useEffect(() => { onState?.({ n, maxDeviation: dev, ...Object.fromEntries(base.labels.map((l, i) => [`freq_${l}`, freq[i]])) }); }, [n]);
  const Wd = 640, Hd = 300, pad = 34; const bw = (Wd - 2 * pad) / base.labels.length; const top = Math.max(0.25, ...base.probs, ...freq) * 1.15; const sy = (v) => Hd - pad - (v / top) * (Hd - 2 * pad);
  return (
    <Stage caption={spec.caption || `${n} trials · biggest gap from expected: ${fmt(dev * 100, 1)}%`} h={Hd}>
      <svg viewBox={`0 0 ${Wd} ${Hd}`} className="block w-full">
        <line x1={pad} x2={Wd - pad} y1={Hd - pad} y2={Hd - pad} stroke={C.ink} strokeWidth="2" />
        {base.labels.map((l, i) => { const x = pad + i * bw; return (
          <g key={l}>
            <rect x={x + bw * 0.15} width={bw * 0.7} y={sy(freq[i])} height={Hd - pad - sy(freq[i])} fill={last === i ? C.yellow : C.blue} stroke={C.ink} strokeWidth="2" style={{ transition: `y ${T()}, height ${T()}, fill ${T(200)}` }} />
            <line x1={x + bw * 0.08} x2={x + bw * 0.92} y1={sy(base.probs[i])} y2={sy(base.probs[i])} stroke={C.red} strokeWidth="3" strokeDasharray="7 4" />
            <text x={x + bw / 2} y={Hd - pad + 16} textAnchor="middle" fontSize="12" fontWeight="800">{l}</text>
            {n > 0 && <text x={x + bw / 2} y={sy(freq[i]) - 6} textAnchor="middle" fontSize="11" fontFamily="ui-monospace,monospace">{fmt(freq[i] * 100, 1)}%</text>}
          </g>); })}
        <text x={Wd - pad} y={16} textAnchor="end" fontSize="11" fontWeight="900" fill={C.red} fontFamily="ui-monospace,monospace">- - expected</text>
      </svg>
      <Controls>
        <Btn onClick={() => run(1)}>{dice ? 'Roll' : 'Run'} 1</Btn><Btn onClick={() => run(10)}>×10</Btn><Btn onClick={() => run(100)}>×100</Btn><Btn onClick={() => run(1000)}>×1000</Btn>
        <Btn onClick={() => { setCounts(base.labels.map(() => 0)); setLast(null); }}>Reset</Btn>
        {last !== null && <span className="ml-auto font-mono text-xs font-black">last: {base.labels[last]}</span>}
      </Controls>
    </Stage>);
}
