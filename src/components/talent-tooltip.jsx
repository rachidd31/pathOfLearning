'use client';
// Hover card for a talent node, in the style of game tooltips (League of Legends / Path of Exile):
// art + name + type, state and cost, the passive line, then the "ability" blocks (trigger → effect), gem, notes.
import React, { useLayoutEffect, useRef, useState } from 'react';
import { techScore } from '@/lib/learn-loop';
import {
  Image, Shuffle, Languages, Columns2, Lightbulb, BookA, ListOrdered, Atom, Layers3, Sigma, Scale, Brain, Anchor, Blend, CalendarClock, Castle,
  Eye, Bomb, Bug, TrendingUp, ShieldBan, Globe, Puzzle, Hammer, Repeat, Zap, HelpCircle, ScrollText, Route, Pickaxe, Compass, Boxes, ListChecks, BatteryCharging,
  Timer, Target, BookOpen, Laugh, PenTool, Wand2, Drama, Gauge, Search, FileText, AlertTriangle, GraduationCap, Presentation, Users, MessageCircle, Swords, Feather,
  Baby, Network, Shapes, Spline, FlaskConical, History, Smile, Sparkles, Lock, Check, Gem, Hexagon, Diamond, Circle, Square
} from 'lucide-react';

const ICON = {
  'int-picture': Image, 'int-analogy': Shuffle, 'int-plain': Languages, 'int-contrast': Columns2, 'int-first': Lightbulb,
  'rig-define': BookA, 'rig-steps': ListOrdered, 'rig-first-principles': Atom, 'rig-faded': Layers3, 'rig-sets': Sigma, 'rig-formal': Scale,
  'mem-recall': Brain, 'mem-hook': Anchor, 'mem-mix': Blend, 'mem-spaced': CalendarClock, 'mem-palace': Castle,
  'cha-predict': Eye, 'cha-trap': Bomb, 'cha-error': Bug, 'cha-harder': TrendingUp, 'cha-no-free': ShieldBan,
  'app-real': Globe, 'app-problem': Puzzle, 'app-build': Hammer, 'app-transfer': Repeat, 'app-straight': Zap,
  'cur-open': HelpCircle, 'cur-name': ScrollText, 'cur-road': Route, 'cur-whys': Pickaxe, 'cur-explorer': Compass,
  'foc-chunk': Boxes, 'foc-one': ListChecks, 'foc-energy': BatteryCharging, 'foc-break': Timer, 'foc-deep': Target,
  'cre-story': BookOpen, 'cre-meme': Laugh, 'cre-sketch': PenTool, 'cre-make': Wand2, 'cre-roleplay': Drama,
  'ref-sure': Gauge, 'ref-gap': Search, 'ref-summary': FileText, 'ref-misconception': AlertTriangle, 'ref-exam': GraduationCap,
  'com-teach': Presentation, 'com-audience': Users, 'com-terms': MessageCircle, 'com-defend': Swords, 'com-feynman': Feather
};
const LENS_ICON = { eli5: Baby, analogies: Shuffle, category: Network, diagram: Shapes, quiz: HelpCircle, memes: Smile, debate: Swords, gist: FileText, simulation: FlaskConical, story: BookOpen, history: History, etymology: Languages };
const SECTOR_ICON = { intuition: Lightbulb, rigor: Sigma, memory: Brain, challenge: Swords, application: Hammer, curiosity: Compass, focus: Target, creativity: Sparkles, reflection: Search, communication: MessageCircle };
export const talentIcon = (n) => (n.kind === 'lens' ? LENS_ICON[n.base] : ICON[n.id]) || SECTOR_ICON[n.sector] || Sparkles;

const TIER = {
  minor: { label: 'Minor talent', pts: 1, Shape: Circle },
  notable: { label: 'Notable talent', pts: 2, Shape: Hexagon },
  keystone: { label: 'Keystone', pts: 4, Shape: Diamond },
  lens: { label: 'Lens', pts: 2, Shape: Square }
};
const oct = (c, r) => Array.from({ length: 8 }).map((_, i) => { const a = Math.PI / 8 + (i * Math.PI) / 4; return `${c + r * Math.cos(a)},${c + r * Math.sin(a)}`; }).join(' ');

