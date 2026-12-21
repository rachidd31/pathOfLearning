'use client';

import { useState } from 'react';

interface Mnemonic {
    id: string;
    content: string;
    explanation: string;
    style: string;
    votes: number;
}

interface MnemonicGeneratorProps {
    questionId: string;
    onGenerated?: (mnemonic: Mnemonic) => void;
}

const STYLES = [
    { id: 'STANDARD', label: 'Standard', icon: '👨‍⚕️' },
    { id: 'DARIJA', label: 'Darija', icon: '🇲🇦' },
    { id: 'POETRY', label: 'Poésie', icon: '✍️' },
    { id: 'RAP', label: 'Rap', icon: '🎵' },
    { id: 'STORY', label: 'Histoire', icon: '📖' },
    { id: 'MEME', label: 'Meme', icon: '🤡' },
    { id: 'TROLL', label: 'Troll', icon: '👻' },
];

export default function MnemonicGenerator({ questionId, onGenerated }: MnemonicGeneratorProps) {
    const [selectedStyle, setSelectedStyle] = useState('STANDARD');
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleGenerate = async () => {
        setIsGenerating(true);
        setError(null);
        try {
            const response = await fetch('/api/mnemonic/mnemonics', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    questionId,
                    style: selectedStyle,
                }),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Failed to generate');
            }

            const mnemonic = await response.json();
            if (onGenerated) onGenerated(mnemonic);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200">
            <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                <span>🧠</span> Générer un Aide-Mémoire
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                {STYLES.map((style) => (
                    <button
                        key={style.id}
                        onClick={() => setSelectedStyle(style.id)}
                        className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-1 ${selectedStyle === style.id
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                            }`}
                    >
                        <span className="text-xl">{style.icon}</span>
                        <span className="text-xs font-bold">{style.label}</span>
                    </button>
                ))}
            </div>

            {error && (
                <div className="bg-rose-50 text-rose-600 p-4 rounded-xl mb-6 text-sm font-bold">
                    ⚠️ {error}
                </div>
            )}

            <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-slate-800 disabled:opacity-50 transition-all"
            >
                {isGenerating ? (
                    <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Génération en cours...
                    </>
                ) : (
                    <>
                        <span>⚡</span> Générer maintenant
                    </>
                )}
            </button>

            <p className="text-[10px] text-slate-400 mt-4 text-center font-medium uppercase tracking-widest">
                Propulsé par Gemini AI • Sélectionnez un style pour personnaliser l'aide-mémoire
            </p>
        </div>
    );
}
