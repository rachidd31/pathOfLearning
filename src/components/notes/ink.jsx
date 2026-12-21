'use client';
// Pen colors + inline handwriting markup shared by every note block.
import React from 'react';
import katex from 'katex';

export const INK = { ink: '#1E2A4A', blue: '#2155D6', red: '#D62828', green: '#138A4A', purple: '#7A3CD6', orange: '#E2640F', pink: '#D6337A', grey: '#6B7280' };

/* ---------- inline markup → spans that get annotated ----------
   ==highlight==  __underline__  ((circle))  [[box]]  ~~crossed~~  **bold**  {red|colored ink}  $math$ */
export const TOKENS = /(==[^=]+==|__[^_]+__|\(\([^)]+\)\)|\[\[[^\]]+\]\]|~~[^~]+~~|\*\*[^*]+\*\*|\{(?:red|blue|green|purple|orange|pink|grey)\|[^}]+\}|\$[^$]+\$)/g;
export function Ink({ text, dark }) {
  const parts = String(text ?? '').split(TOKENS);
  return <>{parts.map((p, i) => {
    if (i % 2 === 0) return p;
    if (p.startsWith('==')) return <span key={i} data-note="highlight">{p.slice(2, -2)}</span>;
    if (p.startsWith('__')) return <span key={i} data-note="underline">{p.slice(2, -2)}</span>;
    if (p.startsWith('((')) return <span key={i} data-note="circle">{p.slice(2, -2)}</span>;
    if (p.startsWith('[[')) return <span key={i} data-note="box">{p.slice(2, -2)}</span>;
    if (p.startsWith('~~')) return <span key={i} data-note="crossed-off">{p.slice(2, -2)}</span>;
    if (p.startsWith('**')) return <b key={i} style={{ fontWeight: 700, color: dark ? '#fff' : INK.ink }}>{p.slice(2, -2)}</b>;
    if (p.startsWith('{')) { const [c, t] = p.slice(1, -1).split('|'); return <span key={i} style={{ color: INK[c] }}>{t}</span>; }
    if (p.startsWith('$')) { let h = ''; try { h = katex.renderToString(p.slice(1, -1), { throwOnError: false }); } catch (e) { h = p; } return <span key={i} dangerouslySetInnerHTML={{ __html: h }} />; }
    return p;
  })}</>;
}

