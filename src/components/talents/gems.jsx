'use client';
// Gems: every technique in the library is a gem. Drag one onto a node of the tree to socket it there.
// Pointer events (mouse, pen, touch) + elementFromPoint: no drag library needed for SVG targets.
import React, { useEffect, useMemo, useRef, useState } from 'react';

const facets = (r) => {
  const top = [[-r * 0.55, -r * 0.35], [-r * 0.25, -r * 0.8], [r * 0.25, -r * 0.8], [r * 0.55, -r * 0.35]];
  return { outline: [[-r, -r * 0.35], ...top.slice(1, 3), [r, -r * 0.35], [0, r]], table: top };
};
const pts = (a, x, y) => a.map(([px, py]) => `${(x + px).toFixed(1)},${(y + py).toFixed(1)}`).join(' ');

/** gem drawn inside an SVG (tree nodes, ghost) */
export function GemGlyph({ x = 0, y = 0, r = 8, color = '#3B82F6' }) {
  const f = facets(r);
  return (
    <g pointerEvents="none">
      <polygon points={pts(f.outline, x, y)} fill={color} stroke="#000" strokeWidth={Math.max(1.2, r * 0.16)} strokeLinejoin="round" />
      <polyline points={pts([[-r, -r * 0.35], [r, -r * 0.35]], x, y)} stroke="#000" strokeWidth={Math.max(0.8, r * 0.09)} fill="none" />
      <polyline points={pts([[-r * 0.25, -r * 0.8], [-r * 0.15, -r * 0.35], [0, r], [r * 0.15, -r * 0.35], [r * 0.25, -r * 0.8]], x, y)} stroke="#000" strokeOpacity="0.45" strokeWidth={Math.max(0.6, r * 0.07)} fill="none" />
      <polygon points={pts([[-r * 0.55, -r * 0.45], [-r * 0.3, -r * 0.7], [-r * 0.15, -r * 0.45]], x, y)} fill="#fff" fillOpacity="0.7" />
    </g>
  );
}
export const GemIcon = ({ color, size = 22 }) => (
  <svg width={size} height={size} viewBox="-12 -12 24 24" aria-hidden="true"><GemGlyph r={10.5} color={color} /></svg>
);

/** drag state shared by the bag (source) and the tree (target) */
export function useGemDrag(onDrop) {
  const [drag, setDrag] = useState(null); // {key, color, name, x, y, moved}
  const [hoverId, setHoverId] = useState(null);
  const ref = useRef(null); ref.current = { drag, hoverId, onDrop };
  useEffect(() => {
    if (!drag) return;
    const move = (e) => {
      const d = ref.current.drag; if (!d) return;
      const moved = d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6;
      setDrag({ ...d, x: e.clientX, y: e.clientY, moved });
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-droppable]');
      setHoverId(el ? el.getAttribute('data-node-id') : null);
    };
    const up = () => {
      const { drag: d, hoverId: h, onDrop: cb } = ref.current;
      if (d?.moved && h) cb(h, d.key);
      setDrag(null); setHoverId(null);
    };
    const esc = (e) => { if (e.key === 'Escape') { setDrag(null); setHoverId(null); } };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('keydown', esc); };
  }, [!!drag]);
  const start = (e, gem) => { if (e.button && e.button !== 0) return; e.preventDefault(); setDrag({ ...gem, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, moved: false }); };
  const ghost = drag?.moved ? (
    <div className="pointer-events-none fixed z-[70] flex items-center gap-2 border-2 border-black bg-white px-2 py-1 font-mono text-[11px] font-black uppercase shadow-[3px_3px_0_0_#000]" style={{ left: drag.x + 12, top: drag.y + 12 }}>
      <GemIcon color={drag.color} size={20} />{drag.name.slice(0, 28)}{hoverId ? ' → drop' : ''}
    </div>
  ) : null;
  return { drag, hoverId, start, ghost };
}

/** the bag: search + filter by attribute, drag a gem out */
export function GemBag({ inventory, sectors, sockets, onStart, selectedNode, onSocketSelected }) {
  const [q, setQ] = useState('');
  const [sec, setSec] = useState('all');
  const used = useMemo(() => new Set(Object.values(sockets || {})), [sockets]);
  const list = useMemo(() => Object.entries(inventory).filter(([, it]) => (sec === 'all' || it.sector === sec) && (!q || (it.name + ' ' + it.text + ' ' + (it.tags || []).join(' ') + ' ' + (it.cat || '')).toLowerCase().includes(q.toLowerCase()))), [inventory, q, sec]);
  const color = (s) => (sectors.find((x) => x.id === s) || sectors[0]).gem;
  return (
    <div className="space-y-2">
      <p className="text-xs text-neutral-600">Drag a gem onto a node in the tree. The node then uses that technique. {selectedNode ? 'Or click a gem to put it in the selected node.' : ''}</p>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${Object.keys(inventory).length} gems…`} aria-label="Search gems" className="h-9 w-full border-2 border-black bg-[var(--cs-bg)] px-3 text-sm font-semibold focus:bg-white focus:outline-none" />
      <div className="flex flex-wrap gap-1">
        <button type="button" onClick={() => setSec('all')} className={`border-2 border-black px-1.5 py-0.5 font-mono text-[10px] font-black uppercase ${sec === 'all' ? 'bg-black text-yellow-300' : 'bg-white'}`}>All</button>
        {sectors.map((s) => (
          <button key={s.id} type="button" title={s.label} onClick={() => setSec(s.id)} className={`flex items-center gap-1 border-2 border-black px-1.5 py-0.5 font-mono text-[10px] font-black uppercase ${sec === s.id ? 'bg-black text-white' : 'bg-white'}`}>
            <span className="size-2.5 border border-black" style={{ background: s.gem }} />{s.short}
          </button>
        ))}
      </div>
      <div className="max-h-[52vh] space-y-1 overflow-y-auto pr-1">
        {list.map(([key, it]) => (
          <div key={key} onPointerDown={(e) => { if (e.pointerType === 'mouse' || e.target.closest('[data-handle]')) onStart(e, { key, name: it.name, color: color(it.sector) }); }} onClick={() => selectedNode && onSocketSelected(key)}
            title={it.text} className={`flex cursor-grab items-center gap-2 border-2 border-black px-2 py-1.5 active:cursor-grabbing ${used.has(key) ? 'bg-yellow-100' : 'bg-white hover:bg-[var(--cs-bg)]'}`}>
            <span data-handle className="touch-none p-1 -m-1" aria-label="Drag handle"><GemIcon color={color(it.sector)} /></span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-black">{it.name}</div>
              <div className="truncate text-[10px] text-neutral-500">{it.cat}</div>
            </div>
            {used.has(key) && <span className="font-mono text-[9px] font-black uppercase">In use</span>}
          </div>
        ))}
        {!list.length && <p className="p-2 font-mono text-[10px] font-bold uppercase text-neutral-500">Nothing matches.</p>}
      </div>
    </div>
  );
}
