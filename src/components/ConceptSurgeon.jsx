'use client';
/* eslint-disable */
// Path of Learning (formerly Concept Surgeon) — ported from the single-file artifact. Tutor calls go to /api/tutor, storage to Supabase (src/lib/store.ts).
import React, { useState, useEffect, useRef, useMemo } from 'react';
import katex from 'katex';
import DOMPurify from 'dompurify';
import { createTutor } from '@/lib/tutor-client';
import { RULES } from '@/lib/tutor-rules';
import { projector, outlinePath, wedgePath, DEFAULT_TWEAK, DEFAULT_SHAPE } from '@/lib/tree-shapes';
import { GemGlyph, GemBag, useGemDrag } from '@/components/talents/gems';
import { ShapePanel } from '@/components/talents/shape-panel';
import { AtlasView } from '@/components/atlas/AtlasView';
import { SavedView, useSaved } from '@/components/learn-menu';
import { ReviewView } from '@/components/review';
import { ComposerBridge, ComposerPlus, ModelPicker, DeadlineChip } from '@/components/composer-extras';
import { deadlineContext } from '@/lib/deadline';
import { stripMarks } from '@/lib/rich';
import { HighlightContext } from '@/components/rich-text';
import { conceptKinds, toolFits, KIND_LABEL } from '@/lib/tool-fit';
import { AnswerActionsContext } from '@/components/answer-actions';
import { ArtifactContext, CanvasSplit, CanvasBar, ArtifactPanel } from '@/components/artifacts';
import { RotateCcw as LReview, Star as LStar, EyeOff as LEyeOff } from 'lucide-react';
import { AsidePanel } from '@/components/aside-chat';
import { Bookmark as LBookmark, X as LX, XCircle as LXCircle, MessageSquare as LMsg } from 'lucide-react';
import { PanelRight, Stethoscope, Layers3 as LCards, BookOpen as LCourse, Clapperboard as LClap, Shapes as LShapes, Sparkles as LSpark, NotebookPen as LNotes } from 'lucide-react';
import { ExplorePanel } from '@/components/explorable/ExploreCard';
import { WidgetPanel } from '@/components/widget-card';
import { VideoPanel } from '@/components/manim-card';
import { CourseContext, CoursePanel, FigureView } from '@/components/course-panel';
import { NotesPanel } from '@/components/notes/NotesCard';
import { RolePicker, RoleIcon } from '@/components/tutor-role';
import { ExtensionsPanel, SlashMenu, takeSlash, setLocalCommands, runLocalSlash } from '@/components/extensions';
import { PRO, autoProfession, roleContext } from '@/lib/professions';
import { buildCourse, courseContext, packCards, delFile, emptyPack, pageFigure, courseTexts, retrieve } from '@/lib/course';
import { CardsPanel } from '@/components/cards-panel';
import { wrapPrompt, onePrompt, rephrasePrompt, parseCards, plainCard, toWorkspaceItem } from '@/lib/cards';
import { shouldProbe, probePrompt, parseProbe, logTeach, applyProbe, applyDelayed, setOutcome, isConfused, loopContext, techScore } from '@/lib/learn-loop';
import { ProbeContext } from '@/components/probe-card';
import { PLUGINS } from '@/plugins';
import { TalentTooltip } from '@/components/talent-tooltip';
import { TALENT_LIST, talentsFor, talentLine } from '@/lib/talents';
import { learnCard, reviewCard, migrateCards, dueList, canonId, retainFacts, resolveFacts, activeFacts, recallEpisodes, pruneEpisodes, consolidatePrompt, memoryContext, toB64 } from '@/lib/memory';
import { connectStore } from '@/lib/store';
import { AssistantRuntimeProvider, useExternalStoreRuntime, SimpleImageAttachmentAdapter, WebSpeechDictationAdapter } from '@assistant-ui/react';
import { Thread } from '@/components/assistant-ui/elements/thread.aui';
import { ThreadList } from '@/components/assistant-ui/elements/thread-list.aui';
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarInset, SidebarTrigger, SidebarRail } from '@/components/ui/sidebar';
import { ProfileMenu, SettingsDialog, useSettings, settingsContext, SETTINGS_KEY } from '@/components/settings';
import { DemoKeyButton } from '@/components/demo-key';

// ============================================================
// 0. ICONS (lucide shapes, inline)
// ============================================================
const mk = (children) => ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{children}</svg>
);
const MessageSquare = mk(<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />);
const Play = mk(<polygon points="6 3 20 12 6 21 6 3" />);
const Languages = mk(<><path d="m5 8 6 6" /><path d="m4 14 6-6 2-3" /><path d="M2 5h12" /><path d="M7 2h1" /><path d="m22 22-5-10-5 10" /><path d="M14 18h6" /></>);
const History = mk(<><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" /></>);
const Baby = mk(<><path d="M9 12h.01" /><path d="M15 12h.01" /><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5" /><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1" /></>);
const Globe = mk(<><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></>);
const GitBranch = mk(<><line x1="6" x2="6" y1="3" y2="15" /><circle cx="18" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M18 9a9 9 0 0 1-9 9" /></>);
const Compass = mk(<><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></>);
const PanelLeftClose = mk(<><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" /><path d="m16 15-3-3 3-3" /></>);
const PanelLeftOpen = mk(<><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" /><path d="m14 9 3 3-3 3" /></>);
const Plus = mk(<><path d="M5 12h14" /><path d="M12 5v14" /></>);
const Trash2 = mk(<><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /><line x1="10" x2="10" y1="11" y2="17" /><line x1="14" x2="14" y1="11" y2="17" /></>);
const Send = mk(<><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>);
const Camera = mk(<><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z" /><circle cx="12" cy="13" r="3" /></>);

// ============================================================
// 1. SURGICAL TOOLS CONFIGURATION
// ============================================================
const SURGICAL_TOOLS = [
  { id: 'chat', label: 'AI Chat', icon: MessageSquare },
  { id: 'simulation', label: 'Simulation', icon: Play },
  { id: 'etymology', label: 'Language', icon: Languages },
  { id: 'history', label: 'History', icon: History },
  { id: 'eli5', label: 'ELI5', icon: Baby },
  { id: 'analogies', label: 'Analogies', icon: Globe },
  { id: 'category', label: 'Category', icon: GitBranch },
  { id: 'map', label: 'Map', icon: Compass }
];

// ============================================================
// 2. TAILORED INTERACTIVE SIMULATIONS (ONE PER CONCEPT)
// ============================================================
function CircleRingSimulation({ value }) {
  const rings = Math.max(2, Math.min(30, value));
  const [unrolled, setUnrolled] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-bold uppercase text-neutral-600">Rings: {rings}</span>
        <button type="button" onClick={() => setUnrolled((u) => !u)} className="px-3 py-1.5 text-xs font-mono font-bold uppercase border-2 border-black bg-yellow-300 hover:bg-yellow-400 shadow-[2px_2px_0px_0px_#000] active:translate-y-0.5 cursor-pointer">
          {unrolled ? '← Roll Back into Circle' : 'Unroll into Triangle →'}
        </button>
      </div>
      <div className="w-full h-56 border-2 border-black bg-white flex items-center justify-center p-4 overflow-hidden">
        {!unrolled ? (
          <svg viewBox="-110 -110 220 220" className="w-48 h-48">
            {Array.from({ length: rings }).map((_, i) => {
              const r = 95 * (1 - i / rings);
              return <circle key={i} cx="0" cy="0" r={r} fill={i % 2 === 0 ? '#2563EB' : '#FACC15'} stroke="#000" strokeWidth="1" />;
            })}
            <line x1="0" y1="0" x2="95" y2="0" stroke="#000" strokeWidth="2.5" />
            <text x="45" y="-6" fontSize="14" fontWeight="bold" fill="#000">R</text>
          </svg>
        ) : (
          <svg viewBox="0 0 260 150" className="w-full max-w-md h-44">
            {Array.from({ length: rings }).map((_, i) => {
              const frac = (i + 1) / rings;
              const barH = 120 / rings;
              const y = 10 + i * barH;
              const w = frac * 220;
              return <rect key={i} x={130 - w / 2} y={y} width={w} height={Math.max(1, barH - 0.5)} fill={i % 2 === 0 ? '#2563EB' : '#FACC15'} stroke="#000" strokeWidth="0.6" />;
            })}
            <text x="130" y="145" textAnchor="middle" fontSize="12" fontWeight="bold">Base = 2πR · Height = R → Area = ½(2πR)(R) = πR²</text>
          </svg>
        )}
      </div>
    </div>
  );
}

function DerivativeSimulation({ value }) {
  const xVal = ((value - 15) / 10) * 1.5;
  const yVal = xVal * xVal;
  const slope = 2 * xVal;
  const toSvgX = (x) => 130 + x * 45;
  const toSvgY = (y) => 150 - y * 25;
  const tx1 = xVal - 1.2, ty1 = yVal + slope * (tx1 - xVal);
  const tx2 = xVal + 1.2, ty2 = yVal + slope * (tx2 - xVal);
  const curvePoints = Array.from({ length: 41 }).map((_, i) => { const x = -2.2 + i * 0.11; return `${toSvgX(x)},${toSvgY(x * x)}`; }).join(' ');
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-mono font-bold">
        <span>x = {xVal.toFixed(2)}</span>
        <span className="px-2 py-0.5 bg-blue-100 border border-black text-blue-800">Slope (dy/dx) = {slope.toFixed(2)}</span>
      </div>
      <div className="w-full h-56 border-2 border-black bg-white flex items-center justify-center p-2">
        <svg viewBox="0 0 260 175" className="w-full h-full max-w-md">
          <line x1="15" y1="150" x2="245" y2="150" stroke="#999" strokeWidth="1.5" />
          <line x1="130" y1="10" x2="130" y2="165" stroke="#999" strokeWidth="1.5" />
          <polyline fill="none" stroke="#000" strokeWidth="2.5" points={curvePoints} />
          <line x1={toSvgX(tx1)} y1={toSvgY(ty1)} x2={toSvgX(tx2)} y2={toSvgY(ty2)} stroke="#2563EB" strokeWidth="2.5" strokeDasharray="4 2" />
          <circle cx={toSvgX(xVal)} cy={toSvgY(yVal)} r="5.5" fill="#FACC15" stroke="#000" strokeWidth="2" />
        </svg>
      </div>
    </div>
  );
}

function EntropySimulation({ value }) {
  const spread = Math.max(0.05, Math.min(1, value / 30));
  const particles = Array.from({ length: 36 }).map((_, i) => {
    const seedX = ((i * 73) % 100) / 100, seedY = ((i * 41) % 100) / 100;
    return { x: 16 + seedX * (228 * spread), y: 16 + seedY * (140 * spread), i };
  });
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-mono font-bold">
        <span>Disorder Level: {Math.round(spread * 100)}%</span>
        <span className="px-2 py-0.5 bg-amber-100 border border-black">{spread < 0.35 ? 'Low Entropy (Ordered)' : spread < 0.7 ? 'Spreading Out' : 'High Entropy (Disordered)'}</span>
      </div>
      <div className="w-full h-56 border-2 border-black bg-neutral-950 flex items-center justify-center p-2">
        <svg viewBox="0 0 260 172" className="w-full h-full max-w-md border border-neutral-700 bg-neutral-900">
          {particles.map((p) => <circle key={p.i} cx={p.x} cy={p.y} r="4" fill={p.i % 3 === 0 ? '#FACC15' : '#38BDF8'} />)}
        </svg>
      </div>
    </div>
  );
}

function RecursionSimulation({ value }) {
  const depth = Math.max(1, Math.min(7, Math.round((value / 30) * 6) + 1));
  const lines = [];
  const drawBranch = (x, y, len, angle, d) => {
    if (d === 0) return;
    const x2 = x + Math.cos(angle) * len, y2 = y + Math.sin(angle) * len;
    lines.push({ x1: x, y1: y, x2, y2, d });
    drawBranch(x2, y2, len * 0.72, angle - 0.42, d - 1);
    drawBranch(x2, y2, len * 0.72, angle + 0.42, d - 1);
  };
  drawBranch(130, 165, 42, -Math.PI / 2, depth);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-mono font-bold">
        <span>Recursion Depth: {depth}</span>
        <span className="px-2 py-0.5 bg-emerald-100 border border-black">Branches: {lines.length}</span>
      </div>
      <div className="w-full h-56 border-2 border-black bg-white flex items-center justify-center p-2">
        <svg viewBox="0 0 260 175" className="w-full h-full max-w-md">
          {lines.map((l, idx) => <line key={idx} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={l.d <= 2 ? '#16A34A' : '#000'} strokeWidth={Math.max(1, l.d * 0.7)} />)}
        </svg>
      </div>
    </div>
  );
}

function EmergenceSimulation({ value }) {
  const threshold = Math.max(0.1, Math.min(0.95, value / 30));
  const cols = 12, rows = 7;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-mono font-bold">
        <span>Neighbor Alignment: {Math.round(threshold * 100)}%</span>
        <span className="px-2 py-0.5 bg-purple-100 border border-black">Macro Pattern</span>
      </div>
      <div className="w-full h-56 border-2 border-black bg-white flex items-center justify-center p-4">
        <div className="grid grid-cols-12 gap-1.5 w-full max-w-md">
          {Array.from({ length: cols * rows }).map((_, idx) => {
            const wave = Math.sin(idx * 0.45 + threshold * 5) * 0.5 + 0.5;
            const active = wave < threshold;
            return <div key={idx} className={`h-5 border border-black transition-colors duration-200 ${active ? 'bg-blue-600' : 'bg-yellow-200'}`} />;
          })}
        </div>
      </div>
    </div>
  );
}

// A drawn (non-interactive) visual for concepts the tutor added
function DrawnSimulation({ svg }) {
  const html = useMemo(() => cleanSvg(svg), [svg]);
  return (
    <div className="w-full min-h-56 border-2 border-black bg-white flex items-center justify-center p-4 overflow-hidden">
      {html ? <div className="w-full max-w-md [&_svg]:w-full [&_svg]:h-auto" dangerouslySetInnerHTML={{ __html: html }} /> : <p className="text-xs font-mono font-bold uppercase text-neutral-500">No diagram yet for this concept.</p>}
    </div>
  );
}

// ============================================================
// 3. MULTI-SUBJECT HIERARCHICAL DATASET (seed concepts)
// ============================================================
const CONCEPTS_DATA = {
  calculus: {
    id: 'calculus', father: 'Mathematics', parentGroup: 'Analysis', title: 'Integral Calculus',
    tagline: 'Adding infinitely many tiny slices to find the whole.',
    simulation: { prompt: 'Slice a circle into concentric rings, then unroll them into a triangle.', min: 2, max: 30, defaultVal: 8, render: (val) => <CircleRingSimulation value={val} />, question: 'If you unroll the outermost ring of radius R, how long is it?', options: ['2πR', '2R', 'πR²'], correct: '2πR' },
    etymology: { word: 'Calculus / Integral', origin: 'Latin "calculus" (small pebble) & "integer" (whole, untouched).', insight: 'Romans used pebbles on counting boards. Integrating literally means making tiny pieces whole again.' },
    history: [
      { year: '250 BCE', note: 'Archimedes approximated circle area using inscribed polygons (method of exhaustion).' },
      { year: '1665–1675', note: 'Newton and Leibniz independently unified rates (derivatives) and sums (integrals).' },
      { year: '1854', note: 'Bernhard Riemann formalized definite integrals using infinitely thin rectangles.' }
    ],
    eli5: 'Imagine trying to measure the water in a weirdly shaped swimming pool. You could fill it using identical small cups and count how many cups it took. Integrals do the same thing using infinitely tiny slices!',
    analogies: [
      { domain: 'Music', text: 'A song is built from tiny individual sound waves summed over time.' },
      { domain: 'Driving', text: 'Adding up your speedometer readings every second tells you total distance traveled.' }
    ],
    category: 'Integrals are a specific case of an Accumulation Functor — mapping local changes (a morphism) into a global total across many domains.',
    mapNodes: [
      { id: 'n1', label: 'Area & Accumulation', desc: 'Intuition of adding tiny pieces to get a total.' },
      { id: 'n2', label: 'Riemann Sums', desc: 'Approximating curves with rectangles of width Δx.' },
      { id: 'n3', label: 'Fundamental Theorem', desc: 'Connecting derivatives and integrals as opposites.' },
      { id: 'n4', label: 'Applications & Volumes', desc: 'Using integrals for work, probability, and 3D solids.' }
    ]
  },
  derivatives: {
    id: 'derivatives', father: 'Mathematics', parentGroup: 'Analysis', title: 'Derivatives & Rates',
    tagline: 'Measuring how fast something changes at one exact instant.',
    simulation: { prompt: 'Slide along the curve y = x² to see how the instantaneous slope changes.', min: 0, max: 30, defaultVal: 21, render: (val) => <DerivativeSimulation value={val} />, question: 'At x = 0 (the bottom of the parabola), what is the slope of the tangent line?', options: ['0', '1', '2'], correct: '0' },
    etymology: { word: 'Derivative', origin: 'Latin "derivare" (to draw off water from a stream).', insight: 'A derivative draws off the exact rate of change hiding inside a function.' },
    history: [
      { year: '1630s', note: 'Fermat found peaks and valleys by setting tiny increments close to zero.' },
      { year: '1666', note: 'Newton called derivatives "fluxions" to describe moving planetary speeds.' }
    ],
    eli5: 'When you ride a bike, your average speed is total distance divided by time. Your derivative is what a speedometer would say right NOW at this exact millisecond.',
    analogies: [
      { domain: 'Sports', text: 'A radar gun reading a football shot right as it leaves the player’s boot.' },
      { domain: 'Cooking', text: 'How fast the oven temperature is climbing per minute.' }
    ],
    category: 'Linearization: approximating a complex curved object locally with its simplest flat counterpart (a tangent arrow).',
    mapNodes: [
      { id: 'd1', label: 'Average Rate of Change', desc: 'Slope between two points on a graph.' },
      { id: 'd2', label: 'Limits & Zooming In', desc: 'Shrinking the gap Δx closer to zero.' },
      { id: 'd3', label: 'Instantaneous Slope', desc: 'Tangent line at a single point.' },
      { id: 'd4', label: 'Optimization', desc: 'Finding peaks, valleys, and best solutions.' }
    ]
  },
  entropy: {
    id: 'entropy', father: 'Physics', parentGroup: 'Thermodynamics', title: 'Entropy & Disorder',
    tagline: 'Why things naturally spread out and mix over time.',
    simulation: { prompt: 'Increase time/energy to watch ordered particles spread across the box.', min: 2, max: 30, defaultVal: 12, render: (val) => <EntropySimulation value={val} />, question: 'Why does a tidy room naturally become messy over time?', options: ['There are far more messy states than tidy ones', 'Gravity pulls objects apart', 'Energy is destroyed'], correct: 'There are far more messy states than tidy ones' },
    etymology: { word: 'Entropy', origin: 'Greek "en-" (inside) + "trope" (transformation / turning).', insight: 'Coined by Rudolf Clausius in 1865 to mirror the word "energy".' },
    history: [
      { year: '1824', note: 'Sadi Carnot studied why steam engines lose usable heat.' },
      { year: '1877', note: 'Ludwig Boltzmann linked entropy to the number of possible particle arrangements.' }
    ],
    eli5: 'There is only one way to stack your Lego bricks neatly in a box, but a million ways to spill them across the floor. Spill them randomly, and you almost always get a mess!',
    analogies: [
      { domain: 'Daily Life', text: 'Milk mixing into hot coffee — it spreads out, never un-mixes on its own.' },
      { domain: 'Cards', text: 'Shuffling a sorted deck of cards turns order into randomness.' }
    ],
    category: 'Information & State-Space measure: counting the multiplicity of microstates mapped to a single macrostate.',
    mapNodes: [
      { id: 'e1', label: 'Order vs. Disorder', desc: 'Why systems evolve from neat to spread out.' },
      { id: 'e2', label: 'Microstates', desc: 'Counting possible arrangements of particles.' },
      { id: 'e3', label: 'Second Law', desc: 'Total entropy in an isolated system never decreases.' },
      { id: 'e4', label: 'Arrow of Time', desc: 'How entropy gives time its forward direction.' }
    ]
  },
  recursion: {
    id: 'recursion', father: 'Computer Science', parentGroup: 'Algorithms', title: 'Recursion',
    tagline: 'Solving a big problem by solving smaller copies of itself.',
    simulation: { prompt: 'Adjust the slider to grow the fractal tree deeper by repeating the same rule.', min: 1, max: 30, defaultVal: 18, render: (val) => <RecursionSimulation value={val} />, question: 'What prevents a recursive function from running forever?', options: ['A base case', 'A faster CPU', 'Bigger variables'], correct: 'A base case' },
    etymology: { word: 'Recursion', origin: 'Latin "recurrere" (to run back).', insight: 'A function that keeps running back to itself with a smaller input.' },
    history: [
      { year: '1930s', note: 'Kurt Gödel and Alonzo Church formalized recursive functions.' },
      { year: '1958', note: 'Lisp made recursion a core tool for software engineering.' }
    ],
    eli5: 'Imagine opening a Russian nesting doll to find a smaller doll inside, and repeating until you reach the tiniest solid doll that doesn’t open!',
    analogies: [
      { domain: 'Everyday', text: 'Looking up a word in a dictionary, then looking up a word inside its definition.' },
      { domain: 'Nature', text: 'A fern leaf where each tiny leaflet looks like the whole fern.' }
    ],
    category: 'Self-similar Fixed Point: defining an object inductively via a base case and a self-referencing step.',
    mapNodes: [
      { id: 'r1', label: 'Base Case', desc: 'Knowing when to stop repeating.' },
      { id: 'r2', label: 'Recursive Step', desc: 'Shrinking the problem into a smaller copy.' },
      { id: 'r3', label: 'Call Stack', desc: 'How memory remembers unfinished layers.' },
      { id: 'r4', label: 'Trees & Fractals', desc: 'Applying recursion to branching structures.' }
    ]
  },
  emergence: {
    id: 'emergence', father: 'Systems & Logic', parentGroup: 'Complexity', title: 'Emergence',
    tagline: 'Simple local rules producing surprising global patterns.',
    simulation: { prompt: 'Adjust neighbor alignment to watch macro waves emerge from simple cells.', min: 2, max: 30, defaultVal: 15, render: (val) => <EmergenceSimulation value={val} />, question: 'Which of the following is an example of emergence?', options: ['A traffic jam forming from cars braking', 'A single brick sitting on the floor', 'A solitary pendulum'], correct: 'A traffic jam forming from cars braking' },
    etymology: { word: 'Emergence', origin: 'Latin "emergere" (to rise up or come out of water).', insight: 'New properties rise up that do not exist in the individual parts alone.' },
    history: [
      { year: '1875', note: 'G.H. Lewes coined "emergent" to describe properties greater than the sum of parts.' },
      { year: '1970', note: 'John Conway’s Game of Life showed complex life-like behavior from 4 simple rules.' }
    ],
    eli5: 'One ant is pretty simple. Put a thousand ants together following simple scent rules, and suddenly they build bridges, farms, and highways!',
    analogies: [
      { domain: 'Sports', text: 'A stadium wave appearing from fans just standing up after their neighbor.' },
      { domain: 'Biology', text: 'Your thoughts emerging from billions of individual neurons firing.' }
    ],
    category: 'Non-linear Composition: a functor where the image of a combined system exhibits properties absent in its components.',
    mapNodes: [
      { id: 'm1', label: 'Simple Agents', desc: 'Individual units with limited local vision.' },
      { id: 'm2', label: 'Feedback Loops', desc: 'How neighbors amplify or dampen each other.' },
      { id: 'm3', label: 'Macro Patterns', desc: 'Flocks, cities, economies, and consciousness.' },
      { id: 'm4', label: 'Phase Transitions', desc: 'Sudden shifts when rules cross a threshold.' }
    ]
  }
};

// ============================================================
// 4. THE TUTOR (Un+1 driver) — rules, rendering, storage
// ============================================================


const WELCOME = 'Welcome to Path of Learning! Ask about a concept or type one to dive in: **calculus**, **derivatives**, **entropy**, **recursion**, or **emergence**.';
const WELCOME_NEW = 'New surgical session started! Pick a concept to dissect: **calculus**, **derivatives**, **entropy**, **recursion**, or **emergence**.';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'n' + Date.now();
const MATH = /(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$)/;
function richHTML(t) {
  return String(t || '').split(MATH).map((part, i) => {
    if (i % 2) {
      const disp = part.startsWith('\\[') || part.startsWith('$$');
      try { return katex ? katex.renderToString(part.slice(2, -2), { displayMode: disp, throwOnError: false, trust: false }) : esc(part); } catch (e) { return esc(part); }
    }
    return esc(part).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/^- /gm, '• ');
  }).join('');
}
function cleanSvg(v) {
  if (!v || typeof window === 'undefined') return '';
  const c = DOMPurify.sanitize(String(v), { USE_PROFILES: { svg: true }, FORBID_TAGS: ['foreignObject', 'image', 'use', 'style', 'a'], FORBID_ATTR: ['href', 'xlink:href'] });
  return c && c.includes('<svg') ? c : '';
}
function parseOut(text) {
  const i = text.indexOf('@@STATE');
  if (i < 0) return { say: text.trim(), st: null };
  const js = text.slice(i + 7).trim().replace(/^```(json)?/, '').replace(/```$/, '');
  const a = js.indexOf('{'), b = js.lastIndexOf('}');
  let st = null; try { st = JSON.parse(js.slice(a, b + 1)); } catch (e) {}
  return { say: text.slice(0, i).trim(), st };
}
function matchSeed(text) {
  const lower = String(text || '').toLowerCase();
  if (lower.includes('deriv') || lower.includes('slope')) return 'derivatives';
  if (lower.includes('calc') || lower.includes('integ')) return 'calculus';
  if (lower.includes('entro') || lower.includes('disord') || lower.includes('heat')) return 'entropy';
  if (lower.includes('recurs') || lower.includes('fractal')) return 'recursion';
  if (lower.includes('emerg') || lower.includes('complex')) return 'emergence';
  return null;
}
const newRide = () => ({ dest: null, route: [], at: 0, turns: 0, shortRun: 0, arrived: false, lastAt: 0 });
const LK = 'concept-surgeon-v1';
const loadLocal = () => { try { return JSON.parse(localStorage.getItem(LK) || 'null'); } catch (e) { return null; } };

let tutor = null, imgOK = false, db = null, uid = null;
// re-made when this file is hot-reloaded (the mount effect does not run again then)
if (typeof window !== 'undefined') { try { tutor = createTutor(); imgOK = true; } catch (e) {} }

