'use client';
// Shape the talent tree: presets, text/emoji, an uploaded picture (a map, a logo, a meme silhouette…), or a drawing.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PRESETS, DEFAULT_TWEAK, projector, outlinePath, textToR, imageToR, drawingToR } from '@/lib/tree-shapes';

const btn = 'border-2 border-black px-2 py-1 font-mono text-[10px] font-black uppercase shadow-[2px_2px_0_0_#000] active:translate-y-0.5 disabled:opacity-40';

function Thumb({ shape, active, label, onClick }) {
  const d = useMemo(() => outlinePath(projector(shape, 40)), [shape]);
  return (
    <button type="button" onClick={onClick} title={label} aria-pressed={active} className={`flex flex-col items-center gap-0.5 border-2 border-black p-1 ${active ? 'bg-yellow-300 shadow-[2px_2px_0_0_#000]' : 'bg-white hover:bg-yellow-100'}`}>
      <svg viewBox="-55 -55 110 110" className="size-10"><path d={d} fill="#000" /></svg>
      <span className="font-mono text-[9px] font-black uppercase leading-none">{label}</span>
    </button>
  );
}

const Slider = ({ label, value, min, max, step, onChange, fmt = (v) => v }) => (
  <label className="block">
    <div className="flex justify-between font-mono text-[10px] font-black uppercase"><span>{label}</span><span>{fmt(value)}</span></div>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="w-full accent-black" />
  </label>
);

function DrawPad({ onDone }) {
  const ref = useRef(null); const [pts, setPts] = useState([]); const drawing = useRef(false);
  useEffect(() => {
    const c = ref.current; const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#FAF9F2'; ctx.fillRect(0, 0, c.width, c.height);
    if (pts.length > 1) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * c.width, y * c.height) : ctx.moveTo(x * c.width, y * c.height))); ctx.closePath(); ctx.fillStyle = '#FACC15'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.stroke(); }
  }, [pts]);
  const at = (e) => { const r = ref.current.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  return (
    <div className="space-y-1.5">
      <canvas ref={ref} width="240" height="240" className="w-full touch-none border-2 border-black" style={{ aspectRatio: '1' }}
        onPointerDown={(e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); setPts([at(e)]); }}
        onPointerMove={(e) => { if (drawing.current) { const p = at(e); setPts((a) => (Math.hypot(p[0] - a[a.length - 1][0], p[1] - a[a.length - 1][1]) > 0.01 ? [...a, p] : a)); } }}
        onPointerUp={() => { drawing.current = false; }} aria-label="Draw a shape" />
      <div className="flex gap-1.5">
        <button type="button" className={btn + ' bg-black text-yellow-300'} disabled={pts.length < 8} onClick={() => onDone(drawingToR(pts))}>Use drawing</button>
        <button type="button" className={btn + ' bg-white'} onClick={() => setPts([])}>Clear</button>
      </div>
      <p className="text-[11px] text-neutral-600">Draw one closed outline in a single stroke.</p>
    </div>
  );
}

