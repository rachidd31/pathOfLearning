'use client';
// 3D scenes for spatial formats. Neo-brutalist 3D: flat-shaded solid colors, black outlines, labels as brutalist chips.
import React, { Suspense, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Edges, Line, useGLTF } from '@react-three/drei';
import { Vector3, EdgesGeometry, LineSegments, LineBasicMaterial, MeshStandardMaterial, MOUSE, TOUCH } from 'three';
import { Hand, Rotate3d, Minus, Plus, RotateCcw, LocateFixed } from 'lucide-react';
import { Chip } from './Atlas2D';
import { toolBtn } from './ZoomStage';

// CC0 low-poly models by Kenney (kenney.nl) and the CC BY 4.0 "Rigged Figure" by Cesium. See docs/ASSETS.md.
const M = { city: (n) => `/models/kenney-city/${n}.glb`, arena: (n) => `/models/kenney-arena/${n}.glb`, figure: '/models/cesium/rigged-figure.glb' };
const EDGE = new LineBasicMaterial({ color: '#000' });
/** a glTF model, cloned per use, with black edges for the neo-brutalist look */
function Model({ url, pos = [0, 0, 0], rot = 0, s = 1, edges = true }) {
  const { scene } = useGLTF(url);
  const obj = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (edges) o.add(new LineSegments(new EdgesGeometry(o.geometry, 35), EDGE)); } });
    return c;
  }, [scene, edges]);
  return <primitive object={obj} position={pos} rotation={[0, rot, 0]} scale={s} />;
}

const PAL = ['#FACC15', '#60A5FA', '#86EFAC', '#FCA5A5', '#C4B5FD', '#FDBA74', '#67E8F9', '#F9A8D4'];
const root = (items) => items.find((x) => x.id === 'c') || items[0];
const kids = (items, id) => items.filter((x) => x.parent === id).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
const bySlot = (items, id) => items.filter((x) => x.slot === id);

