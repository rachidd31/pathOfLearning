'use client';
// "Play with an idea": 4 tiny interactive simulations (ported from ThePlaform's SubjectGrid).
// Each canvas mounts only when its card scrolls into view.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Outlines, OrthographicCamera } from '@react-three/drei';
import * as THREE from 'three';

// same 4 colours as the 3D background
const C = { black: '#1A1A1A', math: '#EF4444', phys: '#3B82F6', med: '#22C55E', cs: '#FACC15' };
const Toon = ({ color }) => <meshToonMaterial color={color} />;
const Ink = () => <Outlines thickness={2} color={C.black} />;

function MathScene({ count }) {
  const g = useRef(null); const bars = useMemo(() => new Array(60).fill(0), []);
  useFrame(({ clock }) => {
    if (!g.current) return; const t = clock.getElapsedTime();
    g.current.children.forEach((m, i) => {
      if (i >= 60) return;
      if (i < count) { m.visible = true; const w = 12 / count; const x = -6 + i * w + w / 2; const y = Math.sin(x * 0.5 + t) + 2; m.scale.set(w * 0.9, y, 1); m.position.set(x, y / 2 - 2, 0); } else m.visible = false;
    });
  });
  return (
    <group ref={g}>
      {bars.map((_, i) => <mesh key={i}><boxGeometry args={[1, 1, 1]} /><Toon color={C.math} /><Ink /></mesh>)}
      <mesh position={[0, -2.1, 0]}><boxGeometry args={[14, 0.1, 0.1]} /><meshBasicMaterial color="black" /></mesh>
    </group>
  );
}
function Strut({ pivot, x }) {
  return (
    <group ref={pivot} position={[x, 2, 0]}>
      <mesh position={[0, -2, 0]}><cylinderGeometry args={[0.05, 0.05, 4]} /><meshBasicMaterial color="black" /></mesh>
      <mesh position={[0, -4, 0]}><sphereGeometry args={[0.8, 16, 16]} /><Toon color={C.phys} /><Ink /></mesh>
    </group>
  );
}
function PhysicsScene({ energy }) {
  const L = useRef(null), R = useRef(null), M1 = useRef(null), M3 = useRef(null);
  useFrame(({ clock }) => {
    const amp = (energy / 100) * 1.5; const c = Math.sin(clock.getElapsedTime() * (2 + energy * 0.05));
    [L, R, M1, M3].forEach((r) => r.current && (r.current.rotation.z = 0));
    if (amp > 0.05) { if (c > 0) { L.current.rotation.z = c * amp; M1.current.rotation.z = c * amp * 0.1; } else { R.current.rotation.z = c * amp; M3.current.rotation.z = c * amp * 0.1; } }
  });
  return (
    <group position={[0, 1, 0]}>
      <mesh position={[0, 2, 0]}><boxGeometry args={[8, 0.4, 0.4]} /><meshBasicMaterial color="black" /></mesh>
      <Strut pivot={L} x={-3.2} /><Strut pivot={M1} x={-1.6} /><Strut x={0} /><Strut pivot={M3} x={1.6} /><Strut pivot={R} x={3.2} />
    </group>
  );
}
function MedScene({ unwind }) {
  const g = useRef(null); const rungs = useMemo(() => new Array(12).fill(0), []);
  useFrame(({ clock }) => {
    if (!g.current) return; const f = unwind / 100; g.current.rotation.y = clock.getElapsedTime() * 0.5;
    g.current.children.forEach((r, i) => { r.rotation.y = i * 0.5 * (1 - f); const s = f * 1.5; r.children[0].position.x = -1.5 - s; r.children[1].position.x = 1.5 + s; r.children[2].scale.y = 1 + s / 1.5; });
  });
  return (
    <group ref={g} rotation={[Math.PI / 6, 0, Math.PI / 6]}>
      {rungs.map((_, i) => (
        <group key={i} position={[0, (i - 6) * 1.2, 0]}>
          <mesh position={[-1.5, 0, 0]}><sphereGeometry args={[0.5, 16, 16]} /><Toon color={C.med} /><Ink /></mesh>
          <mesh position={[1.5, 0, 0]}><sphereGeometry args={[0.5, 16, 16]} /><Toon color="#86EFAC" /><Ink /></mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.15, 0.15, 3]} /><meshBasicMaterial color="black" /></mesh>
        </group>))}
    </group>
  );
}
function CSScene({ activity }) {
  const g = useRef(null); const layers = [3, 4, 2];
  const nodes = useMemo(() => { const l = []; layers.forEach((n, li) => { for (let i = 0; i < n; i++) l.push({ x: (li - 1) * 3, y: (i - (n - 1) / 2) * 2, id: li + '-' + i }); }); return l; }, []);
  const lines = useMemo(() => { const out = []; let s = 0; layers.forEach((n, li) => { if (li === layers.length - 1) return; const nx = s + n; for (let i = 0; i < n; i++) for (let j = 0; j < layers[li + 1]; j++) { const a = nodes[s + i], b = nodes[nx + j]; out.push(new Float32Array([a.x, a.y, 0, b.x, b.y, 0])); } s += n; }); return out; }, [nodes]);
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  useFrame(({ clock }) => {
    if (!g.current) return; const t = clock.getElapsedTime(); g.current.rotation.y = Math.sin(t * 0.2) * 0.2;
    g.current.children.filter((c) => c.type === 'Mesh').forEach((m, i) => { const fire = Math.sin(t * 5 + i * 334) > 0.95 - activity * 0.008; m.material.color.set(fire ? C.math : C.cs); if (fire) m.scale.setScalar(1.2); else m.scale.lerp(one, 0.1); });
  });
  return (
    <group ref={g}>
      {lines.map((arr, i) => <line key={'l' + i}><bufferGeometry><bufferAttribute attach="attributes-position" args={[arr, 3]} /></bufferGeometry><lineBasicMaterial color="black" transparent opacity={0.2} /></line>)}
      {nodes.map((n) => <mesh key={n.id} position={[n.x, n.y, 0]}><sphereGeometry args={[0.6, 16, 16]} /><Toon color={C.cs} /><Ink /></mesh>)}
    </group>
  );
}

