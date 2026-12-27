'use client';
// Interactive widget (plain HTML or manim-web): card in the chat + live view in the canvas.
// The page runs in a sandboxed iframe (no same-origin, CSP from the server); errors come back by postMessage
// and are sent to the model to fix (automatically up to 2 times).
import React, { useEffect, useRef, useState } from 'react';
import { MousePointerClick, Shapes, Maximize2, RotateCcw, Code2, Wrench, AlertTriangle } from 'lucide-react';
import { byokHeaders } from '@/lib/byok-client';

const btn = 'inline-flex items-center gap-1.5 border-2 border-black bg-white px-2.5 py-1 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] hover:bg-[var(--cs-accent)] disabled:opacity-40';
export const openWidget = (id, title) => window.dispatchEvent(new CustomEvent('cs-open-widget', { detail: { id, title } }));
const Icon = ({ kind, size = 16 }) => (kind === 'manim-web' ? <MousePointerClick size={size} /> : <Shapes size={size} />);

function useMeta(id, bump) {
  const [m, setM] = useState(null);
  useEffect(() => { let live = true; fetch(`/api/widgets/${id}?meta=1`).then((x) => x.json()).then((r) => live && setM(r)).catch(() => {}); return () => { live = false; }; }, [id, bump]);
  return m;
}

export function WidgetCard({ id }) {
  const m = useMeta(id, 0);
  // a widget made just now opens by itself (once)
  useEffect(() => {
    if (!m || m.missing) return; const k = 'cs.widgetOpened.' + id;
    try { if (Date.now() - m.at < 120000 && !sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); openWidget(id, m.title); } } catch (e) {}
  }, [m?.at]);
  if (m?.missing) return <p className="font-mono text-xs uppercase text-neutral-500">Widget not found</p>;
  return (
    <div className="my-2 flex max-w-xl items-center gap-3 border-2 border-black bg-white p-2.5 shadow-[3px_3px_0_0_#000]">
      <button type="button" onClick={() => m && openWidget(id, m.title)} title="Open in the canvas" className="grid size-14 shrink-0 place-items-center border-2 border-black bg-[var(--cs-second)] hover:bg-[var(--cs-accent)]"><Icon kind={m?.kind} size={24} /></button>
      <div className="min-w-0 flex-1">
        <div className="font-mono text-[10px] font-black uppercase text-neutral-500">{m ? (m.kind === 'manim-web' ? 'Manim web · interactive' : 'Interactive widget') : 'Loading…'}</div>
        <div className="truncate font-semibold">{m?.title || '…'}</div>
      </div>
      <button type="button" className={btn} disabled={!m} onClick={() => openWidget(id, m.title)}><Maximize2 size={12} />Open</button>
    </div>);
}

export function WidgetPanel({ id, title }) {
  const [bump, setBump] = useState(0); const m = useMeta(id, bump);
  const frame = useRef(null); const [err, setErr] = useState(''); const [state, setState] = useState('loading'); const [code, setCode] = useState(null);
  const autoFixed = useRef(0);
  const fix = async (message) => {
    setState('fixing');
    const r = await fetch(`/api/widgets/${id}`, { method: 'POST', headers: byokHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ error: message || err }) }).then((x) => x.json()).catch(() => ({ error: 'network' }));
    if (r.ok) { setErr(''); setCode(null); setState('loading'); setBump((b) => b + 1); } else { setState('error'); setErr((e) => e + `\n(${r.error})`); }
  };
  useEffect(() => {
    const on = (e) => {
      if (!frame.current || e.source !== frame.current.contentWindow || !e.data) return;
      if (e.data.type === 'cs-widget-ok') setState((s) => (s === 'loading' ? 'ok' : s));
      if (e.data.type === 'cs-widget-error') {
        const msg = String(e.data.message || 'error'); setErr(msg); setState('error');
        if (autoFixed.current < 2) { autoFixed.current++; fix(msg); }
      }
    };
    window.addEventListener('message', on); return () => window.removeEventListener('message', on);
  }, [id]);
  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b-2 border-black px-3 py-2">
        <Icon kind={m?.kind} /><b className="min-w-0 flex-1 truncate">{m?.title || title || 'Interactive'}</b>
        <span className="border-[1.5px] border-black bg-[var(--cs-second)] px-1.5 font-mono text-[10px] font-black uppercase">{m?.kind === 'manim-web' ? 'manim web' : 'html'}{m?.version > 1 ? ` · v${m.version}` : ''}</span>
        <button type="button" className={btn} onClick={() => { setErr(''); setState('loading'); setBump((b) => b + 1); }}><RotateCcw size={12} />Reload</button>
        <button type="button" className={btn} aria-pressed={!!code} onClick={async () => setCode(code ? null : await fetch(`/api/widgets/${id}?code=1`).then((x) => x.text()))}><Code2 size={12} />Code</button>
        {state === 'error' && <button type="button" className={btn} onClick={() => fix()}><Wrench size={12} />Fix it</button>}
      </div>
      {(state === 'fixing' || state === 'error') && (
        <div className={`flex items-start gap-2 border-b-2 border-black px-3 py-1.5 text-xs ${state === 'fixing' ? 'bg-yellow-100' : 'bg-red-100'}`}>
          {state === 'fixing' ? <><span className="cs-build-square" /><span className="cs-shimmer font-mono font-black uppercase">Fixing the widget…</span></>
            : <><AlertTriangle size={14} className="shrink-0" /><pre className="max-h-20 min-w-0 flex-1 overflow-auto whitespace-pre-wrap">{err.slice(-600)}</pre></>}
        </div>)}
      <div className="relative min-h-0 flex-1 bg-neutral-100">
        {m && !m.missing && <iframe key={`${m.version}-${bump}`} ref={frame} src={`/api/widgets/${id}?v=${m.version}-${bump}`} title={m.title} sandbox="allow-scripts allow-pointer-lock" className="absolute inset-0 h-full w-full border-0 bg-white" />}
        {state === 'loading' && <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 border-2 border-black bg-white px-2 py-1"><span className="cs-build-square" /><span className="cs-shimmer font-mono text-[10px] font-black uppercase">Loading…</span></div>}
      </div>
      {code && <pre className="max-h-[40%] overflow-auto border-t-2 border-black bg-black p-3 text-xs text-green-200">{code}</pre>}
    </div>);
}
