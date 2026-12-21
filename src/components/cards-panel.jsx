'use client';
// Cards tab (canvas): the session's card drafts. Edit, remove, rephrase, add image / audio, wrap up the session, then send to memory.
import React, { useRef, useState } from 'react';
import { Layers3, Trash2, RefreshCw, ImagePlus, Mic, Square, Send, Sparkles, Plus, X, Check } from 'lucide-react';
import { CARD_TYPES, imageToDataUrl, blobToDataUrl } from '@/lib/cards';

const inp = 'w-full border-2 border-black bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]';
const btn = 'inline-flex items-center gap-1.5 border-2 border-black px-2.5 py-1.5 font-mono text-[10px] font-black uppercase disabled:opacity-40';

function Recorder({ onDone }) {
  const [rec, setRec] = useState(null); const chunks = useRef([]);
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); const r = new MediaRecorder(stream); chunks.current = [];
      r.ondataavailable = (e) => chunks.current.push(e.data);
      r.onstop = async () => { stream.getTracks().forEach((t) => t.stop()); const b = new Blob(chunks.current, { type: r.mimeType || 'audio/webm' }); if (b.size < 1.5e6) onDone(await blobToDataUrl(b)); setRec(null); };
      r.start(); setRec(r); setTimeout(() => r.state === 'recording' && r.stop(), 60000);
    } catch (e) { alert('Microphone not available.'); }
  };
  return rec ? <button type="button" onClick={() => rec.stop()} className={btn + ' bg-red-200'}><Square size={11} />Stop</button>
    : <button type="button" onClick={start} className={btn + ' bg-white hover:bg-[var(--cs-accent)]'} title="Record a voice note (max 60 s)"><Mic size={11} />Record</button>;
}

function CardEditor({ c, api, busy }) {
  const [ask, setAsk] = useState(''); const imgIn = useRef(null); const audIn = useRef(null);
  const set = (patch) => api.update(c.id, patch);
  const addMedia = (m) => set({ media: [...(c.media || []), m] });
  return (
    <li className={`border-2 border-black bg-white shadow-[3px_3px_0_0_#000] ${c.off ? 'opacity-50' : ''}`}>
      <div className="flex items-center gap-2 border-b-2 border-black bg-[var(--cs-bg)] px-2 py-1.5">
        <input type="checkbox" checked={!c.off} onChange={(e) => set({ off: !e.target.checked })} aria-label="Send this card" className="size-4 accent-black" />
        <select value={c.type} onChange={(e) => set({ type: e.target.value })} aria-label="Card type" className="border-2 border-black bg-white px-1 py-0.5 font-mono text-[10px] font-black uppercase">
          {CARD_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {c.concept && <span className="truncate font-mono text-[10px] font-bold uppercase text-neutral-500">{c.concept}</span>}
        <button type="button" onClick={() => api.remove(c.id)} aria-label="Remove card" className="ml-auto grid size-7 place-items-center border-2 border-black bg-white hover:bg-red-200"><Trash2 size={13} /></button>
      </div>
      <div className="space-y-2 p-2.5">
        <label className="block"><span className="font-mono text-[9px] font-black uppercase text-neutral-500">Front</span><textarea rows={2} value={c.front} onChange={(e) => set({ front: e.target.value })} className={inp} /></label>
        {c.type === 'qcm' && c.options ? (
          <div><span className="font-mono text-[9px] font-black uppercase text-neutral-500">Options (click the right one)</span>
            {c.options.map((o, i) => (
              <div key={i} className="mt-1 flex gap-1.5">
                <button type="button" onClick={() => set({ answer: i })} aria-label={`Mark option ${i + 1} correct`} className={`grid size-8 shrink-0 place-items-center border-2 border-black ${c.answer === i ? 'bg-emerald-300' : 'bg-white'}`}>{c.answer === i ? <Check size={13} /> : 'ABCDEF'[i]}</button>
                <input value={o} onChange={(e) => set({ options: c.options.map((x, k) => (k === i ? e.target.value : x)) })} className={inp} />
              </div>))}
          </div>
        ) : <label className="block"><span className="font-mono text-[9px] font-black uppercase text-neutral-500">Back</span><textarea rows={2} value={c.back} onChange={(e) => set({ back: e.target.value })} className={inp} /></label>}
        <label className="block"><span className="font-mono text-[9px] font-black uppercase text-neutral-500">Hint / memory trick</span><input value={c.hint || ''} onChange={(e) => set({ hint: e.target.value })} className={inp} /></label>
        {(c.media || []).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {c.media.map((m, i) => (
              <div key={i} className="relative border-2 border-black bg-white p-1">
                {m.kind === 'image' ? <img src={m.src} alt="" className="h-20 w-auto" /> : <audio controls src={m.src} className="h-8 w-52" />}
                <button type="button" onClick={() => set({ media: c.media.filter((_, k) => k !== i) })} aria-label="Remove attachment" className="absolute -right-2 -top-2 grid size-5 place-items-center border-2 border-black bg-white hover:bg-red-200"><X size={10} /></button>
              </div>))}
          </div>)}
        <div className="flex flex-wrap items-center gap-1.5">
          <input ref={imgIn} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) addMedia({ kind: 'image', src: await imageToDataUrl(f) }); e.target.value = ''; }} />
          <input ref={audIn} type="file" accept="audio/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f && f.size < 1.5e6) addMedia({ kind: 'audio', src: await blobToDataUrl(f) }); else if (f) alert('Audio too large (max 1.5 MB).'); e.target.value = ''; }} />
          <button type="button" onClick={() => imgIn.current?.click()} className={btn + ' bg-white hover:bg-[var(--cs-accent)]'}><ImagePlus size={11} />Image</button>
          <button type="button" onClick={() => audIn.current?.click()} className={btn + ' bg-white hover:bg-[var(--cs-accent)]'}><Plus size={11} />Audio</button>
          <Recorder onDone={(src) => addMedia({ kind: 'audio', src })} />
          <span className="ml-auto flex items-center gap-1">
            <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="e.g. simpler, in French…" aria-label="How to rephrase" className="w-40 border-2 border-black px-1.5 py-1 text-xs" />
            <button type="button" disabled={busy} onClick={() => { api.rephrase(c.id, ask); setAsk(''); }} className={btn + ' bg-white hover:bg-[var(--cs-accent)]'}><RefreshCw size={11} />Rephrase</button>
          </span>
        </div>
      </div>
    </li>
  );
}

