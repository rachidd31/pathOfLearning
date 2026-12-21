'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import BlastGame from '@/plugins/mnemonic/components/blast/BlastGame';
import QuizConfigForm, { type QuizConfig } from '@/plugins/mnemonic/components/quiz/QuizConfigForm';

import { use } from 'react';
import { useSessionProgress } from '@/plugins/mnemonic/hooks/useSessionProgress';

export default function BlastModePage({ searchParams }: { searchParams: Promise<{ moduleId?: string; elementId?: string; facultyId?: string }> }) {
    const searchParamsUnwrapped = use(searchParams);
    const [params, setParams] = useState<{ moduleId?: string; elementId?: string; facultyId?: string } | null>(null);

    // Persist progress
    useSessionProgress('blast', '/mnemonic/blast', params || {});
    const [questions, setQuestions] = useState<any[]>([]);
    const [isStarted, setIsStarted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isFinished, setIsFinished] = useState(false);
    const [isInitializing, setIsInitializing] = useState(true);
    const [results, setResults] = useState<{ score: number; streak: number; correct: number } | null>(null);

    useEffect(() => {
        const init = () => {
            const p = searchParamsUnwrapped;
            setParams(p);
            if (p.moduleId || p.elementId || (p as any).go) {
                handleStart({
                    facultyId: p.facultyId || '',
                    moduleId: p.moduleId || '',
                    elementId: p.elementId || '',
                    limit: 20,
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
            params.set('limit', '20'); // Rapid fire usually has more questions

            const response = await fetch(`/api/mnemonic/questions?${params}`);
            if (response.ok) {
                const data = await response.json();
                setQuestions(data.sort(() => Math.random() - 0.5));
                setIsStarted(true);
                setIsFinished(false);
            }
        } catch (err) {
            console.error('Failed to fetch questions:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFinish = (stats: { score: number; streak: number; correct: number }) => {
        setResults(stats);
        setIsFinished(true);
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-900 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-white font-black text-xl">Ignition...</p>
                </div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen transition-colors duration-500 ${isStarted && !isFinished ? 'bg-[#F8FAFC]' : 'bg-[#F8FAFC]'}`}>
            <header className="max-w-4xl mx-auto p-8 flex justify-between items-end">
                <div>
                    <Link
                        href="/mnemonic"
                        className="text-indigo-600 font-bold mb-2 inline-block hover:underline"
                    >
                        ← Dashboard
                    </Link>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Mode Blast 💥</h1>
                    <p className="text-slate-500 font-medium">Rapidité et précision. Ne perdez pas votre streak !</p>
                </div>
            </header>

            <main className="max-w-4xl mx-auto p-8 pt-0">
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
                        <div className="w-24 h-24 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-5xl mb-8">🔥</div>
                        <h2 className="text-5xl font-black text-slate-900 mb-4">Score Blast !</h2>
                        <p className="text-slate-500 font-bold text-xl mb-12">Vous avez survécu à la session.</p>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-2xl mb-12">
                            <div className="bg-slate-900 text-white p-8 rounded-[32px] shadow-xl shadow-slate-200">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Score Total</p>
                                <p className="text-4xl font-black">{results?.score}</p>
                            </div>
                            <div className="bg-white border-2 border-slate-100 p-8 rounded-[32px]">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Max Streak</p>
                                <p className="text-4xl font-black text-orange-500">{results?.streak}</p>
                            </div>
                            <div className="bg-white border-2 border-slate-100 p-8 rounded-[32px]">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Précision</p>
                                <p className="text-4xl font-black text-indigo-600">
                                    {results ? Math.round((results.correct / questions.length) * 100) : 0}%
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-4 w-full max-w-md">
                            <button
                                onClick={() => setIsStarted(false)}
                                className="flex-1 bg-slate-900 text-white py-4 rounded-2xl font-black hover:bg-slate-800 transition-all shadow-lg"
                            >
                                Nouvelle Partie
                            </button>
                            <Link
                                href="/mnemonic"
                                className="flex-1 bg-white border border-slate-200 text-slate-600 py-4 rounded-2xl font-black hover:bg-slate-50 transition-all text-center"
                            >
                                Menu Principal
                            </Link>
                        </div>
                    </div>
                ) : (
                    <BlastGame questions={questions} onFinish={handleFinish} />
                )}
            </main>
        </div>
    );
}
Riverside: 1
