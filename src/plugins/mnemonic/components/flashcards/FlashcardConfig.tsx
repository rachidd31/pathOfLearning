'use client';

import { useState } from 'react';
import DeckSelector from '@/plugins/mnemonic/components/shared/DeckSelector';

interface FlashcardConfigProps {
    onStart: (config: FlashcardConfig) => void;
}

export interface FlashcardConfig {
    facultyId?: string;
    moduleId?: string;
    elementId?: string;
    difficulty?: string;
    limit: number;
}

export default function FlashcardConfigForm({ onStart }: FlashcardConfigProps) {
    const [difficulty, setDifficulty] = useState('ALL');
    const [limit, setLimit] = useState(20);
    const [selection, setSelection] = useState<{
        facultyId?: string;
        yearId?: string;
        semesterId?: string;
        moduleId?: string;
        elementId?: string;
    }>({});

    const handleStart = () => {

        onStart({
            facultyId: selection.facultyId || undefined,
            moduleId: selection.moduleId || undefined,
            elementId: selection.elementId || undefined,
            difficulty: difficulty === 'ALL' ? undefined : difficulty,
            limit,
        });
    };

    return (
        <div className="bg-white p-10 rounded-[48px] shadow-sm border border-slate-100 space-y-8">
            <div className="space-y-6">
                <h2 className="text-3xl font-black text-slate-900">Préparer vos Flashcards</h2>
                <p className="text-slate-500 font-medium">Sélectionnez le contenu que vous souhaitez réviser rapidement.</p>
            </div>

            <div className="space-y-8">
                <DeckSelector onChange={setSelection} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-sm font-black text-slate-400 uppercase tracking-widest pl-2">Difficulté</label>
                        <div className="flex gap-2 p-1 bg-slate-50 rounded-2xl">
                            {['ALL', 'EASY', 'MEDIUM', 'HARD'].map((d) => (
                                <button
                                    key={d}
                                    onClick={() => setDifficulty(d)}
                                    className={`flex-1 py-3 rounded-xl font-black text-xs transition-all ${difficulty === d
                                        ? 'bg-white shadow-sm text-indigo-600'
                                        : 'text-slate-400 hover:text-slate-600'
                                        }`}
                                >
                                    {d === 'ALL' ? 'Toutes' : d}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-black text-slate-400 uppercase tracking-widest pl-2">Nombre de Cartes</label>
                        <div className="flex items-center gap-4">
                            <input
                                type="range" min="10" max="100" step="10"
                                value={limit} onChange={(e) => setLimit(parseInt(e.target.value))}
                                className="flex-1 accent-indigo-600"
                            />
                            <span className="w-12 text-center font-black text-slate-900">{limit}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="pt-8 border-t border-slate-50">
                <button
                    onClick={handleStart}
                    className="w-full bg-slate-900 text-white py-6 rounded-[32px] font-black text-xl shadow-xl shadow-slate-200 hover:bg-slate-800 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                    Commencer la Session 📇
                </button>
            </div>
        </div>
    );
}
