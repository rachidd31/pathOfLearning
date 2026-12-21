'use client';
// Sorting you can watch step by step, or do yourself by swapping bars.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { C, T, Stage, Btn, Controls } from './kit';

function trace(arr, algo) {
  const a = arr.slice(); const st = [{ arr: a.slice(), cmp: [], note: 'start' }];
  const cmp = (i, j) => st.push({ arr: a.slice(), cmp: [i, j], note: `compare ${a[i]} and ${a[j]}` });
  const sw = (i, j) => { [a[i], a[j]] = [a[j], a[i]]; st.push({ arr: a.slice(), cmp: [i, j], swap: true, note: `swap → ${a[i]}, ${a[j]}` }); };
  if (algo === 'insertion') { for (let i = 1; i < a.length; i++) for (let j = i; j > 0; j--) { cmp(j - 1, j); if (a[j - 1] > a[j]) sw(j - 1, j); else break; } }
  else if (algo === 'selection') { for (let i = 0; i < a.length - 1; i++) { let m = i; for (let j = i + 1; j < a.length; j++) { cmp(m, j); if (a[j] < a[m]) m = j; } if (m !== i) sw(i, m); } }
  else { for (let i = 0; i < a.length; i++) { let any = false; for (let j = 0; j < a.length - 1 - i; j++) { cmp(j, j + 1); if (a[j] > a[j + 1]) { sw(j, j + 1); any = true; } } if (!any) break; } }
  st.push({ arr: a.slice(), cmp: [], note: 'sorted' }); return st;
}
export default function ArraySort({ spec = {}, onState }) {
  const init = (spec.array || [5, 2, 8, 1, 9, 3, 7]).slice(0, 14).map(Number); const algo = spec.algorithm || 'bubble'; const mode = spec.mode === 'swap' ? 'swap' : 'watch';
  const steps = useMemo(() => trace(init, algo), [init.join(), algo]);
  const [k, setK] = useState(0); const [mine, setMine] = useState(init); const [pick, setPick] = useState(null); const [swaps, setSwaps] = useState(0); const [play, setPlay] = useState(false);
  const cur = mode === 'watch' ? steps[k] : { arr: mine, cmp: pick !== null ? [pick] : [] }; const arr = cur.arr;
  const sorted = arr.every((v, i) => i === 0 || arr[i - 1] <= v);
  const comparisons = steps.slice(0, k + 1).filter((s) => s.cmp.length).length;
  useEffect(() => { onState?.({ sorted, swaps: mode === 'swap' ? swaps : steps.slice(0, k + 1).filter((s) => s.swap).length, comparisons, step: k }); }, [sorted, swaps, k]);
  const t = useRef(0);
  useEffect(() => { if (!play) return; t.current = setInterval(() => setK((x) => { if (x >= steps.length - 1) { setPlay(false); return x; } return x + 1; }), 550); return () => clearInterval(t.current); }, [play, steps.length]);
  // stable identity for each bar so it slides to its new place
  const ids = useMemo(() => { const used = new Set(); const orig = init.map((v, i) => ({ v, id: i })); return arr.map((v) => { const o = orig.find((q) => q.v === v && !used.has(q.id)); used.add(o.id); return o.id; }); }, [arr.join()]);
  const Wd = 640, Hd = 260, pad = 24, bw = (Wd - 2 * pad) / arr.length, mx = Math.max(...init, 1);
  const click = (i) => { if (mode !== 'swap') return; if (pick === null) setPick(i); else { if (pick !== i) { const m = mine.slice(); [m[pick], m[i]] = [m[i], m[pick]]; setMine(m); setSwaps((s) => s + 1); } setPick(null); } };
  return (
    <Stage caption={spec.caption || (mode === 'swap' ? (sorted ? `Sorted in ${swaps} swaps!` : 'Click two bars to swap them. Sort from small to big.') : `${algo} sort · ${cur.note}`)} h={Hd}>
      <svg viewBox={`0 0 ${Wd} ${Hd}`} className="block w-full select-none">
        {init.map((v, id) => { const i = ids.indexOf(id); const val = arr[i]; const h = ((Hd - 2 * pad - 20) * val) / mx; const hot = cur.cmp.includes(i);
          return (
            <g key={id} style={{ transform: `translateX(${pad + i * bw}px)`, transition: `transform ${T(450)}`, cursor: mode === 'swap' ? 'pointer' : 'default' }} onClick={() => click(i)}>
              <rect x={bw * 0.1} width={bw * 0.8} y={Hd - pad - h} height={h} fill={sorted ? C.green : hot ? (cur.swap ? C.red : C.yellow) : C.blue} stroke={C.ink} strokeWidth={hot ? 3.5 : 2} style={{ transition: `fill ${T(200)}` }} />
              <text x={bw / 2} y={Hd - pad - h - 6} textAnchor="middle" fontSize="14" fontWeight="900">{val}</text>
            </g>); })}
      </svg>
      <Controls>
        {mode === 'watch' ? <>
          <Btn onClick={() => setK((x) => Math.max(0, x - 1))} disabled={k === 0}>◀ Back</Btn>
          <Btn onClick={() => setK((x) => Math.min(steps.length - 1, x + 1))} disabled={k >= steps.length - 1}>Step ▶</Btn>
          <Btn onClick={() => setPlay((p) => !p)} active={play}>{play ? 'Pause' : 'Play'}</Btn>
          <Btn onClick={() => { setPlay(false); setK(0); }}>Reset</Btn>
          <span className="ml-auto font-mono text-xs font-black">step {k}/{steps.length - 1} · {comparisons} comparisons</span>
        </> : <><Btn onClick={() => { setMine(init); setSwaps(0); setPick(null); }}>Reset</Btn><span className="ml-auto font-mono text-xs font-black">{swaps} swaps</span></>}
      </Controls>
    </Stage>);
}
