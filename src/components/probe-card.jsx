'use client';
// Check question shown after a teaching turn (the "probe" of the learning loop).
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuiState } from '@assistant-ui/react';
import { Check, X, SkipForward } from 'lucide-react';
import { RichStatic } from '@/components/rich-text';

/** app provides: answer(messageId, { choice, ms, conf }), skip(messageId) */
export const ProbeContext = createContext(null);
const CONF = [['guess', 'Guessing'], ['unsure', 'Not sure'], ['sure', 'Sure']];

export function ProbeCard({ p }) {
  const api = useContext(ProbeContext);
  const id = useAuiState((s) => s.message.id);
  const t0 = useRef(Date.now()); const [conf, setConf] = useState(null);
  useEffect(() => { t0.current = Date.now(); }, [p.q]);
  const res = p.result; const done = !!res;
  if (p.loading) return (
    <div className="my-1 flex max-w-xl items-center gap-3 border-2 border-dashed border-black bg-white px-3 py-2.5" aria-busy="true">
      <span className="cs-build-square" aria-hidden="true" /><span className="cs-shimmer font-mono text-[11px] font-black uppercase">Preparing a quick check…</span>
    </div>);
  return (
    <div className="my-1 max-w-xl border-2 border-black bg-white shadow-[3px_3px_0_0_#000]" data-learn-term={p.title}>
      <div className="flex items-center gap-2 border-b-2 border-black bg-[var(--cs-accent)] px-3 py-1.5">
        <span className="font-mono text-[10px] font-black uppercase tracking-wider">Quick check</span>
        <span className="truncate font-mono text-[10px] font-bold uppercase text-black/60">· {p.title}</span>
        {done && !res.skipped && <span className={`ml-auto flex items-center gap-1 border border-black px-1.5 font-mono text-[10px] font-black uppercase ${res.pass ? 'bg-emerald-300' : 'bg-red-300'}`}>{res.pass ? <Check size={11} /> : <X size={11} />}{res.pass ? 'Right' : 'Not yet'}</span>}
        {done && res.skipped && <span className="ml-auto font-mono text-[10px] font-black uppercase text-black/60">Skipped</span>}
      </div>
      <div className="px-3 py-2.5">
        <div className="font-semibold"><RichStatic text={p.q} /></div>
        {!done && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="How sure are you?">
            <span className="font-mono text-[9px] font-black uppercase text-neutral-500">How sure?</span>
            {CONF.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={conf === k} onClick={() => setConf(conf === k ? null : k)} className={`border border-black px-1.5 py-0.5 font-mono text-[9px] font-black uppercase ${conf === k ? 'bg-black text-white' : 'bg-white hover:bg-neutral-100'}`}>{l}</button>)}
          </div>)}
        <ol className="mt-2 grid gap-1.5">
          {p.options.map((o, i) => {
            const isAns = i === p.answer, chosen = done && res.choice === i;
            const tone = !done ? 'bg-white hover:bg-[var(--cs-accent)]' : isAns ? 'bg-emerald-200' : chosen ? 'bg-red-200' : 'bg-white opacity-60';
            return (
              <li key={i}>
                <button type="button" disabled={done} onClick={() => api?.answer(id, { choice: i, ms: Date.now() - t0.current, conf })}
                  className={`flex w-full items-start gap-2 border-2 border-black px-2.5 py-1.5 text-left text-sm ${tone} disabled:cursor-default`}>
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center border border-black bg-white font-mono text-[10px] font-black">{'ABCD'[i]}</span>
                  <span className="min-w-0 flex-1"><RichStatic text={o} marks={false} /></span>
                  {done && isAns && <Check size={15} className="mt-0.5 shrink-0" />}
                  {chosen && !isAns && <X size={15} className="mt-0.5 shrink-0" />}
                </button>
              </li>);
          })}
        </ol>
        {done && !res.skipped && p.why && <p className="mt-2 border-l-4 border-black pl-2 text-sm"><b>Why:</b> {p.why}</p>}
        {done && !res.skipped && <p className="mt-1.5 font-mono text-[10px] font-bold uppercase text-neutral-500">{res.pass ? 'It will come back in a few days to check it stuck.' : 'The tutor will explain it another way.'}</p>}
        {!done && <div className="mt-2 flex justify-end"><button type="button" onClick={() => api?.skip(id)} className="flex items-center gap-1 font-mono text-[10px] font-black uppercase text-neutral-500 hover:text-black"><SkipForward size={11} />Skip</button></div>}
      </div>
    </div>
  );
}
