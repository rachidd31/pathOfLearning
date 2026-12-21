'use client';
// Home of the learning workspace: one visual system (square cards, 2px black borders, hard shadows, mono eyebrows,
// one accent colour) over the 3D scroll scene from ThePlaform.
import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Compass, Brain, Network, Map as MapIcon, Layers, Sparkles, Repeat, ArrowRight, Check } from 'lucide-react';
import { applyTheme } from '@/lib/themes';

const BackgroundScene = dynamic(() => import('./BackgroundScene'), { ssr: false });
const SubjectGrid = dynamic(() => import('./SubjectGrid'), { ssr: false });
const SETTINGS_KEY = 'cs.settings';

/* ---------- building blocks (used everywhere, so the page stays consistent) ---------- */
function Reveal({ children, className = '', delay = 0 }) {
  const ref = useRef(null); const [on, setOn] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: '-60px' }); if (ref.current) io.observe(ref.current); return () => io.disconnect(); }, []);
  return <div ref={ref} style={{ transitionDelay: delay + 'ms' }} className={`transition-all duration-700 ease-out motion-reduce:transition-none ${on ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'} ${className}`}>{children}</div>;
}
const Eyebrow = ({ children }) => <div className="mb-3 font-mono text-xs font-black uppercase tracking-[0.18em] text-neutral-500">{children}</div>;
const H2 = ({ children }) => <h2 className="text-balance text-4xl font-black leading-[1.05] tracking-tight md:text-5xl">{children}</h2>;
const Btn = ({ href, children, variant = 'primary', className = '' }) => (
  <a href={href} {...(href.startsWith('/mnemonic') ? { target: 'mnemonic'} : {})} className={`inline-flex items-center justify-center gap-2 border-2 border-black px-5 py-3 font-mono text-sm font-black uppercase tracking-wide transition-transform hover:-translate-y-0.5 active:translate-y-0 ${variant === 'primary' ? 'bg-black text-[var(--cs-accent)] shadow-[4px_4px_0_0_var(--cs-accent)]' : 'bg-white shadow-[4px_4px_0_0_#000] hover:bg-[var(--cs-accent)]'} ${className}`}>{children}</a>
);
const Panel = ({ children, className = '' }) => <div className={`border-2 border-black bg-white shadow-[6px_6px_0_0_#000] ${className}`}>{children}</div>;
const Mark = ({ children }) => <span className="relative isolate inline-block"><span className="absolute inset-x-[-0.08em] bottom-[0.08em] top-[0.42em] -z-10 bg-[var(--cs-accent)]" aria-hidden="true" />{children}</span>;

/* ---------- content ---------- */
const PATHS = [
  { Icon: Compass, color: '#3B82F6', name: 'Understand', line: 'Learn with a tutor', text: 'It finds the gap in what you know and teaches one idea at a time.', points: ['Adapts to your level', 'Maps and lenses on any word', 'Answers you can save'], cta: 'Open the tutor', href: '/app' },
  { Icon: Brain, color: '#EF4444', name: 'Memorize', line: 'Your memory workspace', text: 'Send any definition or answer here, then lock it in with spaced repetition.', points: ['Decks built from your chats', 'Flashcards, quiz, match, blast', 'Resume where you stopped'], cta: 'Open memory', href: '/mnemonic' },
  { Icon: Network, color: '#22C55E', name: 'Level up', line: 'Your talent tree', text: 'Choose how the tutor teaches you, and earn points as you master concepts.', points: ['51 teaching techniques', 'Keystones change the style', 'Points from real progress'], cta: 'Open talents', href: '/app?open=talents' }
];
const FEATURES = [
  { Icon: MapIcon, n: '01', tag: 'Maps', title: 'See the whole concept', text: 'Forty-one map formats, from a roadmap to a memory palace or a solar system. In 2D or 3D, every node explained on click.', points: ['Roadmap, tree, city, timeline…', 'Zoom, pan, full screen', 'Details panel on every node'] },
  { Icon: Layers, n: '02', tag: 'Lenses', title: 'Look at it another way', text: 'Right-click any word in the chat to explain it like you are five, with an analogy, its history, a quiz or a live simulation.', points: ['Opens beside the chat', 'Only lenses that fit the topic', 'Save or memorize the result'] },
  { Icon: Sparkles, n: '03', tag: 'Talents', title: 'A tutor that learns you', text: 'Your talent tree sets the teaching style. The tutor tracks which techniques actually help you, and uses them more.', points: ['Intuition, rigor, memory, focus…', 'Hover a node to preview it', 'Points come from progress'] },
  { Icon: Repeat, n: '04', tag: 'Memory', title: 'Remember it for good', text: 'Spaced repetition brings each card back right before you would forget it, with games so reviews stay quick.', points: ['Cards made from your chats', 'Due count and mastery per deck', 'Resume any session'] }
];
const EXAMPLES = ['Derivatives', 'Entropy', 'SQL joins', 'Photosynthesis'];

