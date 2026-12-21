'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import MasteryButtons from '@/plugins/mnemonic/components/learn/MasteryButtons';
import MnemonicGenerator from '@/plugins/mnemonic/components/mnemonics/MnemonicGenerator';
import MnemonicList from '@/plugins/mnemonic/components/mnemonics/MnemonicList';
import CommentList from '@/plugins/mnemonic/components/comments/CommentList';
import Link from 'next/link';
import { Question } from '@/plugins/mnemonic/lib/types/academic';
import { useSessionProgress } from '@/plugins/mnemonic/hooks/useSessionProgress';

export default function LearnModePage({ searchParams }: { searchParams: Promise<{ elementId?: string; moduleId?: string; facultyId?: string }> }) {
    const searchParamsUnwrapped = use(searchParams);
    const [questions, setQuestions] = useState<Question[]>([]);
    // ... rest of state
    const [currentIndex, setCurrentIndex] = useState(0);
    const [showAnswer, setShowAnswer] = useState(false);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const [stats, setStats] = useState({ answered: 0, correct: 0 });
    const [loading, setLoading] = useState(true);

    // Persist progress
    useSessionProgress('learn', '/mnemonic/learn', searchParamsUnwrapped, currentIndex);

    // Handle resume from query param
    useEffect(() => {
        const resumeIndex = (searchParamsUnwrapped as any).resumeIndex;
        if (resumeIndex && questions.length > 0) {
            const idx = parseInt(resumeIndex);
            if (!isNaN(idx) && idx >= 0 && idx < questions.length) {
                setCurrentIndex(idx);
            }
        }
    }, [questions.length, (searchParamsUnwrapped as any).resumeIndex]);
    const [mnemonicRefresh, setMnemonicRefresh] = useState(0);
    const router = useRouter();

    useEffect(() => {
        loadSession();
    }, [searchParamsUnwrapped.elementId, searchParamsUnwrapped.moduleId]);

    const loadSession = async () => {
        setLoading(true);
        setCurrentIndex(0);
        setShowAnswer(false);
        setStats({ answered: 0, correct: 0 });

        try {
            // Create session
            const sessionRes = await fetch('/api/mnemonic/sessions', { method: 'POST' });
            const session = await sessionRes.json();
            setSessionId(session.id);

            // Load questions
            const params = new URLSearchParams();
            if (searchParamsUnwrapped.elementId) params.set('elementId', searchParamsUnwrapped.elementId);
            if (searchParamsUnwrapped.moduleId) params.set('moduleId', searchParamsUnwrapped.moduleId);
            if (searchParamsUnwrapped.facultyId) params.set('facultyId', searchParamsUnwrapped.facultyId);

            const questionsRes = await fetch(`/api/mnemonic/sessions?${params}`);
            const data = await questionsRes.json();
            setQuestions(data);
        } catch (error) {
            console.error('Failed to load session:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAnswer = async (button: 'again' | 'hard' | 'good' | 'easy') => {
        const currentQuestion = questions[currentIndex];
        if (!sessionId || !currentQuestion) return;

        const isCorrect = button === 'good' || button === 'easy';

        // Update learning stats
        await fetch('/api/mnemonic/learning-stats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                questionId: currentQuestion.id,
                sessionId,
                button,
            }),
        });

        // Update session stats
        const newStats = {
            answered: stats.answered + 1,
            correct: isCorrect ? stats.correct + 1 : stats.correct,
        };
        setStats(newStats);

        await fetch('/api/mnemonic/sessions', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sessionId,
                questionsAnswered: newStats.answered,
                correctAnswers: newStats.correct,
            }),
        });

        // Move to next question
        if (currentIndex < questions.length - 1) {
            setCurrentIndex(currentIndex + 1);
            setShowAnswer(false);
        } else {
            // Session complete
            await fetch('/api/mnemonic/sessions', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sessionId,
                    questionsAnswered: newStats.answered,
                    correctAnswers: newStats.correct,
                    endSession: true,
                }),
            });
            router.push(`/mnemonic/learn/results?score=${newStats.correct}&total=${newStats.answered}${searchParamsUnwrapped.facultyId ? `&facultyId=${searchParamsUnwrapped.facultyId}` : ''}`);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 font-bold">Loading session...</p>
                </div>
            </div>
        );
    }

    if (questions.length === 0 || currentIndex >= questions.length) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] p-8">
                <div className="max-w-4xl mx-auto">
                    <Link
                        href="/mnemonic"
                        className="text-indigo-600 font-bold mb-4 inline-block hover:underline"
                    >
                        ← Dashboard
                    </Link>
                    <div className="bg-white p-16 rounded-[48px] text-center">
                        <span className="text-6xl mb-6 block">🎉</span>
                        <h2 className="text-3xl font-black text-slate-900 mb-4">Pas de cartes dues!</h2>
                        <p className="text-slate-600 mb-8">Vous êtes à jour. Revenez plus tard pour votre prochaine session de révision.</p>
                        <Link href="/mnemonic/quiz" className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black inline-block hover:scale-105 transition-transform">
                            Faire un Quiz
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const currentQuestion = questions[currentIndex];

    // Safety check for currentQuestion
    if (!currentQuestion) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 font-bold">Chargement de la question...</p>
                </div>
            </div>
        );
    }

    const options = Array.isArray(currentQuestion.options)
        ? currentQuestion.options as { text: string; correct: boolean }[]
        : [];
    const correctAnswers = options.filter(o => o.correct).map(o => o.text);

    return (
        <div className="min-h-screen bg-[#F8FAFC] p-4 md:p-8">
            <header className="max-w-4xl mx-auto mb-6 md:mb-8 flex justify-between items-center gap-4">
                <div className="flex-1">
                    <Link
                        href="/mnemonic"
                        className="text-indigo-600 font-black text-xs md:text-sm mb-1 inline-block hover:underline uppercase tracking-wider"
                    >
                        ← Dashboard
                    </Link>
                    <h1 className="text-xl md:text-3xl font-black text-slate-900 tracking-tighter uppercase leading-none">Apprentissage</h1>
                </div>
                <div className="text-right">
                    <p className="text-[9px] md:text-sm font-black text-slate-400 uppercase tracking-widest">Progression</p>
                    <p className="text-lg md:text-2xl font-black text-slate-900 leading-none mt-0.5">{currentIndex + 1} / {questions.length}</p>
                    <p className="text-[10px] md:text-sm text-indigo-600 font-black mt-1 uppercase tracking-tighter">
                        {stats.correct} corrects ({Math.round((stats.correct / Math.max(1, stats.answered)) * 100)}%)
                    </p>
                </div>
            </header>

            <main className="max-w-4xl mx-auto pb-20">
                <div className="h-1.5 md:h-2 bg-slate-100 rounded-full overflow-hidden mb-8 md:mb-12">
                    <div
                        className="h-full bg-indigo-600 transition-all duration-500"
                        style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                    />
                </div>

                <div className="bg-white p-6 md:p-12 rounded-[32px] md:rounded-[48px] shadow-sm border border-slate-50 mb-6 md:mb-8 animate-in fade-in zoom-in-95 duration-500">
                    <h2 className="text-xl md:text-2xl font-black text-slate-900 mb-6 md:mb-8 leading-snug">
                        {currentQuestion.text}
                    </h2>

                    {!showAnswer ? (
                        <div className="text-center py-8 md:py-12">
                            <button
                                onClick={() => setShowAnswer(true)}
                                className="bg-slate-900 text-white px-8 md:px-12 py-4 md:py-6 rounded-2xl font-black text-sm md:text-lg hover:scale-105 active:scale-95 transition-all shadow-xl shadow-slate-200 uppercase tracking-widest"
                            >
                                Afficher la Réponse
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4 md:space-y-6">
                            <div className="bg-emerald-50 border-2 border-emerald-100 p-5 md:p-6 rounded-2xl md:rounded-3xl">
                                <p className="text-[9px] md:text-sm font-black text-emerald-600 uppercase tracking-widest mb-3 opacity-70">CORRECT</p>
                                <div className="space-y-2">
                                    {correctAnswers.map((answer: string, i: number) => (
                                        <p key={i} className="text-emerald-900 font-bold text-sm md:text-base flex items-start gap-2">
                                            <span className="text-lg md:text-xl leading-none">✓</span>
                                            {answer}
                                        </p>
                                    ))}
                                </div>
                            </div>

                            <div className="bg-slate-50 border border-slate-100 p-5 md:p-6 rounded-2xl md:rounded-3xl">
                                <p className="text-[9px] md:text-sm font-black text-slate-400 uppercase tracking-widest mb-3 opacity-70">TOUTES LES OPTIONS</p>
                                <div className="space-y-2 text-xs md:text-sm">
                                    {options.map((option: any, i: number) => (
                                        <p key={i} className={`font-bold flex items-start gap-2 ${option.correct ? 'text-emerald-700' : 'text-slate-500'}`}>
                                            <span className="leading-none">{option.correct ? '✓' : '✗'}</span>
                                            {option.text}
                                        </p>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {showAnswer && (
                    <div className="space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="bg-white p-6 md:p-8 rounded-[32px] md:rounded-[40px] border border-slate-50 shadow-sm">
                            <p className="text-center text-[10px] md:text-sm font-black text-slate-400 uppercase tracking-widest mb-6">
                                Maîtrise de la question
                            </p>
                            <div className="flex justify-center">
                                <MasteryButtons onAnswer={handleAnswer} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-start">
                            <MnemonicGenerator
                                questionId={currentQuestion.id}
                                onGenerated={() => setMnemonicRefresh(prev => prev + 1)}
                            />
                            <MnemonicList
                                questionId={currentQuestion.id}
                                refreshTrigger={mnemonicRefresh}
                            />
                        </div>

                        <div className="pt-6 md:pt-8 border-t border-slate-100">
                            <CommentList questionId={currentQuestion.id} />
                        </div>
                    </div>
                )}

                {!showAnswer && (
                    <div className="text-center px-6">
                        <p className="text-slate-400 text-[10px] md:text-sm font-bold uppercase tracking-wide opacity-60">
                            💡 Essayez de vous souvenir de la réponse avant de l'afficher
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
}
