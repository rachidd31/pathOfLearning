'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import MatchGrid from '@/plugins/mnemonic/components/match/MatchGrid';
import QuizConfigForm, { type QuizConfig } from '@/plugins/mnemonic/components/quiz/QuizConfigForm';

import { use } from 'react';
import { useSessionProgress } from '@/plugins/mnemonic/hooks/useSessionProgress';

export default function MatchModePage({ searchParams }: { searchParams: Promise<{ moduleId?: string; elementId?: string; facultyId?: string }> }) {
    const searchParamsUnwrapped = use(searchParams);
    const [params, setParams] = useState<{ moduleId?: string; elementId?: string; facultyId?: string } | null>(null);

    // Persist progress
    useSessionProgress('match', '/mnemonic/match', params || {});
    const [questions, setQuestions] = useState<any[]>([]);
    const [isStarted, setIsStarted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isFinished, setIsFinished] = useState(false);
    const [isInitializing, setIsInitializing] = useState(true);
    const [results, setResults] = useState<{ time: number; score: number } | null>(null);

    useEffect(() => {
        const init = () => {
            const p = searchParamsUnwrapped;
            setParams(p);
            if (p.moduleId || p.elementId || (p as any).go) {
                handleStart({
                    facultyId: p.facultyId || '',
                    moduleId: p.moduleId || '',
                    elementId: p.elementId || '',
                    limit: 8,
                    difficulty: 'ALL'
                });
            } else {
                setIsInitializing(false);
            }
        };
        init();
    }, [searchParamsUnwrapped]);

    const handleStart = async (config: QuizConfig) => {
        setIsLoading(true);
        setIsInitializing(false);
        try {
            const params = new URLSearchParams();
            if (config.moduleId) params.set('moduleId', config.moduleId);
            if (config.elementId) params.set('elementId', config.elementId);
            if (config.difficulty) params.set('difficulty', config.difficulty);
            // For match mode, limit to 6-8 pairs for better UX
            params.set('limit', '8');

            const response = await fetch(`/api/mnemonic/questions?${params}`);
            if (response.ok) {
                const data = await response.json();
                setQuestions(data);
                setIsStarted(true);
                setIsFinished(false);
            }
        } catch (err) {
            console.error('Failed to fetch questions:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFinish = (stats: { time: number; score: number }) => {
        setResults(stats);
        setIsFinished(true);
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 font-black text-xl">Préparation du jeu...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] p-8">
            <header className="max-w-4xl mx-auto mb-12 flex justify-between items-end">
                <div>
                    <Link
                        href="/mnemonic"
                        className="text-indigo-600 font-bold mb-2 inline-block hover:underline"
                    >
                        ← Dashboard
                    </Link>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Mode Match 🎯</h1>
                    <p className="text-slate-500 font-medium">Associez chaque question à sa réponse correcte le plus vite possible.</p>
                </div>
            </header>

            <main className="max-w-5xl mx-auto">
                {isInitializing ? (
                    <div className="bg-white p-20 rounded-[48px] border border-slate-100 flex flex-col items-center gap-6">
                        <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-slate-600 font-black text-xl">Initialisation...</p>
                    </div>
                ) : !isStarted ? (
                    <div className="max-w-3xl mx-auto">
                        <QuizConfigForm onStart={handleStart} />
                    </div>
                ) : isFinished ? (
                    <div className="bg-white p-12 md:p-20 rounded-[48px] border border-slate-100 text-center shadow-xl shadow-slate-100 flex flex-col items-center">
                        <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-5xl mb-8">🏆</div>
                        <h2 className="text-5xl font-black text-slate-900 mb-4">Félicitations !</h2>
                        <p className="text-slate-500 font-bold text-xl mb-12">Vous avez terminé le Match en temps record.</p>

                        <div className="grid grid-cols-2 gap-8 w-full max-w-md mb-12">
                            <div className="bg-slate-50 p-6 rounded-3xl">
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Temps</p>
                                <p className="text-3xl font-black text-slate-900">{results?.time}s</p>
                            </div>
                            <div className="bg-slate-50 p-6 rounded-3xl">
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Score</p>
                                <p className="text-3xl font-black text-slate-900">{results?.score}</p>
                            </div>
                        </div>

                        <div className="flex gap-4 w-full max-w-md">
                            <button
                                onClick={() => setIsStarted(false)}
                                className="flex-1 bg-slate-900 text-white py-4 rounded-2xl font-black hover:bg-slate-800 transition-all"
                            >
                                Rejouer
                            </button>
                            <Link
                                href="/mnemonic"
                                className="flex-1 bg-white border border-slate-200 text-slate-600 py-4 rounded-2xl font-black hover:bg-slate-50 transition-all text-center"
                            >
                                Quitter
                            </Link>
                        </div>
                    </div>
                ) : (
                    <MatchGrid questions={questions} onFinish={handleFinish} />
                )}
            </main>
        </div>
    );
}
Riverside: 1
