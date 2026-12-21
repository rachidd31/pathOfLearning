'use client';
// Explorable kit: one visual language for every interactive (colors, motion, controls) + a safe math evaluator.
import React, { useEffect, useRef, useState } from 'react';

export const C = { ink: '#0A0A0A', blue: '#2563EB', yellow: '#FACC15', red: '#EF4444', green: '#16A34A', grey: '#9CA3AF', light: '#F3F4F6', purple: '#7C3AED', orange: '#F97316' };
export const EASE = 'cubic-bezier(.2,.8,.2,1)';
export const T = (ms = 420) => `${ms}ms ${EASE}`;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const fmt = (v, d = 2) => (Number.isFinite(v) ? (Math.abs(v) >= 1000 ? v.toExponential(1) : (+v.toFixed(d)).toString()) : '—');

/** frame wrapper: every widget sits in the same box */
export function Stage({ children, caption, h = 340 }) {
  return (
    <figure className="m-0 border-2 border-black bg-white shadow-[4px_4px_0_0_#000]">
      <div className="relative" style={{ minHeight: h }}>{children}</div>
      {caption && <figcaption className="border-t-2 border-black bg-neutral-50 px-3 py-1.5 font-mono text-[11px] font-black uppercase text-neutral-600">{caption}</figcaption>}
    </figure>);
}

export function Slider({ label, value, min = 0, max = 1, step = 0.01, onChange, color = C.blue, unit = '' }) {
  return (
    <label className="flex min-w-[160px] flex-1 items-center gap-2 text-sm font-semibold">
      <span className="w-auto shrink-0 font-mono text-xs font-black">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="min-w-0 flex-1" style={{ accentColor: color }} aria-label={label} />
      <span className="w-14 shrink-0 text-right font-mono text-xs tabular-nums">{fmt(value)}{unit}</span>
    </label>);
}

export const Btn = ({ children, onClick, disabled, active, title }) => (
  <button type="button" title={title} onClick={onClick} disabled={disabled} aria-pressed={active}
    className={`inline-flex items-center gap-1.5 border-2 border-black px-2.5 py-1 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] transition-transform active:translate-x-px active:translate-y-px active:shadow-none disabled:opacity-40 ${active ? 'bg-black text-[var(--cs-accent,#FACC15)]' : 'bg-white hover:bg-[var(--cs-accent,#FACC15)]'}`}>{children}</button>);

export const Controls = ({ children }) => <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t-2 border-black bg-white px-3 py-2">{children}</div>;

/** number that glides to its new value */
export function useTween(target, ms = 400) {
  const [v, setV] = useState(target); const from = useRef(target); const raf = useRef(0);
  useEffect(() => {
    const a = from.current, b = target, t0 = performance.now(); cancelAnimationFrame(raf.current);
    const step = (t) => { const k = clamp((t - t0) / ms, 0, 1); const e = 1 - Math.pow(1 - k, 3); const x = a + (b - a) * e; from.current = x; setV(x); if (k < 1) raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step); return () => cancelAnimationFrame(raf.current);
  }, [target, ms]);
  return v;
}

/* ---------- safe math: "a*x^2 + sin(b*x)" → (vars) => number (no eval) ---------- */
const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, log: Math.log, ln: Math.log, sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, sign: Math.sign, sigmoid: (x) => 1 / (1 + Math.exp(-x)), relu: (x) => Math.max(0, x), tanh: Math.tanh, asin: Math.asin, acos: Math.acos, atan: Math.atan, min: Math.min, max: Math.max };
const CONST = { pi: Math.PI, e: Math.E };
export function compile(src) {
  const s = String(src || '0').replace(/\s+/g, '').replace(/\*\*/g, '^'); let i = 0;
  const peek = () => s[i]; const eat = (c) => (s[i] === c ? (i++, true) : false);
  const num = () => { const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) return null; i += m[0].length; const v = parseFloat(m[0]); return () => v; };
  const ident = () => { const m = /^[a-zA-Z_]\w*/.exec(s.slice(i)); if (!m) return null; i += m[0].length; return m[0]; };
  function primary() {
    if (eat('(')) { const e = expr(); if (!eat(')')) throw Error('missing )'); return e; }
    if (eat('-')) { const p = power(); return (v) => -p(v); }
    if (eat('+')) return power();
    const n = num(); if (n) return n;
    const id = ident(); if (!id) throw Error(`unexpected "${peek() || 'end'}"`);
    if (eat('(')) { const args = [expr()]; while (eat(',')) args.push(expr()); if (!eat(')')) throw Error('missing )'); const f = FN[id]; if (!f) throw Error(`unknown function ${id}`); return (v) => f(...args.map((a) => a(v))); }
    if (id in CONST) { const c = CONST[id]; return () => c; }
    return (v) => (id in v ? v[id] : NaN);
  }
  function power() { const b = primary(); if (eat('^')) { const e = unary(); return (v) => Math.pow(b(v), e(v)); } return b; }
  function unary() { if (eat('-')) { const p = unary(); return (v) => -p(v); } return power(); }
  function term() { let l = unary(); for (;;) { if (eat('*')) { const a = l, r = unary(); l = (v) => a(v) * r(v); } else if (eat('/')) { const a = l, r = unary(); l = (v) => a(v) / r(v); } else if (/[a-zA-Z(\d]/.test(peek() || '')) { const a = l, r = unary(); l = (v) => a(v) * r(v); } else return l; } }
  function expr() { let l = term(); for (;;) { if (eat('+')) { const a = l, r = term(); l = (v) => a(v) + r(v); } else if (eat('-')) { const a = l, r = term(); l = (v) => a(v) - r(v); } else return l; } }
  const f = expr(); if (i < s.length) throw Error(`unexpected "${s[i]}"`); return f;
}
export const safeCompile = (src) => { try { return compile(src); } catch (e) { return () => NaN; } };

/** seeded random so a lesson looks the same every time */
export const rng = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