export default function Home() {
  useEffect(() => { try { applyTheme(JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) {} }, []);
  const [q, setQ] = useState('');
  return (
    <div className="relative min-h-screen text-black">
      <BackgroundScene />

      {/* nav */}
      <header className="fixed inset-x-0 top-0 z-30 border-b-2 border-black bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
          <a href="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center border-2 border-black bg-white shadow-[2px_2px_0_0_#000]"><img src="/brand/mark-96.png" alt="" className="size-full object-contain p-0.5" /></span>
            <span className="font-mono text-sm font-black uppercase tracking-wider">Path of Learning</span>
          </a>
          <nav className="ml-auto hidden items-center gap-6 font-mono text-xs font-black uppercase tracking-wide md:flex">
            <a href="#paths" className="hover:underline hover:decoration-2 hover:underline-offset-4">Paths</a>
            <a href="#features" className="hover:underline hover:decoration-2 hover:underline-offset-4">Features</a>
            <a href="#play" className="hover:underline hover:decoration-2 hover:underline-offset-4">Try it</a>
            <a href="/mnemonic" target="mnemonic" className="hover:underline hover:decoration-2 hover:underline-offset-4">Memory</a>
          </nav>
          <Btn href="/app" className="ml-auto !px-3.5 !py-1.5 !text-xs md:ml-0">Open workspace</Btn>
        </div>
      </header>

      <main className="relative z-10">
        {/* hero */}
        <section data-cam-z="10" className="flex min-h-[100svh] items-center px-5 pb-16 pt-28">
          <div className="mx-auto w-full max-w-3xl text-center">
            <Eyebrow>The learning workspace</Eyebrow>
            <h1 className="text-balance text-5xl font-black leading-[1.02] tracking-tight sm:text-6xl md:text-7xl">
              What do you want to <Mark>understand</Mark>?
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-neutral-700">A tutor finds what you are missing, explains it one idea at a time, and turns what you learn into memory.</p>
            <form action="/app" className="mx-auto mt-10 flex max-w-xl border-2 border-black bg-white shadow-[6px_6px_0_0_#000]">
              <input name="q" value={q} onChange={(e) => setQ(e.target.value)} required maxLength={200} dir="auto" aria-label="What do you want to understand?" placeholder="Type a topic or a question…"
                className="min-w-0 flex-1 bg-transparent px-4 py-4 text-lg font-semibold placeholder:text-neutral-400 focus:outline-none" />
              <button type="submit" className="flex items-center gap-2 border-l-2 border-black bg-black px-5 font-mono text-sm font-black uppercase text-[var(--cs-accent)] hover:bg-neutral-800">Start <ArrowRight size={16} /></button>
            </form>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <span className="font-mono text-[11px] font-bold uppercase text-neutral-500">Try</span>
              {EXAMPLES.map((x) => <a key={x} href={'/app?q=' + encodeURIComponent('Teach me ' + x.toLowerCase())} className="border-2 border-black bg-white px-2.5 py-1 text-sm font-bold hover:bg-[var(--cs-accent)]">{x}</a>)}
            </div>
          </div>
        </section>

        {/* paths */}
        <section id="paths" data-cam-z="4" className="scroll-mt-16 px-5 py-24">
          <div className="mx-auto max-w-6xl">
            <Reveal className="mb-12 max-w-2xl"><Eyebrow>Three ways in</Eyebrow><H2>Pick your path</H2></Reveal>
            <div className="grid gap-6 md:grid-cols-3">
              {PATHS.map((p, i) => (
                <Reveal key={p.name} delay={i * 100} className="h-full">
                  <a href={p.href} className="group flex h-full flex-col border-2 border-black bg-white shadow-[6px_6px_0_0_#000] transition-all duration-200 hover:-translate-y-1 hover:shadow-[10px_10px_0_0_#000]">
                    <div className="relative grid h-40 place-items-center overflow-hidden border-b-2 border-black" style={{ background: `repeating-linear-gradient(135deg, ${p.color}14 0 10px, transparent 10px 20px), var(--cs-bg)` }}>
                      <span className="grid size-20 place-items-center border-2 border-black bg-white shadow-[4px_4px_0_0_#000] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
                        <p.Icon size={36} strokeWidth={2.2} color={p.color} />
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <div className="font-mono text-[11px] font-black uppercase tracking-wider" style={{ color: p.color }}>{p.line}</div>
                      <h3 className="mt-1 text-2xl font-black">{p.name}</h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-neutral-600">{p.text}</p>
                      <ul className="mt-4 space-y-1.5 text-sm font-semibold">
                        {p.points.map((x) => <li key={x} className="flex items-start gap-2"><Check size={15} className="mt-0.5 shrink-0" />{x}</li>)}
                      </ul>
                      <span className="mt-auto flex items-center justify-between border-t-2 border-black pt-4 font-mono text-xs font-black uppercase">{p.cta}<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
                    </div>
                  </a>
                </Reveal>))}
            </div>
          </div>
        </section>

        {/* features: one per 3D scene, alternating sides */}
        <div id="features" className="scroll-mt-16">
          {FEATURES.map((f, i) => (
            <section key={f.n} data-cam-z={i === 3 ? -63 : -10 - i * 20} className="flex min-h-[110vh] items-center px-5">
              <div className={`mx-auto flex w-full max-w-6xl ${i % 2 ? 'justify-end' : 'justify-start'}`}>
                <Reveal className="w-full max-w-md">
                  <Panel className="bg-white/95 p-7 backdrop-blur-sm">
                    <div className="mb-5 flex items-center gap-3">
                      <span className="grid size-10 place-items-center border-2 border-black bg-[var(--cs-accent)]"><f.Icon size={18} /></span>
                      <span className="font-mono text-xs font-black uppercase tracking-[0.18em] text-neutral-500">{f.n} · {f.tag}</span>
                    </div>
                    <h3 className="text-3xl font-black leading-tight">{f.title}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-neutral-700">{f.text}</p>
                    <ul className="mt-5 space-y-2 border-t-2 border-dashed border-black pt-4 text-sm font-semibold">
                      {f.points.map((x) => <li key={x} className="flex items-start gap-2"><Check size={15} className="mt-0.5 shrink-0" />{x}</li>)}
                    </ul>
                  </Panel>
                </Reveal>
              </div>
            </section>))}
        </div>

        {/* try it */}
        <section id="play" data-cam-z="-75" className="relative scroll-mt-16 border-t-2 border-black bg-[var(--cs-bg)] px-5 py-24">
          <div className="mx-auto max-w-6xl">
            <Reveal className="mb-12 flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl"><Eyebrow>Try it</Eyebrow><H2>Play with an idea</H2><p className="mt-3 text-lg text-neutral-600">Move a slider, then ask the tutor why it behaves that way.</p></div>
            </Reveal>
            <SubjectGrid />
          </div>
        </section>

        {/* closing */}
        <section data-cam-z="-75" className="border-t-2 border-black bg-white px-5 py-24">
          <Reveal className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-2xl"><Eyebrow>Ready?</Eyebrow><H2>Start with one question.</H2><p className="mt-3 text-lg text-neutral-600">No setup. Your progress, saved items and memory decks stay on this device.</p></div>
            <div className="flex flex-wrap gap-3"><Btn href="/app">Open workspace <ArrowRight size={16} /></Btn><Btn href="/mnemonic" variant="secondary">Memory</Btn></div>
          </Reveal>
        </section>

        <footer className="border-t-2 border-black bg-black px-5 py-8 text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 font-mono text-xs font-bold uppercase tracking-wide">
            <span className="grid size-7 place-items-center border-2 border-white bg-white"><img src="/brand/mark-96.png" alt="" className="size-full object-contain p-0.5" /></span>
            <span>Path of Learning</span>
            <span className="ml-auto flex gap-5"><a href="/app" className="hover:text-[var(--cs-accent)]">Workspace</a><a href="/mnemonic" target="mnemonic" className="hover:text-[var(--cs-accent)]">Memory</a><a href="/app?open=talents" className="hover:text-[var(--cs-accent)]">Talents</a></span>
          </div>
        </footer>
      </main>
    </div>
  );
}