function Stage({ children }) {
  const ref = useRef(null); const [on, setOn] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '200px' }); if (ref.current) io.observe(ref.current); return () => io.disconnect(); }, []);
  return (
    <div ref={ref} className="relative h-[240px] overflow-hidden border-b-2 border-black bg-[var(--cs-bg)]">
      {on && (
        <Canvas className="cursor-move" dpr={[1, 1.75]}>
          <OrthographicCamera makeDefault position={[20, 20, 20]} zoom={15} near={-50} far={200} onUpdate={(c) => c.lookAt(0, 0, 0)} />
          <ambientLight intensity={0.7} /><directionalLight position={[10, 20, 10]} intensity={1.2} />
          {children}
        </Canvas>
      )}
    </div>
  );
}
function SimCard({ tag, color, title, text, lo, hi, min, max, value, set, scene, ask }) {
  return (
    <article className="flex flex-col border-2 border-black bg-white shadow-[6px_6px_0_0_#000] transition-transform duration-200 hover:-translate-y-1">
      <Stage>{scene}</Stage>
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-3 flex items-center gap-2 font-mono text-[11px] font-black uppercase tracking-wider text-neutral-500"><span className="size-2.5 border border-black" style={{ background: color }} />{tag}</div>
        <h3 className="text-xl font-black">{title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-neutral-600">{text}</p>
        <div className="mt-auto pt-6">
          <input type="range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={`${title}: ${lo} to ${hi}`}
            className="h-2 w-full cursor-pointer appearance-none border-2 border-black bg-[var(--cs-bg)] accent-black [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-none [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-black [&::-moz-range-thumb]:bg-[var(--cs-accent)] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-black [&::-webkit-slider-thumb]:bg-[var(--cs-accent)]" />
          <div className="mt-1.5 flex justify-between font-mono text-[10px] font-bold uppercase text-neutral-500"><span>{lo}</span><span>{hi}</span></div>
          <a href={'/app?q=' + encodeURIComponent(ask)} className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-black uppercase underline decoration-2 underline-offset-4 hover:decoration-[var(--cs-accent)]">Ask the tutor why →</a>
        </div>
      </div>
    </article>
  );
}

export default function SubjectGrid() {
  const [m, setM] = useState(15), [p, setP] = useState(50), [d, setD] = useState(0), [n, setN] = useState(20);
  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
      <SimCard tag="Mathematics" color={C.math} title="Riemann integral" text="Approximating area. As n → ∞, the sum of rectangles converges to the definite integral." lo="Low precision" hi="High precision" min={4} max={60} value={m} set={setM} scene={<MathScene count={m} />} ask="Explain the Riemann integral: why do more rectangles give the exact area?" />
      <SimCard tag="Physics" color={C.phys} title="Newton's cradle" text="Conservation of momentum. Change the energy and watch the force travel through the balls." lo="Still" hi="High energy" min={0} max={100} value={p} set={setP} scene={<PhysicsScene energy={p} />} ask="Why does Newton's cradle send exactly one ball out the other side?" />
      <SimCard tag="Biology" color={C.med} title="Genetic helix" text="The double helix. Unwind the strands to see how DNA opens up to copy itself." lo="Coiled" hi="Unwound" min={0} max={100} value={d} set={setD} scene={<MedScene unwind={d} />} ask="How does DNA unwind and copy itself?" />
      <SimCard tag="Computer science" color={C.cs} title="Neural network" text="Neurons that fire together wire together. Turn up the activity and watch the network light up." lo="Low activity" hi="Overclock" min={0} max={100} value={n} set={setN} scene={<CSScene activity={n} />} ask="How does a neural network learn, explained simply?" />
    </div>
  );
}