const Mat = ({ c = '#fff', o }) => <meshStandardMaterial color={c} flatShading roughness={1} metalness={0} transparent={o !== undefined} opacity={o ?? 1} />;
const Solid = ({ geo, pos = [0, 0, 0], rot, c, o, edges = true, children }) => (
  <mesh position={pos} rotation={rot} castShadow receiveShadow>{geo}<Mat c={c} o={o} />{edges && <Edges color="#000" threshold={20} />}{children}</mesh>
);
// Labels: an invisible anchor in the scene + a DOM chip in an overlay that follows it every frame (no portals).
const LabelCtx = createContext(null);
let LID = 0;
function Label({ it, ctx, pos, node }) {
  const reg = useContext(LabelCtx); const ref = useRef(null); const [id] = useState(() => 'l' + ++LID);
  useEffect(() => reg.add(id, { it, ctx, node, obj: ref }), [it, ctx, node]);
  useEffect(() => () => reg.remove(id), []);
  if (!it && !node) return null;
  return <group ref={ref} position={pos} />;
}
const tmp = new Vector3();
function Projector({ labels, els }) {
  useFrame(({ camera, size }) => {
    labels.forEach((l, id) => {
      const el = els.current.get(id); const o = l.obj.current; if (!el || !o) return;
      o.getWorldPosition(tmp); const dist = camera.position.distanceTo(tmp); tmp.project(camera);
      if (tmp.z > 1) { el.style.display = 'none'; return; }
      const x = ((tmp.x + 1) / 2) * size.width, y = ((1 - tmp.y) / 2) * size.height; const k = Math.max(0.55, Math.min(1.15, 11 / dist));
      el.style.display = ''; el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${k})`; el.style.zIndex = String(1000 - Math.round(dist * 10));
    });
  });
  return null;
}
const ring = (r, y = 0, n = 96) => Array.from({ length: n + 1 }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), y, r * Math.sin((i / n) * 2 * Math.PI)]);
const around = (list, r, y, a0 = 0) => list.map((it, i) => { const a = a0 + (i / Math.max(1, list.length)) * 2 * Math.PI; return [it, [r * Math.cos(a), y, r * Math.sin(a)]]; });

/* ---------- scenes ---------- */
function Solar({ items, ctx }) {
  const c = root(items); const planets = kids(items, c.id).filter((x) => x.rank <= 3).slice(0, 8);
  const rest = items.filter((x) => x !== c && !planets.includes(x) && !planets.some((p) => p.id === x.parent));
  return (<>
    <Solid geo={<icosahedronGeometry args={[1.3, 1]} />} c="#FACC15" /><Label it={c} ctx={ctx} pos={[0, 2, 0]} />
    {planets.map((p, i) => { const R = 3.2 + i * 1.7, a = i * 2.2; const P = [R * Math.cos(a), 0, R * Math.sin(a)]; const moons = kids(items, p.id).slice(0, 4); return (
      <group key={p.id}>
        <Line points={ring(R)} color="#000" lineWidth={1.2} />
        <Solid geo={<icosahedronGeometry args={[0.45 + (4 - p.rank) * 0.08, 1]} />} pos={P} c={PAL[(i + 1) % PAL.length]} />
        <Label it={p} ctx={ctx} pos={[P[0], 1, P[2]]} />
        {moons.map((m, j) => { const b = (j / moons.length) * 2 * Math.PI; const M = [P[0] + 0.95 * Math.cos(b), 0.35 * Math.sin(b), P[2] + 0.95 * Math.sin(b)]; return <group key={m.id}><Solid geo={<icosahedronGeometry args={[0.16, 0]} />} pos={M} c="#fff" /><Label it={m} ctx={ctx} pos={[M[0], M[1] - 0.45, M[2]]} /></group>; })}
      </group>); })}
    {rest.length > 0 && around(rest.slice(0, 10), 3.2 + planets.length * 1.7 + 1.5, 0.6).map(([it, p]) => <group key={it.id}><Solid geo={<dodecahedronGeometry args={[0.2, 0]} />} pos={p} c="#D4D4D4" /><Label it={it} ctx={ctx} pos={[p[0], p[1] + 0.5, p[2]]} /></group>)}
  </>);
}
function City({ items, ctx }) {
  const c = root(items); const groups = {}; items.filter((x) => x !== c).forEach((x) => { const g = x.rank === 2 ? x.id : x.parent && x.parent !== 'c' ? x.parent : x.group || 'misc'; (groups[g] = groups[g] || []).push(x); });
  const G = Object.entries(groups).slice(0, 8); const R = 7.2;
  const pickB = (it, k) => (it.rank <= 2 ? 'building-small-c' : it.rank === 3 ? ['building-small-b', 'building-small-a', 'building-small-d'][k % 3] : 'building-garage');
  return (<>
    <Model url={M.city('pavement-fountain')} s={3} />
    {[[1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]].map(([x, z], i) => <Model key={i} url={M.city('grass-trees-tall')} pos={[x * 1.6, 0, z * 1.6]} s={1.6} edges={false} />)}
    <Label it={c} ctx={ctx} pos={[0, 2.6, 0]} />
    {G.map(([g, list], gi) => { const a = (gi / G.length) * 2 * Math.PI; const C = [R * Math.cos(a), 0, R * Math.sin(a)]; const face = Math.atan2(-Math.cos(a), -Math.sin(a)); return (
      <group key={g}>
        {[2.6, 3.8, 5].map((r, k) => <Model key={k} url={M.city(k === 1 ? 'road-straight-lightposts' : 'road-straight')} pos={[r * Math.cos(a), 0, r * Math.sin(a)]} rot={Math.atan2(Math.cos(a), Math.sin(a))} s={1.2} edges={false} />)}
        <group position={C} rotation={[0, face, 0]}>
          <Model url={M.city('grass')} s={[4.2, 1, 4.2]} edges={false} />
          {Array.from({ length: 9 }, (_, k) => { const it = list[k]; const x = (k % 3 - 1) * 1.35, z = (Math.floor(k / 3) - 1) * 1.35; if (!it) return <Model key={'t' + k} url={M.city('grass-trees')} pos={[x, 0.03, z]} s={1.2} edges={false} />;
            const v = it.value ?? (5 - it.rank) / 4; return (
            <group key={it.id}><Model url={M.city(pickB(it, k))} pos={[x, 0.03, z]} s={[1.15, 0.8 + v * 1.6, 1.15]} /><Label it={it} ctx={ctx} pos={[x, 0.5 + 1.75 * (0.8 + v * 1.6) * (it.rank <= 2 ? 1 : 0.8), z]} /></group>); })}
        </group>
      </group>); })}
  </>);
}
function Castle({ items, ctx }) {
  const T = [[-4, -4], [4, -4], [4, 4], [-4, 4]]; const step = 1.6; const offs = [-3.2, -1.6, 0, 1.6, 3.2];
  const props = ['tree', 'trophy', 'weapon-rack', 'statue', 'tree', 'column-damaged'];
  return (<>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow><circleGeometry args={[6, 64]} /><Mat c="#BBF7D0" /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}><ringGeometry args={[6, 7.2, 64]} /><Mat c="#60A5FA" /></mesh>
    {/* keep */}
    <Model url={M.arena('block')} pos={[0, 0, 0]} s={[2.6, 7, 2.6]} />
    {[[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]].map(([x, z], i) => <Model key={i} url={M.arena('block')} pos={[x * 1.0, 3.5, z * 1.0]} s={[0.55, 0.9, 0.55]} />)}
    <Model url={M.arena('banner')} pos={[0, 1.2, 1.32]} s={1.6} />
    <Label it={bySlot(items, 'keep')[0] || root(items)} ctx={ctx} pos={[0, 5.4, 0]} />
    {bySlot(items, 'keep').slice(1, 4).map((it, k) => <Label key={it.id} it={it} ctx={ctx} pos={[0, 6.1 + k * 0.7, 0]} />)}
    {/* walls + gate */}
    {[[0, -4, 0], [0, 4, 0], [-4, 0, Math.PI / 2], [4, 0, Math.PI / 2]].map(([x, z, r], si) => offs.map((o, k) => (
      <Model key={si + '-' + k} url={M.arena(si === 1 && k === 2 ? 'wall-gate' : 'wall')} pos={r ? [x, 0, z + o] : [x + o, 0, z]} rot={r} s={[step, 2, 1.4]} />)))}
    {bySlot(items, 'gate').map((it, k) => <Label key={it.id} it={it} ctx={ctx} pos={[0, 2.6 + k * 0.7, 4.8]} />)}
    {/* towers */}
    {T.map(([x, z], i) => (<group key={i}>
      <Model url={M.arena('block')} pos={[x, 0, z]} s={[2, 7.2, 2]} />
      <Solid geo={<coneGeometry args={[1.55, 2, 4]} />} pos={[x, 4.6, z]} rot={[0, Math.PI / 4, 0]} c={PAL[(i + 1) % PAL.length]} />
      {bySlot(items, 'tower' + (i + 1)).slice(0, 3).map((it, k) => <Label key={it.id} it={it} ctx={ctx} pos={[x, 5.7 + k * 0.7, z]} />)}
    </group>))}
    {around(bySlot(items, 'courtyard').slice(0, 6), 2.7, 0, 0.4).map(([it, p], k) => <group key={it.id}><Model url={M.arena(props[k])} pos={p} s={1.3} /><Label it={it} ctx={ctx} pos={[p[0], 2.4, p[2]]} /></group>)}
    {around(bySlot(items, 'moat').slice(0, 6), 6.6, 0.4, 0.8).map(([it, p]) => <Label key={it.id} it={it} ctx={ctx} pos={p} />)}
  </>);
}
function House({ f, items, ctx }) {
  const rooms = f.slots; const W = 3.4;
  return (<>
    {rooms.map((s, i) => { const col = i % 3, row = Math.floor(i / 3); const x = (col - 1) * W, z = (row - 0.5) * W; const list = bySlot(items, s.id).slice(0, 4); return (
      <group key={s.id} position={[x, 0, z]}>
        <Solid geo={<boxGeometry args={[W - 0.1, 0.15, W - 0.1]} />} pos={[0, 0.07, 0]} c={PAL[i % PAL.length]} />
        <Solid geo={<boxGeometry args={[W - 0.1, 1, 0.12]} />} pos={[0, 0.6, -W / 2 + 0.1]} c="#fff" />
        <Solid geo={<boxGeometry args={[0.12, 1, W - 0.1]} />} pos={[-W / 2 + 0.1, 0.6, 0]} c="#fff" />
        <Label pos={[-W / 2 + 0.6, 1.4, -W / 2 + 0.3]} node={<div className="flex w-max items-center gap-1 border-2 border-black bg-black px-1.5 py-0.5 font-mono text-[11px] font-black uppercase text-yellow-300"><span className="bg-yellow-300 px-1 text-black">{i + 1}</span>{s.label}</div>} />
        {list.map((it, k) => { const p = [(k % 2 ? 0.7 : -0.6), 0.45, (k < 2 ? -0.6 : 0.7)]; return <group key={it.id}><Solid geo={<boxGeometry args={[0.45, 0.45, 0.45]} />} pos={p} c="#fff" /><Label it={it} ctx={ctx} pos={[p[0], 1.1, p[2]]} /></group>; })}
      </group>); })}
    <Line points={rooms.map((_, i) => [((i % 3) - 1) * W, 0.25, (Math.floor(i / 3) - 0.5) * W])} color="#000" lineWidth={3} dashed dashSize={0.3} gapSize={0.2} />
  </>);
}
function Mountain({ items, ctx }) {
  const H = 6.5, R = 5.5; const its = [...items].sort((a, b) => a.rank - b.rank);
  const bands = [1, 2, 3, 4].map((r) => its.filter((x) => x.rank === r));
  return (<>
    <Solid geo={<coneGeometry args={[R, H, 9, 1]} />} pos={[0, H / 2, 0]} c="#A8A29E" />
    <Solid geo={<coneGeometry args={[R * 0.28, H * 0.28, 9, 1]} />} pos={[0, H - H * 0.14 + 0.02, 0]} c="#fff" />
    {bands.map((list, b) => { const y = [H + 0.3, H * 0.68, H * 0.4, H * 0.12][b]; const r = Math.max(0.2, R * (1 - y / H)) + 0.5; return (
      <group key={b}>
        {b > 0 && <Line points={ring(r - 0.4, y)} color="#000" lineWidth={1.5} dashed dashSize={0.25} gapSize={0.2} />}
        {around(list.slice(0, 8), b === 0 ? 0 : r, y, b * 0.7).map(([it, p]) => <group key={it.id}><Solid geo={<coneGeometry args={[0.15, 0.5, 4]} />} pos={[p[0], p[1] + 0.25, p[2]]} c={PAL[b]} /><Label it={it} ctx={ctx} pos={[p[0], p[1] + 0.8, p[2]]} /></group>)}
      </group>); })}
  </>);
}
// label anchors on the figure (scaled to ~7 units tall)
const SLOT_POS = { head: [0, 6.5, 0], chest: [0, 5.0, 0], arms: [1.9, 5.1, 0], stomach: [0, 3.9, 0], legs: [0.4, 1.6, 0] };
const FIG_MAT = new MeshStandardMaterial({ color: '#FACC15', flatShading: true, roughness: 0.9 });
function Figure3D() {
  const { scene } = useGLTF(M.figure);
  useMemo(() => scene.traverse((o) => { if (o.isMesh) { o.material = FIG_MAT; o.castShadow = true; } }), [scene]);
  return <primitive object={scene} scale={4.9} />;
}
function Body({ items, ctx }) {
  return (<>
    <Figure3D />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow><circleGeometry args={[2.2, 48]} /><Mat c="#fff" /></mesh>
    <Line points={ring(2.2, 0.02)} color="#000" lineWidth={2} />
    {Object.entries(SLOT_POS).map(([slot, [x, y, z]]) => bySlot(items, slot).slice(0, 6).map((it, k) => { const side = k % 2 ? -1 : 1; const P = [side * (3 + Math.floor(k / 2) * 1.7), y + (Math.floor(k / 2) % 2) * 0.35, z]; return (
      <group key={it.id}><Line points={[[side * Math.abs(x), y, z], P]} color="#000" lineWidth={1.5} /><mesh position={[side * Math.abs(x), y, z]}><sphereGeometry args={[0.09, 12, 12]} /><meshBasicMaterial color="#000" /></mesh><Label it={it} ctx={ctx} pos={P} /></group>); }))}
  </>);
}
function Tree({ items, ctx }) {
  const branches = bySlot(items, 'branches').slice(0, 8);
  const tips = branches.map((b, i) => { const a = (i / Math.max(1, branches.length)) * 2 * Math.PI; return [b, [1.3 * Math.cos(a), 3.4 + (i % 3) * 0.9, 1.3 * Math.sin(a)], [3.1 * Math.cos(a), 3.6 + (i % 3) * 0.9, 3.1 * Math.sin(a)]]; });
  return (<>
    <Model url={M.arena('tree')} s={3.8} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow><circleGeometry args={[3.4, 48]} /><Mat c="#BBF7D0" /></mesh>
    {(bySlot(items, 'trunk')[0] || root(items)) && <Label it={bySlot(items, 'trunk')[0] || root(items)} ctx={ctx} pos={[0, 1.1, 1.2]} />}
    {tips.map(([b, p, q]) => (<group key={b.id}><Line points={[p, q]} color="#000" lineWidth={1.5} /><mesh position={p}><sphereGeometry args={[0.08, 10, 10]} /><meshBasicMaterial color="#000" /></mesh><Label it={b} ctx={ctx} pos={q} /></group>))}
    {around(bySlot(items, 'leaves').slice(0, 10), 3.8, 5.4, 0.3).map(([it, p]) => <group key={it.id}><Solid geo={<icosahedronGeometry args={[0.22, 0]} />} pos={p} c="#22C55E" /><Label it={it} ctx={ctx} pos={[p[0], p[1] + 0.45, p[2]]} /></group>)}
    {around(bySlot(items, 'fruits').slice(0, 6), 1.2, 5.6, 1).map(([it, p]) => <group key={it.id}><Solid geo={<icosahedronGeometry args={[0.22, 1]} />} pos={[p[0] * 0.8, p[1], p[2] * 0.8]} c="#EF4444" /><Label it={it} ctx={ctx} pos={[p[0] * 2.2, p[1] + 1.6, p[2] * 2.2]} /></group>)}
    {around(bySlot(items, 'roots').slice(0, 6), 2.6, 0.05, 0.5).map(([it, p]) => <group key={it.id}><Line points={[[0, 0.05, 0], p]} color="#78350F" lineWidth={4} /><Label it={it} ctx={ctx} pos={p} /></group>)}
  </>);
}
function Pyramid({ f, items, ctx }) {
  const L = f.slots; const n = L.length;
  return (<>{L.map((s, i) => { const w = 1.6 + i * 1.6, y = (n - 1 - i) * 1 + 0.5; return (
    <group key={s.id}>
      <Solid geo={<boxGeometry args={[w, 0.95, w]} />} pos={[0, y, 0]} c={PAL[i % PAL.length]} />
      {bySlot(items, s.id).slice(0, 6).map((it, k) => { const a = -0.6 + k * 0.5; return <Label key={it.id} it={it} ctx={ctx} pos={[(w / 2 + 0.3) * Math.sin(a) * 1.4, y, (w / 2 + 0.3) * Math.cos(a)]} />; })}
    </group>); })}</>);
}
function Nested({ f, items, ctx }) {
  const L = f.slots;
  return (<>{L.map((s, i) => { const r = 0.8 + i * 1.3; return (
    <group key={s.id}>
      <mesh><icosahedronGeometry args={[r, 2]} /><Mat c={PAL[i % PAL.length]} o={i === 0 ? 1 : 0.18} />{i === 0 && <Edges color="#000" />}</mesh>
      <Line points={ring(r, 0)} color="#000" lineWidth={1.5} />
      {bySlot(items, s.id).slice(0, 6).map((it, k, arr) => { const a = (k / arr.length) * 2 * Math.PI + i; return <Label key={it.id} it={it} ctx={ctx} pos={[r * Math.cos(a), (k % 2 ? 0.4 : -0.4) * i, r * Math.sin(a)]} />; })}
    </group>); })}</>);
}
function Network({ items, ctx }) {
  const { pos, edges } = useMemo(() => {
    const ids = items.map((x) => x.id); const pos = {}; ids.forEach((id, i) => { const t = i * 2.399, y = 1 - (i / Math.max(1, ids.length - 1)) * 2; const r = Math.sqrt(1 - y * y); pos[id] = [Math.cos(t) * r * 4, y * 4 + 4, Math.sin(t) * r * 4]; });
    const edges = []; items.forEach((x) => { if (x.parent && pos[x.parent]) edges.push([x.parent, x.id]); (x.links || []).forEach((l) => pos[l.to] && edges.push([x.id, l.to])); });
    for (let k = 0; k < 160; k++) {
      const f = Object.fromEntries(ids.map((id) => [id, [0, 0, 0]]));
      ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => { const d = pos[a].map((v, j) => v - pos[b][j]); const d2 = Math.max(0.3, d[0] ** 2 + d[1] ** 2 + d[2] ** 2); d.forEach((v, j) => { f[a][j] += (v / d2) * 1.2; f[b][j] -= (v / d2) * 1.2; }); }));
      edges.forEach(([a, b]) => { const d = pos[b].map((v, j) => v - pos[a][j]); d.forEach((v, j) => { f[a][j] += v * 0.04; f[b][j] -= v * 0.04; }); });
      ids.forEach((id) => pos[id] = pos[id].map((v, j) => v + Math.max(-0.4, Math.min(0.4, f[id][j] + ((j === 1 ? 4 : 0) - v) * 0.05))));
    }
    // fit into a sphere of radius 4.5 around (0, 4, 0)
    const m = Math.max(0.01, ...ids.map((id) => Math.hypot(pos[id][0], pos[id][1] - 4, pos[id][2])));
    ids.forEach((id) => { pos[id] = [pos[id][0] * 4.5 / m, 4 + (pos[id][1] - 4) * 4.5 / m, pos[id][2] * 4.5 / m]; });
    return { pos, edges };
  }, [items]);
  const deg = (id) => edges.filter((e) => e.includes(id)).length;
  return (<>
    {edges.map(([a, b], i) => <Line key={i} points={[pos[a], pos[b]]} color="#000" lineWidth={1.5} />)}
    {items.map((it, i) => <group key={it.id}><Solid geo={<icosahedronGeometry args={[0.2 + deg(it.id) * 0.06 + (it.rank === 1 ? 0.3 : 0), 1]} />} pos={pos[it.id]} c={it.rank === 1 ? '#FACC15' : PAL[(i % 7) + 1]} /><Label it={it} ctx={ctx} pos={[pos[it.id][0], pos[it.id][1] + 0.6, pos[it.id][2]]} /></group>)}
  </>);
}
function Helix({ items, ctx }) {
  const seq = [...items].sort((a, b) => (a.rank === 1 ? -1 : b.rank === 1 ? 1 : (a.order ?? 0) - (b.order ?? 0))); const n = seq.length;
  const p = (t) => { const a = t * 2 * Math.PI * 3; const r = 1 + t * 2.5; return [r * Math.cos(a), t * 8, r * Math.sin(a)]; };
  const path = Array.from({ length: 241 }, (_, k) => p(k / 240));
  return (<>
    <Line points={path} color="#000" lineWidth={3} />
    {seq.map((it, i) => { const P = p(i / Math.max(1, n - 1)); return <group key={it.id}><Solid geo={<icosahedronGeometry args={[0.22 + (4 - it.rank) * 0.07, 1]} />} pos={P} c={PAL[i % PAL.length]} /><Label it={it} ctx={ctx} pos={[P[0], P[1] + 0.55, P[2]]} /></group>; })}
  </>);
}

const SCENES = { solar: [Solar, [0, 9, 14]], city: [City, [0, 21, 25]], castle: [Castle, [13, 11, 17]], house: [House, [0, 9, 9]], mountain: [Mountain, [10, 7, 10]], body: [Body, [0, 5, 13]], tree: [Tree, [0, 6, 14]], pyramid: [Pyramid, [10, 8, 13]], nested: [Nested, [0, 5, 11]], network: [Network, [0, 6, 13]], spiral: [Helix, [9, 7, 9]] };

/** camera helper: zoom, reset, fly to a point, hand (pan) mode. Animations stop when the user grabs the view. */
function Rig({ api, home, target }) {
  const { camera } = useThree(); const controls = useThree((st) => st.controls); const goal = useRef(null);
  useEffect(() => {
    if (!controls) return;
    const stop = () => (goal.current = null); controls.addEventListener('start', stop);
    api.current = {
      zoom: (k) => { const t = controls.target.clone(); goal.current = { pos: t.clone().add(camera.position.clone().sub(t).multiplyScalar(k)), tgt: t }; },
      reset: () => (goal.current = { pos: new Vector3(...home), tgt: new Vector3(...target) }),
      focus: (p) => { const t = p.clone(); const dir = camera.position.clone().sub(controls.target).normalize(); goal.current = { pos: t.clone().add(dir.multiplyScalar(6.5)), tgt: t }; },
      hand: (h) => { controls.mouseButtons.LEFT = h ? MOUSE.PAN : MOUSE.ROTATE; controls.mouseButtons.RIGHT = h ? MOUSE.ROTATE : MOUSE.PAN; controls.touches.ONE = h ? TOUCH.PAN : TOUCH.ROTATE; }
    };
    return () => controls.removeEventListener('start', stop);
  }, [controls, camera]);
  useFrame((_, dt) => {
    const g = goal.current; if (!g || !controls) return; const k = 1 - Math.pow(0.0005, dt);
    camera.position.lerp(g.pos, k); controls.target.lerp(g.tgt, k); controls.update();
    if (camera.position.distanceTo(g.pos) < 0.02 && controls.target.distanceTo(g.tgt) < 0.02) goal.current = null;
  });
  return null;
}

export default function Atlas3D({ fid, f, data, ctx }) {
  const [Scene, cam] = SCENES[fid] || [];
  const [labels, setLabels] = useState(() => new Map()); const els = useRef(new Map());
  const reg = useMemo(() => ({ add: (id, v) => setLabels((m) => new Map(m).set(id, v)), remove: (id) => setLabels((m) => { const n = new Map(m); n.delete(id); return n; }) }), []);
  const api = useRef(null); const host = useRef(null); const [hand, setHand] = useState(false);
  useEffect(() => api.current?.hand(hand), [hand]);
  const target = [0, fid === 'house' ? 0 : 3, 0];
  const focusId = (id) => { for (const l of labels.values()) if (l.it?.id === id && l.obj.current) { const v = new Vector3(); l.obj.current.getWorldPosition(v); api.current?.focus(v); return; } };
  useEffect(() => {
    const down = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || !host.current?.matches(':hover')) return;
      const k = e.key.toLowerCase();
      if (k === 'h') setHand(true); else if (k === 'v' || k === 'o') setHand(false);
      else if (k === '+' || k === '=') api.current?.zoom(0.75); else if (k === '-') api.current?.zoom(1.33);
      else if (k === '0') api.current?.reset(); else if (k === 'f' && ctx.selected) focusId(ctx.selected);
    };
    window.addEventListener('keydown', down); return () => window.removeEventListener('keydown', down);
  });
  if (!Scene) return <div className="p-6 font-mono text-xs font-black uppercase">No 3D version for this map.</div>;
  return (
    <div ref={host} className="relative h-full min-h-[420px] w-full overflow-hidden border-2 border-black bg-[#FAF9F2]" style={{ cursor: hand ? 'grab' : undefined }}>
      <LabelCtx.Provider value={reg}>
      <Canvas shadows camera={{ position: cam, fov: 45 }} dpr={[1, 2]}>
        <color attach="background" args={['#FAF9F2']} />
        <hemisphereLight args={['#ffffff', '#d6d3d1', 1.1]} />
        <ambientLight intensity={0.8} />
        <directionalLight position={[6, 12, 8]} intensity={1.8} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
        <gridHelper args={[30, 30, '#000', '#D6D3D1']} position={[0, -0.01, 0]} />
        <Suspense fallback={null}>
          <group position={fid === 'network' || fid === 'spiral' || fid === 'nested' ? [0, fid === 'nested' ? 4 : 0, 0] : [0, 0, 0]}><Scene f={f} items={data.items} meta={data.meta} ctx={ctx} /></group>
        </Suspense>
        <OrbitControls makeDefault enableDamping target={target} maxPolarAngle={Math.PI / 2.05} minDistance={2} maxDistance={60} />
        <Rig api={api} home={cam} target={target} />
        <Projector labels={labels} els={els} />
      </Canvas>
      </LabelCtx.Provider>
      <div className="pointer-events-none absolute inset-0 isolate z-0 overflow-hidden">
        {[...labels.entries()].map(([id, l]) => (l.it || l.node) && (
          <div key={id} ref={(el) => (el ? els.current.set(id, el) : els.current.delete(id))} onDoubleClick={() => { const v = new Vector3(); l.obj.current?.getWorldPosition(v); api.current?.focus(v); }}
            className="pointer-events-auto absolute left-0 top-0 w-max max-w-[180px]" style={{ display: 'none' }}>
            {l.node || <Chip it={l.it} ctx={l.ctx} />}
          </div>))}
      </div>
      <div className="absolute bottom-3 right-3 z-10 flex items-stretch border-2 border-black bg-white shadow-[3px_3px_0_0_#000]">
        <div role="radiogroup" aria-label="Tool" className="flex">
          <button type="button" role="radio" aria-checked={!hand} title="Orbit: drag to turn the scene (V)" onClick={() => setHand(false)} className={toolBtn + (!hand ? ' bg-black text-yellow-300 hover:bg-black' : '')}><Rotate3d size={15} /></button>
          <button type="button" role="radio" aria-checked={hand} title="Hand: drag to move the scene (H)" onClick={() => setHand(true)} className={toolBtn + ' border-l-2 border-black' + (hand ? ' bg-black text-yellow-300 hover:bg-black' : '')}><Hand size={15} /></button>
        </div>
        <button type="button" aria-label="Zoom out" title="Zoom out (−)" onClick={() => api.current?.zoom(1.33)} className={toolBtn + ' border-l-2 border-black'}><Minus size={15} /></button>
        <button type="button" aria-label="Zoom in" title="Zoom in (+)" onClick={() => api.current?.zoom(0.75)} className={toolBtn + ' border-l-2 border-black'}><Plus size={15} /></button>
        <button type="button" aria-label="Reset view" title="Reset view (0)" onClick={() => api.current?.reset()} className={toolBtn + ' border-l-2 border-black'}><RotateCcw size={14} /></button>
        <button type="button" aria-label="Fly to selected" title="Fly to the selected item (F)" disabled={!ctx.selected} onClick={() => focusId(ctx.selected)} className={toolBtn + ' border-l-2 border-black'}><LocateFixed size={15} /></button>
      </div>
      <p className="pointer-events-none absolute bottom-3 left-3 hidden font-mono text-[10px] font-bold uppercase text-neutral-500 md:block">Drag to {hand ? 'move' : 'orbit'} · scroll to zoom · double-click a label to fly to it</p>
    </div>
  );
}
