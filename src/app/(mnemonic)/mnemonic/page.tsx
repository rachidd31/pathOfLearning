'use client';

// Memory workspace home: where you are, what is due, your decks, and the game modes.
import Link from 'next/link';
import { useState, useCallback } from 'react';
import StudentIntelligence from '@/plugins/mnemonic/components/dashboard/StudentIntelligence';
import ResumeButton from '@/plugins/mnemonic/components/dashboard/ResumeButton';
import MasteryDashboard from '@/plugins/mnemonic/components/dashboard/MasteryDashboard';
import GameModesGrid from '@/plugins/mnemonic/components/dashboard/GameModesGrid';
import DeckSelector, { useDecks } from '@/plugins/mnemonic/components/shared/DeckSelector';

export default function MemoryHome() {
  const [context, setContext] = useState<{ elementId?: string }>({});
  const onDeck = useCallback((sel: { elementId?: string }) => setContext(sel), []);
  const { decks, loading } = useDecks();
  const deckName = (id?: string) => decks.find((d) => d.id === id)?.name;

  return (
    <main className="min-h-screen flex flex-col items-center py-12 md:py-16 px-4 md:px-8 gap-12 md:gap-14">
      <header className="text-center">
        <h1 className="text-4xl sm:text-5xl md:text-7xl font-black text-slate-900 uppercase tracking-tighter leading-[0.9]">
          Memory<span className="text-indigo-600">Workspace</span>
        </h1>
        <p className="mt-4 font-comic text-lg md:text-xl font-bold text-slate-600">Everything you saved to remember, one place to lock it in.</p>
      </header>

      <div className="w-full max-w-7xl px-2 md:px-4">
        <StudentIntelligence />
      </div>

      <div className="w-full max-w-7xl px-2 md:px-4">
        <ResumeButton deckName={deckName} />
      </div>

      {/* DECKS */}
      <section className="w-full max-w-7xl px-2 md:px-4">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight">Your folders 🗂️</h2>
          <div className="flex gap-3"><Link href="/mnemonic/games" className="bg-white border-4 border-black px-5 py-2.5 rounded-2xl font-black shadow-[4px_4px_0px_#000] hover:bg-yellow-100 transition-all">Manage games</Link><Link href="/mnemonic/manager" className="bg-white border-4 border-black px-5 py-2.5 rounded-2xl font-black shadow-[4px_4px_0px_#000] hover:bg-yellow-100 transition-all">Manage folders</Link></div>
        </div>
        {loading ? <div className="h-32 rounded-[32px] border-2 border-dashed border-slate-300 animate-pulse" /> : decks.length === 0 ? (
          <div className="bg-white border-4 border-dashed border-black rounded-[32px] p-8 text-center">
            <div className="text-5xl mb-3">📥</div>
            <p className="font-black text-xl">Nothing to memorise yet.</p>
            <p className="text-slate-600 font-bold mt-1">Ask the tutor in the chat: “make a folder Biology with 10 QCM on cells”, or right-click a word → Memorize.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {decks.map((d) => {
              const pct = d.count ? Math.round((d.learned / d.count) * 100) : 0;
              return (
                <div key={d.id} className="bg-white border-4 border-black rounded-[28px] p-5 shadow-[6px_6px_0px_#000] flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-black text-lg leading-tight">{d.name.split(' / ').pop()}{d.depth ? <span className="block text-xs font-bold text-slate-400">{d.name.split(' / ').slice(0, -1).join(' / ')}</span> : null}</h3>
                    {d.due > 0 && <span className="shrink-0 bg-rose-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full">{d.due} due</span>}
                  </div>
                  <p className="text-sm font-bold text-slate-500 mt-1">{d.count} card{d.count === 1 ? '' : 's'} · {pct}% learned</p>
                  <div className="h-2.5 border-2 border-black rounded-full overflow-hidden bg-slate-100 mt-3"><div className="h-full bg-emerald-500" style={{ width: pct + '%' }} /></div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs font-black">
                    <Link href={`/mnemonic/learn?elementId=${d.id}`} className="border-2 border-black rounded-xl py-2 bg-indigo-600 text-white hover:-translate-y-0.5 transition-transform">Learn</Link>
                    <Link href={`/mnemonic/flashcards?go=1&elementId=${d.id}`} className="border-2 border-black rounded-xl py-2 bg-amber-300 hover:-translate-y-0.5 transition-transform">Cards</Link>
                    <Link href={`/mnemonic/manager/element/${d.id}`} className="border-2 border-black rounded-xl py-2 bg-white hover:-translate-y-0.5 transition-transform">Edit</Link>
                  </div>
                </div>);
            })}
          </div>
        )}
      </section>

      {/* PROGRESS + MODES for the chosen deck */}
      <section className="w-full max-w-7xl px-2 md:px-4 space-y-10">
        <div className="bg-white border-4 border-black rounded-[32px] p-6 md:p-8 shadow-[8px_8px_0px_#000]">
          <DeckSelector onChange={onDeck} label="Study" />
        </div>
        <MasteryDashboard context={context} />
        <div>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-6 uppercase tracking-tight">Game Center 🎮</h2>
          <GameModesGrid context={context} />
        </div>
      </section>
    </main>
  );
}