export function ShapePanel({ shape, setShape }) {
  const tweak = { ...DEFAULT_TWEAK, ...(shape.tweak || {}) };
  const setTweak = (p) => setShape({ ...shape, tweak: { ...tweak, ...p } });
  const [mode, setMode] = useState(null); // 'text' | 'image' | 'draw'
  const [text, setText] = useState('M');
  const [img, setImg] = useState(null); const [thr, setThr] = useState(140); const [inv, setInv] = useState(false);
  const [err, setErr] = useState('');
  const applyR = (R, label) => { if (!R) { setErr('No shape found. Try another picture, threshold or invert.'); return; } setErr(''); setShape({ kind: 'custom', id: 'custom', label, R, tweak }); };
  useEffect(() => { if (img) applyR(imageToR(img, { threshold: thr, invert: inv }), 'Picture'); }, [img, thr, inv]);
  const onFile = (f) => {
    if (!f) return; if (f.size > 8e6) { setErr('Picture is over 8 MB.'); return; }
    const url = URL.createObjectURL(f); const im = new Image();
    im.onload = () => { setImg(im); URL.revokeObjectURL(url); }; im.onerror = () => setErr('Could not read this picture.'); im.src = url;
  };
  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 font-mono text-[10px] font-black uppercase tracking-widest">Presets</div>
        <div className="grid grid-cols-4 gap-1.5">
          {PRESETS.map((p) => <Thumb key={p.id} label={p.label} active={shape.kind === 'preset' && shape.id === p.id} shape={{ kind: 'preset', id: p.id, tweak: { ...DEFAULT_TWEAK, ...(p.tweak || {}) } }} onClick={() => setShape({ kind: 'preset', id: p.id, tweak: { ...DEFAULT_TWEAK, ...(p.tweak || {}) } })} />)}
          {shape.kind === 'custom' && <Thumb label={shape.label || 'Custom'} active shape={shape} onClick={() => {}} />}
        </div>
      </div>

      <div>
        <div className="mb-1.5 font-mono text-[10px] font-black uppercase tracking-widest">Make your own</div>
        <div className="flex gap-1.5">
          {[['text', 'Text / emoji'], ['image', 'Picture'], ['draw', 'Draw']].map(([m, l]) => (
            <button key={m} type="button" onClick={() => { setMode(mode === m ? null : m); setErr(''); }} className={btn + (mode === m ? ' bg-black text-yellow-300' : ' bg-white hover:bg-yellow-200')}>{l}</button>
          ))}
        </div>
        {mode === 'text' && (
          <form className="mt-2 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); applyR(textToR(text), text); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={6} aria-label="Letters or emoji" placeholder="M, ∑, 🦁…" className="h-9 min-w-0 flex-1 border-2 border-black bg-[var(--cs-bg)] px-2 text-lg font-black focus:outline-none" />
            <button type="submit" className={btn + ' bg-black text-yellow-300'}>Use</button>
          </form>
        )}
        {mode === 'image' && (
          <div className="mt-2 space-y-2">
            <label className={btn + ' inline-block cursor-pointer bg-white hover:bg-yellow-200'}>
              Choose picture<input type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <p className="text-[11px] text-neutral-600">A map, a logo, a silhouette, a meme… Dark parts (or the non-transparent part of a PNG) become the tree. It stays on this device.</p>
            {img && <>
              <Slider label="Threshold" value={thr} min={20} max={240} step={5} onChange={setThr} />
              <label className="flex items-center gap-2 font-mono text-[10px] font-black uppercase"><input type="checkbox" className="size-4 accent-black" checked={inv} onChange={(e) => setInv(e.target.checked)} />Invert (light parts are the shape)</label>
            </>}
          </div>
        )}
        {mode === 'draw' && <div className="mt-2"><DrawPad onDone={(R) => applyR(R, 'Drawing')} /></div>}
        {err && <p className="mt-2 font-mono text-[10px] font-black uppercase text-red-600">{err}</p>}
      </div>

      <div className="space-y-2.5">
        <div className="font-mono text-[10px] font-black uppercase tracking-widest">Morph</div>
        <Slider label="Twist" value={tweak.twist} min={-360} max={360} step={5} onChange={(v) => setTweak({ twist: v })} fmt={(v) => v + '°'} />
        <Slider label="Rotate" value={tweak.rot} min={-180} max={180} step={5} onChange={(v) => setTweak({ rot: v })} fmt={(v) => v + '°'} />
        <Slider label="Stretch ↔" value={tweak.sx} min={0.5} max={1.8} step={0.05} onChange={(v) => setTweak({ sx: v })} fmt={(v) => v.toFixed(2) + '×'} />
        <Slider label="Stretch ↕" value={tweak.sy} min={0.5} max={1.8} step={0.05} onChange={(v) => setTweak({ sy: v })} fmt={(v) => v.toFixed(2) + '×'} />
        <Slider label="Spacing" value={tweak.spacing} min={0.5} max={1.6} step={0.05} onChange={(v) => setTweak({ spacing: v })} fmt={(v) => (v < 1 ? 'outer' : v > 1 ? 'inner' : 'even')} />
        <Slider label="Node size" value={tweak.size} min={0.6} max={1.6} step={0.05} onChange={(v) => setTweak({ size: v })} fmt={(v) => v.toFixed(2) + '×'} />
        <div className="flex flex-wrap gap-3 pt-1">
          <label className="flex items-center gap-2 font-mono text-[10px] font-black uppercase"><input type="checkbox" className="size-4 accent-black" checked={tweak.tint} onChange={(e) => setTweak({ tint: e.target.checked })} />Colors</label>
          <label className="flex items-center gap-2 font-mono text-[10px] font-black uppercase"><input type="checkbox" className="size-4 accent-black" checked={tweak.outline} onChange={(e) => setTweak({ outline: e.target.checked })} />Outline</label>
          <button type="button" className={btn + ' ml-auto bg-white hover:bg-red-200'} onClick={() => setShape({ ...shape, tweak: { ...DEFAULT_TWEAK, ...((PRESETS.find((p) => p.id === shape.id) || {}).tweak || {}) } })}>Reset morph</button>
        </div>
      </div>
    </div>
  );
}