export function CardsPanel({ cards = [], topic, folder, setFolder, api, busy, sent }) {
  const [ask, setAsk] = useState(''); const [count, setCount] = useState(12);
  const on = cards.filter((c) => !c.off);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-2 border-b-2 border-black bg-white p-3">
        <div className="flex items-center gap-2">
          <Layers3 size={16} /><span className="font-black">Cards for memory</span>
          <span className="font-mono text-[10px] font-bold uppercase text-neutral-500">{cards.length} draft{cards.length === 1 ? '' : 's'}{topic ? ` · ${topic}` : ''}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="What do you want? e.g. focus on formulas, harder QCM…" aria-label="Instructions for the wrap-up" className="min-w-0 flex-1 border-2 border-black px-2 py-1.5 text-sm" />
          <select value={count} onChange={(e) => setCount(+e.target.value)} aria-label="How many cards" className="border-2 border-black bg-white px-1 py-1.5 text-sm font-bold">{[6, 12, 20, 30].map((n) => <option key={n} value={n}>{n} cards</option>)}</select>
          <button type="button" disabled={busy} onClick={() => api.wrap(ask, count)} className={btn + ' bg-black text-[var(--cs-accent)]'}>{busy ? <span className="cs-build-square" /> : <Sparkles size={12} />}Wrap up session</button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--cs-bg)] p-3">
        {busy && <div className="mb-3 flex items-center gap-2 border-2 border-dashed border-black bg-white px-3 py-2"><span className="cs-build-square" /><span className="cs-shimmer font-mono text-[11px] font-black uppercase">Making cards…</span></div>}
        {!cards.length && !busy && (
          <div className="border-2 border-dashed border-black bg-white p-6 text-center">
            <p className="font-black">No cards yet.</p>
            <p className="mt-1 text-sm text-neutral-600">Click <b>Wrap up session</b>, press 🧠 under an answer, right-click a word → Memorize, or type “wrap up” in the chat.</p>
          </div>)}
        <ul className="space-y-3">{cards.map((c) => <CardEditor key={c.id} c={c} api={api} busy={busy} />)}</ul>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t-2 border-black bg-white p-3">
        <label className="flex min-w-0 flex-1 items-center gap-1.5 font-mono text-[10px] font-black uppercase">Folder
          <input value={folder} onChange={(e) => setFolder(e.target.value)} aria-label="Folder in the memory workspace" className="min-w-0 flex-1 border-2 border-black px-2 py-1.5 font-sans text-sm normal-case" />
        </label>
        {cards.length > 0 && <button type="button" onClick={api.clear} className={btn + ' bg-white hover:bg-red-200'}><Trash2 size={11} />Clear</button>}
        <button type="button" disabled={!on.length || busy} onClick={api.send} className={btn + ' bg-[var(--cs-accent)] shadow-[2px_2px_0_0_#000]'}><Send size={12} />Send {on.length} to memory</button>
        {sent && <a href={sent.href} target="mnemonic" className="w-full font-mono text-[10px] font-black uppercase underline">✓ {sent.n} cards sent to “{sent.folder}” · open memory →</a>}
      </div>
    </div>
  );
}
