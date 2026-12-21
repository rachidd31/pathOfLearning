'use client';
// Brilliant-style lesson: one idea per screen → touch the widget → predict / reach a goal → instant feedback → continue.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RichStatic } from '@/components/rich-text';
import { C } from './kit';
import NeuralNet from './NeuralNet';
import FunctionPlot from './FunctionPlot';
import Vectors from './Vectors';
import Probability from './Probability';
import ArraySort from './ArraySort';
import GraphPath from './GraphPath';

export const WIDGETS = { 'neural-net': NeuralNet, 'function-plot': FunctionPlot, vectors: Vectors, probability: Probability, 'array-sort': ArraySort, 'graph-path': GraphPath };
const OPS = { '>': (a, b) => a > b, '>=': (a, b) => a >= b, '<': (a, b) => a < b, '<=': (a, b) => a <= b, '=': (a, b) => Math.abs(a - b) < 1e-6, '~': (a, b) => Math.abs(a - b) <= Math.max(0.05, Math.abs(b) * 0.05), '==': (a, b) => a === b };
const checkGoal = (c, st) => { if (!c || !st) return false; const all = Array.isArray(c) ? c : [c]; return all.every((q) => { const v = st[q.key]; return v !== undefined && (OPS[q.op || '>='] || OPS['>='])(typeof v === 'boolean' ? v : Number(v), q.value); }); };

