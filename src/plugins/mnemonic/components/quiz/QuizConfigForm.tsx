'use client';

import { useState } from 'react';
import DeckSelector from '@/plugins/mnemonic/components/shared/DeckSelector';

interface QuizConfigProps {
    onStart: (config: QuizConfig) => void;
}

export interface QuizConfig {
    facultyId?: string;
    moduleId?: string;
    elementId?: string;
    difficulty?: string;
    limit: number;
}

export default function QuizConfigForm({ onStart }: QuizConfigProps) {
    const [difficulty, setDifficulty] = useState('ALL');
    const [limit, setLimit] = useState(10);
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
                <h2 className="text-3xl font-black text-slate-900">Configurer votre Quiz</h2>
                <p className="text-slate-500 font-medium">Personnalisez votre session d'entraînement pour cibler vos points faibles.</p>
            </div>

            <div className="space-y-8">
                <DeckSelector onChange={setSelection} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Difficulty */}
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

                    {/* Question Limit */}
                    <div className="space-y-2">
                        <label className="text-sm font-black text-slate-400 uppercase tracking-widest pl-2">Nombre de Questions</label>
                        <div className="flex items-center gap-4">
                            <input
                                type="range" min="5" max="50" step="5"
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
                    className="w-full bg-indigo-600 text-white py-6 rounded-[32px] font-black text-xl shadow-xl shadow-indigo-100 hover:bg-indigo-700 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                    Lancer le Quiz 🚀
                </button>
            </div>
        </div>
    );
}