/** The node's "card art": sector-coloured scene, framed by the node's shape, with its symbol. */
export function TalentArt({ node, sector, on, size = 84 }) {
  const Icon = talentIcon(node); const c = size / 2; const col = sector?.gem || '#000';
  const id = 'ta-' + node.id;
  const frame = node.tier === 'keystone' || node.tier === 'notable' ? 'oct' : node.tier === 'lens' ? 'sq' : 'circ';
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="absolute inset-0">
        <defs>
          <pattern id={id + 'p'} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill={sector?.tint || '#fff'} /><rect width="3" height="8" fill={col} opacity="0.13" /></pattern>
          <radialGradient id={id + 'g'} cx="50%" cy="45%" r="55%"><stop offset="0%" stopColor="#fff" stopOpacity="0.95" /><stop offset="100%" stopColor="#fff" stopOpacity="0" /></radialGradient>
        </defs>
        <rect x="1" y="1" width={size - 2} height={size - 2} fill={`url(#${id}p)`} stroke="#000" strokeWidth="2" />
        <circle cx={c} cy={c * 0.92} r={c * 0.8} fill={`url(#${id}g)`} />
        {frame === 'oct' && <><polygon points={oct(c, c - 7)} fill={on ? 'var(--cs-accent)' : '#fff'} stroke="#000" strokeWidth="2.5" />{node.tier === 'keystone' && <polygon points={oct(c, c - 13)} fill="none" stroke="#000" strokeWidth="1.5" />}</>}
        {frame === 'sq' && <rect x="12" y="12" width={size - 24} height={size - 24} fill={on ? 'var(--cs-accent)' : '#fff'} stroke="#000" strokeWidth="2.5" />}
        {frame === 'circ' && <circle cx={c} cy={c} r={c - 12} fill={on ? 'var(--cs-accent)' : '#fff'} stroke="#000" strokeWidth="2.5" />}
      </svg>
      <div className="absolute inset-0 grid place-items-center"><Icon size={size * 0.36} strokeWidth={2.2} color={on ? '#000' : col} /></div>
      {node.socketed && <span className="absolute -bottom-1 -right-1 grid size-6 place-items-center border-2 border-black bg-white" title="Gem socketed"><Gem size={12} color={col} /></span>}
    </div>
  );
}

/**
 * Game-style hover card. Positioned at the cursor and kept inside the window.
 * state: 'active' | 'available' | 'locked'.
 */
