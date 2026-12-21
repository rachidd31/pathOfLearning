'use client';
// Fixed 3D background for the home page: the camera flies forward through 5 scenes as you scroll.
// Ported from ThePlaform (components/home/BackgroundScene.tsx); framer-motion's useScroll replaced by a window scroll reading.
import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';

function NeoMesh({ geometry, color, ...props }) {
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry), [geometry]);
  return (
    <group {...props}>
      <mesh geometry={geometry}><meshBasicMaterial color={color} /></mesh>
      <lineSegments geometry={edges}><lineBasicMaterial color="#1A1A1A" /></lineSegments>
    </group>
  );
}
const G = { box: new THREE.BoxGeometry(2, 2, 2), ico: new THREE.IcosahedronGeometry(1.5, 0), cone: new THREE.ConeGeometry(1.5, 3, 4), ball: new THREE.SphereGeometry(0.3, 8, 8), small: new THREE.SphereGeometry(0.2, 8, 8), prism: new THREE.CylinderGeometry(0, 1.5, 2, 3), rod: new THREE.CylinderGeometry(0.05, 0.05, 3), bob: new THREE.SphereGeometry(0.6, 12, 12), pivot: new THREE.BoxGeometry(0.2, 0.2, 0.2), rung: new THREE.CylinderGeometry(0.05, 0.05, 3), pixel: new THREE.BoxGeometry(0.4, 0.4, 0.1) };

function SymbolPlane({ char, color, position }) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const ctx = c.getContext('2d');
    ctx.font = 'bold 200px monospace'; ctx.fillStyle = 'white'; ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 15; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText(char, 128, 128); ctx.fillText(char, 128, 128);
    return new THREE.CanvasTexture(c);
  }, [char]);
  return <mesh position={position}><planeGeometry args={[3, 3]} /><meshBasicMaterial map={texture} transparent color={color} side={THREE.DoubleSide} /></mesh>;
}

