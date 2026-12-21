'use client';
// Pan + zoom canvas for every 2D map. Select (V) or Hand (H) tool, wheel/pinch to zoom,
// double-click a chip or a section to zoom onto it, 0 to fit. Built on react-zoom-pan-pinch (MIT).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { Hand, MousePointer2, Minus, Plus, Maximize, LocateFixed } from 'lucide-react';

export const toolBtn = 'grid h-8 min-w-8 place-items-center px-1.5 font-mono text-[11px] font-black uppercase hover:bg-yellow-300 disabled:opacity-40';

export function ZoomStage({ children, resetKey, selectedId }) {
  const api = useRef(null); const host = useRef(null); const pct = useRef(null); const inner = useRef(null); const scaleRef = useRef(1);
  const [hand, setHand] = useState(false); const [grabbing, setGrabbing] = useState(false); const [space, setSpace] = useState(false);
  const panAll = hand || space;
  // content is laid out at 1100px; wider maps (big trees) grow to their real width
  const [w, setW] = useState(1100);
  useEffect(() => { setW(1100); const t = setTimeout(() => { const el = inner.current; if (el) { const sw = Math.ceil(el.scrollWidth); if (sw > 1100 + 64 + 2) { setW(sw - 64); setTimeout(() => fit(0), 30); } } }, 40); return () => clearTimeout(t); }, [resetKey]);

  // fit the whole map, but never below 50%: very wide maps (timelines) open at their start instead of as a thin line
  const fit = useCallback((t = 250) => {
    const r = api.current; const W = host.current?.clientWidth, H = host.current?.clientHeight, c = inner.current; if (!r || !W || !c) return;
    const cw = c.offsetWidth, ch = c.offsetHeight; const s = Math.max(0.5, Math.min(1, W / cw, H / ch));
    r.setTransform(cw * s < W ? (W - cw * s) / 2 : 0, ch * s < H ? (H - ch * s) / 2 : 0, s, t);
  }, []);
  const focus = useCallback((el) => el && api.current?.zoomToElement(el, { maxScale: 2.2, animationTime: 350 }), []);
  useEffect(() => { const t = setTimeout(() => fit(0), 80); return () => clearTimeout(t); }, [resetKey, fit]);
  // keep the map fitted when the panel is resized (guide opens, window changes) until the user zooms
  const touched = useRef(false);
  useEffect(() => { touched.current = false; }, [resetKey]);
  useEffect(() => {
    const el = host.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => { if (!touched.current) fit(0); }); ro.observe(el); return () => ro.disconnect();
  }, [fit]);

  useEffect(() => {
    const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable;
    const inside = () => host.current && (host.current.matches(':hover') || host.current.contains(document.activeElement));
    const down = (e) => {
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey || !inside()) return;
      const k = e.key.toLowerCase();
      if (k === ' ') { e.preventDefault(); setSpace(true); }
      else if (k === 'h') setHand(true);
      else if (k === 'v') setHand(false);
      else if (k === '+' || k === '=') { touched.current = true; api.current?.zoomIn(0.3); }
      else if (k === '-' || k === '_') { touched.current = true; api.current?.zoomOut(0.3); }
      else if (k === '0') { touched.current = false; fit(); }
      else if (k === 'f' && selectedId) focus(host.current.querySelector(`[data-zoom-id="${CSS.escape(selectedId)}"]`));
    };
    const up = (e) => { if (e.key === ' ') setSpace(false); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [fit, focus, selectedId]);

  useEffect(() => {
    const el = host.current; if (!el) return;
    const onWheel = (e) => {
      const r = api.current; if (!r || e.target.closest?.('.atlas-nopan')) return;
      e.preventDefault(); touched.current = true;
      let d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      d = Math.max(-60, Math.min(60, d)); // one notch ≈ ±10%, trackpads move in small steps
      const s = scaleRef.current; const next = Math.max(0.12, Math.min(6, s * Math.exp(-d * 0.0017)));
      if (Math.abs(next - s) > 1e-4) r.zoomToPoint(next, e.clientX, e.clientY, 0);
    };
    el.addEventListener('wheel', onWheel, { passive: false }); return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const onDouble = (e) => {
    touched.current = true;
    const el = e.target.closest?.('[data-zoom]');
    if (el && host.current.contains(el)) return focus(el);
    const s = scaleRef.current; api.current?.zoomToPoint(Math.min(6, s * 1.8), e.clientX, e.clientY, 300);
  };

  return (
    <div ref={host} tabIndex={-1} onDoubleClick={onDouble} onPointerDown={() => (touched.current = true)}
      className="atlas-canvas relative h-full w-full overflow-hidden outline-none"
      style={{ cursor: panAll ? (grabbing ? 'grabbing' : 'grab') : undefined, backgroundColor: 'var(--cs-bg)', backgroundImage: 'radial-gradient(#00000022 1px, transparent 1.2px)', backgroundSize: '18px 18px' }}>
      <TransformWrapper ref={api} minScale={0.12} maxScale={6} limitToBounds={false} centerZoomedOut={false} smooth
        wheel={{ disabled: true }} trackPadPanning={{ disabled: true }} doubleClick={{ disabled: true }}
        panning={{ excluded: panAll ? [] : ['atlas-chip', 'atlas-nopan'], velocityDisabled: false, suppressClickAfterPan: true }}
        onPanningStart={() => setGrabbing(true)} onPanningStop={() => setGrabbing(false)}
        onTransform={(_, s) => { scaleRef.current = s.scale; if (pct.current) pct.current.textContent = Math.round(s.scale * 100) + '%'; }}>
        <TransformComponent wrapperStyle={{ width: '100%', height: '100%' }} contentStyle={{ pointerEvents: panAll ? 'none' : undefined }}>
          <div ref={inner} className="p-8" style={{ width: w + 64, boxSizing: 'border-box' }}>{children}</div>
        </TransformComponent>
      </TransformWrapper>
      <div className="atlas-nopan absolute bottom-3 right-3 z-10 flex items-stretch border-2 border-black bg-white shadow-[3px_3px_0_0_#000]" onDoubleClick={(e) => e.stopPropagation()}>
        <div role="radiogroup" aria-label="Tool" className="flex">
          <button type="button" role="radio" aria-checked={!hand} title="Select (V)" onClick={() => setHand(false)} className={toolBtn + (!hand ? ' bg-black text-yellow-300 hover:bg-black' : '')}><MousePointer2 size={15} /></button>
          <button type="button" role="radio" aria-checked={hand} title="Hand: drag to move the map (H, or hold Space)" onClick={() => setHand(true)} className={toolBtn + ' border-l-2 border-black' + (hand ? ' bg-black text-yellow-300 hover:bg-black' : '')}><Hand size={15} /></button>
        </div>
        <button type="button" title="Zoom out (−)" aria-label="Zoom out" onClick={() => { touched.current = true; api.current?.zoomOut(0.3); }} className={toolBtn + ' border-l-2 border-black'}><Minus size={15} /></button>
        <button type="button" title="Fit to screen (0)" onClick={() => { touched.current = false; fit(); }} className={toolBtn + ' w-14 border-l-2 border-black'}><span ref={pct}>100%</span></button>
        <button type="button" title="Zoom in (+)" aria-label="Zoom in" onClick={() => { touched.current = true; api.current?.zoomIn(0.3); }} className={toolBtn + ' border-l-2 border-black'}><Plus size={15} /></button>
        <button type="button" title="Fit to screen (0)" aria-label="Fit to screen" onClick={() => { touched.current = false; fit(); }} className={toolBtn + ' border-l-2 border-black'}><Maximize size={14} /></button>
        <button type="button" title="Zoom to the selected item (F)" aria-label="Zoom to selected" disabled={!selectedId} onClick={() => { touched.current = true; focus(host.current.querySelector(`[data-zoom-id="${CSS.escape(selectedId)}"]`)); }} className={toolBtn + ' border-l-2 border-black'}><LocateFixed size={15} /></button>
      </div>
      <p className="atlas-nopan pointer-events-none absolute bottom-3 left-3 hidden font-mono text-[10px] font-bold uppercase text-neutral-500 md:block">Scroll to zoom · drag empty space or hold Space to move · double-click to zoom in</p>
    </div>
  );
}
