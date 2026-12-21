'use client';

import { useState, useEffect } from 'react';

interface Mnemonic {
    id: string;
    mnemonic: string;
    explanation: string;
    style: string;
    votes: number;
}

interface MnemonicListProps {
    questionId: string;
    refreshTrigger?: number;
}

export default function MnemonicList({ questionId, refreshTrigger = 0 }: MnemonicListProps) {
    const [mnemonics, setMnemonics] = useState<Mnemonic[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchMnemonics();
    }, [questionId, refreshTrigger]);

    const fetchMnemonics = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`/api/mnemonic/mnemonics?questionId=${questionId}`);
            if (response.ok) {
                const data = await response.json();
                setMnemonics(data);
            }
        } catch (err) {
            console.error('Failed to fetch mnemonics:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleVote = async (id: string, delta: number) => {
        try {
            const response = await fetch('/api/mnemonic/mnemonics', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mnemonicId: id, delta }),
            });
            if (response.ok) {
                setMnemonics((prev) =>
                    prev
                        .map((m) => (m.id === id ? { ...m, votes: m.votes + delta } : m))
                        .sort((a, b) => b.votes - a.votes)
                );
            }
        } catch (err) {
            console.error('Failed to vote:', err);
        }
    };

    if (isLoading && mnemonics.length === 0) {
        return (
            <div className="flex justify-center p-8">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    if (mnemonics.length === 0) return null;

    return (
        <div className="space-y-6 mt-8">
            <h3 className="text-xl font-black text-slate-900 px-2">Aide-Mémoires Communautaires</h3>
            <div className="space-y-4">
                {mnemonics.map((mnemonic) => (
                    <div
                        key={mnemonic.id}
                        className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm relative group overflow-hidden"
                    >
                        <div className="flex justify-between items-start gap-4 mb-4">
                            <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                                {mnemonic.style}
                            </span>
                            <div className="flex items-center gap-2 bg-slate-50 rounded-full px-3 py-1">
                                <button
                                    onClick={() => handleVote(mnemonic.id, 1)}
                                    className="text-slate-400 hover:text-emerald-500 transition-colors font-bold"
                                >
                                    ▲
                                </button>
                                <span className="text-sm font-black text-slate-700 min-w-[20px] text-center">
                                    {mnemonic.votes}
                                </span>
                                <button
                                    onClick={() => handleVote(mnemonic.id, -1)}
                                    className="text-slate-400 hover:text-rose-500 transition-colors font-bold"
                                >
                                    ▼
                                </button>
                            </div>
                        </div>

                        <p className="text-lg font-black text-indigo-900 mb-2 leading-snug">
                            {mnemonic.mnemonic}
                        </p>
                        <p className="text-slate-600 text-sm font-medium leading-relaxed">
                            {mnemonic.explanation}
                        </p>

                        <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-600 opacity-[0.02] rounded-bl-full pointer-events-none group-hover:opacity-[0.05] transition-opacity"></div>
                    </div>
                ))}
            </div>
        </div>
    );
}