function HeroGroup() {
  const ref = useRef(null); const narrow = useThree((st) => st.size.width < st.size.height);
  useFrame(({ clock }) => { const t = clock.getElapsedTime(); if (!ref.current) return; ref.current.children[0].rotation.x = t; ref.current.children[1].rotation.y = t * 0.6; ref.current.children[2].rotation.z = -t; });
  return (
    <group ref={ref}>
      <NeoMesh geometry={G.box} color="#3B82F6" position={narrow ? [-2.4, 6.2, -8] : [-7, 2.2, -4]} scale={narrow ? 0.6 : 0.8} />
      <NeoMesh geometry={G.ico} color="#FACC15" position={narrow ? [2.6, -6.4, -8] : [7.2, -1.6, -5]} scale={narrow ? 0.7 : 1} />
      <NeoMesh geometry={G.cone} color="#EF4444" position={narrow ? [-2.8, -7, -9] : [-6, -3.4, -3]} scale={0.7} />
    </group>
  );
}
function MathGroup() {
  const ref = useRef(null);
  useFrame(({ clock }) => { const t = clock.getElapsedTime(); if (!ref.current) return; ref.current.children[0].rotation.y = Math.sin(t) * 0.2; ref.current.children[1].rotation.x = Math.cos(t) * 0.2; });
  return (
    <group ref={ref} position={[0, 0, -20]}>
      <SymbolPlane char="π" color="#FACC15" position={[-3, 1, 0]} />
      <SymbolPlane char="Σ" color="#3B82F6" position={[3, -1, 0]} />
      <SymbolPlane char="∫" color="#EF4444" position={[0, 0, -2]} />
    </group>
  );
}
function PhysicsGroup() {
  const ref = useRef(null); const pend = useRef(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime(); if (!ref.current) return;
    ref.current.children[0].children.forEach((c, i) => { c.position.y = 2 + Math.sin(t * 2 + i * 0.5); });
    ref.current.children[1].rotation.x = t * 0.5;
    if (pend.current) pend.current.rotation.z = Math.sin(t * 1.6) * 0.6;
  });
  return (
    <group ref={ref} position={[0, 0, -40]}>
      <group>{Array.from({ length: 10 }).map((_, i) => <NeoMesh key={i} geometry={G.ball} color="#3B82F6" position={[(i - 4.5) * 0.8, 2, 0]} />)}</group>
      <NeoMesh geometry={G.prism} color="#FFFFFF" position={[-4, -1, 0]} rotation={[0, 0, Math.PI / 2]} />
      <group position={[4, 1, 0]}>
        <NeoMesh geometry={G.pivot} color="#1A1A1A" />
        <group ref={pend}>
          <NeoMesh geometry={G.rod} color="#1A1A1A" position={[0, -1.5, 0]} />
          <NeoMesh geometry={G.bob} color="#FACC15" position={[0, -3, 0]} />
        </group>
      </group>
    </group>
  );
}
function CSGroup() {
  const ref = useRef(null);
  const layers = [3, 4, 2];
  const pos = useMemo(() => { const p = []; layers.forEach((n, l) => { for (let i = 0; i < n; i++) p.push(new THREE.Vector3(-4 + l * 2, (i - n / 2) * 1.5, 0)); }); return p; }, []);
  const links = useMemo(() => { const out = []; let off = 0; for (let l = 0; l < layers.length - 1; l++) { for (let i = 0; i < layers[l]; i++) for (let j = 0; j < layers[l + 1]; j++) out.push([pos[off + i], pos[off + layers[l] + j]]); off += layers[l]; } return out; }, [pos]);
  useFrame(({ clock }) => { const t = clock.getElapsedTime(); if (!ref.current) return; ref.current.children[0].children.forEach((n, i) => n.scale && n.type === 'Group' && n.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.1)); ref.current.children[1].rotation.y = Math.sin(t) * 0.3; });
  return (
    <group ref={ref} position={[0, 0, -60]}>
      <group>
        {pos.map((p, i) => <NeoMesh key={i} geometry={G.ball} color="#22C55E" position={[p.x, p.y, p.z]} />)}
        {links.map(([a, b], i) => <Line key={'l' + i} points={[a, b]} color="#1A1A1A" transparent opacity={0.3} />)}
      </group>
      <group position={[4, 0, 0]}>
        {[1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0].map((v, i) => <NeoMesh key={i} geometry={G.pixel} color={v ? '#1A1A1A' : '#FFFFFF'} position={[(i % 5) * 0.4 - 1, Math.floor(i / 5) * -0.4 + 1, 0]} />)}
      </group>
    </group>
  );
}
function MemoryGroup() {
  const ref = useRef(null);
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.y = clock.getElapsedTime() * 0.5; });
  return (
    <group position={[0, 0, -80]}>
      <group ref={ref} rotation={[0, 0, Math.PI / 4]}>
        {Array.from({ length: 20 }).map((_, i) => { const y = (i - 10) * 0.5, a = i * 0.5, r = 1.5; return (
          <group key={i} position={[0, y, 0]}>
            <NeoMesh geometry={G.small} color="#EF4444" position={[Math.cos(a) * r, 0, Math.sin(a) * r]} />
            <NeoMesh geometry={G.small} color="#3B82F6" position={[Math.cos(a + Math.PI) * r, 0, Math.sin(a + Math.PI) * r]} />
            <group rotation={[0, -a, 0]}><NeoMesh geometry={G.rung} color="#1A1A1A" rotation={[0, 0, Math.PI / 2]} /></group>
          </group>); })}
      </group>
    </group>
  );
}
// only draw a scene when the camera is near it (thin lines ignore fog, so far scenes would show through)
function Near({ z, children }) {
  const ref = useRef(null);
  useFrame(({ camera }) => { if (ref.current) ref.current.visible = Math.abs(camera.position.z - z) < 28; });
  return <group ref={ref}>{children}</group>;
}
// camera z follows the page: sections marked data-cam-z="…" pin the camera there when centred; between them it glides
function CameraController() {
  const { camera } = useThree();
  useFrame(() => {
    const els = [...document.querySelectorAll('[data-cam-z]')]; if (!els.length) return;
    const mid = window.innerHeight / 2;
    const pts = els.map((e) => { const r = e.getBoundingClientRect(); return [r.top + r.height / 2 - mid, parseFloat(e.dataset.camZ)]; });
    let z = pts[0][1];
    if (pts[0][0] > 0) z = pts[0][1]; else if (pts[pts.length - 1][0] < 0) z = pts[pts.length - 1][1];
    else for (let i = 0; i < pts.length - 1; i++) { const [a, za] = pts[i], [b, zb] = pts[i + 1]; if (a <= 0 && b >= 0) { const t = -a / (b - a || 1); z = za + (zb - za) * t; break; } }
    camera.position.z += (z - camera.position.z) * 0.08;
    camera.rotation.z = (10 - camera.position.z) / 1000;
  });
  return null;
}

export default function BackgroundScene() {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // fog fades into the theme background
  const bg = typeof window !== 'undefined' ? getComputedStyle(document.documentElement).getPropertyValue('--cs-bg').trim() || '#FDFCF0' : '#FDFCF0';
  return (
    <div className="pointer-events-none fixed inset-0 z-0 bg-[var(--cs-bg)]" aria-hidden="true">
      <Canvas camera={{ position: [0, 0, 10], fov: 45 }} dpr={[1, 1.75]} frameloop={reduce ? 'demand' : 'always'}>
        <fog attach="fog" args={[bg, 8, 25]} />
        <Near z={0}><HeroGroup /></Near><Near z={-20}><MathGroup /></Near><Near z={-40}><PhysicsGroup /></Near><Near z={-60}><CSGroup /></Near><Near z={-80}><MemoryGroup /></Near>
        <CameraController />
      </Canvas>
    </div>
  );
}
