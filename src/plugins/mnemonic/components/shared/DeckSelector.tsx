'use client';
// Pick what to study: all cards or one deck. Replaces the faculty → year → semester → module → element pickers.
import { useEffect, useState } from 'react';

export interface Deck { id: string; name: string; count: number; due: number; learned: number; depth?: number; parentId?: string | null }

export function useDecks() {
    const [decks, setDecks] = useState<Deck[]>([]); const [loading, setLoading] = useState(true);
    const load = () => fetch('/api/mnemonic/decks').then((r) => (r.ok ? r.json() : [])).then((d) => setDecks(Array.isArray(d) ? d : [])).catch(() => {}).finally(() => setLoading(false));
    useEffect(() => { load(); window.addEventListener('focus', load); return () => window.removeEventListener('focus', load); }, []);
    return { decks, loading, reload: load };
}

export default function DeckSelector({ value, onChange, label = 'Deck' }: { value?: string; onChange: (sel: { elementId?: string }) => void; label?: string }) {
    const { decks } = useDecks();
    const [v, setV] = useState(value || '');
    useEffect(() => { onChange({ elementId: v || undefined }); }, [v]);
    const total = decks.filter((d) => !d.parentId).reduce((n, d) => n + d.count, 0);
    return (
        <div className="space-y-2">
            <label className="text-sm font-black text-slate-400 uppercase tracking-widest pl-2">{label}</label>
            <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setV('')} className={`px-4 py-2 rounded-xl border-2 border-black font-black text-sm transition-all ${v === '' ? 'bg-black text-white shadow-[3px_3px_0_#6366f1]' : 'bg-white hover:bg-indigo-50'}`}>
                    All cards <span className="opacity-60 tabular-nums">{total}</span>
                </button>
                {decks.map((d) => (
                    <button key={d.id} type="button" onClick={() => setV(d.id)} className={`px-4 py-2 rounded-xl border-2 border-black font-black text-sm transition-all ${v === d.id ? 'bg-black text-white shadow-[3px_3px_0_#6366f1]' : 'bg-white hover:bg-indigo-50'}`}>
                        {d.name} <span className="opacity-60 tabular-nums">{d.count}</span>{d.due > 0 && <span className="ml-1.5 rounded-md bg-rose-500 px-1.5 text-[10px] text-white">{d.due} due</span>}
                    </button>
                ))}
            </div>
        </div>
    );
}