// ============================================================
// BUILD SYSTEM — items, builds, forge
// ============================================================
const Smile = mk(<><circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2" /><line x1="9" x2="9.01" y1="9" y2="9" /><line x1="15" x2="15.01" y1="9" y2="9" /></>);
const Swords = mk(<><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5" /><line x1="13" x2="19" y1="19" y2="13" /><line x1="16" x2="20" y1="16" y2="20" /><line x1="19" x2="21" y1="21" y2="19" /><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5" /><line x1="5" x2="9" y1="14" y2="18" /><line x1="7" x2="4" y1="17" y2="20" /><line x1="3" x2="5" y1="19" y2="21" /></>);
const Target = mk(<><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></>);
const Shapes = mk(<><path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z" /><rect x="3" y="14" width="7" height="7" rx="1" /><circle cx="17.5" cy="17.5" r="3.5" /></>);
const Zap = mk(<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />);
const BookOpen = mk(<><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></>);
const Layers = mk(<><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" /><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" /><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" /></>);
const Sparkles = mk(<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />);
const PanelIcon = mk(<><rect x="3" y="3" width="18" height="18" rx="1" /><path d="M15 3v18" /></>);
const XIcon = mk(<><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>);

const SLOTS = 6;
const BASES = {
  simulation: { label: 'Simulation', icon: Play, desc: 'Play with it: an interactive model or diagram.', static: true },
  etymology: { label: 'Language', icon: Languages, desc: 'What the name literally means.', static: true },
  history: { label: 'History', icon: History, desc: 'How humans discovered it.', static: true },
  eli5: { label: 'ELI5', icon: Baby, desc: 'Explained like you are five.', static: true },
  analogies: { label: 'Analogies', icon: Globe, desc: 'Mirrors from everyday life.', static: true },
  category: { label: 'Category', icon: GitBranch, desc: 'The universal pattern behind it.', static: true },
  gist: { label: 'Gist', icon: Zap, desc: 'GIST, in simple words, core elements, mental model, one example.' },
  memes: { label: 'Memes', icon: Smile, desc: 'The idea told through a well-known meme format, written as text panels.' },
  debate: { label: 'Contradiction', icon: Swords, desc: 'A paradox or a tempting wrong idea for the student to break.' },
  quiz: { label: 'Quiz', icon: Target, desc: 'One sharp multiple-choice question; reason before reveal.' },
  diagram: { label: 'Diagram', icon: Shapes, desc: 'A custom drawing of how the parts relate.' },
  story: { label: 'Story', icon: BookOpen, desc: 'A short scene where the idea happens.' },
  custom: { label: 'Custom', icon: Sparkles, desc: 'A technique you or the AI invented.' }
};
const STARTER_ITEMS = Object.fromEntries(Object.keys(BASES).filter((b) => b !== 'custom').map((b) => [b, { id: b, base: b, mods: [], name: BASES[b].label }]));
const MENU_TOOLS_ALL = ['map', ...Object.keys(STARTER_ITEMS)];
const STARTER_BUILD = { id: 'b-starter', name: 'Surgeon (starter)', slots: ['simulation', 'etymology', 'history', 'eli5', 'analogies', 'category'] };
const FEATURED_BUILDS = [
  { name: 'The Historian', note: 'Story first, then the name, then the pattern.', items: [{ base: 'history', mods: [] }, { base: 'etymology', mods: [] }, { base: 'story', mods: [] }, { base: 'gist', mods: [] }, { base: 'quiz', mods: [] }] },
  { name: 'The Tinkerer', note: 'Touch it, draw it, test it.', items: [{ base: 'simulation', mods: [] }, { base: 'diagram', mods: [] }, { base: 'quiz', mods: [] }, { base: 'gist', mods: [] }] },
  { name: 'Meme Lord', note: 'Digestible, funny, then checked.', items: [{ base: 'memes', mods: [] }, { base: 'eli5', mods: [] }, { base: 'analogies', mods: ['pop culture'] }, { base: 'quiz', mods: [] }] },
  { name: 'The Philosopher', note: 'Break wrong ideas, find the pattern.', items: [{ base: 'debate', mods: [] }, { base: 'category', mods: [] }, { base: 'history', mods: [] }, { base: 'gist', mods: [] }] }
];
const itemIsStatic = (it) => it && BASES[it.base]?.static && !(it.mods || []).length && !it.custom;
const itemLabel = (it) => it ? (it.name || BASES[it.base]?.label || 'Item') : 'Item';
const itemIcon = (it) => (BASES[it?.base] || BASES.custom).icon;
const describeItem = (it) => `${BASES[it.base]?.desc || 'A learning technique.'}${(it.mods || []).length ? ' Flavor it with: ' + it.mods.join(', ') + '.' : ''}${it.custom ? ' Technique: ' + it.custom : ''}`;
const newId = (p) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

async function forgeCard(item, concept, profile, interests) {
  const j = await tutor.json(`Concept: "${concept.title}" (${concept.father}${concept.parentGroup ? ' / ' + concept.parentGroup : ''}).${concept.context ? ` Meaning in context: ${concept.context}. Stay in this meaning.` : ''}
Make ONE learning card for this concept using this technique: ${describeItem(item)}
Student profile: ${JSON.stringify(profile || {})}. Interests: ${(interests || []).join(', ') || 'unknown'}.
Rules: maximum understanding, minimum complexity. Plain, short, accurate; explain why, not just what. No fluff, no greetings, no motivation. Math as LaTeX in \\[ \\] or \\( \\). Memes: name a well-known meme format and write its panels as short text lines, no images. Use the interests only where they make the idea clearer.
Return ONLY JSON: {"headline": string (max 10 words), "body": string (max 120 words; may use **bold**, lines starting "- ", LaTeX), "svg": string ("" unless a drawing truly helps; one SVG, viewBox about 0 0 260 175, single quotes inside, colors '#000', '#2563EB', '#FACC15', fill 'none' for outlines), "question": string ("" unless the technique is a quiz or a check helps), "options": [up to 4 short strings], "correct": string (one of options or "")}`, { task: 'lens' });
  return { headline: String(j.headline || ''), body: String(j.body || ''), svg: String(j.svg || '').slice(0, 20000), question: String(j.question || ''), options: (j.options || []).slice(0, 4).map(String), correct: String(j.correct || ''), at: Date.now() };
}

function CardView({ card }) {
  const [pick, setPick] = useState(null);
  if (!card) return null;
  return (
    <div className="space-y-3">
      {card.headline && <h3 className="text-xl font-black">{card.headline}</h3>}
      <AssistantText text={card.body} visual={card.svg} />
      {card.question && (
        <div className="pt-3 border-t-2 border-black space-y-2">
          <p className="font-bold text-sm">{card.question}</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {card.options.map((o) => (
              <button key={o} type="button" onClick={() => setPick(o)} className={`p-2.5 text-xs font-mono font-bold border-2 border-black shadow-[2px_2px_0px_0px_#000] cursor-pointer ${pick === o ? (o === card.correct ? 'bg-emerald-300' : 'bg-red-300') : 'bg-white hover:bg-yellow-100'}`}>{o}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function GeneratedItemView({ item, concept, card, onForge, forging }) {
  useEffect(() => { if (!card && !forging && tutor) onForge(); }, [item.id, concept.id]);
  const Icon = itemIcon(item);
  return (
    <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000] space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-mono font-bold uppercase bg-yellow-300 px-2 py-0.5 border border-black flex items-center gap-1"><Icon size={12} /> {BASES[item.base]?.label || 'Custom'}</span>
        {(item.mods || []).map((m) => <span key={m} className="text-[10px] font-mono font-bold uppercase bg-blue-100 px-2 py-0.5 border border-black">+ {m}</span>)}
      </div>
      <h2 className="text-2xl font-black">{itemLabel(item)} · {concept.title}</h2>
      {forging ? <p className="text-xs font-mono font-bold uppercase text-neutral-500 animate-pulse">Forging this card…</p>
        : card ? <CardView card={card} />
        : <p className="text-xs font-mono font-bold uppercase text-neutral-500">{tutor ? 'No card yet.' : 'The tutor is unavailable here, so this item can’t be forged.'}</p>}
      {card && !forging && tutor && <button type="button" onClick={onForge} className="text-[10px] font-mono font-bold uppercase underline underline-offset-2 cursor-pointer">Reforge ↻</button>}
    </div>
  );
}

// ============================================================
// ROADMAP DETAIL (roadmap.sh style) + TECHNIQUE LIBRARY
// ============================================================
const SEED_SUBS = {
  n1: ['Area as counting squares', 'Slicing into strips', 'Sum notation Σ', 'Approximation error'],
  n2: ['Left / right / midpoint sums', 'Width Δx → 0', 'Limit of a sum', 'Definite integral ∫'],
  n3: ['Antiderivatives', 'Area function A(x)', 'A′(x) = f(x)', 'Evaluating ∫ₐᵇ f(x) dx'],
  n4: ['Area between curves', 'Volumes of revolution', 'Work in physics', 'Probability densities'],
  d1: ['Slope of a line', 'Secant line', 'Δy / Δx', 'Units of a rate'],
  d2: ['Limit intuition', 'One-sided limits', 'Continuity', 'h → 0'],
  d3: ['Tangent line', 'Power rule', 'Product & chain rules', 'Higher derivatives'],
  d4: ['Critical points', 'Max / min tests', 'Related rates', 'Real-world optimization'],
  e1: ['Ordered vs mixed states', 'Irreversible processes', 'Heat flows hot → cold'],
  e2: ['Microstate vs macrostate', 'Counting arrangements', 'Probability of states', 'S = k ln W'],
  e3: ['Isolated systems', 'Heat engines & efficiency', 'Carnot limit', 'Local order, global disorder'],
  e4: ['Why time has a direction', 'Low-entropy beginning', 'Information entropy', 'Life and entropy'],
  r1: ['Stopping condition', 'Smallest input', 'Infinite recursion'],
  r2: ['Self-reference', 'Shrinking the problem', 'Factorial & Fibonacci', 'Divide and conquer'],
  r3: ['Stack frames', 'Unwinding', 'Stack overflow', 'Tail recursion'],
  r4: ['Tree traversal', 'Fractals', 'Memoization', 'Recursion vs iteration'],
  m1: ['Agents & local rules', 'Limited information', 'Interaction'],
  m2: ['Positive feedback', 'Negative feedback', 'Delays & oscillation'],
  m3: ['Flocking & swarms', 'Traffic jams', 'Markets & cities', 'Consciousness (open question)'],
  m4: ['Thresholds', 'Tipping points', 'Self-organized criticality', 'Game of Life']
};
// normalise any concept's nodes into {id,label,desc,subs:[{id,label,desc}]}
function roadmapOf(concept, override) {
  const src = override || concept.mapNodes || [];
  return src.map((n, i) => {
    const id = n.id || concept.id + '-' + (i + 1);
    const rawSubs = n.subs || SEED_SUBS[id] || [];
    const needs = (n.needs || []).filter((x) => SECTORS.some((s) => s.id === x)); const dflt = [['intuition'], ['rigor', 'intuition'], ['curiosity', 'rigor'], ['application', 'challenge'], ['challenge', 'focus'], ['curiosity']][i % 6];
    return { id, label: n.label, desc: n.desc || '', needs: needs.length ? needs : dflt, subs: rawSubs.map((s, k) => (typeof s === 'string' ? { id: id + '-s' + k, label: s, desc: '' } : { id: s.id || id + '-s' + k, label: s.label, desc: s.desc || '' })) };
  });
}
const STATUS_STYLE = {
  done: 'bg-emerald-200 line-through decoration-2',
  progress: 'bg-yellow-200',
  skip: 'bg-neutral-200 text-neutral-500 line-through',
  none: ''
};

function RoadmapView({ concept, nodes, status, setStatus, onOpen }) {
  const st = (id) => status[id] || 'none';
  const firstOpen = nodes.find((n) => st(n.id) !== 'done' && st(n.id) !== 'skip');
  const Sub = ({ s, side }) => (
    <div className={`flex items-center ${side === 'left' ? 'flex-row-reverse' : ''}`}>
      <span className="hidden md:block w-5 border-t-2 border-dashed border-black shrink-0" />
      <button type="button" onClick={() => onOpen(s, false)} className={`w-full text-left px-2.5 py-1.5 text-xs font-bold border-2 border-black cursor-pointer hover:-translate-y-0.5 transition-transform ${st(s.id) === 'none' ? 'bg-[#FDF0C4]' : STATUS_STYLE[st(s.id)]}`}>{s.label}</button>
    </div>
  );
  return (
    <div className="relative py-2 flex flex-col items-center">
      <div className="px-3 py-1 bg-black text-white text-[10px] font-mono font-bold uppercase tracking-widest border-2 border-black">Origin · {concept.father}</div>
      {nodes.map((node, idx) => {
        const left = node.subs.filter((_, k) => k % 2 === 1);
        const right = node.subs.filter((_, k) => k % 2 === 0);
        const s = st(node.id);
        const here = firstOpen && firstOpen.id === node.id;
        return (
          <div key={node.id} className="w-full flex flex-col items-center">
            <div className={`w-0.5 h-7 ${idx === 0 || st(nodes[idx - 1].id) === 'done' ? 'bg-black' : 'border-l-2 border-dashed border-neutral-500'}`} />
            <div className="w-full grid grid-cols-1 md:grid-cols-[1fr_minmax(220px,260px)_1fr] gap-2 md:gap-0 items-center">
              <div className="hidden md:flex flex-col gap-1.5 pr-0">{left.map((x) => <Sub key={x.id} s={x} side="left" />)}</div>
              <button type="button" onClick={() => onOpen(node, true)} className={`relative text-left p-3.5 border-2 border-black cursor-pointer transition-all ${s === 'none' ? 'bg-yellow-300' : STATUS_STYLE[s]} ${here ? 'shadow-[4px_4px_0px_0px_#000] ring-2 ring-blue-600' : 'shadow-[3px_3px_0px_0px_#000]'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-black px-1.5 py-0.5 border border-black bg-white no-underline">{String(idx + 1).padStart(2, '0')}</span>
                  {here && <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 border border-black bg-blue-600 text-white">You Are Here</span>}
                  {!here && s !== 'none' && <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 border border-black bg-white">{s === 'progress' ? 'In progress' : s}</span>}
                </div>
                <div className="font-black text-sm mt-1.5">{node.label}</div>
                <div className="flex gap-1 mt-1">{(node.needs || []).map((x) => { const S = SECTORS.find((y) => y.id === x); return S ? <span key={x} className="text-[9px] font-mono font-black px-1 border border-black no-underline" style={{ background: S.tint }}>{S.short}</span> : null; })}</div>
                {node.desc && <p className="text-[11px] text-neutral-800 mt-1 leading-snug">{node.desc}</p>}
              </button>
              <div className="flex flex-col gap-1.5 md:pl-0 pl-4">{right.map((x) => <Sub key={x.id} s={x} side="right" />)}{left.map((x) => <div key={x.id} className="md:hidden"><Sub s={x} side="right" /></div>)}</div>
            </div>
          </div>
        );
      })}
      <div className="w-0.5 h-7 border-l-2 border-dashed border-neutral-500" />
      <div className="px-3 py-1 bg-white text-neutral-600 text-[10px] font-mono font-bold uppercase tracking-widest border-2 border-dashed border-black">Beyond · Deeper Mastery</div>
    </div>
  );
}

function NodeDrawer({ node, isMain, parent, concept, status, setStatus, onClose, onLearn, attrs, onStrengthen }) {
  if (!node) return null;
  const cur = status[node.id] || 'none';
  const btn = (v, l, cls) => <button type="button" onClick={() => setStatus(node.id, cur === v ? 'none' : v)} className={`px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase border-2 border-black cursor-pointer ${cur === v ? cls : 'bg-white hover:bg-yellow-100'}`}>{l}</button>;
  return (
    <div className="fixed inset-0 z-30 flex justify-end" role="dialog" aria-label={node.label}>
      <button type="button" className="absolute inset-0 bg-black/30 cursor-default" onClick={onClose} aria-label="Close" />
      <div className="relative w-full max-w-sm h-full bg-white border-l-2 border-black p-5 overflow-y-auto space-y-4">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[10px] font-mono font-bold uppercase bg-yellow-300 px-2 py-0.5 border border-black">{isMain ? 'Topic' : 'Subtopic'} · {concept.title}</span>
          <button type="button" onClick={onClose} className="p-1 border-2 border-black bg-white hover:bg-red-200 cursor-pointer" aria-label="Close panel"><XIcon size={14} /></button>
        </div>
        <h3 className="text-2xl font-black leading-tight">{node.label}</h3>
        {parent && <p className="text-[11px] font-mono font-bold uppercase text-neutral-500">Part of: {parent.label}</p>}
        {node.desc ? <p className="text-sm leading-relaxed">{node.desc}</p> : <p className="text-sm text-neutral-500">No notes yet. Ask the tutor to walk you through it.</p>}
        {isMain && node.subs.length > 0 && (
          <div className="space-y-1">
            <div className="text-[10px] font-mono font-bold uppercase">Inside this topic</div>
            {node.subs.map((s) => <div key={s.id} className={`px-2 py-1 text-xs font-bold border border-black ${STATUS_STYLE[status[s.id] || 'none'] || 'bg-[#FDF0C4]'}`}>{s.label}</div>)}
          </div>
        )}
        {(() => { const needs = (isMain ? node.needs : parent && parent.needs) || []; if (!needs.length || !attrs) return null; const weak = needs.slice().sort((a, b) => (attrs[a] || 0) - (attrs[b] || 0))[0]; return (
          <div className="p-3 border-2 border-black bg-[var(--cs-bg)] space-y-1.5">
            <div className="text-[10px] font-mono font-bold uppercase">Leans on</div>
            {needs.map((x) => { const S = SECTORS.find((y) => y.id === x); return S ? <div key={x} className="flex justify-between text-xs font-bold"><span>{S.label}</span><span className="font-mono">you: {attrs[x] || 0}</span></div> : null; })}
            {(attrs[weak] || 0) < 4 && <button type="button" onClick={() => onStrengthen(weak)} className="w-full mt-1 px-2 py-1.5 text-[10px] font-mono font-bold uppercase border-2 border-black bg-yellow-300 hover:bg-yellow-400 cursor-pointer">Strengthen {SECTORS.find((y) => y.id === weak).label} in your talents →</button>}
          </div>); })()}
        <div className="space-y-1.5">
          <div className="text-[10px] font-mono font-bold uppercase">Status</div>
          <div className="flex flex-wrap gap-1.5">{btn('done', 'Done', 'bg-emerald-300')}{btn('progress', 'In progress', 'bg-yellow-300')}{btn('skip', 'Skip', 'bg-neutral-300')}</div>
        </div>
        <button type="button" onClick={onLearn} className="w-full px-3 py-2.5 text-xs font-mono font-bold uppercase border-2 border-black bg-black text-white hover:bg-neutral-800 shadow-[3px_3px_0px_0px_var(--cs-accent)] cursor-pointer">Learn this in the chat →</button>
      </div>
    </div>
  );
}

// ---------- Technique library (prompts) ----------
const PROMPTS = [
  // ===== SET UP THE TUTOR =====
  {text:"Act as a world-class tutor in [subject]. Teach me from beginner to advanced. Don't assume I know anything.", cat:"Set Up The Tutor", tags:["tutor","roadmap"]},
  {text:"Create a complete roadmap to master [topic]. Divide it into levels, prerequisites, milestones, projects, and estimated study time.", cat:"Set Up The Tutor", tags:["roadmap","planning"]},
  {text:"Design a daily study plan for mastering [topic] in [time].", cat:"Set Up The Tutor", tags:["planning","schedule"]},
  {text:"Convert this subject into a university-style course with lectures, exercises, quizzes, projects, and exams.", cat:"Set Up The Tutor", tags:["roadmap","structure"]},

  // ===== EXPLAIN & AUDIENCE =====
  {text:"Explain this like I'm 10 years old.", cat:"Explain & Audience", tags:["simplify","audience"]},
  {text:"Explain this like I'm a complete beginner.", cat:"Explain & Audience", tags:["simplify","audience"]},
  {text:"Explain this like I'm a college student.", cat:"Explain & Audience", tags:["audience"]},
  {text:"Explain this like I'm an expert.", cat:"Explain & Audience", tags:["audience","depth"]},
  {text:"Explain this using only analogies.", cat:"Explain & Audience", tags:["analogy"]},
  {text:"Explain this using real-world examples.", cat:"Explain & Audience", tags:["examples"]},
  {text:"Explain recursion like I'm 12 years old.", cat:"Explain & Audience", tags:["audience","example-prompt"]},
  {text:"Explain this from the perspective of a scientist, engineer, teacher, entrepreneur, and historian.", cat:"Explain & Audience", tags:["perspective","audience"]},
  {text:"Explain why.", cat:"Explain & Audience", tags:["depth"]},
  {text:"Explain how.", cat:"Explain & Audience", tags:["depth"]},
  {text:"Explain when.", cat:"Explain & Audience", tags:["depth"]},
  {text:"Explain with examples.", cat:"Explain & Audience", tags:["examples"]},
  {text:"Explain intuitively.", cat:"Explain & Audience", tags:["intuition"]},
  {text:"Explain mathematically.", cat:"Explain & Audience", tags:["maths"]},
  {text:"Explain visually.", cat:"Explain & Audience", tags:["visual"]},
  {text:"Explain historically.", cat:"Explain & Audience", tags:["story","etymology"]},
  {text:"Explain practically.", cat:"Explain & Audience", tags:["depth"]},
  {text:"Give me five different analogies for this concept.", cat:"Explain & Audience", tags:["analogy"]},
  {text:"Compare X vs Y in a table, with similarities, differences, advantages, disadvantages, and when to use each.", cat:"Explain & Audience", tags:["compare"]},
  {text:"Break this concept into the smallest understandable pieces.", cat:"Explain & Audience", tags:["chunking","simplify"]},
  {text:"Explain this using diagrams, mental models, and visual descriptions.", cat:"Explain & Audience", tags:["visual","mental-model"]},

  // ===== TEACHING METHOD =====
  {text:"Teach me [topic]. After every section, ask me to explain it back to you. Identify misunderstandings and correct them.", cat:"Teaching Method", tags:["feynman"]},
  {text:"Teach me by asking questions instead of lecturing.", cat:"Teaching Method", tags:["socratic"]},
  {text:"Never give the full answer immediately. Guide me one step at a time.", cat:"Teaching Method", tags:["step-by-step"]},
  {text:"Teach me through projects instead of theory.", cat:"Teaching Method", tags:["project-based"]},
  {text:"Teach Python through 20 progressively harder projects.", cat:"Teaching Method", tags:["project-based","example-prompt"]},
  {text:"If you had to teach this subject to a future expert, what would you emphasize?", cat:"Teaching Method", tags:["expert-lens"]},
  {text:"Teach this subject from first principles.", cat:"Teaching Method", tags:["first-principles"]},
  {text:"Help me build intuition before introducing formulas.", cat:"Teaching Method", tags:["intuition"]},

  // ===== TEST & DIAGNOSE =====
  {text:"Test my understanding of [topic]. Identify exactly what I don't understand.", cat:"Test & Diagnose", tags:["testing","gap-finding"]},
  {text:"Don't just tell me the answer. Analyze my mistakes and explain why I made them.", cat:"Test & Diagnose", tags:["diagnosis"]},
  {text:"Create 30 questions that force me to remember the important concepts.", cat:"Test & Diagnose", tags:["active-recall","testing"]},
  {text:"Give me problems that become gradually harder.", cat:"Test & Diagnose", tags:["difficulty-curve"]},
  {text:"Keep increasing the difficulty until I'm thinking like an expert.", cat:"Test & Diagnose", tags:["difficulty-curve","expert-lens"]},
  {text:"Interview me on this topic. Ask increasingly difficult questions.", cat:"Test & Diagnose", tags:["testing","difficulty-curve"]},
  {text:"Ask me 5 questions to figure out my current level in [topic], then tell me exactly where to start.", cat:"Test & Diagnose", tags:["gap-finding","level-check"]},
  {text:"Here's what I think I know about [topic]: [your summary]. Find the gaps and errors in my understanding.", cat:"Test & Diagnose", tags:["gap-finding","diagnosis"]},
  {text:"What's the one prerequisite most people skip before learning [topic], and do I have it?", cat:"Test & Diagnose", tags:["gap-finding"]},
  {text:"Rate my answer 1–10 and tell me exactly what's missing.", cat:"Test & Diagnose", tags:["feedback","diagnosis"]},
  {text:"Ask me a follow-up question I wouldn't have thought to ask myself.", cat:"Test & Diagnose", tags:["metacognition"]},
  {text:"Stop and check — am I actually understanding this or just agreeing with you?", cat:"Test & Diagnose", tags:["metacognition"]},

  // ===== MEMORY & RETENTION =====
  {text:"Create flashcards for this topic using spaced repetition principles.", cat:"Memory & Retention", tags:["spaced-repetition","flashcards"]},
  {text:"Create mnemonics, memory palaces, and associations to help me remember.", cat:"Memory & Retention", tags:["mnemonics","memory-palace"]},
  {text:"Design a 90-day plan to learn statistics.", cat:"Memory & Retention", tags:["planning","example-prompt"]},
  {text:"Quiz me on everything we covered today, but frame every question differently than how I originally learned it.", cat:"Memory & Retention", tags:["active-recall","interleaving"]},
  {text:"In one week, ask me these same concepts again but from a new angle to check if it actually stuck.", cat:"Memory & Retention", tags:["spaced-repetition"]},
  {text:"Turn today's session into 10 flashcards ranked by how likely I am to forget them.", cat:"Memory & Retention", tags:["flashcards","spaced-repetition"]},

  // ===== DEPTH & CONNECTIONS =====
  {text:"Give me five real-world case studies where this concept is applied.", cat:"Depth & Connections", tags:["case-study"]},
  {text:"Connect this topic to mathematics, psychology, economics, computer science, philosophy, and everyday life.", cat:"Depth & Connections", tags:["connections"]},
  {text:"Why does this work?", cat:"Depth & Connections", tags:["depth"]},
  {text:"Why was it invented?", cat:"Depth & Connections", tags:["story","depth"]},
  {text:"What problem does it solve?", cat:"Depth & Connections", tags:["depth"]},
  {text:"What are its limitations?", cat:"Depth & Connections", tags:["depth","critique"]},
  {text:"When should I not use it?", cat:"Depth & Connections", tags:["depth","critique"]},
  {text:"What do beginners usually misunderstand?", cat:"Depth & Connections", tags:["gap-finding"]},

  // ===== TRANSFER & STRESS-TEST =====
  {text:"Give me a problem in a completely different domain that uses the same underlying principle as [concept].", cat:"Transfer & Stress-Test", tags:["transfer"]},
  {text:"I just learned [concept]. Now give me a scenario where the obvious answer is wrong and I have to apply it correctly.", cat:"Transfer & Stress-Test", tags:["transfer","stress-test"]},
  {text:"Take what I just learned and make me teach it to a skeptical expert who keeps pushing back.", cat:"Transfer & Stress-Test", tags:["feynman","stress-test"]},
  {text:"Argue the strongest case against what you just taught me. Make me defend it.", cat:"Transfer & Stress-Test", tags:["stress-test","critique"]},
  {text:"Give me an example that looks like it fits the rule but actually breaks it.", cat:"Transfer & Stress-Test", tags:["stress-test","counterexample"]},
  {text:"What would a smart person who's wrong about [topic] confidently believe? Show me the trap.", cat:"Transfer & Stress-Test", tags:["stress-test","gap-finding"]},

  // ===== SPEED & COMPRESSION =====
  {text:"Summarize [topic] in one sentence, then one paragraph, then one page — each version should stand alone.", cat:"Speed & Compression", tags:["summary"]},
  {text:"What are the 3 ideas in [topic] that unlock 80% of the rest? Teach only those first.", cat:"Speed & Compression", tags:["prioritization"]},
  {text:"If I only had 20 minutes to become dangerous at [topic], what would you teach me?", cat:"Speed & Compression", tags:["prioritization"]},

  // ===== WORKING WITH REAL MATERIAL =====
  {text:"Here's [an article/paper/code snippet I'm stuck on]. Don't summarize it — ask me questions until I explain it back correctly.", cat:"Working With Real Material", tags:["feynman","real-material"]},
  {text:"Turn this raw material into a 5-question quiz that tests real understanding, not memorization.", cat:"Working With Real Material", tags:["testing","real-material"]},
  {text:"Rewrite this explanation assuming I already know [X, Y] but not [Z] — skip what I know.", cat:"Working With Real Material", tags:["personalization"]},

  // ===== NAMED TECHNIQUES =====
  {text:"Teach me [topic] using the Feynman Technique. After each section, ask me to explain it back in simple terms. Point out exactly where my explanation breaks down.", cat:"Named Techniques", tags:["feynman"]},
  {text:"Use the Socratic method to teach me [topic]. Don't lecture — ask me questions that lead me to the answer myself.", cat:"Named Techniques", tags:["socratic"]},
  {text:"Break [topic] down using first principles. Strip away assumptions and rebuild the concept from the ground up.", cat:"Named Techniques", tags:["first-principles"]},
  {text:"Test me using active recall. Give me questions with no hints, then tell me what I got wrong and why.", cat:"Named Techniques", tags:["active-recall"]},
  {text:"Create a spaced repetition schedule for [topic] — what to review today, in 3 days, in a week, and in a month.", cat:"Named Techniques", tags:["spaced-repetition"]},
  {text:"Mix problems from [topic A] and [topic B] randomly instead of one after another, so I learn to tell them apart.", cat:"Named Techniques", tags:["interleaving"]},
  {text:"For every fact you give me about [topic], ask me 'why is that true?' before moving on.", cat:"Named Techniques", tags:["elaborative-interrogation"]},
  {text:"Give me deliberate practice: one specific weak point at a time, immediate feedback, increasing difficulty.", cat:"Named Techniques", tags:["deliberate-practice"]},
  {text:"Explain this using both words and a visual/diagram description at the same time.", cat:"Named Techniques", tags:["dual-coding","visual"]},
  {text:"Don't let me look anything up. Force me to retrieve the answer from memory first, then correct me.", cat:"Named Techniques", tags:["retrieval-practice"]},
  {text:"Build me a memory palace for [list of items].", cat:"Named Techniques", tags:["memory-palace","mnemonics"]},
  {text:"Give me mnemonics to remember [topic].", cat:"Named Techniques", tags:["mnemonics"]},
  {text:"Break [complex topic] into chunks of 3-4 related ideas I can hold in memory at once.", cat:"Named Techniques", tags:["chunking"]},
  {text:"Give me an analogy that maps every part of [concept] onto something familiar.", cat:"Named Techniques", tags:["analogy","analogical-reasoning"]},
  {text:"After I answer, ask me how confident I am and why — then check if my confidence was justified.", cat:"Named Techniques", tags:["metacognition"]},

  // ===== POWER PHRASES =====
  {text:"Think step by step.", cat:"Power Phrases", tags:["step-by-step"]},
  {text:"Start from first principles.", cat:"Power Phrases", tags:["first-principles"]},
  {text:"Use the Feynman Technique.", cat:"Power Phrases", tags:["feynman"]},
  {text:"Use the Socratic method.", cat:"Power Phrases", tags:["socratic"]},
  {text:"Challenge my assumptions.", cat:"Power Phrases", tags:["critique"]},
  {text:"Correct my misconceptions.", cat:"Power Phrases", tags:["diagnosis"]},
  {text:"Give concrete examples.", cat:"Power Phrases", tags:["examples"]},
  {text:"Give counterexamples.", cat:"Power Phrases", tags:["counterexample"]},
  {text:"Compare and contrast.", cat:"Power Phrases", tags:["compare"]},
  {text:"Explain intuitively.", cat:"Power Phrases", tags:["intuition"]},
  {text:"Explain mathematically.", cat:"Power Phrases", tags:["maths"]},
  {text:"Explain visually.", cat:"Power Phrases", tags:["visual"]},
  {text:"Break it into small steps.", cat:"Power Phrases", tags:["step-by-step","chunking"]},
  {text:"Quiz me.", cat:"Power Phrases", tags:["testing"]},
  {text:"Test my understanding.", cat:"Power Phrases", tags:["testing"]},
  {text:"Increase the difficulty gradually.", cat:"Power Phrases", tags:["difficulty-curve"]},
  {text:"Give me feedback.", cat:"Power Phrases", tags:["feedback"]},
  {text:"Simulate real-world scenarios.", cat:"Power Phrases", tags:["real-material"]},
  {text:"Teach me like a mentor.", cat:"Power Phrases", tags:["tutor"]},
  {text:"Create a checklist.", cat:"Power Phrases", tags:["reference"]},
  {text:"Create flashcards.", cat:"Power Phrases", tags:["flashcards"]},
  {text:"Create a cheat sheet.", cat:"Power Phrases", tags:["reference"]},
  {text:"Summarize the key takeaways.", cat:"Power Phrases", tags:["summary"]},
  {text:"Use active recall, not passive review.", cat:"Power Phrases", tags:["active-recall"]},
  {text:"Space this out — don't front-load everything.", cat:"Power Phrases", tags:["spaced-repetition"]},
  {text:"Interleave this with what I already know.", cat:"Power Phrases", tags:["interleaving"]},
  {text:"Make me retrieve it before you explain it.", cat:"Power Phrases", tags:["retrieval-practice"]},
  {text:"Quiz me before you teach me.", cat:"Power Phrases", tags:["testing"]},

  // ===== LENSES: MENTAL MODEL / ETYMOLOGY / STORY / SET THEORY / GAME THEORY / PHYSICS / MATHS =====
  {text:"Explain [topic] using the mental model of [analogy, e.g. supply and demand, ecosystems, feedback loops]. What existing mental model does this map onto?", cat:"Lenses", tags:["mental-model"]},
  {text:"What are the 3 mental models an expert in [topic] uses without thinking about it?", cat:"Lenses", tags:["mental-model","expert-lens"]},
  {text:"Give me a mental model I can use to predict what happens in [topic] before I calculate anything.", cat:"Lenses", tags:["mental-model","intuition"]},
  {text:"Break down the etymology of [term]. Where does the word come from, and how does its origin explain what the concept actually means?", cat:"Lenses", tags:["etymology"]},
  {text:"Trace the history of the word [term] — did its meaning shift over time, and does the original meaning help or mislead me now?", cat:"Lenses", tags:["etymology","story"]},
  {text:"Tell me the story of how [concept/discovery] came to be. Who was trying to solve what problem, and what did they get wrong before they got it right?", cat:"Lenses", tags:["story"]},
  {text:"Explain [topic] as a narrative — the conflict, the false starts, the breakthrough.", cat:"Lenses", tags:["story"]},
  {text:"What's the human story behind [topic] that would make it stick in my memory?", cat:"Lenses", tags:["story"]},
  {text:"Explain [topic] using set theory — what's the universal set, what are the subsets, and where do they overlap or exclude each other?", cat:"Lenses", tags:["set-theory"]},
  {text:"Show me [concept A] and [concept B] as sets. What's in the intersection? What's in neither?", cat:"Lenses", tags:["set-theory","compare"]},
  {text:"Explain [topic] as a game — who are the players, what are their incentives, what's the payoff matrix, and what's the equilibrium?", cat:"Lenses", tags:["game-theory"]},
  {text:"Is [situation] a zero-sum or positive-sum game? Walk me through the strategy.", cat:"Lenses", tags:["game-theory"]},
  {text:"What would a rational actor do in [scenario], and why does that explain the outcome?", cat:"Lenses", tags:["game-theory"]},
  {text:"Explain [topic] using physics concepts — forces, equilibrium, energy, momentum, entropy — whichever maps best.", cat:"Lenses", tags:["physics"]},
  {text:"Is there a physical law or principle that [topic] behaves like? Show me the parallel.", cat:"Lenses", tags:["physics","analogy"]},
  {text:"Explain [topic] mathematically. Give me the formula, then explain what each variable actually represents in plain language.", cat:"Lenses", tags:["maths"]},
  {text:"Prove this to me step by step instead of just asserting it.", cat:"Lenses", tags:["maths","step-by-step"]},
  {text:"What's the simplest equation that captures the core idea of [topic]?", cat:"Lenses", tags:["maths"]},

  // ===== MASTER PROMPTS =====
  {text:"I want to master [TOPIC] from beginner to expert. Act as an elite teacher and mentor. Create a structured learning roadmap with clear milestones, prerequisites, exercises, projects, quizzes, and review sessions. Teach one lesson at a time using simple language, analogies, real-world examples, and visual descriptions. Ask me questions throughout to test my understanding before moving on. Identify my misconceptions, explain why they're incorrect, and adapt your teaching based on my answers. Use active recall, spaced repetition, and progressively harder challenges. At the end of each lesson, summarize the key ideas, give practice exercises, recommend additional resources, and tell me exactly what to study next.", cat:"Master Prompts", tags:["tutor","roadmap","feynman","active-recall","spaced-repetition"]},
  {text:"Teach me [topic] using the Feynman Technique and Socratic method. Explain it through a mental model, its etymology, the historical story behind it, and — where relevant — set theory, game theory, physics, or math. Ask me questions throughout, use active recall, and correct my misconceptions before moving on.", cat:"Master Prompts", tags:["feynman","socratic","mental-model","etymology","story","set-theory","game-theory","physics","maths","active-recall"]},
];

const PROMPT_CATS = Array.from(new Set(PROMPTS.map((p) => p.cat)));
const TAG_BASE = [['etymology', 'etymology'], ['story', 'story'], ['analogy', 'analogies'], ['visual', 'diagram'], ['testing', 'quiz'], ['active-recall', 'quiz'], ['flashcards', 'quiz'], ['simplify', 'eli5'], ['audience', 'eli5'], ['critique', 'debate'], ['stress-test', 'debate'], ['counterexample', 'debate'], ['set-theory', 'category'], ['mental-model', 'gist'], ['summary', 'gist'], ['prioritization', 'gist']];
const promptBase = (p) => { for (const [t, b] of TAG_BASE) if (p.tags.includes(t)) return b; return 'custom'; };
const NAMED = ['Feynman', 'Socratic', 'first principles', 'active recall', 'spaced repetition', 'Mix problems', 'why is that true', 'deliberate practice', 'words and a visual', 'look anything up', 'memory palace', 'mnemonics', 'chunks', 'maps every part', 'how confident'];
const NAMED_LABEL = ['Feynman', 'Socratic', 'First principles', 'Active recall', 'Spaced repetition', 'Interleaving', 'Elaborative interrogation', 'Deliberate practice', 'Dual coding', 'Retrieval practice', 'Memory palace', 'Mnemonics', 'Chunking', 'Full analogy map', 'Confidence check'];
function promptName(p) {
  if (p.cat === 'Named Techniques' || p.cat === 'Master Prompts') { const i = NAMED.findIndex((n) => p.text.toLowerCase().includes(n.toLowerCase())); if (p.cat === 'Named Techniques' && i >= 0) return NAMED_LABEL[i]; }
  if (p.cat === 'Master Prompts') return p.text.startsWith('I want to master') ? 'Master: full mentor' : 'Master: all lenses';
  const t = p.text.replace(/\[[^\]]*\]/g, '…').replace(/\s+/g, ' ');
  return t.length > 34 ? t.slice(0, 32).trimEnd() + '…' : t;
}
const fillPrompt = (text, concept) => text.replace(/\[(topic|TOPIC|subject|concept|term|complex topic|concept\/discovery|situation)\]/g, concept.title);


// ============================================================
// TALENT TREE — every technique is a pluggable node
// ============================================================
const SECTORS = [
  { id: 'intuition', label: 'Intuition', short: 'INT', tint: '#EFF6FF', gem: '#3B82F6', blurb: 'See it before you calculate it.' },
  { id: 'rigor', label: 'Rigor', short: 'RIG', tint: '#F5F3FF', gem: '#8B5CF6', blurb: 'Precise, step by step, from first principles.' },
  { id: 'memory', label: 'Memory', short: 'MEM', tint: '#ECFDF5', gem: '#10B981', blurb: 'Make it stick and come back.' },
  { id: 'challenge', label: 'Challenge', short: 'CHA', tint: '#FEF2F2', gem: '#EF4444', blurb: 'Get tested, pushed and corrected.' },
  { id: 'application', label: 'Application', short: 'APP', tint: '#FFF7ED', gem: '#F97316', blurb: 'Use it on real things.' },
  { id: 'curiosity', label: 'Curiosity', short: 'CUR', tint: '#ECFEFF', gem: '#06B6D4', blurb: 'Follow the question: why, where it comes from, where it leads.' },
  { id: 'focus', label: 'Focus', short: 'FOC', tint: '#FEFCE8', gem: '#CA8A04', blurb: 'Pace, chunks, energy, one thing at a time.' },
  { id: 'creativity', label: 'Creativity', short: 'CRE', tint: '#FDF2F8', gem: '#EC4899', blurb: 'Turn ideas into stories, memes and projects.' },
  { id: 'reflection', label: 'Reflection', short: 'REF', tint: '#F1F5F9', gem: '#64748B', blurb: 'Know what you know; find your own gaps.' },
  { id: 'communication', label: 'Communication', short: 'COM', tint: '#F7FEE7', gem: '#65A30D', blurb: 'Explain it so someone else gets it.' }
];
const SECTOR_IDS = SECTORS.map((s) => s.id);
const SECTOR_RULES = [
  ['reflection', ['metacognition', 'gap-finding', 'level-check', 'diagnosis', 'feedback', 'summary']],
  ['communication', ['feynman', 'audience', 'tutor']],
  ['curiosity', ['socratic', 'elaborative-interrogation', 'perspective', 'connections', 'expert-lens', 'etymology', 'depth']],
  ['focus', ['chunking', 'pacing', 'focus', 'motivation', 'energy']],
  ['creativity', ['story', 'case-study', 'analogical-reasoning', 'project-based']],
  ['memory', ['active-recall', 'spaced-repetition', 'flashcards', 'mnemonics', 'memory-palace', 'retrieval-practice', 'interleaving']],
  ['challenge', ['testing', 'difficulty-curve', 'stress-test', 'counterexample', 'critique', 'deliberate-practice']],
  ['rigor', ['maths', 'first-principles', 'step-by-step', 'set-theory', 'game-theory', 'physics', 'chunking', 'structure']],
  ['application', ['examples', 'real-material', 'transfer', 'planning', 'schedule', 'roadmap', 'reference', 'personalization', 'prioritization']],
  ['intuition', ['simplify', 'analogy', 'intuition', 'visual', 'mental-model', 'dual-coding', 'compare']]
];
// lenses = nodes that open a workspace tab (ring next to the core)
const LENS_NODES = [
  ['eli5', 'intuition'], ['analogies', 'intuition'], ['category', 'rigor'], ['diagram', 'rigor'], ['quiz', 'memory'], ['memes', 'creativity'],
  ['debate', 'challenge'], ['gist', 'reflection'], ['simulation', 'application'], ['story', 'creativity'], ['history', 'curiosity'], ['etymology', 'curiosity']
];
const LENS_ABBR = { eli5: 'E5', analogies: 'AN', category: 'CT', diagram: 'DG', quiz: 'QZ', memes: 'MM', debate: 'VS', gist: 'GI', simulation: 'SM', story: 'ST', history: 'HI', etymology: 'LA' };
const CAP = 18;
const shortName = (text) => {
  const t = text.replace(/\[([^\]]*)\]/g, (m, w) => w.split(/[,/]/)[0].replace(/^(an?|your|list of) /i, '')).replace(/\s+/g, ' ').replace(/[.:?]$/, '');
  if (t.length <= 30) return t;
  const cut = t.slice(0, 30); return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,—–-]$/, '') + '…';
};
// the prompt library = gems (student's own variations), sorted into attributes by tag
const GEMS = (() => {
  const seen = new Set();
  const list = PROMPTS.filter((p) => !p.tags.includes('example-prompt') && !seen.has(p.text) && seen.add(p.text));
  const bySector = Object.fromEntries(SECTOR_IDS.map((s) => [s, []]));
  list.forEach((p, i) => {
    const cands = SECTOR_RULES.filter(([, t]) => p.tags.some((x) => t.includes(x))).map(([k]) => k);
    let sec = cands.find((k) => bySector[k].length < CAP);
    if (!sec) sec = [...SECTOR_IDS].sort((a, b) => bySector[a].length - bySector[b].length)[0];
    const tier = p.cat === 'Master Prompts' ? 'keystone' : (p.cat === 'Named Techniques' || p.cat === 'Lenses' || p.cat === 'Set Up The Tutor') ? 'notable' : 'minor';
    const named = p.cat === 'Named Techniques' ? promptName(p) : p.cat === 'Master Prompts' ? promptName(p) : shortName(p.text);
    bySector[sec].push({ id: 'p' + i, kind: 'talent', tier, sector: sec, name: named, text: p.text, cat: p.cat, tags: p.tags });
  });
  return bySector;
})();
const TALENTS = Object.fromEntries(SECTOR_IDS.map((sid) => [sid, talentsFor(sid).map((t) => ({ ...t, text: t.do }))]));
const SPAN = 360 / SECTORS.length;
const ANG = (i) => -90 + i * SPAN; // sector centre angle (deg), first sector at top
const LENS_T = 0.28;
// graph only: every node gets a sector angle (deg) and a depth t (0 = core, 1 = outline). The shape decides x/y.
function layoutTree(forged) {
  const nodes = {}; const edges = [];
  SECTORS.forEach((sec, si) => {
    const c = ANG(si); const span = SPAN * 0.78;
    const lenses = LENS_NODES.filter(([, s]) => s === sec.id);
    const ring1 = lenses.map(([b], j) => { const deg = c + (lenses.length === 1 ? 0 : j === 0 ? -SPAN * 0.3 : SPAN * 0.3); const n = { id: 'L-' + b, kind: 'lens', base: b, tier: 'lens', sector: sec.id, name: BASES[b].label, text: BASES[b].desc, deg, t: LENS_T, ring: 0 }; nodes[n.id] = n; edges.push(['core', n.id]); return n; });
    const order = { minor: 0, notable: 1, keystone: 2 };
    const ts = [...TALENTS[sec.id], ...(forged || []).filter((f) => f.sector === sec.id)];
    // rings by tier: minors, then the notable, then the keystone at the edge
    const rings = ['minor', 'notable', 'keystone'].map((t) => ts.filter((x) => (order[x.tier] ?? 0) === order[t])).filter((r) => r.length);
    const core = { id: 'core', deg: c };
    let prev = ring1.length ? ring1 : [core];
    rings.forEach((items, ri) => {
      const t = LENS_T + ((ri + 1) / (rings.length + 0.35)) * (0.97 - LENS_T);
      const cur = items.map((it, j) => {
        const deg = c - span / 2 + ((j + 0.5) / items.length) * span + (ri % 2 ? SPAN * 0.04 : -SPAN * 0.04);
        const n = { ...it, deg, t, ring: ri + 1 }; nodes[n.id] = n;
        const parent = prev.reduce((best, p) => (Math.abs(p.deg - deg) < Math.abs(best.deg - deg) ? p : best), prev[0]);
        edges.push([parent.id, n.id]);
        return n;
      });
      cur.forEach((n, j) => { if (j > 0 && j % 2 === 0) edges.push([cur[j - 1].id, n.id]); });
      prev = cur;
    });
  });
  const adj = {}; edges.forEach(([a, b]) => { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); });
  return { nodes, edges, adj };
}
const TIER_POINTS = { minor: 1, notable: 2, keystone: 4, lens: 2 };
function connected(alloc, adj) {
  const seen = new Set(['core']); const q = ['core'];
  while (q.length) { const a = q.shift(); (adj[a] || []).forEach((b) => { if (alloc[b] && !seen.has(b)) { seen.add(b); q.push(b); } }); }
  return Object.keys(alloc).filter((k) => alloc[k]).every((k) => seen.has(k));
}
/** keep only allocations still reachable from the core (after the tree changes shape or size) */
function pruneAlloc(alloc, adj) {
  const seen = new Set(['core']); const q = ['core'];
  while (q.length) { const a = q.shift(); (adj[a] || []).forEach((b) => { if (alloc[b] && !seen.has(b)) { seen.add(b); q.push(b); } }); }
  return Object.fromEntries(Object.keys(alloc).filter((k) => alloc[k] && seen.has(k)).map((k) => [k, true]));
}
function pathTo(target, alloc, adj) { // shortest chain of unallocated nodes from the allocated set (or core) to target
  const prev = { core: null }; const q = ['core', ...Object.keys(alloc).filter((k) => alloc[k])];
  q.forEach((k) => (prev[k] = prev[k] === undefined ? null : prev[k]));
  const seen = new Set(q);
  while (q.length) {
    const a = q.shift(); if (a === target) break;
    (adj[a] || []).forEach((b) => { if (!seen.has(b)) { seen.add(b); prev[b] = a; q.push(b); } });
  }
  if (!seen.has(target)) return [];
  const path = []; let c = target; while (c && c !== 'core' && !alloc[c]) { path.unshift(c); c = prev[c]; }
  return path;
}
const DEFAULT_ALLOC = { 'L-eli5': true, 'L-analogies': true, 'L-history': true };
const BASE_POINTS = 12;
const sectorOf = (id) => SECTORS.find((s) => s.id === id) || SECTORS[0];

function TalentTreeSVG({ role, tree, alloc, sockets, selected, onSelect, focusSector, shape, hoverId, tipId, onTip, view = { z: 1, x: 0, y: 0 }, setView }) {
  const { nodes, edges } = tree;
  const P = useMemo(() => projector(shape), [shape]);
  const k = { ...DEFAULT_TWEAK, ...(shape?.tweak || {}) };
  const xy = useMemo(() => { const m = { core: [0, 0] }; Object.values(nodes).forEach((n) => (m[n.id] = P(n.deg, n.t))); return m; }, [nodes, P]);
  const outline = useMemo(() => outlinePath(P), [P]);
  const box = useMemo(() => { let x0 = 0, y0 = 0, x1 = 0, y1 = 0; for (let a = 0; a < 360; a += 3) { const [x, y] = P(a, 1); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } const px = 125, py = 60; return [x0 - px, y0 - py, x1 - x0 + px * 2, y1 - y0 + py * 2]; }, [P]);
  const canTake = (id) => !alloc[id] && (tree.adj[id] || []).some((n) => n === 'core' || alloc[n]);
  const oct = (x, y, r) => Array.from({ length: 8 }).map((_, i) => { const a = (Math.PI / 8) + (i * Math.PI) / 4; return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}`; }).join(' ');
  const z = k.size;
  return (
    <ZoomSvg box={box} view={view} setView={setView}>
      {k.tint && SECTORS.map((s, si) => <path key={s.id} d={wedgePath(P, ANG(si) - SPAN / 2, ANG(si) + SPAN / 2)} fill={s.tint} stroke="#000" strokeOpacity="0.25" strokeWidth={focusSector === s.id ? 4 : 1} />)}
      {k.outline && <path d={outline} fill="none" stroke="#000" strokeWidth="4" strokeLinejoin="round" />}
      {edges.map(([a, b], i) => { const A = xy[a], B = xy[b]; if (!A || !B) return null; const on = (a === 'core' || alloc[a]) && alloc[b]; return <line key={i} x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke={on ? '#000' : '#9CA3AF'} strokeWidth={on ? 4 : 1.5} />; })}
      <g data-core onClick={() => onSelect('core')} className="cursor-pointer">
        <circle r={52 * z} fill="#000" />
        <circle r={44 * z} fill="#FACC15" stroke="#000" strokeWidth="3" />
        {role ? <>
          <title>{`Tutor class: ${PRO[role]?.name} · click to change`}</title>
          <RoleIcon id={role} size={26 * z} x={-13 * z} y={-24 * z} strokeWidth={2.2} />
          <text y={18 * z} textAnchor="middle" fontSize={8.5 * z} fontWeight="900" fontFamily="ui-monospace,monospace">{(PRO[role]?.name || '').split(/[ (/]/)[0].toUpperCase().slice(0, 12)}</text>
          <text y={70 * z} textAnchor="middle" fontSize={9 * z} fontWeight="800" fontFamily="ui-monospace,monospace" fill="#555">CLASS · CLICK TO CHANGE</text>
        </> : <>
        <text y={-4 * z} textAnchor="middle" fontSize={20 * z} fontWeight="900" fontFamily="ui-monospace,monospace">Uₙ+1</text>
        <text y={16 * z} textAnchor="middle" fontSize={9 * z} fontWeight="800" fontFamily="ui-monospace,monospace">CORE</text></>}
      </g>
      {Object.values(nodes).map((n) => {
        const [x, y] = xy[n.id]; const on = !!alloc[n.id], take = canTake(n.id), sel = selected === n.id, hov = hoverId === n.id;
        const fill = on ? '#FACC15' : '#fff', stroke = on || take ? '#000' : '#9CA3AF', sw = on ? 3 : 2;
        const rr = (n.tier === 'keystone' ? 23 : n.tier === 'lens' ? 18 : n.tier === 'notable' ? 16 : 11) * z;
        const tipOn = tipId === n.id && !hov && !sel;
        const ring = tipOn ? <circle cx={x} cy={y} r={rr + 6 * z} fill="none" stroke="#000" strokeWidth="2.5" /> : sel || hov ? <circle cx={x} cy={y} r={rr + 8 * z} fill={hov ? '#DBEAFE' : 'none'} stroke="#2563EB" strokeWidth="3" strokeDasharray={hov ? '5 3' : undefined} /> : null;
        let body;
        if (n.tier === 'lens') body = <><rect x={x - rr} y={y - rr} width={rr * 2} height={rr * 2} fill={fill} stroke={stroke} strokeWidth={sw} /><text x={x} y={y + 4.5 * z} textAnchor="middle" fontSize={13 * z} fontWeight="900" fontFamily="ui-monospace,monospace" fill={on || take ? '#000' : '#9CA3AF'}>{LENS_ABBR[n.base]}</text></>;
        else if (n.tier === 'keystone') body = <><polygon points={oct(x, y, rr)} fill={fill} stroke={stroke} strokeWidth={sw} /><polygon points={oct(x, y, rr * 0.65)} fill="none" stroke={stroke} strokeWidth="1.5" /></>;
        else if (n.tier === 'notable') body = <polygon points={oct(x, y, rr)} fill={fill} stroke={stroke} strokeWidth={sw} />;
        else body = <circle cx={x} cy={y} r={rr} fill={n.kind === 'forged' && !on ? '#DBEAFE' : fill} stroke={stroke} strokeWidth={sw} strokeDasharray={n.kind === 'forged' ? '3 2' : undefined} />;
        const gem = n.kind !== 'lens' && sockets[n.id] ? <GemGlyph x={x} y={y} r={Math.max(6, rr * 0.62)} color={sectorOf(n.sector).gem} /> : null;
        const tipMove = (e) => { if (e.pointerType === 'touch' || e.buttons) return onTip?.(null); onTip?.({ id: n.id, x: e.clientX, y: e.clientY }); };
        return <g key={n.id} data-node-id={n.id} data-droppable={n.kind !== 'lens' ? '1' : undefined} onClick={() => { onTip?.(null); onSelect(n.id); }} onPointerEnter={tipMove} onPointerMove={tipMove} onPointerLeave={() => onTip?.(null)} className="cursor-pointer">{onTip ? null : <title>{n.name}</title>}{ring}{body}{gem}</g>;
      })}
      {SECTORS.map((s, si) => { const [x, y] = P(ANG(si), 1.09); return <text key={s.id} x={x} y={y + 5} textAnchor="middle" fontSize="15" fontWeight="900" fontFamily="ui-monospace,monospace" stroke="#fff" strokeWidth="5" paintOrder="stroke">{s.label.toUpperCase()}</text>; })}
    </ZoomSvg>
  );
}

// zoomable, pannable SVG: wheel = zoom at cursor, drag empty space = pan, pinch on touch screens
const ZMIN = 0.6, ZMAX = 8;
function ZoomSvg({ box, view, setView, children }) {
  const ref = useRef(null);
  const [bx, by, bw, bh] = box;
  const w = bw / view.z, h = bh / view.z;
  const vb = [bx + bw / 2 - w / 2 + view.x, by + bh / 2 - h / 2 + view.y, w, h];
  const st = useRef({}); st.current = { view, vb, setView };
  const toSvg = (cx, cy) => { const r = ref.current.getBoundingClientRect(); const s = Math.max(st.current.vb[2] / r.width, st.current.vb[3] / r.height); const ox = (r.width * s - st.current.vb[2]) / 2, oy = (r.height * s - st.current.vb[3]) / 2; return [st.current.vb[0] - ox + (cx - r.left) * s, st.current.vb[1] - oy + (cy - r.top) * s, s]; };
  const zoomAt = (cx, cy, factor) => {
    const { view: v, setView: set } = st.current; if (!set) return;
    const z = Math.min(ZMAX, Math.max(ZMIN, v.z * factor)); if (z === v.z) return;
    const [sx, sy] = toSvg(cx, cy);
    const k = v.z / z; const cxv = bx + bw / 2 + v.x, cyv = by + bh / 2 + v.y; // keep the point under the cursor fixed
    set({ z, x: sx - (sx - cxv) * k - (bx + bw / 2), y: sy - (sy - cyv) * k - (by + bh / 2) });
  };
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const wheel = (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015)); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [bx, by, bw, bh]);
  const pts = useRef(new Map()); const pan = useRef(null);
  const down = (e) => {
    if (e.target.closest('[data-node-id], [data-core]')) return;
    ref.current.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, [e.clientX, e.clientY]);
    pan.current = { x: e.clientX, y: e.clientY, v: st.current.view, d: null };
    if (pts.current.size === 2) { const [a, b] = [...pts.current.values()]; pan.current.d = Math.hypot(a[0] - b[0], a[1] - b[1]); }
  };
  const move = (e) => {
    if (!pan.current || !pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pan.current.d) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pan.current.d); pan.current.d = d; return;
    }
    const [, , s] = toSvg(e.clientX, e.clientY); const p = pan.current;
    st.current.setView?.({ ...p.v, x: p.v.x - (e.clientX - p.x) * s, y: p.v.y - (e.clientY - p.y) * s });
  };
  const up = (e) => { pts.current.delete(e.pointerId); if (!pts.current.size) pan.current = null; else { const [a] = [...pts.current.values()]; pan.current = { x: a[0], y: a[1], v: st.current.view, d: null }; } };
  return (
    <svg ref={ref} viewBox={vb.join(' ')} className="h-full w-full select-none touch-none cursor-grab active:cursor-grabbing" role="img" aria-label="Talent tree"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {children}
    </svg>
  );
}


// effective content of a node = what is socketed in it, or its default technique
const effectiveNode = (n, sockets, inv) => (n && n.kind !== 'lens' && sockets && sockets[n.id] && inv[sockets[n.id]] && inv[sockets[n.id]].sector === n.sector ? { ...n, gem: inv[sockets[n.id]], socketed: sockets[n.id] } : n);

function NodePopup({ node, tree, alloc, setAlloc, sockets, setSockets, inventory, concept, profile, interests, points, onClose, stats, recent, onRespec }) {
  const [q, setQ] = useState('');
  const [trial, setTrial] = useState(null);
  const [note, setNote] = useState('');
  const eff = effectiveNode(node, sockets, inventory);
  const sec = SECTORS.find((s) => s.id === node.sector);
  const assigned = Object.entries(alloc).filter(([k, v]) => v && tree.nodes[k]).reduce((n, [k]) => n + (TIER_POINTS[tree.nodes[k].tier] || 1), 0);
  const path = !alloc[node.id] ? pathTo(node.id, alloc, tree.adj) : [];
  const cost = path.reduce((n, id) => n + (TIER_POINTS[tree.nodes[id]?.tier] || 1), 0);
  const blockers = path.flatMap((id) => (tree.nodes[id]?.conflicts || []).filter((c) => alloc[c]).map((c) => tree.nodes[c]?.name || c));
  const allocate = () => {
    if (!path.length) return;
    if (blockers.length) { setNote(`Conflicts with ${blockers.join(', ')}. Refund it first.`); return; }
    if (cost > points - assigned) { setNote(`Needs ${cost} point${cost > 1 ? 's' : ''}; ${points - assigned} free. Pass reviews and master concepts to earn more.`); return; }
    setAlloc((a) => { const n = { ...a }; path.forEach((id) => { n[id] = true; recent.add(id); }); return n; }); setNote('');
  };
  const refund = () => {
    const n = { ...alloc }; delete n[node.id]; if (!connected(n, tree.adj)) { setNote('Refund the nodes further out first.'); return; }
    const free = recent.has(node.id);
    if (!free && !window.confirm('Changing an older choice costs 1 point (free right after you take it). Refund?')) return;
    if (!free) onRespec();
    setAlloc(n); setNote(free ? '' : 'Refunded. 1 point spent on the change.');
  };
  const tryIt = async () => {
    if (!tutor) return;
    const item = node.kind === 'lens' ? { id: node.base, base: node.base, mods: [], name: node.name } : { id: node.id, base: 'custom', mods: [], custom: `${node.do}${eff.gem ? ' ' + eff.gem.text : ''}`, name: node.name };
    setTrial({ busy: true });
    try { setTrial({ card: await forgeCard(item, concept, profile, interests) }); } catch (e) { setTrial({ err: true }); }
  };
  const gems = Object.entries(inventory).filter(([, it]) => it.sector === node.sector && (!q || (it.name + ' ' + it.text + ' ' + (it.cat || '')).toLowerCase().includes(q.toLowerCase()))).slice(0, 60);
  const st = stats?.[node.id];
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const chip = 'text-[10px] font-mono font-bold uppercase px-2 py-0.5 border border-black';
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3" role="dialog" aria-label={node.name}>
      <button type="button" className="absolute inset-0 bg-black/40 cursor-default" onClick={onClose} aria-label="Close" />
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white border-2 border-black shadow-[6px_6px_0px_0px_#000] p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1">
            <span className={chip + ' bg-yellow-300'}>{node.kind === 'lens' ? 'Lens · right-click option' : node.tier}</span>
            <span className={chip} style={{ background: sec.tint }}>{sec.label} +{TIER_POINTS[node.tier] || 1}</span>
            {node.basis && <span className={chip + (node.basis === 'established' ? ' bg-emerald-200' : ' bg-pink-200')}>{node.basis === 'established' ? 'Established technique' : 'Creative'}</span>}
            {node.skill && <span className={chip + ' bg-black text-yellow-300'} title={`The tutor loads the skill “${node.skill}” when this talent fires`}>Skill · {node.skill}</span>}
            {alloc[node.id] && <span className={chip + ' bg-black text-yellow-300'}>Active</span>}
          </div>
          <button type="button" onClick={onClose} className="p-1 border-2 border-black bg-white hover:bg-red-200 cursor-pointer" aria-label="Close popup"><XIcon size={14} /></button>
        </div>
        <h3 className="text-xl font-black leading-tight">{node.name}</h3>
        {node.kind === 'lens' ? <p className="text-sm leading-snug">{node.text} Active → “{node.name}” appears when you right-click text in the chat.</p> : (
          <div className="space-y-1.5 text-sm">
            <p className="font-semibold">{node.effect}</p>
            <p><span className="font-mono text-[10px] font-black uppercase">When · </span>{node.when}</p>
            <p><span className="font-mono text-[10px] font-black uppercase">Tutor does · </span>{node.do}</p>
            {node.conflicts?.length > 0 && <p className="text-xs font-bold text-red-700">Either/or with {node.conflicts.map((c) => tree.nodes[c]?.name || c).join(', ')}.</p>}
            {st && <p className="font-mono text-[10px] font-black uppercase text-neutral-600">Used {st.used || 0}× · student stuck right after {st.stuck || 0}× · helped {Math.max(0, (st.used || 0) - (st.stuck || 0))}×</p>}
          </div>
        )}
        <div className="flex flex-wrap gap-1.5">
          {alloc[node.id]
            ? <button type="button" onClick={refund} className="px-3 py-1.5 text-[10px] font-mono font-bold uppercase border-2 border-black bg-white hover:bg-red-200 cursor-pointer">Refund{recent.has(node.id) ? '' : ' (1 pt)'}</button>
            : <button type="button" onClick={allocate} disabled={!path.length} className="px-3 py-1.5 text-[10px] font-mono font-bold uppercase border-2 border-black bg-yellow-300 hover:bg-yellow-400 shadow-[2px_2px_0px_0px_#000] cursor-pointer disabled:opacity-40">Allocate · {cost} pt{cost === 1 ? '' : 's'}{path.length > 1 ? ` (${path.length} nodes)` : ''}</button>}
          <button type="button" disabled={!tutor} onClick={tryIt} className="px-3 py-1.5 text-[10px] font-mono font-bold uppercase border-2 border-black bg-white hover:bg-yellow-200 cursor-pointer disabled:opacity-40">Try on {concept.title}</button>
        </div>
        {note && <p className="text-[10px] font-mono font-bold uppercase text-blue-700">{note}</p>}
        {trial && <div className="p-3 border-2 border-black bg-[var(--cs-bg)]">{trial.busy ? <p className="text-[10px] font-mono font-bold uppercase animate-pulse">Trying…</p> : trial.card ? <CardView card={trial.card} /> : <p className="text-[10px] font-mono font-bold uppercase text-red-600">Could not try it.</p>}</div>}
        {node.kind !== 'lens' && (
          <div className="pt-3 border-t-2 border-black space-y-2">
            <div className="flex items-center justify-between"><span className="text-[10px] font-mono font-bold uppercase">Gem slot · {sec.label} gems only · adds your own variation</span>
              {eff.gem && <button type="button" onClick={() => setSockets((s) => { const n = { ...s }; delete n[node.id]; return n; })} className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase border-2 border-black bg-white hover:bg-red-200">Remove gem</button>}</div>
            {eff.gem && <p className="border-2 border-black bg-yellow-100 p-2 text-xs"><b>{eff.gem.name}:</b> {eff.gem.text}</p>}
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${sec.label} gems…`} aria-label="Search gems" className="w-full px-3 py-2 text-sm border-2 border-black focus:outline-none focus:bg-yellow-50" />
            <div className="max-h-56 overflow-y-auto border-2 border-black divide-y divide-black">
              {gems.map(([key, it]) => { const where = Object.entries(sockets).find(([n, g]) => g === key && n !== node.id); return (
                <div key={key} className={`p-2 flex items-start justify-between gap-2 ${eff.socketed === key ? 'bg-yellow-100' : 'bg-white hover:bg-[var(--cs-bg)]'}`}>
                  <div className="min-w-0"><div className="text-xs font-black">{it.name}</div><div className="text-[11px] text-neutral-600 line-clamp-2">{it.text}</div>{where && <div className="font-mono text-[9px] font-black uppercase text-blue-700">In {tree.nodes[where[0]]?.name} · moving it frees that slot</div>}</div>
                  <button type="button" onClick={() => setSockets((s) => { const n = Object.fromEntries(Object.entries(s).filter(([, g]) => g !== key)); n[node.id] = key; return n; })} className="shrink-0 px-2 py-1 text-[10px] font-mono font-bold uppercase border border-black bg-yellow-300 hover:bg-yellow-400 cursor-pointer">{eff.socketed === key ? 'In slot' : 'Socket'}</button>
                </div>); })}
              {!gems.length && <p className="p-2 text-[10px] font-mono font-bold uppercase text-neutral-500">No {sec.label} gems match.</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AttributeRadar({ attrs, abilities = {} }) {
  const n = SECTORS.length, R = 90; const max = Math.max(6, ...SECTORS.map((s) => Math.max(attrs[s.id] || 0, abilities[s.id] || 0)));
  const pt = (i, v) => { const a = ((-90 + (i * 360) / n) * Math.PI) / 180; return [R * v * Math.cos(a), R * v * Math.sin(a)]; };
  const ring = (v) => SECTORS.map((_, i) => pt(i, v).join(',')).join(' ');
  const poly = (src) => SECTORS.map((s, i) => pt(i, Math.max(0.04, (src[s.id] || 0) / max)).join(',')).join(' ');
  return (
    <div>
      <svg viewBox="-135 -118 270 236" className="mx-auto w-full max-w-[280px]" role="img" aria-label="Build and abilities radar">
        {[0.33, 0.66, 1].map((v) => <polygon key={v} points={ring(v)} fill="none" stroke="#000" strokeOpacity={v === 1 ? 1 : 0.2} strokeWidth={v === 1 ? 2 : 1} />)}
        {SECTORS.map((s, i) => { const [x, y] = pt(i, 1); return <line key={s.id} x1="0" y1="0" x2={x} y2={y} stroke="#000" strokeOpacity="0.15" />; })}
        <polygon points={poly(attrs)} fill="#FACC15" fillOpacity="0.8" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points={poly(abilities)} fill="#2563EB" fillOpacity="0.18" stroke="#2563EB" strokeWidth="3" strokeDasharray="6 3" strokeLinejoin="round" />
        {SECTORS.map((s, i) => { const [x, y] = pt(i, 1.2); return <text key={s.id} x={x} y={y + 3} textAnchor="middle" fontSize="10" fontWeight="900" fontFamily="ui-monospace,monospace" fill={s.gem} stroke="#fff" strokeWidth="3" paintOrder="stroke">{s.short}</text>; })}
      </svg>
      <div className="flex justify-center gap-3 font-mono text-[10px] font-black uppercase"><span className="flex items-center gap-1"><span className="size-3 border-2 border-black bg-yellow-300" />Your build</span><span className="flex items-center gap-1"><span className="size-3 border-2 border-dashed border-blue-600 bg-blue-100" />Your abilities (proven)</span></div>
    </div>
  );
}

function TalentTab({ role, onRole, tree, alloc, setAlloc, sockets, setSockets, inventory, concept, profile, interests, points, pointsWhy, attrs, abilities, stats, recent, onRespec, focusSector, setFocusSector, shape, setShape }) {
  const [open, setOpen] = useState(null);
  const [side, setSide] = useState('attributes');
  const [panel, setPanel] = useState(() => { try { return localStorage.getItem('cs.talentPanel') !== '0' && window.innerWidth >= 768; } catch (e) { return true; } });
  useEffect(() => { try { localStorage.setItem('cs.talentPanel', panel ? '1' : '0'); } catch (e) {} }, [panel]);
  const [view, setView] = useState({ z: 1, x: 0, y: 0 });
  const [flash, setFlash] = useState('');
  const assigned = Object.entries(alloc).filter(([k, v]) => v && tree.nodes[k]).reduce((n, [k]) => n + (TIER_POINTS[tree.nodes[k].tier] || 1), 0);
  const maxAttr = Math.max(10, ...Object.values(attrs));
  const shown = useMemo(() => { const t = { ...tree, nodes: { ...tree.nodes } }; Object.keys(t.nodes).forEach((k) => (t.nodes[k] = effectiveNode(t.nodes[k], sockets, inventory))); return t; }, [tree, sockets, inventory]);
  const socket = (nodeId, key) => {
    const n = tree.nodes[nodeId]; if (!n || n.kind === 'lens') return;
    const g = inventory[key]; if (!g) return;
    if (g.sector !== n.sector) { const want = SECTORS.find((x) => x.id === g.sector); setFlash(`${g.name} is a ${want?.label} gem: it only fits ${want?.label} nodes`); setTimeout(() => setFlash(''), 3500); return; }
    setSockets((s) => { const m = Object.fromEntries(Object.entries(s).filter(([, v]) => v !== key)); m[nodeId] = key; return m; });
    setFlash(`${g.name} → ${n.name}${alloc[nodeId] ? '' : ' (allocate the node to activate it)'}`);
    setTimeout(() => setFlash(''), 3500);
  };
  const { hoverId, start, ghost } = useGemDrag(socket);
  const [tip, setTip] = useState(null); // game-style hover card
  const tipNode = tip && !ghost && !open ? shown.nodes[tip.id] : null;
  const tipInfo = (() => {
    if (!tipNode) return null;
    const on = !!alloc[tipNode.id]; const path = on ? [] : pathTo(tipNode.id, alloc, tree.adj);
    const cost = path.reduce((n, id) => n + (TIER_POINTS[tree.nodes[id]?.tier] || 1), 0);
    const near = (tree.adj[tipNode.id] || []).some((x) => x === 'core' || alloc[x]);
    return { state: on ? 'active' : near ? 'available' : 'locked', cost, steps: path.length, conflicts: (tipNode.conflicts || []).map((c) => tree.nodes[c]?.name || c), uses: stats?.[tipNode.id]?.used || 0, proven: stats?.[tipNode.id] };
  })();
  const zoomBy = (f) => setView((v) => ({ ...v, z: Math.min(ZMAX, Math.max(ZMIN, v.z * f)) }));
  useEffect(() => {
    const k = (e) => { if (e.target.closest?.('input, textarea, select, [contenteditable]')) return; if (e.key === '+' || e.key === '=') zoomBy(1.25); else if (e.key === '-') zoomBy(0.8); else if (e.key === '0') setView({ z: 1, x: 0, y: 0 }); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  const tool = 'inline-flex h-8 min-w-8 items-center justify-center border-2 border-black bg-white px-2 font-mono text-xs font-black uppercase hover:bg-yellow-300 active:translate-y-0.5';
  return (
    <div className="relative -m-4 flex h-[calc(100svh-110px)] [.cs-canvas-fs_&]:h-[calc(100svh-46px)] min-h-[420px] overflow-hidden">
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 items-center gap-2 border-b-2 border-black bg-white px-3 py-2">
          <span className="border border-black bg-yellow-300 px-2 py-0.5 font-mono text-[10px] font-bold uppercase">Talent Tree</span>
          <span className="font-mono text-[11px] font-black uppercase" title={pointsWhy}>{assigned} / {points} pts</span>
          {role && <button type="button" onClick={onRole} title="Change who teaches you, and your own background" className="inline-flex h-7 items-center gap-1.5 border-2 border-black bg-[var(--cs-second)] px-2 font-mono text-[10px] font-black uppercase shadow-[2px_2px_0_0_#000] hover:bg-yellow-300"><RoleIcon id={role} size={13} />{PRO[role]?.name}</button>}
          {flash && <span className="min-w-0 truncate font-mono text-[10px] font-black uppercase text-blue-700">{flash}</span>}
          <div className="ml-auto flex items-center gap-1" role="group" aria-label="Zoom">
            <button type="button" className={tool} onClick={() => zoomBy(0.8)} aria-label="Zoom out" title="Zoom out (−)">−</button>
            <button type="button" className={tool + ' w-14'} onClick={() => setView({ z: 1, x: 0, y: 0 })} title="Fit (0)">{Math.round(view.z * 100)}%</button>
            <button type="button" className={tool} onClick={() => zoomBy(1.25)} aria-label="Zoom in" title="Zoom in (+)">+</button>
          </div>
          <button type="button" onClick={() => setPanel((p) => !p)} aria-expanded={panel} aria-controls="talent-panel" title={panel ? 'Hide panel' : 'Show panel'}
            className={`inline-flex h-8 items-center gap-1.5 border-2 border-black px-2.5 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] active:translate-y-0.5 ${panel ? 'bg-black text-yellow-300' : 'bg-white hover:bg-yellow-300'}`}>
            <PanelIcon size={14} /><span className="hidden sm:inline">Panel</span>
          </button>
        </div>
        <div className="min-h-0 flex-1 bg-white">
          <TalentTreeSVG role={role} tree={shown} alloc={alloc} sockets={sockets} shape={shape} hoverId={hoverId} tipId={tip?.id} onTip={setTip} view={view} setView={setView} selected={open} onSelect={(id) => { if (id !== 'core') setOpen(id); else onRole?.(); setFocusSector(null); }} focusSector={focusSector} />
        </div>
        <p className="pointer-events-none absolute bottom-2 left-3 font-mono text-[10px] font-bold uppercase text-neutral-400">Hover a node for details · scroll or pinch to zoom · drag to move</p>
        {tipNode && tipInfo && <TalentTooltip node={tipNode} sector={sectorOf(tipNode.sector)} x={tip.x} y={tip.y} abbr={LENS_ABBR[tipNode.base]} {...tipInfo} />}
      </div>
      {panel && (
        <aside id="talent-panel" className="absolute inset-y-0 right-0 z-20 flex w-[min(340px,92vw)] flex-col border-l-2 border-black bg-white shadow-[-4px_0_0_0_#000] md:static md:shadow-none">
          <div role="tablist" className="flex shrink-0 border-b-2 border-black">
            {[['attributes', 'Attributes'], ['gems', 'Gems'], ['shape', 'Shape']].map(([id, l], i) => (
              <button key={id} role="tab" aria-selected={side === id} type="button" onClick={() => setSide(id)} className={`flex-1 py-2.5 font-mono text-[11px] font-black uppercase ${i ? 'border-l-2 border-black' : ''} ${side === id ? 'bg-black text-yellow-300' : 'bg-white hover:bg-yellow-100'}`}>{l}</button>
            ))}
            <button type="button" onClick={() => setPanel(false)} aria-label="Collapse panel" title="Collapse" className="border-l-2 border-black px-2.5 hover:bg-red-200"><XIcon size={14} /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {side === 'attributes' && (
              <>
                <AttributeRadar attrs={attrs} abilities={abilities} />
                <div className="mt-2 space-y-1.5">
                  {SECTORS.map((s) => (
                    <button key={s.id} type="button" onClick={() => setFocusSector(focusSector === s.id ? null : s.id)} className="w-full text-left cursor-pointer" title={s.blurb}>
                      <div className="flex justify-between text-[11px] font-mono font-black uppercase"><span className="flex items-center gap-1.5"><span className="size-2.5 border border-black" style={{ background: s.gem }} />{s.label}</span><span>{attrs[s.id]} <span className="text-blue-600">/ {abilities?.[s.id] || 0}</span></span></div>
                      <div className={`h-2 border-2 border-black ${focusSector === s.id ? 'bg-yellow-100' : 'bg-white'}`}><div className="h-full" style={{ width: `${(attrs[s.id] / maxAttr) * 100}%`, background: s.gem }} /></div>
                    </button>
                  ))}
                </div>
              </>
            )}
            {side === 'gems' && <GemBag inventory={inventory} sectors={SECTORS} sockets={sockets} onStart={start} selectedNode={null} onSocketSelected={() => {}} />}
            {side === 'shape' && <ShapePanel shape={shape} setShape={(v) => { setShape(v); setView({ z: 1, x: 0, y: 0 }); }} />}
          </div>
        </aside>
      )}
      {ghost}
      {open && tree.nodes[open] && <NodePopup node={tree.nodes[open]} tree={tree} alloc={alloc} setAlloc={setAlloc} sockets={sockets} setSockets={setSockets} inventory={inventory} concept={concept} profile={profile} stats={stats} recent={recent} onRespec={onRespec} interests={interests} points={points} onClose={() => setOpen(null)} />}
    </div>
  );
}

// ============================================================
// 5. MAIN APPLICATION
// ============================================================
const THREAD_EXTRAS = { ComposerTop: SlashMenu, ComposerPlus, ComposerExtra: DeadlineChip, ComposerEnd: ModelPicker };

function App() {
  const saved = useMemo(loadLocal, []);
  const [sidebarOpen, setSidebarOpen] = useState(saved?.sidebarOpen ?? (window.innerWidth >= 768));
  // browser-like tabs: Chat is pinned; every other view is a closable tab {id, tool, conceptId, term}
  const [settings, setSettings] = useSettings();
  const [settingsOpen, setSettingsOpen] = useState(null); // section id or null
  useEffect(() => { const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === ',') { e.preventDefault(); setSettingsOpen((o) => (o ? null : 'general')); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const [sessions, setSessions] = useState(saved?.sessions?.length ? saved.sessions : [
    { id: 's1', title: 'Integral Calculus Dissection', conceptId: 'calculus', messages: [{ role: 'assistant', text: WELCOME }], ride: newRide(), choices: [] }
  ]);
  const [activeSessionId, setActiveSessionId] = useState(saved?.activeSessionId || 's1');
  // ---------- tabs belong to a session: each thread keeps its own tabs and active tab ----------
  // stored as cs.tabs = { [sessionId]: { tabs, active } } (an old plain array is moved to the current session)
  const tabsBySess = useRef(null);
  if (tabsBySess.current === null) {
    let m = {}; try { if (settings.restoreTabs !== false) { const v = JSON.parse(localStorage.getItem('cs.tabs') || '{}'); m = Array.isArray(v) ? { [activeSessionId]: { tabs: v, active: 'chat' } } : v && typeof v === 'object' ? v : {}; } } catch (e) {}
    tabsBySess.current = m;
  }
  const [tabsVer, setTabsVer] = useState(0); // bumps when the map changes, for cloud sync
  const noBuild = (l) => l || [];
  const [tabs, setTabs] = useState(() => noBuild(tabsBySess.current[activeSessionId]?.tabs));
  const [activeTab, setActiveTab] = useState(() => { const v = tabsBySess.current[activeSessionId]; return v && (v.active === 'chat' || v.tabs.some((t) => t.id === v.active)) ? v.active : 'chat'; });
  const tabSid = useRef(activeSessionId);
  const [canvasFull, setCanvasFull] = useState(false);
  const [showPanel, setShowPanel] = useState(false); // right panel listing the thread's files
  const [aside, setAside] = useState({ messages: [], busy: false }); // side chat: memory only, never saved
  // save first (still under the old session id when a switch happens), then switch below
  useEffect(() => {
    tabsBySess.current = { ...tabsBySess.current, [tabSid.current]: { tabs, active: activeTab } };
    const live = new Set(sessions.map((x) => x.id)); for (const k of Object.keys(tabsBySess.current)) if (!live.has(k)) delete tabsBySess.current[k];
    try { localStorage.setItem('cs.tabs', JSON.stringify(Object.fromEntries(Object.entries(tabsBySess.current).map(([k, v]) => [k, { tabs: v.tabs.filter((t) => t.tool !== 'aside'), active: v.tabs.some((t) => t.id === v.active && t.tool === 'aside') ? 'chat' : v.active }])))); } catch (e) {}
    setTabsVer((n) => n + 1);
  }, [tabs, activeTab, sessions]);
  useEffect(() => { // switching thread: park this session's tabs, bring back the other one's
    if (tabSid.current === activeSessionId) return;
    tabSid.current = activeSessionId;
    const v = tabsBySess.current[activeSessionId];
    setTabs(noBuild(v?.tabs)); setActiveTab(v && noBuild(v.tabs).some((t) => t.id === v.active) ? v.active : 'chat');
  }, [activeSessionId]);
  const curTab = tabs.find((t) => t.id === activeTab) || null;
  const activeTool = curTab ? curTab.tool : 'chat';
  const savedApi = useSaved();
  const [chatInput, setChatInput] = useState('');
  const [extraConcepts, setExtraConcepts] = useState(saved?.extraConcepts || {});
  const [record, setRecord] = useState(() => {
    const r = { nodes: {}, roads: { work: {}, fail: {} }, profile: {}, facts: [], episodes: [], ...(saved?.record || {}) };
    if (!r.facts?.length && r.profile && Object.keys(r.profile).length) r.facts = retainFacts([], Object.entries(r.profile).filter(([k]) => ['goal', 'knows', 'style', 'priorities'].includes(k)).map(([type, text]) => ({ type, text })), 'tutor');
    r.nodes = migrateCards(r.nodes || {}); r.facts = r.facts || []; r.episodes = r.episodes || [];
    if (r.abilities?.depth) { r.abilities = { ...r.abilities, curiosity: (r.abilities.curiosity || 0) + r.abilities.depth }; delete r.abilities.depth; }
    return r;
  });
  const [exploredNodes, setExploredNodes] = useState(saved?.exploredNodes || { calculus: ['n1'], derivatives: ['d1'], entropy: ['e1'], recursion: ['r1'], emergence: ['m1'] });
  const [selectedOption, setSelectedOption] = useState(null);
  const [busy, setBusy] = useState(false);
  const [streamText, setStreamText] = useState(null);
  const [tutorState, setTutorState] = useState('connecting');
  const [photo, setPhoto] = useState(null);
  const [genBusy, setGenBusy] = useState(null);
  const abortRef = useRef(null); const partialRef = useRef(''); // Stop button: abort the running answer, keep what came so far
  const [genError, setGenError] = useState({}); // title → why the last build failed
  const items = STARTER_ITEMS;
  const [loadouts, setLoadouts] = useState(saved?.loadouts?.length ? saved.loadouts : [{ id: 'lo-start', name: 'Surgeon (starter)', alloc: DEFAULT_ALLOC }]);
  const [activeLoadoutId, setActiveLoadoutId] = useState(saved?.activeLoadoutId || 'lo-start');
  const [forged, setForged] = useState(saved?.forged || []);
  const [focusSector, setFocusSector] = useState(null);
  const [interests, setInterests] = useState(saved?.interests || []);
  const [cards, setCards] = useState(saved?.cards || {});
  const [forging, setForging] = useState({});
  const [nodeStatus, setNodeStatus] = useState(saved?.nodeStatus || {});
  const [deepMaps, setDeepMaps] = useState(saved?.deepMaps || {});
  const [drawer, setDrawer] = useState(null);
  const [deepening, setDeepening] = useState(false);
  const [community, setCommunity] = useState([]);
  const [communityState, setCommunityState] = useState('loading');
  const lo = loadouts.find((l) => l.id === activeLoadoutId) || loadouts[0];
  const alloc = lo.alloc || {};
  const activeLoRef = useRef(lo.id); activeLoRef.current = lo.id;
  const setAlloc = (fn, target) => setLoadouts((ls) => ls.map((l) => (l.id === (target || activeLoRef.current) ? { ...l, alloc: typeof fn === 'function' ? fn(l.alloc || {}) : fn } : l)));
  const tree = useMemo(() => layoutTree(forged), [forged]);
  const [treeShape, setTreeShape] = useState(saved?.treeShape || DEFAULT_SHAPE);
  const [atlasCache, setAtlasCache] = useState(saved?.atlasCache || {});
  const [atlasPick, setAtlasPick] = useState(saved?.atlasPick || {});
  // the tree changed (more attributes, forged nodes): drop allocations that are no longer connected to the core
  useEffect(() => { setLoadouts((ls) => ls.map((l) => { const a = l.alloc || {}; const p = pruneAlloc(a, tree.adj); return Object.keys(p).length === Object.keys(a).filter((k) => a[k]).length ? l : { ...l, alloc: p }; })); }, [tree]);
  const equipped = LENS_NODES.map(([b]) => b).filter((b) => alloc['L-' + b]);
  const build = { name: lo.name };
  const attrs = Object.fromEntries(SECTORS.map((s) => [s.id, 0])); // build (what you spent)
  const recentAlloc = useRef(new Set());
  const spent = Object.entries(alloc).filter(([k, v]) => v && tree.nodes[k]).reduce((n, [k]) => n + (TIER_POINTS[tree.nodes[k].tier] || 1), 0);
  // abilities = evidence: what the tutor saw you do (record.abilities) + reviews you passed (memory)
  const abilities = useMemo(() => { const a = Object.fromEntries(SECTORS.map((s) => [s.id, (record.abilities || {})[s.id] || 0])); a.memory += Object.values(record.nodes).reduce((n, x) => n + (x.passes || 0), 0); a.reflection += (record.facts || []).filter((f) => f.resolved).length; return a; }, [record]);
  Object.keys(alloc).forEach((k) => { const n = tree.nodes[k]; if (alloc[k] && n) attrs[n.sector] += TIER_POINTS[n.tier] || 1; });
  const inventory = useMemo(() => { const inv = {}; Object.values(GEMS).flat().forEach((t) => (inv[t.id] = { name: t.name, text: t.text, tags: t.tags, cat: t.cat, sector: t.sector })); forged.forEach((f) => (inv[f.id] = { name: f.name, text: f.text, tags: [], cat: 'Forged', sector: f.sector })); return inv; }, [forged]);
  const sockets = lo.sockets || {};
  const setSockets = (fn) => setLoadouts((ls) => ls.map((l) => (l.id === activeLoRef.current ? { ...l, sockets: typeof fn === 'function' ? fn(l.sockets || {}) : fn } : l)));
  const talentNodes0 = Object.keys(alloc).filter((k) => alloc[k] && tree.nodes[k] && tree.nodes[k].kind !== 'lens').map((k) => tree.nodes[k]);
  const talentNodes = talentNodes0.map((n) => effectiveNode(n, sockets, inventory));

  const ALL = { ...CONCEPTS_DATA, ...extraConcepts };
  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const sessionConceptId = activeSession?.conceptId || 'calculus';
  const NOC = (tool) => tool === 'build' || tool === 'saved' || tool === 'review' || tool === 'cards' || tool === 'course' || tool === 'video' || tool === 'widget' || tool === 'explore' || tool === 'notes' || tool === 'aside'; // tabs that are not about one concept
  const activeConceptId = curTab && !NOC(curTab.tool) ? curTab.conceptId : sessionConceptId;
  const tabPending = !!(curTab && !NOC(curTab.tool) && !ALL[curTab.conceptId]);
  const concept = ALL[activeConceptId] || CONCEPTS_DATA.calculus;
  const simData = concept.simulation || {};
  const [sliderValue, setSliderValue] = useState(simData.defaultVal ?? 10);
  const mapNodes = concept.mapNodes || [];
  const currentExplored = exploredNodes[activeConceptId] || [];
  const exploredCount = mapNodes.filter((n) => currentExplored.includes(n.id)).length;
  const exploredPercent = mapNodes.length ? Math.round((exploredCount / mapNodes.length) * 100) : 0;
  const ride = activeSession.ride || newRide();
  // the thread's real topic: its destination (built or not), else the concept of an older thread; null for a fresh thread
  const threadTopic = (() => {
    const c = ALL[sessionConceptId]; const dest = ride.dest;
    if (dest) { const same = c && (sessionConceptId === slug(dest) || c.title.toLowerCase() === dest.toLowerCase()); return same ? { term: c.title, conceptId: sessionConceptId } : { term: dest, conceptId: ALL[slug(dest)] ? slug(dest) : undefined }; }
    if (!activeSession.fresh && activeSession.messages.some((m) => m.role === 'user') && c) return { term: c.title, conceptId: sessionConceptId }; // older threads, made before topics were tracked
    return null;
  })();

  const chatEndRef = useRef(null);
  const sessionsRef = useRef(sessions); sessionsRef.current = sessions;
  const recordRef = useRef(record); recordRef.current = record;

  useEffect(() => { setSliderValue(concept.simulation?.defaultVal ?? 10); setSelectedOption(null); }, [activeConceptId]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [activeSession?.messages?.length, streamText]);

  // ---------- persistence ----------
  const dbReady = useRef(false);
  useEffect(() => {
    try { localStorage.setItem(LK, JSON.stringify({ treeShape, atlasCache, atlasPick, sidebarOpen, sessions, activeSessionId, extraConcepts, record, exploredNodes, loadouts, activeLoadoutId, forged, interests, cards, nodeStatus, deepMaps })); } catch (e) {}
    if (!dbReady.current) return;
    const t = setTimeout(async () => {
      try {
        const cardKeys = Object.keys(cards).sort((a, b) => (cards[b].at || 0) - (cards[a].at || 0)).slice(0, 40); const cardsTrim = Object.fromEntries(cardKeys.map((k) => [k, cards[k]]));
        const atlasKeys = Object.keys(atlasCache).sort((a, b) => (atlasCache[b].at || 0) - (atlasCache[a].at || 0)).slice(0, 30);
        let explains = {}; try { explains = JSON.parse(localStorage.getItem('cs.atlasExplain') || '{}'); } catch (e) {}
        await db.doc('data/users/' + uid + '/state').set(JSON.parse(JSON.stringify({ sidebarOpen, activeSessionId, extraConcepts, record, exploredNodes, loadouts, activeLoadoutId, forged, interests, cards: cardsTrim, nodeStatus, deepMaps, sessionIds: sessions.map((s) => s.id),
          treeShape, atlasPick, atlasCache: Object.fromEntries(atlasKeys.map((k) => [k, atlasCache[k]])), tabsBySession: tabsBySess.current, bookmarks: savedApi.saved, explains, savedAt: Date.now() })));
        for (const s of sessions) await db.doc('data/users/' + uid + '/lists/sessions/' + s.id).set(JSON.parse(JSON.stringify({ ...s, messages: s.messages.slice(-60) })));
      } catch (e) {}
    }, 1200);
    return () => clearTimeout(t);
  }, [treeShape, atlasCache, atlasPick, sidebarOpen, sessions, activeSessionId, extraConcepts, record, exploredNodes, loadouts, activeLoadoutId, forged, interests, cards, nodeStatus, deepMaps, tabsVer, savedApi.saved]);

  useEffect(() => {
    (async () => {
      tutor = createTutor(); imgOK = true;
      setTutorState(tutor ? 'on' : 'off');
      try {
        const conn = await connectStore();
        if (conn) {
          db = conn.db; uid = conn.uid;
          const snap = await db.doc('data/users/' + uid + '/state').get();
          if (snap.exists) {
            const d = JSON.parse(JSON.stringify(snap.data()));
            const list = [];
            for (const id of d.sessionIds || []) { try { const s = await db.doc('data/users/' + uid + '/lists/sessions/' + id).get(); if (s.exists) list.push(JSON.parse(JSON.stringify(s.data()))); } catch (e) {} }
            if (list.length) { setSessions(list); setActiveSessionId(list.some((s) => s.id === d.activeSessionId) ? d.activeSessionId : list[0].id); }
            if (d.extraConcepts) setExtraConcepts(d.extraConcepts);
            if (d.record) setRecord(d.record);
            if (d.exploredNodes) setExploredNodes(d.exploredNodes);
            if (typeof d.sidebarOpen === 'boolean') setSidebarOpen(d.sidebarOpen);
            if (d.loadouts && d.loadouts.length) setLoadouts(d.loadouts);
            if (d.activeLoadoutId) setActiveLoadoutId(d.activeLoadoutId);
            if (d.forged) setForged(d.forged);
            if (d.interests) setInterests(d.interests);
            if (d.nodeStatus) setNodeStatus(d.nodeStatus);
            if (d.deepMaps) setDeepMaps(d.deepMaps);
            if (d.cards) setCards((p) => ({ ...d.cards, ...p }));
            if (d.treeShape) setTreeShape(d.treeShape);
            if (d.atlasPick) setAtlasPick((p) => ({ ...d.atlasPick, ...p }));
            if (d.atlasCache) setAtlasCache((p) => ({ ...d.atlasCache, ...p }));
            if (d.tabsBySession && typeof d.tabsBySession === 'object') {
              tabsBySess.current = { ...d.tabsBySession, ...Object.fromEntries(Object.entries(tabsBySess.current).filter(([, v]) => v.tabs?.length)) };
              const sid = list.some((x) => x.id === d.activeSessionId) ? d.activeSessionId : tabSid.current; const v = tabsBySess.current[sid];
              if (v?.tabs?.length) { tabSid.current = sid; setTabs(v.tabs); setActiveTab(v.tabs.some((t) => t.id === v.active) ? v.active : 'chat'); }
            }
            if (d.bookmarks?.items) { const cur = savedApi.saved; const keys = new Set(cur.items.map((x) => x.key)); savedApi.replace({ lists: [...new Set([...(cur.lists || []), ...(d.bookmarks.lists || [])])], items: [...cur.items, ...d.bookmarks.items.filter((x) => !keys.has(x.key))] }); }
            if (d.explains) { try { const loc = JSON.parse(localStorage.getItem('cs.atlasExplain') || '{}'); localStorage.setItem('cs.atlasExplain', JSON.stringify({ ...d.explains, ...loc })); } catch (e) {} }
          }
          dbReady.current = true;
          loadCommunity();
        } else setCommunityState('off');
      } catch (e) { setCommunityState('off'); }
    })();
  }, []);

  // ---------- build: community + forging ----------
  async function loadCommunity() {
    if (!db) { setCommunityState('off'); return; }
    try {
      const snap = await db.collection('builds').get();
      const list = [];
      snap.docs.forEach((d) => { const v = d.data() || {}; (v.trees || []).forEach((b) => list.push({ name: String(b.name || 'Build').slice(0, 40), ids: (b.ids || []).slice(0, 80).map(String), forged: (b.forged || []).slice(0, 10).map((f) => ({ id: String(f.id), kind: 'forged', tier: 'minor', sector: SECTORS.some((x) => x.id === f.sector) ? f.sector : 'intuition', name: String(f.name || '').slice(0, 40), text: String(f.text || '').slice(0, 300), tags: [] })), mine: d.id === uid })); });
      setCommunity(list.slice(0, 40)); setCommunityState('on');
    } catch (e) { setCommunityState('on'); }
  }
  const shareBuild = async (name, al, fg) => {
    if (!db || !uid) return;
    try {
      const ref = db.doc('builds/' + uid); const cur = await ref.get();
      const mine = cur.exists ? JSON.parse(JSON.stringify(cur.data().trees || [])) : [];
      const ids = Object.keys(al).filter((k) => al[k]);
      const entry = { name, ids, forged: fg.filter((f) => ids.includes(f.id)).map((f) => ({ id: f.id, sector: f.sector, name: f.name, text: f.text })) };
      await ref.set({ trees: [...mine.filter((x) => x.name !== name), entry].slice(-10) });
      loadCommunity();
    } catch (e) {}
  };
  const forgeFor = async (item, c) => {
    const key = c.id + '::' + item.id;
    if (!tutor || forging[key]) return;
    setForging((p) => ({ ...p, [key]: true }));
    forgeTried.current[key] = true;
    try { const card = await forgeCard(item, c, record.profile, interests); setCards((p) => ({ ...p, [key]: card })); } catch (e) {}
    setForging((p) => { const n = { ...p }; delete n[key]; return n; });
  };
  const activeItem = items[activeTool] || null;
  // is a file (map or lens) finished? → 'ready' | 'building' | 'failed'
  const fileStatus = (a) => {
    if (!a || NOC(a.tool)) return 'ready';
    const c = ALL[a.conceptId];
    if (!c) return genBusy ? 'building' : genError[String(a.term || '').trim().slice(0, 80)] || !tutor ? 'failed' : 'building';
    if (a.tool === 'map') return 'ready';
    const it = items[a.tool]; if (!it || itemIsStatic(it)) return 'ready';
    const key = c.id + '::' + it.id;
    if (cards[key]) return 'ready';
    return forging[key] || !forgeTried.current[key] ? 'building' : 'failed';
  };
  const forgeTried = useRef({});
  const [pendingOpen, setPendingOpen] = useState(null); // tab to open as soon as its file is finished
  // an artifact (map or lens) opens in the canvas; the first time, a card for it is added to the chat
  const openTab = (tool, conceptId, term, opts = {}) => {
    const cid = NOC(tool) && tool !== 'video' && tool !== 'widget' && tool !== 'explore' && tool !== 'notes' ? '' : conceptId;
    const hit = tabs.find((t) => t.tool === tool && t.conceptId === cid);
    if (hit) { setActiveTab(hit.id); return; }
    const t = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), tool, conceptId: cid, term: term || '' };
    setTabs((p) => [...p, t]);
    // a new file opens only when it is finished; meanwhile its card in the chat shows the loader
    if (!NOC(tool) && !opts.silent && fileStatus(t) !== 'ready') setPendingOpen(t.id); else setActiveTab(t.id);
    if (!NOC(tool) && !opts.silent) patchSession(activeSessionId, (x) => ({ ...x, messages: [...x.messages, { role: 'artifact', text: '', a: { tabId: t.id, tool, conceptId: cid, term: term || '' } }] }));
  };
  const closeTab = (id) => {
    setTabs((p) => {
      const i = p.findIndex((t) => t.id === id); const next = p.filter((t) => t.id !== id);
      if (id === activeTab) setActiveTab(next[i] ? next[i].id : next[i - 1] ? next[i - 1].id : 'chat');
      return next;
    });
  };
  const setActiveTool = (tool) => { if (tool === 'chat') setActiveTab('chat'); else openTab(tool, activeConceptId); };
  // resolve a selected word/phrase to a concept; build one if it is new
  // the meaning of a word depends on where the student met it ("antérieur" in an anatomy course ≠ in grammar)
  const termCtx = useRef({});
  const termContext = (term) => {
    const k = activeSession.course?.status === 'ready' ? activeSession.course : null;
    const topic = threadTopic?.term && threadTopic.term.toLowerCase() !== String(term).toLowerCase() ? threadTopic.term : '';
    const low = String(term).toLowerCase(); let sentence = '';
    for (const m of [...(activeSession.messages || [])].reverse()) {
      if ((m.role !== 'assistant' && m.role !== 'user') || !m.text) continue;
      const t = stripMarks(m.text).replace(/\[(?:fig\s+)?(?:d\d+\s*)?p\.?\s*\d+\]/gi, ''); const i = t.toLowerCase().indexOf(low);
      if (i >= 0) { sentence = t.slice(Math.max(0, i - 160), i + low.length + 160).replace(/\s+/g, ' ').trim(); break; }
    }
    if (!k && !topic) return null;
    return { field: k ? `${k.title} (${k.kind})` : topic, course: k, topic, sentence };
  };
  const openFromTerm = (tool, term, conceptId) => {
    let cid = conceptId;
    if (!cid) {
      const t = String(term || '').trim().slice(0, 80);
      const ctx = termContext(t);
      const id = ctx ? slug(`${t} ${ctx.course ? ctx.course.title : ctx.topic}`) : slug(t);
      cid = ALL[id] ? id : (!ctx && matchSeed(t) && t.length < 24 ? matchSeed(t) : id);
      if (ctx) termCtx.current[cid] = ctx;
      if (!ALL[cid]) generateConcept(t, null, cid, ctx);
    }
    openTab(tool, cid, term);
  };
  const staticBase = itemIsStatic(activeItem) ? activeItem.base : null;
  const toolLabel = activeTool === 'aside' ? 'Side chat' : activeTool === 'notes' ? 'Notes' : activeTool === 'explore' ? 'Lesson' : activeTool === 'widget' ? 'Interactive' : activeTool === 'video' ? 'Animation' : activeTool === 'course' ? 'Course pack' : activeTool === 'chat' ? 'AI Chat' : activeTool === 'map' ? 'Map' : activeTool === 'build' ? 'Talent Tree' : activeTool === 'saved' ? 'Saved' : activeTool === 'review' ? 'Review' : activeTool === 'cards' ? 'Cards' : itemLabel(activeItem);
  const tabTitle = (t) => t.tool === 'aside' ? 'Side chat' : t.tool === 'notes' ? (t.term || 'Notes') : t.tool === 'explore' ? (t.term || 'Lesson') : t.tool === 'widget' ? (t.term || 'Interactive') : t.tool === 'video' ? (t.term || 'Animation') : t.tool === 'course' ? 'Course' : t.tool === 'cards' ? 'Cards' : t.tool === 'build' ? 'Talents' : t.tool === 'saved' ? 'Saved' : t.tool === 'review' ? 'Review' : `${t.tool === 'map' ? 'Map' : itemLabel(items[t.tool])} · ${ALL[t.conceptId]?.title || t.term || t.conceptId}`;
  const tabIcon = (t) => t.tool === 'aside' ? LEyeOff : t.tool === 'notes' ? LNotes : t.tool === 'explore' ? LSpark : t.tool === 'widget' ? LShapes : t.tool === 'video' ? LClap : t.tool === 'course' ? LCourse : t.tool === 'cards' ? LCards : t.tool === 'build' ? Layers : t.tool === 'saved' ? LBookmark : t.tool === 'review' ? LReview : t.tool === 'map' ? Compass : itemIcon(items[t.tool]);

  // ---------- roadmap ----------
  const roadNodes = roadmapOf(concept, deepMaps[concept.id]);
  const statusMap = nodeStatus[concept.id] || Object.fromEntries((exploredNodes[concept.id] || []).map((id) => [id, 'done']));
  const setStatus = (id, v) => setNodeStatus((p) => { const cur = { ...(p[concept.id] || statusMap) }; if (v === 'none') delete cur[id]; else cur[id] = v; return { ...p, [concept.id]: cur }; });
  const allRoadIds = roadNodes.flatMap((n) => [n.id, ...n.subs.map((x) => x.id)]);
  const roadDone = allRoadIds.filter((id) => statusMap[id] === 'done' || statusMap[id] === 'skip').length;
  const roadPct = allRoadIds.length ? Math.round((roadDone / allRoadIds.length) * 100) : 0;
  const subCount = allRoadIds.length - roadNodes.length;
  const deepenMap = async () => {
    if (!tutor || deepening) return;
    setDeepening(true);
    try {
      const j = await tutor.json(`Build a detailed learning roadmap (like roadmap.sh) for "${concept.title}" (${concept.father}${concept.parentGroup ? ' / ' + concept.parentGroup : ''}${concept.context ? `; meaning in context: ${concept.context}` : ''}) for this student: ${JSON.stringify(record.profile || {})}.
Order from the simplest foundation to deep mastery. Include prerequisites the student must not skip. Accurate, plain labels.
Return ONLY JSON {"nodes":[5-7 {"label": string (max 5 words), "desc": string (one line, why it matters), "needs": [1-2 of: ${SECTOR_IDS.join(', ')}] (which learning abilities this layer leans on), "subs":[3-5 {"label": string (max 6 words), "desc": string (one line)}]}]}`, { task: 'roadmap' });
      const nodes = (j.nodes || []).slice(0, 8).map((n, i) => { const id = concept.id + '-d' + (i + 1); return { id, label: String(n.label || '').slice(0, 50), desc: String(n.desc || '').slice(0, 160), needs: (n.needs || []).map(String), subs: (n.subs || []).slice(0, 6).map((x, k) => ({ id: id + '-s' + k, label: String(x.label || x).slice(0, 60), desc: String(x.desc || '').slice(0, 200) })) }; });
      if (nodes.length) setDeepMaps((p) => ({ ...p, [concept.id]: nodes }));
    } catch (e) {}
    setDeepening(false);
  };
  const learned = Object.values(record.nodes).filter((n) => n.level >= 3).length; const passed = Object.values(record.nodes).reduce((n, x) => n + (x.passes || 0), 0);
  const owned = Object.values(record.nodes).filter((n) => n.level >= 4).length;
  const points = Math.max(0, BASE_POINTS + learned + passed + owned * 2 - (lo.respec || 0));
  const pointsWhy = `${BASE_POINTS} start + ${learned} concepts learned + ${passed} reviews passed + ${owned * 2} for ${owned} mastered${lo.respec ? ` − ${lo.respec} changes` : ''}`;
  const sendToChat = (text) => { setChatInput(text); };

  // ---------- sessions ----------
  const patchSession = (id, fn) => setSessions((prev) => prev.map((s) => (s.id === id ? fn(s) : s)));

  const createNewChat = () => {
    const id = `s-${Date.now()}`;
    const newSession = { id, title: 'New Dissection', conceptId: 'calculus', fresh: true, messages: [{ role: 'assistant', text: WELCOME_NEW }], ride: newRide(), choices: [] };
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(id); // its tabs start empty: just Chat
  };

  useEffect(() => { try { window.name = 'concept-surgeon'; } catch (e) {} }, []);
  const [pendingQ, setPendingQ] = useState(null);
  useEffect(() => {
    const u = new URL(window.location.href); const q = (u.searchParams.get('q') || '').trim().slice(0, 500); const open = u.searchParams.get('open');
    if (!q && !open) return;
    window.history.replaceState(null, '', '/app');
    if (open === 'talents') openTab('build', '', '', { silent: true });
    if (q) { createNewChat(); setPendingQ(q); }
  }, []);
  useEffect(() => { if (pendingQ && activeSession.fresh && !busy) { const q = pendingQ; setPendingQ(null); sendMessage(q); } }, [pendingQ, activeSession.id, busy]);

  const deleteSession = (e, id) => {
    e.stopPropagation();
    if (sessions.length <= 1) return;
    const filtered = sessions.filter((s) => s.id !== id);
    setSessions(filtered);
    if (activeSessionId === id) setActiveSessionId(filtered[0].id);
    if (dbReady.current) db.doc('data/users/' + uid + '/lists/sessions/' + id).delete().catch(() => {});
  };

  const switchConcept = (newConceptId) => {
    if (!ALL[newConceptId]) return;
    patchSession(activeSessionId, (s) => ({ ...s, conceptId: newConceptId, title: `${ALL[newConceptId].title} Study` }));
  };

  const toggleNodeExplored = (nodeId) => {
    setExploredNodes((prev) => {
      const list = prev[activeConceptId] || [];
      const exists = list.includes(nodeId);
      return { ...prev, [activeConceptId]: exists ? list.filter((id) => id !== nodeId) : [...list, nodeId] };
    });
  };

  // ---------- concept generation for any new destination ----------
  const generateConcept = async (title, sid, forceId, ctxArg) => {
    if (!tutor) return;
    const id = forceId || slug(title);
    const ctx = ctxArg || termCtx.current[id] || (activeSession.course?.status === 'ready' ? { field: `${activeSession.course.title} (${activeSession.course.kind})`, course: activeSession.course, sentence: '' } : null);
    let ctxText = '';
    if (ctx) {
      let pages = '';
      if (ctx.course) { try { pages = retrieve(await courseTexts(ctx.course), `${title} ${ctx.sentence}`, 2).map((p) => `[p.${p.n}] ${p.text.slice(0, 900)}`).join('\n'); } catch (e) {} }
      ctxText = `
CONTEXT (decides the meaning): the student met "${title}" while studying ${ctx.field}${ctx.topic && ctx.course ? `, topic "${ctx.topic}"` : ''}.${ctx.sentence ? ` Sentence: "${ctx.sentence}".` : ''}
Build the card for THIS meaning, inside this field only (father/parentGroup = this field), never the general or another field's meaning. The roadmap layers (mapNodes) must be what a student of this field learns about it, using the field's terms and the course's examples.${pages ? `\nCourse pages about it:\n${pages}` : ''}
`;
    }
    if (ALL[id]) { if (sid) patchSession(sid, (s) => ({ ...s, conceptId: id, title: `${ALL[id].title} Study` })); return; }
    if (genBusy === title) return;
    setGenBusy(title); setGenError((p) => { const n = { ...p }; delete n[title]; return n; });
    try {
      const j = await tutor.json(`Build a concept card for "${title}" for a learning app. Be accurate, plain language, no fluff. Write in the language of this title.${ctxText} Return ONLY JSON:
{"title":string,"father":string (the field, e.g. Mathematics, Physics, Biology),"parentGroup":string (sub-field),"kinds":[1-2 of "quantitative","process","historical","language","conceptual","skill"] (what kind of knowledge it is),"tagline":string (one sentence, what it is),
"etymology":{"word":string,"origin":string (language + literal meaning of each part),"insight":string (how the name explains the idea)},
"history":[2-4 {"year":string,"note":string}],"eli5":string (2-3 sentences, concrete),
"analogies":[2 {"domain":string,"text":string}],"category":string (the abstract pattern it is an instance of, in one sentence),
"mapNodes":[4-6 {"label":string,"desc":string (one line),"subs":[3-5 short subtopic labels]}] (learning layers in order, simplest first, like a roadmap.sh roadmap),
"simulation":{"prompt":string (what the diagram shows),"svg":string (one simple, correct SVG diagram, viewBox about 0 0 260 175, single quotes inside, stroke/fill '#000', '#2563EB', '#FACC15', no text smaller than 10),"question":string,"options":[3 strings],"correct":string (exactly one of options)}}
If unsure of a date or etymology, say "around" or "probably".`, { task: 'concept' });
      const c = {
        id, kinds: (Array.isArray(j.kinds) ? j.kinds : []).map(String).filter((k) => ['quantitative', 'process', 'historical', 'language', 'conceptual', 'skill'].includes(k)).slice(0, 2), father: String(j.father || 'Knowledge').slice(0, 40), parentGroup: String(j.parentGroup || '').slice(0, 40), title: String(j.title || title).slice(0, 60), tagline: String(j.tagline || ''),
        simulation: { prompt: String(j.simulation?.prompt || ''), svg: String(j.simulation?.svg || '').slice(0, 20000), question: String(j.simulation?.question || ''), options: (j.simulation?.options || []).slice(0, 4).map(String), correct: String(j.simulation?.correct || '') },
        etymology: { word: String(j.etymology?.word || title), origin: String(j.etymology?.origin || ''), insight: String(j.etymology?.insight || '') },
        history: (j.history || []).slice(0, 5).map((h) => ({ year: String(h.year || ''), note: String(h.note || '') })),
        eli5: String(j.eli5 || ''), analogies: (j.analogies || []).slice(0, 4).map((a) => ({ domain: String(a.domain || ''), text: String(a.text || '') })),
        context: ctx ? `${ctx.field}${ctx.sentence ? ` — "${ctx.sentence.slice(0, 200)}"` : ''}` : undefined,
        category: String(j.category || ''), mapNodes: (j.mapNodes || []).slice(0, 6).map((n, i) => ({ id: id + '-' + (i + 1), label: String(n.label || ''), desc: String(n.desc || ''), subs: (n.subs || []).slice(0, 6).map((x) => String(x.label || x).slice(0, 50)) })), generated: true
      };
      setExtraConcepts((p) => ({ ...p, [id]: c }));
      setExploredNodes((p) => (p[id] ? p : { ...p, [id]: c.mapNodes[0] ? [c.mapNodes[0].id] : [] }));
      if (sid) patchSession(sid, (s) => ({ ...s, conceptId: id, title: `${c.title} Study` }));
    } catch (e) { setGenError((p) => ({ ...p, [title]: String(e?.message || 'unknown error').slice(0, 240) })); console.error('[concept build]', title, e); }
    setGenBusy(null);
  };

  // ---------- the drive ----------
  const lvl = (id) => record.nodes[id]?.level || 0;

  // ---------- long-term memory: consolidate a chunk of a chat into an episode + facts ----------
  const embed = async (texts) => { try { const r = await fetch('/api/memory/embed', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ texts }) }); return (await r.json()).vectors; } catch (e) { return null; } };
  const consolidating = useRef(new Set());
  const consolidate = async (sid, minTurns = 8) => {
    const s = sessionsRef.current.find((x) => x.id === sid); if (!s || !tutor || consolidating.current.has(sid)) return false;
    const from = s.memAt || 0; const chunk = s.messages.slice(from).filter((m) => m.role === 'user' || m.role === 'assistant');
    if (chunk.filter((m) => m.role === 'user').length < minTurns) return false;
    consolidating.current.add(sid);
    try {
      const j = await tutor.json(consolidatePrompt(chunk.slice(-40), recordRef.current.facts, ALL[s.conceptId]?.title || s.title), { task: 'memory' });
      const summary = String(j?.summary || '').slice(0, 400); if (!summary) return false;
      const vec = (await embed([summary + ' ' + (j.concepts || []).join(', ')]))?.[0];
      const ep = { id: 'e' + Date.now().toString(36), sessionId: sid, at: Date.now(), summary, concepts: (j.concepts || []).slice(0, 8).map((x) => String(x).slice(0, 60)), stuck: (j.stuck || []).slice(0, 5).map((x) => String(x).slice(0, 80)), worked: (j.worked || []).slice(0, 5).map((x) => String(x).slice(0, 40)), turns: chunk.filter((m) => m.role === 'user').length, ...(vec ? { vec: toB64(vec) } : {}) };
      setRecord((r) => {
        const work = { ...(r.roads?.work || {}) }; ep.worked.forEach((w) => { const k = w.toLowerCase().slice(0, 30); work[k] = (work[k] || 0) + 1; });
        return { ...r, roads: { ...(r.roads || {}), work }, episodes: pruneEpisodes([...(r.episodes || []), ep]), facts: resolveFacts(retainFacts(r.facts || [], Array.isArray(j.facts) ? j.facts : [], 'summary'), Array.isArray(j.resolved) ? j.resolved.map(String) : []) };
      });
      patchSession(sid, (x) => ({ ...x, memAt: from + s.messages.slice(from).length, summary: [x.summary ? x.summary.split(' … ').slice(-1)[0] : '', summary].filter(Boolean).join(' … ').slice(-700) }));
      return true;
    } catch (e) { return false; } finally { consolidating.current.delete(sid); }
  };
  // leaving a chat (switch / tab hidden) consolidates it if it has ≥ 3 new turns
  const prevSid = useRef(activeSessionId);
  useEffect(() => { const p = prevSid.current; prevSid.current = activeSessionId; if (p && p !== activeSessionId) consolidate(p, 3); }, [activeSessionId]);
  useEffect(() => { const h = () => { if (document.visibilityState === 'hidden') consolidate(prevSid.current, 3); }; document.addEventListener('visibilitychange', h); return () => document.removeEventListener('visibilitychange', h); }, []);

  const sendMessage = async (raw, picArg) => {
    const text = String(raw || '').trim();
    if (busy || (!text && !photo && !picArg)) return;
    const sid = activeSessionId;
    const s0 = sessionsRef.current.find((s) => s.id === sid);
    // "wrap up" / "make cards …" in the chat → card drafts of this session, reviewed in the Cards tab
    const wrapCmd = text.match(/^\s*(?:wrap(?:\s+it)?\s+up|make\s+(?:me\s+)?(?:flash\s*)?cards|turn\s+(?:this|it|the\s+(?:session|chat))\s+into\s+cards|cards\s+from\s+(?:this|the)\s+(?:session|chat))\b[:,.-]?\s*(.*)$/i);
    if (wrapCmd && (s0.messages || []).some((m) => m.role === 'assistant' && m.text !== WELCOME && m.text !== WELCOME_NEW)) {
      patchSession(sid, (s) => ({ ...s, messages: [...s.messages, { role: 'user', text }, { role: 'note', text: 'Making cards from this chat. Review them in the Cards tab, then send them to memory.' }] }));
      openCards(); cardsApi.wrap(wrapCmd[1] || '', 12); return;
    }
    const r0 = { ...newRide(), ...(s0.ride || {}) };
    const now = Date.now();
    const meta = { secs: r0.lastAt ? Math.round((now - r0.lastAt) / 1000) : 0, len: text.length };
    const r1 = { ...r0, turns: r0.turns + 1, shortRun: text.length < 12 ? r0.shortRun + 1 : 0 };
    const userMsg = { role: 'user', text: text || '(photo)', ...(photo ? { img: true } : {}) };
    const seed = matchSeed(text);
    patchSession(sid, (s) => ({ ...s, messages: [...s.messages, userMsg], ride: r1, choices: [], ...(seed && !r0.dest ? { conceptId: seed, title: `${CONCEPTS_DATA[seed].title} Study` } : {}) }));
    setChatInput('');
    const pic = picArg || photo; setPhoto(null);
    if (!tutor) {
      patchSession(sid, (s) => ({ ...s, messages: [...s.messages, { role: 'note', text: 'The tutor isn’t available in this view.' }] }));
      return;
    }
    setBusy(true); setStreamText(''); partialRef.current = '';
    const rec = recordRef.current;
    const work = Object.entries(rec.roads.work).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]);
    const fail = Object.entries(rec.roads.fail).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]);
    const known = Object.entries(rec.nodes).filter(([, n]) => n.level >= 3).slice(0, 40).map(([id, n]) => `${id}(${n.level})`).join(', ');
    // a thread with no destination yet has no topic: don't hand the tutor the default/previous concept (memory bias)
    const conceptNow = (seed && !r0.dest) ? CONCEPTS_DATA[seed] : (r0.dest || r1.dest) ? (ALL[s0.conceptId] || null) : null;
    // progressive disclosure: 2 talents in full per turn (rotating), the rest by name only — fewer tokens, less noise
    // recall: dated facts, this chat's running summary, related past sessions (keywords, + vectors on a chat's first message), FSRS reviews
    let qvec = null;
    if (r0.turns === 0 && (rec.episodes || []).some((e) => e.vec)) { try { qvec = (await embed([text + ' ' + (r1.dest || '')]))?.[0] || null; } catch (e) {} }
    const recalled = recallEpisodes(rec.episodes || [], `${text} ${r1.dest || ''} ${(r1.route || [])[r1.at]?.title || ''}`, { exclude: sid, qvec: qvec ? toB64(qvec) : null });
    const roleCtx = roleContext(s0.tutorRole && s0.tutorRole !== 'auto' && PRO[s0.tutorRole] ? s0.tutorRole : roleAuto, { background: settings.background || [], note: settings.backgroundNote || '', bridge: settings.bridge !== false });
    const courseCtx = s0.course?.status === 'ready' ? await courseContext(s0.course, `${text} ${(r1.route || [])[r1.at]?.title || ''} ${r1.dest || ''}`).catch(() => '') : '';
    const memCtx = memoryContext({ facts: rec.facts, episodes: recalled, sessionSummary: s0.summary, due: dueList(rec.nodes, (r1.route || []).map((x) => x.id)) });
    const ctx = `[CONTEXT — not from the student]
Screen: the student is in the "${toolLabel}" tab. Workspace concept: ${conceptNow ? conceptNow.title : 'none yet (the student picks the topic; do not assume a past one)'}.${conceptNow ? ` Kind: ${conceptKinds(conceptNow).map((k) => KIND_LABEL[k]).join(' + ')}; lenses that fit it: ${MENU_TOOLS_ALL.filter((t) => toolFits(t, conceptNow)).join(', ')} (only suggest these).` : ''}
Open tabs (lenses): ${equipped.map((id) => itemLabel(items[id])).join(', ') || 'none'}. Always-on: AI Chat, Map, Talents.
Learner attributes (from their talent tree): ${SECTORS.map((x) => x.label + ' ' + attrs[x.id]).join(', ')}.
Active talents (loadout "${lo.name}"). Use one only when its WHEN fits this moment, at most 2 per turn, and report their ids in talents_used:\n${talentNodes.map((n) => (n.kind === 'talent' ? talentLine(n, n.gem?.text) : `- ${n.name}: ${n.text}`)).join('\n') || '- none'}
Interests (modifiers): ${interests.join(', ') || 'none set'}.
${settingsContext(settings, interests)}
${deadlineContext(s0.deadline)}
Ride: destination=${r1.dest || 'not chosen yet'}; route=${JSON.stringify((r1.route || []).map((st) => ({ id: st.id, title: st.title, level: lvl(st.id) })))}; at=${r1.at}; turn=${r1.turns}.
Roads that work=${work.join(', ') || 'unknown'}; failed=${fail.join(', ') || 'none'}; owned concepts=${known || 'none'}.
${memCtx}
${roleCtx}
${courseCtx}
${loopContext(rec, s0)}
Energy signals: reply took ${meta.secs}s; length ${meta.len} chars; short replies in a row=${r1.shortRun}.
[STUDENT]`;
    const hist = s0.messages.filter((m) => m.role === 'user' || (m.role === 'assistant' && m.text !== WELCOME && m.text !== WELCOME_NEW)).slice(s0.summary ? -10 : -22)
      .map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: (m.text || '…') + (m.v ? '\n[diagram shown]' : '') }));
    while (hist.length && hist[0].role !== 'user') hist.shift();
    const merged = [];
    hist.forEach((m) => { const p = merged[merged.length - 1]; if (p && p.role === m.role) p.content += '\n' + m.content; else merged.push({ ...m }); });
    const last = ctx + '\n' + (text || '(sent a photo, no words)');
    if (merged.length && merged[merged.length - 1].role === 'user') merged[merged.length - 1].content += '\n' + last; else merged.push({ role: 'user', content: last });
    merged[0] = { role: 'user', content: RULES + '\n\n---\n' + merged[0].content };
    try {
      // the reply to the last explanation: did they understand it? (credited to that turn's techniques)
      const prevEv = [...(s0.messages || [])].reverse().find((m) => m.role === 'assistant')?.ev || null;
      if (prevEv) setRecord((r) => { const e = (r.learnLog || []).find((x) => x.id === prevEv); return e && !e.clear ? setOutcome(r, prevEv, 'clear', !isConfused(text), isConfused(text) ? { why: 'asked again' } : {}) : r; });
      const ac = new AbortController(); abortRef.current = ac;
      const opts = { cache: false, task: 'chat', model: s0.model || null, signal: ac.signal, onText: ({ text: t }) => { const i = t.indexOf('@@'); partialRef.current = (i < 0 ? t : t.slice(0, i)).replace(/@+$/, '').trimEnd(); setStreamText(partialRef.current); } };
      if (pic && imgOK) opts.images = [pic.blob];
      const res = await tutor(merged, opts);
      if (ac.signal.aborted) throw { code: 'aborted' };
      const { say, st } = parseOut(res.text);
      const vis = st && typeof st.visual === 'string' && st.visual.includes('<svg') ? st.visual.slice(0, 20000) : '';
      // apply state
      let r2 = { ...r1, lastAt: Date.now() };
      let newDest = null; let usedNow = [];
      if (st) {
        if (st.destination && st.destination !== 'null' && st.destination !== r2.dest) { newDest = String(st.destination).slice(0, 60); r2.dest = newDest; }
        if (Array.isArray(st.route) && st.route.length) r2.route = st.route.slice(0, 12).map((x) => ({ id: slug(x.id || x.title), title: String(x.title || x.id).slice(0, 40), delta: String(x.delta || '').slice(0, 60) }));
        if (Number.isInteger(st.at)) r2.at = Math.max(0, Math.min(st.at, Math.max(0, r2.route.length - 1)));
        if (st.arrived) r2.arrived = true;
        // talent stats + proven abilities, computed once (not inside the state updater)
        const used = (Array.isArray(st.talents_used) ? st.talents_used : []).map(String).filter((id) => tree.nodes[id]).slice(0, 3);
        const tsNew = { ...(recordRef.current.talentStats || {}) };
        if (st.signal === 'jam') (r0.lastTalents || []).forEach((id) => { tsNew[id] = { ...(tsNew[id] || {}), stuck: ((tsNew[id] || {}).stuck || 0) + 1 }; });
        used.forEach((id) => { tsNew[id] = { ...(tsNew[id] || {}), used: ((tsNew[id] || {}).used || 0) + 1 }; }); r2.lastTalents = used; usedNow = used;
        const abNew = { ...(recordRef.current.abilities || {}) }; (Array.isArray(st.shown) ? st.shown : []).map(String).filter((x) => SECTOR_IDS.includes(x)).slice(0, 3).forEach((x) => (abNew[x] = (abNew[x] || 0) + 1));
        setRecord((prev) => {
          const n = { ...prev, nodes: { ...prev.nodes }, roads: { work: { ...prev.roads.work }, fail: { ...prev.roads.fail } }, profile: { ...(prev.profile || {}) } };
          (st.levels || []).forEach((l) => { const id = canonId(slug(l.id || l.title), l.title, n.nodes); const cur = { ...(n.nodes[id] || { title: l.title || id, level: 0, passes: 0 }) }; const want = Math.max(0, Math.min(5, +l.level || 0)); cur.level = want > cur.level ? Math.min(want, cur.level + 1) : want; cur.title = String(l.title || cur.title).slice(0, 40); cur.last = Date.now(); if (cur.level >= 3 && !cur.card) cur.card = learnCard(); n.nodes[id] = cur; });
          if (st.reviewed && st.reviewed.id) { const id = canonId(slug(st.reviewed.id), st.reviewed.id, n.nodes); const x = n.nodes[id]; if (x) { const y = { ...x, last: Date.now(), card: reviewCard(x.card, !!st.reviewed.pass) }; if (st.reviewed.pass) y.passes = (y.passes || 0) + 1; else { y.level = Math.max(0, y.level - 1); y.passes = 0; } n.nodes[id] = y; } }
          (st.worked || []).forEach((w) => { w = String(w).toLowerCase().slice(0, 30); n.roads.work[w] = (n.roads.work[w] || 0) + 1; });
          (st.failed || []).forEach((w) => { w = String(w).toLowerCase().slice(0, 30); n.roads.fail[w] = (n.roads.fail[w] || 0) + 1; });
          n.talentStats = { ...(prev.talentStats || {}) }; for (const k of Object.keys(tsNew)) n.talentStats[k] = { ...(n.talentStats[k] || {}), used: tsNew[k].used, stuck: tsNew[k].stuck }; n.abilities = abNew;
          if (st.reviewed && st.reviewed.id) Object.assign(n, applyDelayed(n, canonId(slug(st.reviewed.id), st.reviewed.id, n.nodes), !!st.reviewed.pass));
          if (st.passenger && typeof st.passenger === 'object') for (const k of ['goal', 'knows', 'style', 'priorities']) if (st.passenger[k]) n.profile[k] = String(st.passenger[k]).slice(0, 200);
          const inc = [...(st.passenger && typeof st.passenger === 'object' ? ['goal', 'knows', 'style', 'priorities'].filter((k) => st.passenger[k]).map((k) => ({ type: k, text: String(st.passenger[k]) })) : []), ...(Array.isArray(st.remember) ? st.remember : [])];
          n.facts = resolveFacts(retainFacts(prev.facts || [], inc, 'tutor'), Array.isArray(st.resolved) ? st.resolved.map(String) : []); n.episodes = prev.episodes || [];
          return n;
        });
      }
      const extra = [];
      if (st?.pause) extra.push({ role: 'note', text: 'Session paused. Pick it up any time from the sidebar.' });
      if (st?.arrived) extra.push({ role: 'note', text: 'Destination reached.' });
      // learning loop: every turn that teaches with a technique is an event; its outcomes (👍/👎, confusion next turn, checks) credit the technique
      const cur = (r2.route || [])[r2.at] || null; const cid = cur?.id || (r2.dest ? slug(r2.dest) : null);
      const evId = usedNow.length && cid ? 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) : null;
      if (evId) { const kind = (conceptNow && conceptKinds(conceptNow)[0]) || 'any'; setRecord((r) => logTeach(r, { id: evId, sid, concept: cid, conceptTitle: cur?.title || r2.dest || cid, techniques: usedNow, kind }).record); }
      if (st?.signal === 'jam' && prevEv) setRecord((r) => setOutcome(r, prevEv, 'clear', false, { why: 'stuck' }));
      const aMsg = { role: 'assistant', text: say, ...(vis ? { v: vis } : {}), ...(evId ? { ev: evId } : {}) };
      patchSession(sid, (s) => ({ ...s, ride: r2, choices: (st?.choices || []).slice(0, 6).map(String), messages: [...s.messages, aMsg, ...extra] }));
      // …and sometimes a quick check question
      if (evId && settings.checks !== false && shouldProbe({ messages: [...(s0.messages || []), { role: 'user' }, { role: 'assistant' }] }, cid))
        runProbe({ sid, eventId: evId, concept: cid, title: cur?.title || r2.dest || cid, techniques: usedNow, explanation: say });
      if (newDest) {
        const sm = matchSeed(newDest);
        if (sm) patchSession(sid, (s) => ({ ...s, conceptId: sm, title: `${CONCEPTS_DATA[sm].title} Study` }));
        else generateConcept(newDest, sid);
      }
    } catch (e) {
      if (e?.code === 'aborted' || e?.name === 'AbortError') {
        const part = partialRef.current;
        patchSession(sid, (s) => ({ ...s, messages: [...s.messages, ...(part ? [{ role: 'assistant', text: part }] : []), { role: 'note', text: 'Stopped.' }] }));
        partialRef.current = ''; abortRef.current = null; setStreamText(null); setBusy(false); return;
      }
      const msg = e && e.code === 'rate_limited' ? 'Too many requests. Wait a minute, then send again.' : e && e.code === 'not_granted' ? 'The tutor needs your permission. Send again and allow it.' : `Something went wrong${e?.message ? ': ' + String(e.message).slice(0, 160) : ''}. Send that again.`;
      patchSession(sid, (s) => ({ ...s, messages: [...s.messages, { role: 'note', text: msg }] }));
    }
    setStreamText(null); setBusy(false);
    setTimeout(() => consolidate(sid, 8), 0);
  };

  const handleSendMessage = (e) => { e.preventDefault(); sendMessage(chatInput); };

  const stopsLeft = ride.route.length ? Math.max(0, ride.route.length - ride.at - 1) : null;

  // ---------- assistant-ui runtime over our own session store ----------
  const displayMessages = useMemo(() => {
    const ms = activeSession.messages.map((m, i) => ({ ...m, _i: i })).filter((m) => m.text !== WELCOME && m.text !== WELCOME_NEW);
    if (streamText !== null) ms.push({ role: 'assistant', text: streamText, streaming: true });
    return ms;
  }, [activeSession.messages, streamText]);
  const ESCAPES = [['Just tell me', 'Just tell me this one.'], ['Slower', 'Slower please.'], ['Skip, I know this', 'Skip, I know this.'], ['Stop here', "I'm tired, let's stop here."]];
  // examples under the empty composer (new thread), like ChatGPT's starters
  const STARTERS = [
    { title: 'Calculus from zero', label: 'start where I am, go step by step', prompt: 'I want to learn calculus from zero.' },
    { title: 'Entropy, with football', label: 'learn through what I like', prompt: 'Explain entropy using football.' },
    { title: 'SQL joins for my job', label: 'practical, with real examples', prompt: 'Teach me SQL joins for my data analyst job.' },
    { title: 'Probability exam in 2 weeks', label: 'plan + practice', prompt: 'I have a probability exam in 2 weeks. Prepare me.' },
    { title: 'Why does E = mc² work?', label: 'intuition first, then the math', prompt: 'Why does E = mc² work? Intuition first.' }
  ];
  const isFresh = !activeSession.messages.some((m) => m.role === 'user');
  const suggestions = isFresh ? STARTERS : !settings.showChoices ? [] : (activeSession.choices || []).length
    ? activeSession.choices.map((c) => ({ prompt: c }))
    : ride.dest ? ESCAPES.map(([title, prompt]) => ({ title, prompt })) : [];
  const attachmentAdapter = useMemo(() => new SimpleImageAttachmentAdapter(), []);
  // read aloud with the voice + speed chosen in Settings → Voice
  const speechAdapter = useMemo(() => {
    if (!settings.readAloud || typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    return {
      speak(text) {
        const subs = new Set(); const notify = () => subs.forEach((f) => f());
        const clean = stripMarks(String(text)).replace(/@@STATE[\s\S]*$/, '').replace(/\$\$?[^$]*\$\$?/g, ' formula ').replace(/[*_#`>|]/g, '').replace(/\s+/g, ' ').trim();
        const u = new SpeechSynthesisUtterance(clean);
        const v = window.speechSynthesis.getVoices().find((x) => x.name === settings.voiceName); if (v) u.voice = v;
        u.rate = settings.voiceRate || 1;
        const utt = { status: { type: 'starting' }, cancel() { window.speechSynthesis.cancel(); utt.status = { type: 'ended', reason: 'cancelled' }; notify(); }, subscribe(f) { subs.add(f); return () => subs.delete(f); } };
        u.onstart = () => { utt.status = { type: 'running' }; notify(); };
        u.onend = () => { if (utt.status.type !== 'ended') { utt.status = { type: 'ended', reason: 'finished' }; notify(); } };
        u.onerror = (e) => { if (utt.status.type !== 'ended') { utt.status = { type: 'ended', reason: 'error', error: e }; notify(); } };
        window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
        return utt;
      }
    };
  }, [settings.readAloud, settings.voiceName, settings.voiceRate]);
  const dictationAdapter = useMemo(() => (settings.dictation && typeof window !== 'undefined' && WebSpeechDictationAdapter.isSupported() ? new WebSpeechDictationAdapter({ language: settings.dictationLang || 'en-US' }) : undefined), [settings.dictation, settings.dictationLang]);
  const runtime = useExternalStoreRuntime({
    messages: displayMessages,
    isRunning: busy,
    onCancel: async () => { abortRef.current?.abort(); },
    suggestions,
    convertMessage: (m, idx) => ({
      id: activeSession.id + '-' + idx,
      role: m.role === 'user' ? 'user' : 'assistant',
      content: [{ type: 'text', text: m.role === 'artifact' ? `[artifact] ${m.a?.tool || ''} ${m.a?.term || ''}` : m.role === 'probe' ? `[check] ${m.p?.q || m.p?.title || ''}` : m.role === 'course' ? '[course pack]' : m.text || (m.streaming ? '' : '…') }],
      ...(m.role !== 'user' ? { status: m.streaming ? { type: 'running' } : { type: 'complete', reason: 'stop' } } : {}),
      metadata: { custom: { v: m.v || undefined, note: m.role === 'note', artifact: m.role === 'artifact' ? m.a : undefined, probe: m.role === 'probe' ? m.p : undefined, course: m.role === 'course' ? m.c : undefined } }
    }),
    onNew: async (message) => {
      const raw = message.content.filter((p) => p.type === 'text').map((p) => p.text).join('\n');
      const tok = takeSlash(); if (runLocalSlash(tok, raw)) return; const text = tok ? `/${tok} ${raw}` : raw;
      let pic = null;
      const img = (message.attachments || []).flatMap((a) => a.content || []).find((p) => p.type === 'image');
      if (img && img.image) { try { const blob = await (await fetch(img.image)).blob(); pic = { blob, url: img.image }; } catch (e) {} }
      await sendMessage(text, pic);
    },
    adapters: {
      attachments: settings.photos === false ? undefined : attachmentAdapter,
      speech: speechAdapter,
      dictation: dictationAdapter,
      threadList: {
        threadId: activeSessionId,
        threads: sessions.map((x) => ({ status: 'regular', id: x.id, title: x.title })),
        onSwitchToNewThread: () => createNewChat(),
        onSwitchToThread: (id) => setActiveSessionId(id),
        onRename: (id, title) => patchSession(id, (x) => ({ ...x, title: String(title).slice(0, 60) })),
        onDelete: (id) => deleteSession({ stopPropagation() {} }, id),
        onArchive: (id) => deleteSession({ stopPropagation() {} }, id)
      }
    }
  });
  const sendToComposer = (text) => { try { runtime.thread.composer.setText(text); } catch (e) {} setActiveTool('chat'); };

  const openSaved = (i) => {
    if (i.kind === 'tab') return openTab(i.tool, i.conceptId, i.term);
    if (i.kind === 'qa') { jumpToAnswer(i); return; }
    if (i.kind === 'message') { sendToComposer(`Let's go back to this:\n\n${i.detail}`); return; }
    if (i.conceptId && ALL[i.conceptId] && i.term === i.conceptTitle) return openTab('map', i.conceptId, i.term);
    openFromTerm('map', i.term);
  };
  // under each answer: like / dislike (kept on the message) and save (question + answer as one Saved item)
  const answerAt = (id) => { const pre = activeSession.id + '-'; if (!String(id).startsWith(pre)) return -1; const d = displayMessages[+String(id).slice(pre.length)]; return d && d._i != null ? d._i : -1; };
  const qaItem = (idx) => {
    const ms = activeSession.messages || []; const m = ms[idx]; if (!m) return null;
    if (m.role === 'artifact' && m.a) { const inf = artifactApi.info(m.a); return { kind: 'tab', file: true, term: inf.title, detail: inf.kind, tool: m.a.tool, conceptId: m.a.conceptId, conceptTitle: ALL[m.a.conceptId]?.title || m.a.term || '' }; }
    if (m.role !== 'assistant' || m.streaming) return null;
    let q = ''; for (let j = idx - 1; j >= 0; j--) if (ms[j].role === 'user') { q = String(ms[j].text || '').split('\n\n---\n').pop().replace(/^\[STUDENT\]\s*/, '').trim(); break; }
    const a = stripMarks(m.text || '').trim();
    return { kind: 'qa', term: (q || a).slice(0, 140), q, detail: a, raw: m.text || '', sid: activeSession.id, mi: idx, at: m.at || null, conceptTitle: threadTopic?.term || '', conceptId: threadTopic?.id || '', tool: activeSession.id + ':' + (m.at || idx) };
  };
  const threadFiles = (() => { const seen = new Set(); const out = []; for (const m of activeSession.messages || []) if (m.role === 'artifact' && m.a) { const k = m.a.tool + '|' + m.a.conceptId; if (!seen.has(k)) { seen.add(k); out.push(m.a); } } return out; })();
  const panelShown = activeTool !== 'chat' || showPanel;
  const togglePanel = () => { if (panelShown) { setActiveTab('chat'); setShowPanel(false); setCanvasFull(false); } else setShowPanel(true); };
  const answerApi = {
    get: (id) => { const idx = answerAt(id); const it = idx >= 0 && qaItem(idx); if (!it) return null; return { file: !!it.file, q: it.file ? '' : it.q, a: it.file ? `${it.term} (${it.detail})` : it.detail, fb: activeSession.messages[idx].fb, saved: !!savedApi.find((({ file, ...x }) => x)(it)) }; },
    feedback: (id, v) => {
      const idx = answerAt(id); if (idx < 0) return; const m0 = activeSession.messages[idx]; const nf = m0?.fb === v ? undefined : v;
      patchSession(activeSession.id, (s) => ({ ...s, messages: s.messages.map((m, i) => (i === idx ? { ...m, fb: nf } : m)) }));
      if (m0?.ev) setRecord((r) => setOutcome(r, m0.ev, 'feel', nf == null ? null : nf === 'up'));
    },
    toggleSave: (id) => { const it = qaItem(answerAt(id)); if (it) { const { file, ...x } = it; savedApi.toggleStar(x); } },
    memorize: (id) => { const it = qaItem(answerAt(id)); if (it) memorize(it.file ? { kind: 'concept', term: ALL[it.conceptId]?.title || it.conceptTitle || it.term, detail: ALL[it.conceptId]?.tagline || '', conceptTitle: it.conceptTitle } : it); }
  };
  // saved Q&A → its thread, scrolled to the answer, flashed
  const jumpToAnswer = (i) => {
    const sess = sessions.find((x) => x.id === i.sid);
    if (!sess) { alert('That thread was deleted. Use View to read the saved answer.'); return; }
    let mi = i.mi; const ms = sess.messages || [];
    const same = (m) => m && m.role === 'assistant' && stripMarks(m.text || '').trim() === String(i.detail || '').trim();
    if (!same(ms[mi])) mi = ms.findIndex(same);
    if (mi < 0) { alert('That answer is no longer in its thread. Use View to read it.'); return; }
    const di = ms.slice(0, mi).filter((m) => m.text !== WELCOME && m.text !== WELCOME_NEW).length;
    if (sess.id !== activeSessionId) setActiveSessionId(sess.id);
    let n = 0; const go = () => {
      const el = document.querySelector(`[data-mid="${sess.id}-${di}"]`);
      if (!el) { if (n++ < 20) setTimeout(go, 100); return; }
      el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('cs-flash'); void el.offsetWidth; el.classList.add('cs-flash');
    };
    setTimeout(go, 150);
  };
  // ---- cards: drafts made in the chat → reviewed in the Cards tab → sent to the memory workspace (Mnemonic) ----
  const [memo, setMemo] = useState(null); // small notice
  const [cardsBusy, setCardsBusy] = useState(false);
  const [cardsSent, setCardsSent] = useState(null);
  const sessionTopic = () => threadTopic?.term || activeSession.ride?.dest || '';
  const defaultFolder = () => { const t = sessionTopic() || 'Inbox'; const title = String(activeSession.title || '').replace(/ Study$/, ''); return title && title.toLowerCase() !== t.toLowerCase() && title !== 'New chat' ? `${t}/${title}` : t; };
  const drafts = activeSession.cards || [];
  const patchCards = (sid, f) => patchSession(sid, (s) => ({ ...s, cards: f(s.cards || []) }));
  const openCards = () => openTab('cards', '', '', { silent: true });
  const transcript = (s) => (s.messages || []).map((m) => m.role === 'user' ? `STUDENT: ${m.text}` : m.role === 'assistant' && m.text !== WELCOME && m.text !== WELCOME_NEW ? `TUTOR: ${stripMarks(m.text || '')}` : m.role === 'probe' && m.p?.result && !m.p.result.skipped ? `CHECK: ${m.p.q} → student ${m.p.result.pass ? 'right' : `WRONG (chose "${m.p.options[m.p.result.choice]}", right: "${m.p.options[m.p.answer]}")`}` : '').filter(Boolean).join('\n');
  const askCards = async (prompt, extra) => { if (!tutor) return null; try { return parseCards(await tutor.json(prompt, { task: 'memory' }), extra); } catch (e) { return null; } };
  /** one card from anything (an answer, a term, a saved item): added to drafts, Cards tab opens */
  const memorize = async (it) => {
    const sid = activeSession.id; const term = String(it.term || '').trim(); const detail = stripMarks(String(it.detail || '')).trim();
    const text = it.kind === 'qa' ? `Question: ${it.q || term}\nAnswer: ${detail}` : `${term}${detail && detail !== term ? '\n' + detail : ''}`;
    openCards(); setMemo({ state: 'busy', text: term.slice(0, 60) });
    const source = { sessionId: sid, message: it.mi ?? null, concept: it.conceptTitle || sessionTopic() || null };
    const made = (await askCards(onePrompt({ text, kind: it.kind, topic: sessionTopic() }), { source })) || [plainCard({ front: it.kind === 'qa' ? (it.q || term) : term, back: detail || term, type: it.kind === 'qa' ? 'qa' : 'definition', source })];
    patchCards(sid, (l) => [...l, ...made.slice(0, 1)]);
    setMemo({ state: 'ok', text: (made[0]?.front || term).slice(0, 60), drafted: true }); setTimeout(() => setMemo((m) => (m && m.state !== 'busy' ? null : m)), 4000);
  };
  const cardsApi = {
    update: (id, patch) => patchCards(activeSession.id, (l) => l.map((c) => (c.id === id ? { ...c, ...patch } : c))),
    remove: (id) => patchCards(activeSession.id, (l) => l.filter((c) => c.id !== id)),
    clear: () => { if (confirm('Remove all card drafts of this chat?')) patchCards(activeSession.id, () => []); },
    rephrase: async (id, instruction) => {
      const sid = activeSession.id; const c = drafts.find((x) => x.id === id); if (!c) return; setCardsBusy(true);
      const r = await askCards(rephrasePrompt({ card: c, instruction }));
      if (r?.[0]) patchCards(sid, (l) => l.map((x) => (x.id === id ? { ...r[0], id, media: x.media, source: x.source, concept: r[0].concept || x.concept } : x)));
      setCardsBusy(false);
    },
    wrap: async (instruction, count) => {
      const sid = activeSession.id; const s = activeSession; if (!tutor) { alert('Set up a model first (Settings → Models).'); return; }
      setCardsBusy(true);
      const made = await askCards(wrapPrompt({ transcript: transcript(s), topic: sessionTopic(), instruction, count }), { source: { sessionId: sid, concept: sessionTopic() || null } });
      if (made?.length) patchCards(sid, (l) => [...l, ...made]); else alert('Could not make cards. Try again.');
      setCardsBusy(false);
    },
    send: async () => {
      const sid = activeSession.id; const list = drafts.filter((c) => !c.off); if (!list.length) return; setCardsBusy(true);
      const folder = activeSession.cardsFolder || defaultFolder();
      try {
        const r = await fetch('/api/mnemonic/workspace', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'add_questions', folder, items: list.map(toWorkspaceItem) }) }).then((x) => x.json());
        if (!r.ok) throw new Error(r.error);
        patchCards(sid, (l) => l.filter((c) => c.off));
        setCardsSent({ n: r.result.added, folder, href: `/mnemonic/manager/element/${r.result.folderId}` });
      } catch (e) { alert('Could not send: ' + (e.message || e)); }
      setCardsBusy(false);
    }
  };
  // ---- tutor class (profession) + learner background (learning transfer) ----
  const [rolePicker, setRolePicker] = useState(false); const [extOpen, setExtOpen] = useState(false);
  const roleField = activeSession.course?.status === 'ready' ? activeSession.course.title : [ALL[sessionConceptId]?.father, ALL[sessionConceptId]?.parentGroup].filter(Boolean).join(' / ');
  const roleAuto = autoProfession({ kind: activeSession.course?.status === 'ready' ? activeSession.course.kind : '', field: `${ALL[sessionConceptId]?.father || ''} ${ALL[sessionConceptId]?.parentGroup || ''} ${ALL[sessionConceptId]?.context || ''}`, title: threadTopic?.term || '' });
  const roleNow = activeSession.tutorRole && activeSession.tutorRole !== 'auto' && PRO[activeSession.tutorRole] ? activeSession.tutorRole : roleAuto;
  // ---- course pack: documents → outline, definitions, MCQs; the tutor teaches from them with page citations ----
  const courseInput = useRef(null); const courseAbort = useRef(null);
  const [coursePage, setCoursePage] = useState(null);
  const startCourse = async (files) => {
    if (!tutor) { alert('Set up a model first (Settings → Models). Scanned pages need a model that reads images.'); return; }
    if (activeSession.course?.status === 'reading') { alert('Still reading the previous documents.'); return; }
    const sid = activeSession.id; const ready = activeSession.course?.status === 'ready' ? activeSession.course : null;
    const seed = ready || emptyPack();
    const ac = new AbortController(); courseAbort.current = ac;
    patchSession(sid, (x) => ({ ...x, course: { ...seed, status: 'reading', progress: null }, messages: [...(x.messages || []), { role: 'course', text: '', c: { id: seed.id } }] }));
    const update = (pack) => patchSession(sid, (x) => ({ ...x, course: pack, title: pack.status === 'ready' && (!x.title || /^new chat/i.test(x.title)) ? pack.title.slice(0, 60) : x.title }));
    const ask = (prompt, pics, maxTokens) => tutor.json(prompt, { task: 'roadmap', pics, maxTokens, signal: ac.signal });
    try { await buildCourse(files, { ask, update, signal: ac.signal, base: seed }); }
    catch (e) {
      const why = ac.signal.aborted ? 'Stopped.' : (e?.message || String(e));
      patchSession(sid, (x) => ({ ...x, course: ready ? { ...ready } : { ...(x.course || seed), status: 'failed', error: why, progress: null } }));
    }
    courseAbort.current = null;
  };
  const courseApi = {
    pack: activeSession.course?.status === 'reading' && !courseAbort.current ? { ...activeSession.course, status: 'failed', error: 'Interrupted (the page was reloaded). Add the documents again.' } : activeSession.course || null, page: coursePage,
    openPack: () => openTab('course', '', '', { silent: true }),
    openPage: (d, n) => { setCoursePage({ d, n }); if (activeTool !== 'course') openTab('course', '', '', { silent: true }); },
    closePage: () => setCoursePage(null),
    stop: () => courseAbort.current?.abort(),
    addDocs: () => courseInput.current?.click(),
    remove: () => {
      const k = activeSession.course; if (!k || !confirm(`Remove the course "${k.title}" from this chat? (The cards you made stay.)`)) return;
      courseAbort.current?.abort();
      for (const d of k.docs) if (d.id) { delFile('pdf:' + d.id).catch(() => {}); delFile('text:' + d.id).catch(() => {}); }
      patchSession(activeSession.id, (x) => ({ ...x, course: null })); setCoursePage(null);
    },
    makeCards: () => {
      const k = activeSession.course; if (!k) return;
      const have = new Set((activeSession.cards || []).map((c) => c.front));
      const list = packCards(k).filter((c) => !have.has(c.front));
      if (!list.length) { openCards(); return; }
      patchCards(activeSession.id, (l) => [...l, ...list]);
      if (!activeSession.cardsFolder) patchSession(activeSession.id, (x) => ({ ...x, cardsFolder: k.title.slice(0, 60) }));
      openCards();
    },
    addCard: ({ type, front, back, options, answer, d, page }) => {
      const k = activeSession.course; const c = parseCards({ type, front, back, options, answer }, {})[0]; if (!c) return;
      patchCards(activeSession.id, (l) => [...l, { ...c, source: { course: k?.id, doc: k?.docs[(d || 1) - 1]?.name || '', page } }]);
      if (!activeSession.cardsFolder && k) patchSession(activeSession.id, (x) => ({ ...x, cardsFolder: k.title.slice(0, 60) }));
    },
    teach: (text) => { setActiveTab('chat'); sendMessage(text); },
    figure: async (d, n, opts = {}) => {
      const k = activeSession.course; const doc = k?.docs[(d || 1) - 1]; if (!doc?.id) throw new Error('document not in this browser');
      if (!tutor) throw new Error('no model set up');
      const page = (await courseTexts(k)).find((p) => p.d === d && p.n === n)?.text || '';
      const hint = [doc.figures?.[n] && doc.figures[n] !== 'figure' ? doc.figures[n] : '', page.slice(0, 700)].filter(Boolean).join(' | page text: ');
      return pageFigure(doc.id, n, (prompt, pics, maxTokens) => tutor.json(prompt, { task: 'roadmap', pics, maxTokens }), { ...opts, hint });
    }
  };
  // listeners stay bound for the whole life of the app (a card opening itself during a re-render must not miss them)
  const openRef = useRef(null);
  openRef.current = { video: (d) => { openTab('video', 'manim:' + d.id, d.title || 'Animation', { silent: true }); setShowPanel(true); }, widget: (d) => { openTab('widget', 'widget:' + d.id, d.title || 'Interactive', { silent: true }); setShowPanel(true); }, notes: (d) => { openTab('notes', 'notes:' + d.id, d.title || 'Notes', { silent: true }); setShowPanel(true); }, notesCards: (d) => { const sid = activeSessionId; patchCards(sid, (l) => [...l, ...parseCards(d.cards, { source: { notes: d.title } })]); if (!activeSession.cardsFolder) patchSession(sid, (x) => ({ ...x, cardsFolder: String(d.title).slice(0, 60) })); openCards(); }, explore: (d) => { openTab('explore', 'explore:' + d.id, d.title || 'Lesson', { silent: true }); setShowPanel(true); }, done: (d) => patchSession(activeSessionId, (x) => ({ ...x, messages: [...x.messages, { role: 'note', text: `Lesson “${d.title}” finished${d.asked ? ` · ${d.first}/${d.asked} right first try` : ''}` }] })) };
  useEffect(() => {
    const h = (e) => openRef.current.video(e.detail); const w = (e) => openRef.current.widget(e.detail);
    const x = (e) => openRef.current.explore(e.detail); const d = (e) => openRef.current.done(e.detail); const nt = (e) => openRef.current.notes(e.detail); const nc = (e) => openRef.current.notesCards(e.detail);
    window.addEventListener('cs-open-notes', nt); window.addEventListener('cs-notes-cards', nc);
    window.addEventListener('cs-open-video', h); window.addEventListener('cs-open-widget', w); window.addEventListener('cs-open-explore', x); window.addEventListener('cs-explore-done', d);
    return () => { window.removeEventListener('cs-open-video', h); window.removeEventListener('cs-open-widget', w); window.removeEventListener('cs-open-explore', x); window.removeEventListener('cs-explore-done', d); window.removeEventListener('cs-open-notes', nt); window.removeEventListener('cs-notes-cards', nc); };
  }, []);
  useEffect(() => {
    const h = (e) => courseApi.openPage(e.detail.d, e.detail.n);
    window.addEventListener('cs-open-page', h); return () => window.removeEventListener('cs-open-page', h);
  });
  // ---- learning loop: probe (check question) after teaching turns ----
  const runProbe = async ({ sid, eventId, concept, title, techniques, explanation }) => {
    patchSession(sid, (s) => ({ ...s, messages: [...s.messages, { role: 'probe', p: { loading: true, eventId, concept, title, tech: techniques } }] }));
    const drop = () => patchSession(sid, (s) => ({ ...s, messages: s.messages.filter((m) => !(m.role === 'probe' && m.p?.eventId === eventId)) }));
    if (!tutor) { drop(); return; }
    try {
      const j = parseProbe(await tutor.json(probePrompt({ concept: title, explanation }), { task: 'memory' }));
      if (!j) { drop(); return; }
      patchSession(sid, (s) => ({ ...s, messages: s.messages.map((m) => (m.role === 'probe' && m.p?.eventId === eventId ? { ...m, p: { ...m.p, ...j, loading: false } } : m)) }));
    } catch (e) { drop(); }
  };
  const probeIdx = (id) => { const pre = activeSession.id + '-'; if (!String(id).startsWith(pre)) return -1; const d = displayMessages[+String(id).slice(pre.length)]; return d && d._i != null ? d._i : -1; };
  const probeApi = {
    answer: (id, { choice, ms, conf }) => {
      const i = probeIdx(id); const m = activeSession.messages[i]; if (!m || m.role !== 'probe' || m.p?.result) return;
      const pass = choice === m.p.answer;
      patchSession(activeSession.id, (s) => ({ ...s, messages: s.messages.map((x, k) => (k === i ? { ...x, p: { ...x.p, result: { choice, pass, ms, conf: conf || null, at: Date.now() } } } : x)) }));
      setRecord((r) => applyProbe(r, m.p.eventId, { pass, ms, conf }));
    },
    skip: (id) => {
      const i = probeIdx(id); const m = activeSession.messages[i]; if (!m || m.role !== 'probe' || m.p?.result) return;
      patchSession(activeSession.id, (s) => ({ ...s, messages: s.messages.map((x, k) => (k === i ? { ...x, p: { ...x.p, result: { skipped: true, at: Date.now() } } } : x)) }));
    }
  };
  const askInChat = (text) => { setActiveTab('chat'); sendMessage(text); };
  // a review done on the Review page: same rule as a review the tutor reports
  const reviewConcept = (id, pass) => setRecord((r) => {
    const x = r.nodes?.[id]; if (!x) return r;
    const y = { ...x, last: Date.now(), card: reviewCard(x.card, pass) }; if (pass) y.passes = (y.passes || 0) + 1; else { y.level = Math.max(0, (y.level || 0) - 1); y.passes = 0; }
    return applyDelayed({ ...r, nodes: { ...r.nodes, [id]: y }, reviewLog: [...(r.reviewLog || []), { id, at: Date.now(), pass }].slice(-2000) }, id, pass);
  });
  // artifact cards in the chat ↔ the canvas
  const findArtifactTab = (a) => tabs.find((t) => t.id === a.tabId) || tabs.find((t) => t.tool === a.tool && t.conceptId === a.conceptId);
  // build lens content in the background for files in this thread that are not finished yet
  useEffect(() => {
    for (const m of activeSession.messages || []) {
      if (m.role !== 'artifact' || !m.a || m.a.tool === 'map' || NOC(m.a.tool)) continue;
      const c = ALL[m.a.conceptId]; const it = items[m.a.tool]; if (!c || !it || itemIsStatic(it)) continue;
      const key = c.id + '::' + it.id; if (!cards[key] && !forging[key] && !forgeTried.current[key]) forgeFor(it, c);
    }
  });
  useEffect(() => {
    if (!pendingOpen) return; const t = tabs.find((x) => x.id === pendingOpen);
    if (!t) { setPendingOpen(null); return; }
    const st = fileStatus(t); if (st === 'building') return;
    setPendingOpen(null); if (st === 'ready') setActiveTab(t.id);
  });
  const artifactApi = {
    info: (a) => ({ title: tabTitle(a), kind: NOC(a.tool) ? 'Workspace' : a.tool === 'map' ? 'Concept map' : 'Lens', Icon: tabIcon(a) }),
    isOpen: (a) => { const t = findArtifactTab(a); return !!t && t.id === activeTab; },
    status: (a) => fileStatus(a),
    retry: (a) => { const c = ALL[a.conceptId]; if (!c) { generateConcept(a.term || a.conceptId, null, a.conceptId); return; } const it = items[a.tool]; if (it) { delete forgeTried.current[c.id + '::' + it.id]; forgeFor(it, c); } const t = findArtifactTab(a); if (t) setPendingOpen(t.id); },
    open: (a) => { const t = findArtifactTab(a); if (t) setActiveTab(t.id); else openTab(a.tool, a.conceptId, a.term, { silent: true }); }
  };
  useEffect(() => { tutor?.setThreadModel?.(activeSession.model || null); }, [activeSession.model, tutor]);
  const dueCount = Object.values(record.nodes || {}).filter((n) => n.card && new Date(n.card.due).getTime() <= Date.now()).length;
  const MENU_TOOLS = ['map', ...Object.keys(items)].filter((t) => !settings.menuOff.includes(t));
  const lensLocked = (t) => t !== 'map' && LENS_NODES.some(([b]) => b === t) && !equipped.includes(t);
  const openAside = (q) => { openTab('aside', '', 'Side chat', { silent: true }); setShowPanel(true); if (q) setAside((s) => ({ ...s, ask: q })); };
  // "/" commands that run in the app: one per lens (/map, /eli5, /history…) + /save
  const slashNote = (text) => patchSession(activeSession.id, (x) => ({ ...x, messages: [...x.messages, { role: 'note', text }] }));
  const slashRef = useRef({}); slashRef.current = { threadTopic, openFromTerm, savedApi, slashNote, qaItem, activeSession, openAside };
  const lensSig = MENU_TOOLS.map((t) => t + (lensLocked(t) ? '!' : '') + (t === 'map' ? '' : itemLabel(items[t]))).join('|');
  useEffect(() => {
    const used = new Set(); const cmd = (base) => { let c = slug(base) || 'lens'; if (used.has(c)) c += '-lens'; used.add(c); return c; };
    const lens = MENU_TOOLS.map((id) => {
      const label = id === 'map' ? 'Map' : itemLabel(items[id]); const locked = lensLocked(id);
      return { id: cmd(label), name: label, kind: 'lens', Icon: id === 'map' ? Compass : itemIcon(items[id]),
        description: id === 'map' ? 'Concept map of a topic' : (BASES[items[id]?.base]?.desc || `${label} lens`),
        disabled: locked, onDisabled: () => slashRef.current.slashNote(`/${slug(label)} is locked. Unlock it in Talents.`),
        run: (term) => { const r = slashRef.current; const tp = r.threadTopic; const t = term || tp?.term; if (!t) { r.slashNote(`Type a topic after /${slug(label)}, e.g. /${slug(label)} photosynthesis`); return; } r.openFromTerm(id, t, !term && tp ? tp.conceptId : undefined); } };
    });
    const save = { id: 'save', name: 'Save', kind: 'action', Icon: LStar, description: 'Star a topic, or the last answer when empty', run: (term) => {
      const r = slashRef.current;
      if (term) { r.savedApi.toggleStar({ kind: 'concept', term, conceptId: '', conceptTitle: '' }); r.slashNote(`Starred “${term}”. Find it in Saved.`); return; }
      const ms = r.activeSession.messages || []; let i = ms.length - 1; while (i >= 0 && ms[i].role !== 'assistant') i--; const q = i >= 0 ? r.qaItem(i) : null;
      if (!q) { r.slashNote('Nothing to save yet.'); return; } r.savedApi.toggleStar(q); r.slashNote('Saved the last answer. Find it in Saved.'); } };
    const side = { id: 'aside', name: 'Side chat', kind: 'action', Icon: LEyeOff, description: 'Incognito chat in the canvas: no lesson context, nothing saved', run: (q) => slashRef.current.openAside(q) };
    setLocalCommands([side, ...lens, save]);
  }, [lensSig]);
  // composer extras (+ menu, deadline chip, model picker): per-thread deadline and model live on the session
  const setSessionField = (k, v) => setSessions((p) => p.map((x) => (x.id === activeSessionId ? { ...x, [k]: v } : x)));
  const composerBridge = {
    deadline: activeSession.deadline || null, setDeadline: (d) => setSessionField('deadline', d),
    model: activeSession.model || null, setModel: (m) => setSessionField('model', m),
    settings, setSettings, openSettings: (sec) => setSettingsOpen(sec),
    conceptTitle: threadTopic?.term || '',
    lenses: MENU_TOOLS.map((id) => ({ id, label: id === 'map' ? 'Map' : itemLabel(items[id]), Icon: id === 'map' ? Compass : itemIcon(items[id]), locked: lensLocked(id), fits: toolFits(id, threadTopic?.conceptId ? ALL[threadTopic.conceptId] : null) })),
    noTopic: !threadTopic,
    openLens: (id) => threadTopic && openFromTerm(id, threadTopic.term, threadTopic.conceptId),
    role: roleNow, roleAuto: !activeSession.tutorRole || activeSession.tutorRole === 'auto', openRoles: () => setRolePicker(true), bridging: (settings.background || []).length > 0 && settings.bridge !== false,
    openExtensions: () => setExtOpen(true), openAside: () => openAside(''),
    addCourse: () => courseInput.current?.click(), courseTitle: activeSession.course?.title || ''
  };
  // the talent tree lives in Settings → Talents
  const talentsView = (
<TalentTab role={roleNow} onRole={() => setRolePicker(true)} tree={tree} alloc={alloc} setAlloc={setAlloc} sockets={sockets} setSockets={setSockets} inventory={inventory} concept={concept} profile={record.profile} interests={interests} points={points} pointsWhy={pointsWhy} attrs={attrs} abilities={abilities} stats={record.talentStats || {}} recent={recentAlloc.current} onRespec={() => setLoadouts((ls) => ls.map((l) => (l.id === activeLoRef.current ? { ...l, respec: (l.respec || 0) + 1 } : l)))} focusSector={focusSector} setFocusSector={setFocusSector} shape={treeShape} setShape={setTreeShape} />
  );
  const workspace = (
    <div className="flex h-full min-h-0 flex-col bg-[var(--cs-bg)] text-black">
      <div className="flex-1 min-h-0 overflow-y-auto p-4">
        <div className={activeTool === "build" || activeTool === "map" ? "" : "mx-auto max-w-5xl space-y-6"}>
            {tabPending && (
              <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000]">
                <span className="border border-black bg-yellow-300 px-2 py-0.5 font-mono text-[10px] font-bold uppercase">{genBusy ? 'Building' : 'Not built'}</span>
                <h2 className="mt-2 text-2xl font-black">“{curTab.term}”</h2>
                <p className="mt-1 text-sm text-neutral-600">{genBusy ? 'The tutor is building this concept. The tab fills in by itself.' : tutor ? 'Could not build this one.' : 'The tutor is not available.'}</p>
                {!genBusy && genError[String(curTab.term || '').trim().slice(0, 80)] && <p className="mt-2 border-2 border-black bg-red-100 p-2 font-mono text-[11px]">{genError[String(curTab.term || '').trim().slice(0, 80)]}</p>}
                {!genBusy && tutor && <button type="button" onClick={() => generateConcept(curTab.term, null, curTab.conceptId)} className="mt-3 border-2 border-black bg-black px-3 py-1.5 font-mono text-xs font-bold uppercase text-white shadow-[2px_2px_0_0_var(--cs-accent)]">Try again</button>}
              </div>
            )}
            {!tabPending && <>
            {/* 2. SIMULATION VIEW */}
            {staticBase === 'simulation' && (
              <div className="border-2 border-black bg-white p-5 shadow-[4px_4px_0px_0px_#000] space-y-5">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase bg-yellow-300 px-2 py-0.5 border border-black">{simData.render ? 'Interactive Simulation' : 'Diagram'} · {concept.father}</span>
                  <h2 className="text-2xl font-black mt-2">{concept.title}</h2>
                  <p className="text-sm text-neutral-600 mt-1">{simData.prompt}</p>
                </div>
                {simData.render ? simData.render(sliderValue) : <DrawnSimulation svg={simData.svg} />}
                {simData.render && (
                  <div className="space-y-1">
                    <input type="range" min={simData.min} max={simData.max} value={sliderValue} onChange={(e) => setSliderValue(Number(e.target.value))} className="w-full accent-black cursor-pointer" aria-label="Simulation control" />
                  </div>
                )}
                {simData.question && (
                  <div className="pt-4 border-t-2 border-black space-y-3">
                    <p className="font-bold text-sm">{simData.question}</p>
                    <div className="grid sm:grid-cols-3 gap-2">
                      {(simData.options || []).map((opt) => {
                        const chosen = selectedOption === opt;
                        const isCorrect = opt === simData.correct;
                        return (
                          <button key={opt} type="button" onClick={() => setSelectedOption(opt)} className={`p-3 text-xs font-mono font-bold border-2 border-black shadow-[2px_2px_0px_0px_#000] cursor-pointer transition-colors ${chosen ? (isCorrect ? 'bg-emerald-300' : 'bg-red-300') : 'bg-white hover:bg-yellow-100'}`}>{opt}</button>
                        );
                      })}
                    </div>
                    {selectedOption && selectedOption !== simData.correct && (
                      <button type="button" onClick={() => { setActiveTool('chat'); sendMessage(`In the knowledge check "${simData.question}" I picked "${selectedOption}". Why is that wrong?`); }} className="text-[10px] font-mono font-bold uppercase underline underline-offset-2 cursor-pointer">Ask the tutor why →</button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 3. LANGUAGE / ETYMOLOGY VIEW */}
            {staticBase === 'etymology' && (
              <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000] space-y-4">
                <span className="text-[10px] font-mono font-bold uppercase bg-yellow-300 px-2 py-0.5 border border-black">Language & Etymology</span>
                <h2 className="text-2xl font-black">{concept.etymology?.word}</h2>
                <p className="text-sm font-mono bg-[var(--cs-bg)] p-3 border-2 border-black">{concept.etymology?.origin}</p>
                <p className="text-sm leading-relaxed text-neutral-800">{concept.etymology?.insight}</p>
              </div>
            )}

            {/* 4. HISTORY VIEW */}
            {staticBase === 'history' && (
              <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000] space-y-4">
                <span className="text-[10px] font-mono font-bold uppercase bg-yellow-300 px-2 py-0.5 border border-black">Historical Evolution</span>
                <h2 className="text-2xl font-black">{concept.title} Timeline</h2>
                <div className="space-y-3 pt-2">
                  {(concept.history || []).map((item, idx) => (
                    <div key={idx} className="p-3 border-2 border-black bg-[var(--cs-bg)]">
                      <div className="text-xs font-mono font-black text-blue-700">{item.year}</div>
                      <p className="text-sm mt-1">{item.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. ELI5 VIEW */}
            {staticBase === 'eli5' && (
              <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000] space-y-4">
                <span className="text-[10px] font-mono font-bold uppercase bg-yellow-300 px-2 py-0.5 border border-black">Explain Like I’m 5</span>
                <h2 className="text-2xl font-black">{concept.title}</h2>
                <p className="text-base leading-relaxed bg-yellow-50 p-4 border-2 border-black">{concept.eli5}</p>
              </div>
            )}

            {/* 6. ANALOGIES VIEW */}
            {staticBase === 'analogies' && (
              <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000] space-y-4">
                <span className="text-[10px] font-mono font-bold uppercase bg-yellow-300 px-2 py-0.5 border border-black">Real-World Analogies</span>
                <h2 className="text-2xl font-black">Everyday Mirrors</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {(concept.analogies || []).map((a, i) => (
                    <div key={i} className="p-4 border-2 border-black bg-[var(--cs-bg)]">
                      <div className="text-xs font-mono font-black uppercase text-blue-700">{a.domain}</div>
                      <p className="text-sm mt-1.5 leading-relaxed">{a.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. CATEGORY THEORY VIEW */}
            {staticBase === 'category' && (
              <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000] space-y-4">
                <span className="text-[10px] font-mono font-bold uppercase bg-yellow-300 px-2 py-0.5 border border-black">Category Theory Pattern</span>
                <h2 className="text-2xl font-black">Universal Blueprint</h2>
                <p className="text-sm leading-relaxed p-4 border-2 border-black bg-blue-50 font-medium">{concept.category}</p>
              </div>
            )}

            {/* CRAFTED / GENERATED ITEM VIEW */}
            {activeItem && !staticBase && (
              <GeneratedItemView key={activeItem.id + concept.id} item={activeItem} concept={concept} card={cards[concept.id + '::' + activeItem.id]} forging={!!forging[concept.id + '::' + activeItem.id]} onForge={() => forgeFor(activeItem, concept)} />
            )}

            {activeTool === 'build' && talentsView}
            {activeTool === 'aside' && <div className="-m-4 h-[calc(100svh-110px)] [.cs-canvas-fs_&]:h-[calc(100svh-46px)]"><AsidePanel state={aside} setState={setAside} model={activeSession.model || null} openExtensions={() => setExtOpen('aside')} /></div>}
            {activeTool === 'notes' && curTab && <div className="-m-4 h-[calc(100svh-110px)] [.cs-canvas-fs_&]:h-[calc(100svh-46px)]"><NotesPanel key={curTab.conceptId} id={String(curTab.conceptId).replace(/^notes:/, '')} figure={(b) => <FigureView d={b.d || 1} n={b.page} />} /></div>}
            {activeTool === 'explore' && curTab && <div className="-m-4 h-[calc(100svh-110px)] [.cs-canvas-fs_&]:h-[calc(100svh-46px)]"><ExplorePanel key={curTab.conceptId} id={String(curTab.conceptId).replace(/^explore:/, '')} /></div>}
            {activeTool === 'widget' && curTab && <div className="-m-4 h-[calc(100svh-110px)] [.cs-canvas-fs_&]:h-[calc(100svh-46px)]"><WidgetPanel id={String(curTab.conceptId).replace(/^widget:/, '')} title={curTab.term} /></div>}
            {activeTool === 'video' && curTab && <div className="-m-4 h-[calc(100svh-110px)] [.cs-canvas-fs_&]:h-[calc(100svh-46px)]"><VideoPanel id={String(curTab.conceptId).replace(/^manim:/, '')} title={curTab.term} /></div>}
            {activeTool === 'course' && <div className="-m-4 h-[calc(100svh-110px)] [.cs-canvas-fs_&]:h-[calc(100svh-46px)]"><CoursePanel /></div>}
            {activeTool === 'cards' && <div className="-m-4 h-[calc(100svh-110px)] [.cs-canvas-fs_&]:h-[calc(100svh-46px)]"><CardsPanel cards={drafts} topic={sessionTopic()} folder={activeSession.cardsFolder || defaultFolder()} setFolder={(v) => patchSession(activeSession.id, (s) => ({ ...s, cardsFolder: v }))} api={cardsApi} busy={cardsBusy} sent={cardsSent} /></div>}
            {/* SAVED */}
            {activeTool === 'saved' && <SavedView savedApi={savedApi} onOpen={openSaved} onAsk={askInChat} onJump={jumpToAnswer} onMemorize={memorize} />}
            {activeTool === 'review' && <ReviewView nodes={record.nodes || {}} log={record.reviewLog || []} tutor={tutor} onReview={reviewConcept} onAsk={askInChat} />}


            {/* 8. CONCEPT MAP: roadmap + Visual Memory Atlas (41 formats, 2D/3D) */}
            {activeTool === 'map' && (
              <AtlasView concept={concept} roadNodes={roadNodes} tutor={tutor} cache={atlasCache} setCache={setAtlasCache}
                pick={atlasPick[concept.id]} setPick={(id) => setAtlasPick((p) => ({ ...p, [concept.id]: id }))}
                renderRoadmap={() => (
              <div className="space-y-6">
                <div className="border-2 border-black bg-white p-5 shadow-[4px_4px_0px_0px_#000] space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-yellow-300 px-2 py-0.5 border border-black">Concept Roadmap · {concept.father} / {concept.parentGroup}</span>
                      <h2 className="text-2xl font-black mt-2">{concept.title} Map</h2>
                      <p className="text-sm text-neutral-600 mt-0.5">See where you came from, where you are, and the full scale ahead. Click any box. Talent points come from concepts you learn and reviews you pass.</p>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-[10px] uppercase text-neutral-500 font-bold">Explored Area</div>
                      <div className="text-xl font-black text-blue-700">{roadPct}%</div>
                    </div>
                  </div>
                  <div className="w-full h-3 bg-neutral-200 border-2 border-black overflow-hidden">
                    <div className="h-full bg-blue-600 transition-all duration-300" style={{ width: `${roadPct}%` }} />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <div className="p-2.5 border-2 border-black bg-[var(--cs-bg)]"><div className="text-[10px] font-mono uppercase text-neutral-500">Map Size</div><div className="text-sm font-black">{roadNodes.length} Layers · {subCount} Topics</div></div>
                    <div className="p-2.5 border-2 border-black bg-[var(--cs-bg)]"><div className="text-[10px] font-mono uppercase text-neutral-500">Intuition Time</div><div className="text-sm font-black">~{Math.max(15, allRoadIds.length * 4)} mins</div></div>
                    <div className="p-2.5 border-2 border-black bg-[var(--cs-bg)]"><div className="text-[10px] font-mono uppercase text-neutral-500">Complexity</div><div className="text-sm font-black">{allRoadIds.length > 30 ? 'Advanced' : allRoadIds.length > 15 ? 'Intermediate' : 'Foundational'}</div></div>
                    <div className="p-2.5 border-2 border-black bg-[var(--cs-bg)]"><div className="text-[10px] font-mono uppercase text-neutral-500">Unexplored</div><div className="text-sm font-black">{allRoadIds.length - roadDone} Nodes</div></div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-mono font-bold uppercase">
                      <span className="px-1.5 border border-black bg-yellow-300">Topic</span>
                      <span className="px-1.5 border border-black bg-[#FDF0C4]">Subtopic</span>
                      <span className="px-1.5 border border-black bg-emerald-200 line-through">Done</span>
                      <span className="px-1.5 border border-black bg-yellow-200">In progress</span>
                      <span className="px-1.5 border border-black bg-neutral-200 line-through text-neutral-500">Skip</span>
                    </div>
                    <div className="flex gap-1.5">
                      {deepMaps[concept.id] && <button type="button" onClick={() => setDeepMaps((p) => { const n = { ...p }; delete n[concept.id]; return n; })} className="px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase border-2 border-black bg-white hover:bg-red-200 cursor-pointer">Reset map</button>}
                      <button type="button" disabled={!tutor || deepening} onClick={deepenMap} className="px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase border-2 border-black bg-black text-white hover:bg-neutral-800 shadow-[2px_2px_0px_0px_var(--cs-accent)] cursor-pointer flex items-center gap-1 disabled:opacity-40"><Sparkles size={12} /> {deepening ? 'Mapping…' : deepMaps[concept.id] ? 'Remap deeper' : 'Deepen this map'}</button>
                    </div>
                  </div>
                </div>

                {ride.route.length > 0 && (
                  <div className="border-2 border-black bg-white p-4 shadow-[4px_4px_0px_0px_#000]">
                    <span className="text-[10px] font-mono font-bold uppercase bg-blue-100 px-2 py-0.5 border border-black">Your route → {ride.dest}</span>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {ride.route.map((st, i) => (
                        <React.Fragment key={st.id + i}>
                          {i > 0 && <span className="font-mono font-black">→</span>}
                          <span title={st.delta} className={`px-2 py-1 text-[11px] font-mono font-bold border-2 border-black ${lvl(st.id) >= 4 || i < ride.at ? 'bg-emerald-100' : i === ride.at ? 'bg-yellow-200' : 'bg-white'}`}>{st.title}</span>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}

                <RoadmapView concept={concept} nodes={roadNodes} status={statusMap} setStatus={setStatus} onOpen={(node, isMain) => setDrawer({ node, isMain, parent: isMain ? null : roadNodes.find((n) => n.subs.some((x) => x.id === node.id)) })} />
              </div>
            )} />
            )}
            </>}
            {drawer && activeTool === 'map' && !tabPending && (
              <NodeDrawer attrs={attrs} onStrengthen={(sec) => { setDrawer(null); setFocusSector(sec); openTab('build', '', '', { silent: true }); }} node={drawer.node} isMain={drawer.isMain} parent={drawer.parent} concept={concept} status={statusMap} setStatus={setStatus} onClose={() => setDrawer(null)} onLearn={() => { const n = drawer.node; setDrawer(null); if (!statusMap[n.id]) setStatus(n.id, 'progress'); setActiveTool('chat'); sendMessage(`Teach me "${n.label}"${drawer.parent ? ' (part of ' + drawer.parent.label + ')' : ''} in ${concept.title}.`); }} />
            )}
        </div>
      </div>
    </div>
  );

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <SidebarProvider>
        <Sidebar collapsible="offcanvas">
          <SidebarHeader className="border-b-2 border-black px-3 py-3">
            <a href="/" title="Home" className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center border-2 border-black bg-white shadow-[2px_2px_0_0_#000]"><img src="/brand/mark-96.png" alt="" className="size-full object-contain p-0.5" /></div>
              <div className="leading-tight">
                <div className="font-mono text-sm font-black uppercase tracking-wider">Path of Learning</div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-neutral-500">learning lab</div>
              </div>
            </a>
          </SidebarHeader>
          <SidebarContent className="px-2"><ThreadList beforeSearch={<>
            <button type="button" onClick={() => { if (activeTool === 'saved') setActiveTab('chat'); else openTab('saved', '', '', { silent: true }); }} aria-pressed={activeTool === 'saved'} className={`mb-1.5 flex h-10 w-full items-center gap-2.5 border-2 border-black px-3 font-mono text-sm font-black uppercase tracking-wide transition-transform active:translate-y-0.5 ${activeTool === 'saved' ? 'bg-yellow-300 shadow-[3px_3px_0_0_#000]' : 'bg-white shadow-[3px_3px_0_0_#000] hover:bg-yellow-100'}`}>
              <LBookmark size={17} /><span className="flex-1 text-left">Saved</span><span className="tabular-nums">{savedApi.saved.items.length}</span>
            </button>
            <button type="button" onClick={() => { if (activeTool === 'build') setActiveTab('chat'); else openTab('build', '', '', { silent: true }); }} aria-pressed={activeTool === 'build'} className={`mb-1.5 flex h-10 w-full items-center gap-2.5 border-2 border-black px-3 font-mono text-sm font-black uppercase tracking-wide transition-transform active:translate-y-0.5 ${activeTool === 'build' ? 'bg-yellow-300 shadow-[3px_3px_0_0_#000]' : 'bg-white shadow-[3px_3px_0_0_#000] hover:bg-yellow-100'}`}>
              <Layers size={17} /><span className="flex-1 text-left">Talents</span><span className="tabular-nums">{spent}/{points}</span>
            </button>
            <button type="button" onClick={() => { if (activeTool === 'review') setActiveTab('chat'); else openTab('review', '', '', { silent: true }); }} aria-pressed={activeTool === 'review'} className={`mb-1.5 flex h-10 w-full items-center gap-2.5 border-2 border-black px-3 font-mono text-sm font-black uppercase tracking-wide transition-transform active:translate-y-0.5 ${activeTool === 'review' ? 'bg-yellow-300 shadow-[3px_3px_0_0_#000]' : 'bg-white shadow-[3px_3px_0_0_#000] hover:bg-yellow-100'}`}>
              <LReview size={17} /><span className="flex-1 text-left">Review</span>{dueCount > 0 ? <span className="border-2 border-black bg-red-400 px-1.5 text-xs tabular-nums">{dueCount} due</span> : <span className="tabular-nums text-neutral-400">0</span>}
            </button>
            <div className="mb-1 mt-3 font-mono text-[10px] font-black uppercase tracking-widest text-neutral-500">Plugins</div>
            {PLUGINS.map((pl) => (
              <a key={pl.id} href={pl.href} target={pl.id} title={`${pl.blurb} (opens in its own tab)`} className="mb-1.5 flex h-10 w-full items-center gap-2.5 border-2 border-black bg-white px-3 font-mono text-sm font-black uppercase tracking-wide shadow-[3px_3px_0_0_#000] transition-transform hover:bg-yellow-100 active:translate-y-0.5">
                <Stethoscope size={17} /><span className="flex-1 truncate text-left">{pl.name}</span><span aria-hidden="true">→</span>
              </a>))}
          </>} /></SidebarContent>
          <SidebarFooter className="border-t-2 border-black p-2"><ProfileMenu settings={settings} cloud={dbReady.current} onOpen={setSettingsOpen} /></SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="flex h-svh flex-col overflow-hidden">
          <header data-app-header="" className="flex h-14 shrink-0 items-center gap-3 border-b-2 border-black bg-white px-3">
            <SidebarTrigger className="size-9 rounded-none border-2 border-black bg-white shadow-[2px_2px_0_0_#000] hover:bg-yellow-300" />
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0 border-2 border-black bg-black px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-yellow-300">Concept</span>
              <span className="truncate font-mono text-sm font-black uppercase tracking-wide">{threadTopic?.term || 'New topic'}</span>
              {ride.dest && <span className="hidden shrink-0 border-2 border-black bg-yellow-300 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000] sm:inline">→ {ride.dest} · {ride.arrived ? 'arrived' : stopsLeft === null ? 'route pending' : stopsLeft === 0 ? 'last stop' : `${stopsLeft} stop${stopsLeft === 1 ? '' : 's'} away`}</span>}
            </div>
            <DemoKeyButton />
            {tutorState === 'off' && <span className="border-2 border-black bg-red-300 px-2 py-0.5 font-mono text-[10px] font-black uppercase">Tutor off</span>}
            <button type="button" onClick={() => (activeTool === 'cards' ? setActiveTab('chat') : openCards())} aria-pressed={activeTool === 'cards'} aria-label="Cards for memory" title="Cards for memory: wrap up this chat, review, send"
              className={`relative flex h-9 shrink-0 items-center gap-1.5 border-2 border-black px-2.5 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] ${activeTool === 'cards' ? 'bg-[var(--cs-accent)]' : 'bg-white hover:bg-[var(--cs-accent)]'}`}>
              <LCards size={15} />Cards
              {drafts.length > 0 && <span className="absolute -bottom-2 -right-2 grid h-4 min-w-4 place-items-center border-2 border-black bg-black px-0.5 font-mono text-[9px] font-black text-[var(--cs-accent)]">{drafts.length}</span>}
            </button>
            <button type="button" onClick={togglePanel} aria-pressed={panelShown} aria-label={panelShown ? 'Hide side panel' : 'Show side panel'} title={panelShown ? 'Hide side panel' : 'Show files panel'}
              className={`relative grid size-9 shrink-0 place-items-center border-2 border-black shadow-[2px_2px_0_0_#000] ${panelShown ? 'bg-[var(--cs-accent)]' : 'bg-white hover:bg-[var(--cs-accent)]'}`}>
              <PanelRight size={17} />
              {threadFiles.length > 0 && <span className="absolute -bottom-2 -right-2 grid h-4 min-w-4 place-items-center border-2 border-black bg-black px-0.5 font-mono text-[9px] font-black text-[var(--cs-accent)]">{threadFiles.length}</span>}
            </button>
          </header>
          <ProbeContext.Provider value={probeApi}><CourseContext.Provider value={courseApi}><AnswerActionsContext.Provider value={answerApi}><ArtifactContext.Provider value={artifactApi}>
          <div className="flex min-h-0 flex-1 flex-col [-webkit-touch-callout:none]">
            <CanvasSplit open={panelShown} full={canvasFull} setFull={setCanvasFull}
              chat={<ComposerBridge.Provider value={composerBridge}><HighlightContext.Provider value={settings.highlight !== false}><Thread components={THREAD_EXTRAS} /></HighlightContext.Provider></ComposerBridge.Provider>}
              canvas={curTab ? <>
                <CanvasBar list={tabs} current={curTab} onPick={(t) => setActiveTab(t.id)} onRemove={(t) => closeTab(t.id)} full={canvasFull} setFull={setCanvasFull}
                  onClose={() => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); document.documentElement.classList.remove('cs-canvas-fs'); setActiveTab('chat'); setShowPanel(false); setCanvasFull(false); }}
                  onList={() => { setActiveTab('chat'); setShowPanel(true); }} />
                <div className="min-h-0 flex-1">{workspace}</div>
              </> : <ArtifactPanel items={threadFiles} full={canvasFull} setFull={setCanvasFull} onClose={() => { setShowPanel(false); setCanvasFull(false); }} />} />
          </div>
          </ArtifactContext.Provider></AnswerActionsContext.Provider></CourseContext.Provider></ProbeContext.Provider>
          {extOpen && <ExtensionsPanel onClose={() => setExtOpen(false)} onUse={(id) => window.dispatchEvent(new CustomEvent('cs-slash-use', { detail: { id, scope: extOpen === 'aside' ? 'aside' : 'main' } }))} />}
          {rolePicker && <RolePicker value={activeSession.tutorRole || 'auto'} auto={roleAuto} field={roleField} onChange={(v) => setSessionField('tutorRole', v)}
            background={settings.background || []} setBackground={(v) => setSettings((x) => ({ ...x, background: v }))}
            note={settings.backgroundNote || ''} setNote={(v) => setSettings((x) => ({ ...x, backgroundNote: v.slice(0, 200) }))}
            bridge={settings.bridge !== false} setBridge={(v) => setSettings((x) => ({ ...x, bridge: v }))} onClose={() => setRolePicker(false)} />}
          <input ref={courseInput} type="file" accept="application/pdf,.pdf,image/*" multiple hidden onChange={(e) => { const f = [...(e.target.files || [])]; e.target.value = ''; if (f.length) startCourse(f); }} />
          {memo && (
            <div role="status" className={`fixed bottom-4 right-4 z-[70] flex max-w-sm items-center gap-3 border-2 border-black px-3 py-2 shadow-[4px_4px_0_0_#000] ${memo.state === 'err' ? 'bg-red-100' : 'bg-white'}`}>
              {memo.state === 'busy' ? <span className="cs-build-square" aria-hidden="true" /> : <span aria-hidden="true" className="text-xl">{memo.state === 'ok' ? '🧠' : '⚠️'}</span>}
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-mono text-[10px] font-black uppercase">{memo.state === 'busy' ? 'Making a card…' : memo.state === 'ok' ? (memo.drafted ? 'Card added to drafts' : memo.dup ? 'Already in your cards' : 'Sent to memory') : 'Could not memorize'}</div>
                <div className="truncate font-semibold">{memo.text}{memo.deck && memo.state === 'ok' ? ` · ${memo.deck}` : ''}</div>
              </div>
              {memo.state === 'ok' && !memo.drafted && <a target="mnemonic" href={memo.deckId ? `/mnemonic/manager/element/${memo.deckId}` : '/mnemonic'} className="shrink-0 border-2 border-black bg-[var(--cs-accent)] px-2 py-1 font-mono text-[10px] font-black uppercase">Open</a>}
              {memo.state !== 'busy' && <button type="button" aria-label="Dismiss" onClick={() => setMemo(null)} className="shrink-0 px-1 font-black">×</button>}
            </div>)}
          <SettingsDialog open={!!settingsOpen} section={settingsOpen || 'general'} setSection={setSettingsOpen} onClose={() => setSettingsOpen(null)}
            settings={settings} set={setSettings} interests={interests} setInterests={setInterests} record={record} setRecord={setRecord}
            tutorState={tutorState} cloud={dbReady.current} storageKeys={[LK, 'cs.tabs', SETTINGS_KEY]} sessions={sessions} onConsolidate={() => consolidate(activeSessionId, 1)}
            menuTools={['map', ...Object.keys(items)].map((id) => ({ id, label: id === 'map' ? 'Map' : itemLabel(items[id]), Icon: id === 'map' ? Compass : itemIcon(items[id]) }))}
            stats={[
              ['Chats', sessions.length],
              ['Messages sent', sessions.reduce((n, x) => n + x.messages.filter((m) => m.role === 'user').length, 0)],
              ['Concepts on map', Object.keys(record.nodes || {}).length, `${Object.values(record.nodes || {}).filter((n) => n.level >= 3).length} owned (level 3+)`],
              ['Concepts built', Object.keys(extraConcepts).length, 'from words you opened'],
              ["Talent points", `${spent}/${points}`],
              ['Open tabs', tabs.length]
            ]} />
        </SidebarInset>
      </SidebarProvider>
    </AssistantRuntimeProvider>
  );
}

function AssistantText({ text, visual }) {
  const html = useMemo(() => richHTML(text), [text]);
  const svg = useMemo(() => cleanSvg(visual), [visual]);
  return (
    <>
      <p className="leading-relaxed whitespace-pre-wrap [&_b]:font-black [&_.katex-display]:my-2 [&_.katex-display]:overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
      {svg && <div className="mt-3 border-2 border-black bg-white p-2 [&_svg]:w-full [&_svg]:h-auto [&_svg]:max-h-80" dangerouslySetInnerHTML={{ __html: svg }} />}
    </>
  );
}

export default App;
