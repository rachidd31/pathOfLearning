'use client';

// Decks: create, rename-free simple list, open a deck to add or edit its cards.
import Link from 'next/link';
import { useState } from 'react';
import { useDecks } from '@/plugins/mnemonic/components/shared/DeckSelector';

export default function DecksPage() {
  const { decks, loading, reload } = useDecks();
  const [name, setName] = useState('');
  const create = async (e: React.FormEvent) => {
    e.preventDefault(); if (!name.trim()) return;
    const r = await fetch('/api/mnemonic/decks', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }) });
    if (r.ok) { const { id } = await r.json(); setName(''); window.location.href = `/mnemonic/manager/create?elementId=${id}`; } else reload();
  };
  return (
    <div className="min-h-screen p-6 md:p-12">
      <div className="max-w-5xl mx-auto">
        <Link href="/mnemonic" className="inline-block bg-white border-4 border-black px-5 py-2 rounded-full font-black hover:bg-black hover:text-white transition-all neo-shadow-sm mb-8">◀ Memory workspace</Link>
        <h1 className="text-4xl md:text-6xl font-black tracking-tighter mb-2">Decks</h1>
        <p className="text-slate-600 font-bold mb-8">Cards sent from the learning workspace land in <b>Inbox</b>. Make decks to group them.</p>
        <form onSubmit={create} className="flex gap-3 mb-10">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New deck name…" aria-label="New deck name" className="flex-1 border-4 border-black rounded-2xl px-4 py-3 font-bold focus:outline-none focus:ring-4 focus:ring-indigo-200" />
          <button type="submit" className="bg-indigo-600 text-white border-4 border-black rounded-2xl px-6 font-black shadow-[4px_4px_0px_#000] hover:-translate-y-0.5 transition-transform">+ Create</button>
        </form>
        {loading ? <p className="font-bold text-slate-500">Loading…</p> : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {decks.map((d) => (
              <li key={d.id}>
                <Link href={`/mnemonic/manager/element/${d.id}`} className="flex items-center justify-between bg-white border-4 border-black rounded-[24px] p-5 shadow-[6px_6px_0px_#000] hover:-translate-y-1 transition-transform">
                  <span><span className="block font-black text-lg">{d.name}</span><span className="text-sm font-bold text-slate-500">{d.count} cards{d.due ? ` · ${d.due} due` : ''}</span></span>
                  <span className="font-black">Open ➜</span>
                </Link>
              </li>))}
          </ul>)}
      </div>
    </div>
  );
}
