'use client';
// Review page: today's due concepts (FSRS cards from record.nodes) one at a time, plus a progress overview.
import React, { useMemo, useState } from 'react';
import { RotateCcw, Check, X, Eye, MessageSquare, Flame, CalendarClock, Brain, Trophy } from 'lucide-react';

const DAY = 864e5;
const dueAt = (n) => (n.card ? new Date(n.card.due).getTime() : Infinity);
const LEVEL = ['New', 'Heard of it', 'Can follow', 'Learned', 'Owned', 'Can teach'];

function Stat({ Icon, label, value, sub, tone = 'bg-white' }) {
  return (
    <div className={`border-2 border-black p-3 shadow-[3px_3px_0_0_#000] ${tone}`}>
      <div className="flex items-center gap-1.5 font-mono text-[10px] font-black uppercase"><Icon size={13} />{label}</div>
      <div className="mt-1 text-3xl font-black tabular-nums leading-none">{value}</div>
      {sub && <div className="mt-1 text-[11px] text-neutral-600">{sub}</div>}
    </div>
  );
}

export function ReviewView({ nodes = {}, log = [], tutor, onReview, onAsk }) {
  const now = Date.now();
  const withCards = Object.entries(nodes).filter(([, n]) => n.card);
  const due = withCards.filter(([, n]) => dueAt(n) <= now).sort((a, b) => dueAt(a[1]) - dueAt(b[1]));
  const week = withCards.filter(([, n]) => dueAt(n) > now && dueAt(n) <= now + 7 * DAY).length;
  const [i, setI] = useState(0); const [show, setShow] = useState(false); const [q, setQ] = useState({}); const [busy, setBusy] = useState(false); const [done, setDone] = useState(0);
  const cur = due[Math.min(i, due.length - 1)];
  const [id, node] = cur || [];

  // last 14 days of reviews
  const days = useMemo(() => Array.from({ length: 14 }, (_, k) => {
    const start = new Date(); start.setHours(0, 0, 0, 0); const s = start.getTime() - (13 - k) * DAY;
    const l = log.filter((x) => x.at >= s && x.at < s + DAY); return { s, n: l.length, ok: l.filter((x) => x.pass).length };
  }), [log]);
  const max = Math.max(1, ...days.map((d) => d.n));
  const streak = (() => { let n = 0; for (let k = days.length - 1; k >= 0; k--) { if (days[k].n) n++; else if (k === days.length - 1) continue; else break; } return n; })();
  const recent = log.filter((x) => x.at > now - 30 * DAY); const retention = recent.length ? Math.round((recent.filter((x) => x.pass).length / recent.length) * 100) : null;
  const byLevel = [0, 1, 2, 3, 4, 5].map((l) => Object.values(nodes).filter((n) => (n.level || 0) === l).length);

  const ask = async () => {
    if (!tutor || !node || q[id] || busy) return;
    setBusy(true);
    try {
      const j = await tutor.json(`Write ONE short recall question that tests real understanding of "${node.title}" (student level ${node.level || 0}/5: ${LEVEL[node.level || 0]}), and its short answer. Not a definition copy. Language of the title. Return ONLY JSON: {"question": string, "answer": string}`, { task: 'lens', modelTier: 'quick' });
      if (j?.question) setQ((p) => ({ ...p, [id]: { question: String(j.question).slice(0, 300), answer: String(j.answer || '').slice(0, 400) } }));
    } catch (e) {}
    setBusy(false);
  };
  const rate = (pass) => { onReview(id, pass); setShow(false); setDone((d) => d + 1); setI((x) => x); };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex items-end gap-3"><h2 className="flex items-center gap-2 text-2xl font-black"><RotateCcw size={22} />Review</h2><p className="pb-1 text-sm text-neutral-600">Spaced repetition: each concept comes back right before you would forget it.</p></div>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat Icon={CalendarClock} label="Due now" value={due.length} sub={`${week} more this week`} tone={due.length ? 'bg-yellow-300' : 'bg-white'} />
        <Stat Icon={Flame} label="Streak" value={streak} sub="days with a review" />
        <Stat Icon={Brain} label="Remembered" value={retention === null ? '—' : retention + '%'} sub="last 30 days" />
        <Stat Icon={Trophy} label="Learned" value={byLevel[3] + byLevel[4] + byLevel[5]} sub={`${byLevel[4] + byLevel[5]} owned · ${withCards.length} in review`} />
      </div>

      {/* the card */}
      {cur ? (
        <section aria-label="Review card" className="border-2 border-black bg-white shadow-[5px_5px_0_0_#000]">
          <div className="flex items-center border-b-2 border-black bg-black px-3 py-1.5 font-mono text-[10px] font-black uppercase text-yellow-300">
            <span className="flex-1">Card {Math.min(i, due.length - 1) + 1} of {due.length}{done ? ` · ${done} done this session` : ''}</span>
            <span>{LEVEL[node.level || 0]} · {Math.max(0, Math.round((now - dueAt(node)) / DAY))}d overdue</span>
          </div>
          <div className="space-y-4 p-6 text-center">
            <h3 className="text-3xl font-black">{node.title || id}</h3>
            {q[id] ? <p className="mx-auto max-w-xl text-lg font-semibold">{q[id].question}</p>
              : <p className="text-sm text-neutral-600">Explain it in your head (what it is, why it works, one example), then check.</p>}
            {!q[id] && tutor && <button type="button" onClick={ask} disabled={busy} className="border-2 border-black bg-white px-3 py-1.5 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] hover:bg-yellow-100 disabled:opacity-50">{busy ? 'Writing a question…' : 'Give me a question instead'}</button>}
            {!show ? (
              <div><button type="button" autoFocus onClick={() => setShow(true)} className="inline-flex items-center gap-2 border-2 border-black bg-yellow-300 px-5 py-2.5 font-mono text-sm font-black uppercase shadow-[3px_3px_0_0_#000] active:translate-y-0.5"><Eye size={16} />Check</button></div>
            ) : (
              <div className="space-y-3">
                {q[id]?.answer && <p className="mx-auto max-w-xl border-2 border-black bg-[var(--cs-bg)] p-3 text-left">{q[id].answer}</p>}
                <p className="font-mono text-[11px] font-black uppercase text-neutral-500">Did you get it right?</p>
                <div className="flex justify-center gap-3">
                  <button type="button" onClick={() => rate(false)} className="inline-flex items-center gap-2 border-2 border-black bg-red-300 px-5 py-2.5 font-mono text-sm font-black uppercase shadow-[3px_3px_0_0_#000] active:translate-y-0.5"><X size={16} />Forgot</button>
                  <button type="button" onClick={() => rate(true)} className="inline-flex items-center gap-2 border-2 border-black bg-emerald-300 px-5 py-2.5 font-mono text-sm font-black uppercase shadow-[3px_3px_0_0_#000] active:translate-y-0.5"><Check size={16} />Got it</button>
                </div>
                <button type="button" onClick={() => onAsk(`Help me re-learn “${node.title}”: short explanation, one example, then one question.`)} className="inline-flex items-center gap-1.5 font-mono text-[10px] font-black uppercase underline"><MessageSquare size={12} />Re-learn it with the tutor</button>
              </div>)}
          </div>
        </section>
      ) : (
        <section className="border-2 border-dashed border-black bg-white p-8 text-center">
          <Check size={28} className="mx-auto" />
          <p className="mt-2 text-lg font-black">{withCards.length ? 'Nothing due. You are up to date.' : 'No concepts in review yet.'}</p>
          <p className="mt-1 text-sm text-neutral-600">{withCards.length ? `Next one comes back ${withCards.length ? new Date(Math.min(...withCards.map(([, n]) => dueAt(n)))).toLocaleDateString() : ''}.` : 'A concept joins review once you learn it (level 3) in a chat with the tutor.'}</p>
        </section>
      )}

      {/* progress */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="border-2 border-black bg-white p-4 shadow-[3px_3px_0_0_#000]">
          <h3 className="font-mono text-[11px] font-black uppercase">Reviews · last 14 days</h3>
          <div className="mt-3 flex h-32 items-end gap-1" role="img" aria-label={`Reviews per day: ${days.map((d) => d.n).join(', ')}`}>
            {days.map((d) => (
              <div key={d.s} className="group relative flex flex-1 flex-col justify-end" style={{ height: '100%' }} title={`${new Date(d.s).toLocaleDateString()}: ${d.ok}/${d.n} remembered`}>
                <div className="border-2 border-black bg-red-300" style={{ height: ((d.n - d.ok) / max) * 100 + '%', borderBottomWidth: d.ok ? 0 : 2, display: d.n - d.ok ? 'block' : 'none' }} />
                <div className="border-2 border-black bg-emerald-300" style={{ height: (d.ok / max) * 100 + '%', display: d.ok ? 'block' : 'none' }} />
                {!d.n && <div className="h-0.5 bg-neutral-300" />}
              </div>))}
          </div>
          <div className="mt-1 flex justify-between font-mono text-[9px] font-bold uppercase text-neutral-500"><span>{new Date(days[0].s).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span><span className="flex gap-2"><span>■ <span className="text-emerald-600">remembered</span></span><span>■ <span className="text-red-500">forgot</span></span></span><span>today</span></div>
        </section>
        <section className="border-2 border-black bg-white p-4 shadow-[3px_3px_0_0_#000]">
          <h3 className="font-mono text-[11px] font-black uppercase">Concepts by level</h3>
          <ul className="mt-3 space-y-1.5">
            {LEVEL.map((name, l) => { const n = byLevel[l]; const tot = Math.max(1, Object.keys(nodes).length); return (
              <li key={name} className="flex items-center gap-2 text-xs">
                <span className="w-24 shrink-0 font-mono text-[10px] font-black uppercase">{l} · {name}</span>
                <span className="h-4 flex-1 border-2 border-black bg-[var(--cs-bg)]"><span className="block h-full bg-blue-500" style={{ width: (n / tot) * 100 + '%' }} /></span>
                <span className="w-6 text-right font-black tabular-nums">{n}</span>
              </li>); })}
          </ul>
        </section>
      </div>
      {due.length > 1 && <p className="font-mono text-[10px] font-bold uppercase text-neutral-500">Next: {due.slice(1, 6).map(([, n]) => n.title).join(' · ')}</p>}
    </div>
  );
}
