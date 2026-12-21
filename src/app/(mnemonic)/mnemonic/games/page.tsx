'use client';
// Games: turn on/off, delete, and bring back older versions (also all doable from the chat).
import Link from 'next/link';
import { useEffect, useState } from 'react';

const call = (action: string, args: object = {}) => fetch('/api/mnemonic/workspace', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...args }) }).then((r) => r.json());

export default function GamesPage() {
    const [games, setGames] = useState<any[]>([]); const [hist, setHist] = useState<any[]>([]); const [msg, setMsg] = useState('');
    const load = async () => {
        const d = await fetch('/api/mnemonic/workspace').then((r) => r.json()); setGames(d.games || []);
        const h = await call('history', { entity: 'game', limit: 50 }); setHist(h.result || []);
    };
    useEffect(() => { load(); window.addEventListener('focus', load); return () => window.removeEventListener('focus', load); }, []);
    const act = async (action: string, args: object, note: string) => { const r = await call(action, args); setMsg(r.ok ? note : r.error); load(); };
    return (
        <div className="min-h-screen p-6 md:p-12">
            <div className="max-w-5xl mx-auto">
                <Link href="/mnemonic" className="inline-block bg-white border-4 border-black px-5 py-2 rounded-full font-black hover:bg-black hover:text-white transition-all mb-8">◀ Memory workspace</Link>
                <h1 className="text-4xl md:text-6xl font-black tracking-tighter mb-2">Games</h1>
                <p className="text-slate-600 font-bold mb-6">Ask the tutor in the chat to make a game, change one, or bring an old version back. You can also do it here.</p>
                {msg && <p role="status" className="mb-6 border-4 border-black rounded-2xl bg-amber-100 px-4 py-2 font-bold">{msg}</p>}
                <ul className="grid gap-4">
                    {games.map((g) => (
                        <li key={g.id} className={`flex flex-wrap items-center gap-4 bg-white border-4 border-black rounded-[24px] p-5 shadow-[6px_6px_0_#000] ${g.active ? '' : 'opacity-60'}`}>
                            <span className="text-4xl">{g.icon}</span>
                            <div className="min-w-0 flex-1">
                                <div className="font-black text-lg">{g.name} <span className="text-xs font-bold text-slate-500">{g.kind === 'builtin' ? 'built-in' : `custom · v${g.version}`}</span></div>
                                <div className="text-sm font-bold text-slate-500">{g.description}</div>
                            </div>
                            {g.kind === 'custom' && <Link href={`/mnemonic/play/${g.slug}`} className="border-2 border-black rounded-xl px-3 py-1.5 font-black bg-indigo-600 text-white">Play</Link>}
                            <button type="button" onClick={() => act(g.active ? 'deactivate_game' : 'activate_game', { game: g.slug }, `${g.name} ${g.active ? 'switched off' : 'switched on'}`)} className="border-2 border-black rounded-xl px-3 py-1.5 font-black bg-white">{g.active ? 'Turn off' : 'Turn on'}</button>
                            {g.kind === 'custom' && <button type="button" onClick={() => { if (confirm(`Delete "${g.name}"? You can restore it from the history below.`)) act('delete_game', { game: g.slug }, `${g.name} deleted (kept in history)`); }} className="border-2 border-black rounded-xl px-3 py-1.5 font-black bg-rose-100">Delete</button>}
                        </li>))}
                </ul>
                <h2 className="text-2xl font-black mt-12 mb-4">History</h2>
                {hist.length === 0 ? <p className="font-bold text-slate-500">No older versions yet.</p> : (
                    <ul className="grid gap-2">
                        {hist.map((h) => (
                            <li key={h.id} className="flex items-center gap-3 bg-white border-2 border-black rounded-2xl px-4 py-2.5">
                                <span className="font-bold flex-1 min-w-0 truncate">{h.label || `${h.entity} ${h.action}`}</span>
                                <span className="text-xs font-bold text-slate-500">{new Date(h.createdAt).toLocaleString()}</span>
                                <button type="button" onClick={() => act('restore', { revision: h.id }, 'Restored')} className="border-2 border-black rounded-xl px-3 py-1 font-black bg-emerald-200">Restore</button>
                            </li>))}
                    </ul>)}
            </div>
        </div>
    );
}