export function TalentTooltip({ node, sector, x, y, state, cost, steps, conflicts = [], uses, abbr, proven }) {
  const ck = proven?.now, lt = proven?.later, fl = proven?.feel, cl = proven?.clear;
  const measured = [fl?.n ? `liked ${fl.ok || 0}/${fl.n}` : '', cl?.n ? `understood ${cl.ok || 0}/${cl.n}` : '', ck?.n ? `checks right ${ck.ok || 0}/${ck.n}` : '', lt?.n ? `remembered later ${lt.ok || 0}/${lt.n}` : ''].filter(Boolean);
  const ref = useRef(null); const [pos, setPos] = useState({ left: x + 18, top: y + 18 });
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return; const r = el.getBoundingClientRect(); const pad = 8;
    let left = x + 18, top = y + 18;
    if (left + r.width > window.innerWidth - pad) left = x - r.width - 18;
    if (top + r.height > window.innerHeight - pad) top = Math.max(pad, window.innerHeight - r.height - pad);
    setPos({ left: Math.max(pad, left), top });
  }, [x, y, node.id]);
  const t = TIER[node.tier] || TIER.minor; const col = sector?.gem || '#000';
  const lens = node.kind === 'lens';
  const stateBox = state === 'active'
    ? <span className="flex items-center gap-1 border border-black bg-black px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[var(--cs-accent)]"><Check size={10} />Active</span>
    : state === 'available'
      ? <span className="border border-black bg-[var(--cs-accent)] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase">Available</span>
      : <span className="flex items-center gap-1 border border-black bg-neutral-200 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase"><Lock size={10} />Locked</span>;
  const Block = ({ k, label, children, tone }) => (
    <div className="flex gap-2">
      <span className="mt-0.5 grid size-5 shrink-0 place-items-center border-2 border-black font-mono text-[10px] font-black" style={{ background: tone || '#fff' }}>{k}</span>
      <div className="min-w-0"><div className="font-mono text-[9px] font-black uppercase tracking-wider text-neutral-500">{label}</div><div className="text-[12.5px] leading-snug">{children}</div></div>
    </div>
  );
  return (
    <div ref={ref} role="tooltip" className="pointer-events-none fixed z-[60] w-[320px] border-2 border-black bg-white shadow-[5px_5px_0_0_#000]" style={pos}>
      <div className="h-1.5 border-b-2 border-black" style={{ background: col }} />
      <div className="flex gap-3 p-3">
        <TalentArt node={node} sector={sector} on={state === 'active'} />
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-black leading-tight">{node.name}</div>
          <div className="mt-0.5 font-mono text-[10px] font-black uppercase" style={{ color: col }}>{t.label} · {sector?.label}{lens && abbr ? ` · ${abbr}` : ''}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            {stateBox}
            <span className="border border-black px-1.5 py-0.5 font-mono text-[9px] font-black uppercase" title="Points to learn">{t.pts} pt{t.pts > 1 ? 's' : ''}</span>
            <span className="border border-black px-1.5 py-0.5 font-mono text-[9px] font-black uppercase" style={{ background: sector?.tint }}>+{t.pts} {sector?.short}</span>
          </div>
        </div>
      </div>
      <div className="space-y-2 border-t-2 border-black px-3 py-2.5">
        {lens ? <>
          <p className="text-[13px] font-semibold leading-snug">{node.text}</p>
          <Block k="R" label="Use" tone="var(--cs-accent)">Right-click any text in the chat → <b>{node.name}</b>. Also opens as a canvas tab.</Block>
        </> : <>
          {node.effect && <p className="text-[13px] font-bold leading-snug">{node.effect}</p>}
          {node.when && <Block k="T" label="Triggers when">{node.when}</Block>}
          {node.do && <Block k="A" label="The tutor will" tone="var(--cs-accent)">{node.do}</Block>}
          {node.gem && <Block k={<Gem size={11} />} label={`Gem · ${node.gem.name}`} tone={sector?.tint}>{node.gem.text}</Block>}
        </>}
      </div>
      {(node.basis || node.skill || conflicts.length > 0 || uses > 0 || measured.length > 0) && (
        <div className="space-y-1 border-t border-dashed border-black px-3 py-2 text-[11px]">
          {node.basis && <div><b className="font-mono text-[9px] uppercase">{node.basis === 'established' ? 'Learning science' : 'Creative'}</b> · {node.basis === 'established' ? 'a known, researched technique' : 'our own adaptation'}</div>}
          {node.skill && <div><b className="font-mono text-[9px] uppercase">Skill</b> · loads “{node.skill}”</div>}
          {conflicts.length > 0 && <div className="text-red-700"><b className="font-mono text-[9px] uppercase">Can't combine with</b> · {conflicts.join(', ')}</div>}
          {uses ? <div><b className="font-mono text-[9px] uppercase">Used</b> · {uses} time{uses > 1 ? 's' : ''} in your chats</div> : null}
          {measured.length > 0 && <div><b className="font-mono text-[9px] uppercase">Measured on you</b> · {measured.join(' · ')} · <b>score {Math.round(techScore(proven).score * 100)}%</b></div>}
        </div>)}
      <div className="border-t-2 border-black bg-[var(--cs-bg)] px-3 py-1.5 font-mono text-[10px] font-black uppercase">
        {state === 'active' ? 'Click for details · refund' : state === 'available' ? `Click to learn · ${cost} pt${cost > 1 ? 's' : ''}` : steps ? `Needs ${steps} node${steps > 1 ? 's' : ''} on the path · ${cost} pts total` : 'Not reachable yet'}
      </div>
    </div>
  );
}