export default function LessonPlayer({ lesson, onDone }) {
  const steps = lesson.steps || []; const [i, setI] = useState(0); const s = steps[i] || {};
  const [state, setState] = useState(null); const [pick, setPick] = useState(null); const [tries, setTries] = useState(0); const [ok, setOk] = useState(false); const [shake, setShake] = useState(0); const [run, setRun] = useState(0);
  const score = useRef({ asked: 0, first: 0 }); const counted = useRef(new Set()); const [finished, setFinished] = useState(false);
  const ask = s.ask; const goal = ask?.kind === 'goal';
  // the widget shown on this screen: its own, or the last one defined before (keeps what the learner did)
  const wIdx = useMemo(() => { for (let k = i; k >= 0; k--) if (steps[k].widget) return k; return -1; }, [i]);
  const W = wIdx >= 0 ? steps[wIdx].widget : null; const Comp = W ? WIDGETS[W.type] : null;
  useEffect(() => { setPick(null); setTries(0); setOk(!ask); setShake(0); if (ask && !counted.current.has(i)) { counted.current.add(i); score.current.asked++; } }, [i]);
  useEffect(() => { if (goal && !ok && checkGoal(ask.check, state)) { setOk(true); if (tries === 0 && !counted.current.has('f' + i)) { counted.current.add('f' + i); score.current.first++; } } }, [state]);
  const choose = (k) => {
    if (ok) return; setPick(k);
    if (k === ask.answer) { setOk(true); if (tries === 0 && !counted.current.has('f' + i)) { counted.current.add('f' + i); score.current.first++; } if (s.reveal) setRun((r) => r + 1); }
    else { setTries((t) => t + 1); setShake((x) => x + 1); }
  };
  const canGo = ok || tries >= 2;
  const next = () => { if (i < steps.length - 1) setI(i + 1); else { setFinished(true); onDone?.(score.current); } };
  useEffect(() => { const k = (e) => { if (e.key === 'Enter' && canGo && !(e.target instanceof HTMLTextAreaElement)) next(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
  if (finished) {
    const { asked, first } = score.current;
    return (
      <div className="mx-auto max-w-xl p-6 text-center">
        <div className="cs-pop mx-auto grid size-24 place-items-center border-2 border-black bg-[var(--cs-accent,#FACC15)] text-4xl shadow-[4px_4px_0_0_#000]">★</div>
        <h2 className="mt-4 text-2xl font-black">{lesson.title}: done</h2>
        <p className="mt-1 text-neutral-600">{asked ? `${first}/${asked} right on the first try` : 'Lesson complete'}</p>
        <div className="mt-4 flex justify-center gap-2">
          <button type="button" onClick={() => { score.current = { asked: 0, first: 0 }; counted.current = new Set(); setFinished(false); setI(0); }} className="border-2 border-black bg-white px-4 py-2 font-mono text-xs font-black uppercase shadow-[3px_3px_0_0_#000]">Replay</button>
        </div>
      </div>);
  }
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      <div className="flex items-center gap-1.5" aria-label={`Step ${i + 1} of ${steps.length}`}>
        {steps.map((_, k) => <div key={k} className="h-2.5 flex-1 border-2 border-black" style={{ background: k < i ? C.green : k === i ? 'var(--cs-accent,#FACC15)' : '#fff', transition: 'background 300ms' }} />)}
      </div>
      {s.title && <h2 className="text-xl font-black leading-tight">{s.title}</h2>}
      {s.text && <div className="text-[15px]"><RichStatic text={s.text} marks={false} /></div>}
      {Comp && (() => {
        // a question that predicts something not on screen yet must not be read off an older experiment
        const carried = wIdx !== i; const predicting = ask && !goal && !ok;
        if (!carried && W.hideUntilAnswered && predicting) return (
          <div className="grid h-48 place-items-center border-2 border-dashed border-black bg-white text-center">
            <div><div className="text-3xl">🔮</div><div className="mt-1 font-mono text-xs font-black uppercase">Predict first — the experiment appears when you answer</div></div>
          </div>);
        return (
          <div className="relative">
            {carried && predicting && <div className="mb-1 inline-block border-2 border-black bg-white px-2 py-0.5 font-mono text-[10px] font-black uppercase">Previous experiment · {steps[wIdx].title || 'for reference'}</div>}
            <div className={carried && predicting ? 'pointer-events-none opacity-40 grayscale' : ''} style={{ transition: 'opacity 300ms' }}><Comp key={wIdx} spec={W} onState={setState} run={run} /></div>
          </div>);
      })()}
      {W && !Comp && <p className="border-2 border-black bg-red-50 p-2 text-sm">Unknown widget “{W.type}”.</p>}
      {ask && (
        <div key={`${i}-${shake}`} className={`border-2 border-black p-3 shadow-[3px_3px_0_0_#000] ${ok ? 'cs-pop bg-emerald-50' : shake ? 'cs-shake bg-white' : 'bg-white'}`}>
          <div className="font-bold"><RichStatic text={ask.q || (goal ? 'Reach the goal' : 'Predict')} marks={false} /></div>
          {!goal && <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {(ask.options || []).map((o, k) => { const right = ok && k === ask.answer, wrong = pick === k && k !== ask.answer, shown = !ok && tries >= 2 && k === ask.answer;
              return <button key={k} type="button" onClick={() => choose(k)} disabled={ok} className={`border-2 border-black px-3 py-2 text-left text-sm font-semibold transition-colors ${right || shown ? 'bg-emerald-300' : wrong ? 'bg-red-200' : 'bg-white hover:bg-yellow-100'}`}><RichStatic text={o} marks={false} /></button>; })}
          </div>}
          {goal && !ok && <div className="mt-2 flex items-center gap-2 font-mono text-xs font-black uppercase text-neutral-500"><span className="cs-build-square" />Try it in the widget above<span className="ml-auto flex gap-3">{ask.hint && tries === 0 && <button type="button" className="underline" onClick={() => setTries(1)}>Hint</button>}<button type="button" className="underline" onClick={() => setTries((t) => Math.max(t, 1) + 1)}>Skip</button></span></div>}
          {!ok && tries > 0 && ask.hint && <p className="mt-2 text-sm text-neutral-700">💡 {ask.hint}</p>}
          {(ok || (!goal && tries >= 2) || (goal && tries >= 2)) && ask.explain && <div className="mt-2 border-t-2 border-black pt-2 text-sm"><b>{ok ? (tries === 0 ? 'Exactly. ' : 'Yes. ') : 'Answer: '}</b><RichStatic text={ask.explain} marks={false} /></div>}
        </div>)}
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => i > 0 && setI(i - 1)} disabled={i === 0} className="font-mono text-xs font-black uppercase underline disabled:opacity-30">Back</button>
        <button type="button" onClick={next} disabled={!canGo} className="border-2 border-black bg-black px-6 py-2.5 font-mono text-sm font-black uppercase text-[var(--cs-accent,#FACC15)] shadow-[3px_3px_0_0_var(--cs-accent,#FACC15)] transition-transform active:translate-y-px disabled:bg-neutral-300 disabled:text-neutral-500 disabled:shadow-none">{i < steps.length - 1 ? 'Continue' : 'Finish'}</button>
      </div>
    </div>);
}
