'use client';

import { useState, useEffect, useCallback } from 'react';
import { Question } from '@/plugins/mnemonic/lib/types/academic';

interface BlastGameProps {
    questions: Question[];
    onFinish: (stats: { score: number; streak: number; correct: number }) => void;
}

export default function BlastGame({ questions, onFinish }: BlastGameProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [timeLeft, setTimeLeft] = useState(10);
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [maxStreak, setMaxStreak] = useState(0);
    const [correctCount, setCorrectCount] = useState(0);
    const [showFeedback, setShowFeedback] = useState<'correct' | 'wrong' | null>(null);

    const QUESTION_TIME = 10;
    const currentQuestion = questions[currentIndex];

    const handleNext = useCallback(() => {
        if (currentIndex < questions.length - 1) {
            setCurrentIndex((prev) => prev + 1);
            setTimeLeft(QUESTION_TIME);
            setShowFeedback(null);
        } else {
            onFinish({ score: Math.round(score), streak: maxStreak, correct: correctCount });
        }
    }, [currentIndex, questions.length, score, maxStreak, correctCount, onFinish]);

    // Timer logic
    useEffect(() => {
        if (showFeedback || !currentQuestion) return;

        const interval = setInterval(() => {
            setTimeLeft((t) => {
                if (t <= 0.1) {
                    setStreak(0);
                    setShowFeedback('wrong');
                    setTimeout(handleNext, 1000);
                    return 0;
                }
                return t - 0.1;
            });
        }, 100);

        return () => clearInterval(interval);
    }, [currentIndex, showFeedback, handleNext, currentQuestion]);

    const handleAnswer = (isCorrect: boolean) => {
        if (showFeedback) return;

        if (isCorrect) {
            const newStreak = streak + 1;
            setStreak(newStreak);
            setMaxStreak(Math.max(maxStreak, newStreak));
            setCorrectCount((c) => c + 1);

            const points = (timeLeft * 10) * (1 + newStreak * 0.1);
            setScore((s) => s + points);
            setShowFeedback('correct');
        } else {
            setStreak(0);
            setShowFeedback('wrong');
        }

        setTimeout(handleNext, 800);
    };

    if (!currentQuestion) return null;

    const options = Array.isArray(currentQuestion.options)
        ? currentQuestion.options as { text: string; correct: boolean }[]
        : [];

    return (
        <div className="max-w-3xl mx-auto space-y-8">
            {/* HUD */}
            <div className="grid grid-cols-3 gap-4 items-center mb-8">
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Score</p>
                    <p className="text-2xl font-black text-slate-900">{Math.round(score)}</p>
                </div>

                <div className="relative group">
                    <div className={`w-24 h-24 mx-auto rounded-full border-4 flex items-center justify-center transition-all ${streak > 0 ? 'border-orange-500 scale-110' : 'border-slate-100'}`}>
                        <div className="text-center">
                            <p className="text-3xl font-black text-slate-900">{streak}</p>
                            <p className="text-[8px] font-black text-orange-500 uppercase">Streak</p>
                        </div>
                    </div>
                    {streak >= 3 && (
                        <span className="absolute -top-2 -right-2 text-2xl animate-bounce">🔥</span>
                    )}
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Progression</p>
                    <p className="text-2xl font-black text-slate-900">{currentIndex + 1}/{questions.length}</p>
                </div>
            </div>

            {/* Question Card */}
            <div className={`bg-white p-10 md:p-14 rounded-[48px] border-4 transition-all duration-300 relative overflow-hidden ${showFeedback === 'correct' ? 'border-emerald-500 shadow-2xl shadow-emerald-100 translate-y-[-4px]' :
                    showFeedback === 'wrong' ? 'border-rose-500' :
                        'border-transparent shadow-xl shadow-slate-100'
                }`}>
                <div className="absolute top-0 left-0 h-2 bg-slate-50 w-full">
                    <div
                        className={`h-full transition-all duration-100 ease-linear ${timeLeft < 3 ? 'bg-rose-500' : 'bg-indigo-600'}`}
                        style={{ width: `${(timeLeft / QUESTION_TIME) * 100}%` }}
                    />
                </div>

                <p className="text-2xl md:text-3xl font-black text-slate-800 leading-snug mb-12 text-center pt-4">
                    {currentQuestion.text}
                </p>

                <div className="grid grid-cols-1 gap-4">
                    {options.map((option, idx) => (
                        <button
                            key={idx}
                            onClick={() => handleAnswer(option.correct)}
                            disabled={!!showFeedback}
                            className={`p-6 rounded-[24px] text-lg font-bold text-left transition-all flex items-center justify-between group ${showFeedback && option.correct
                                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200'
                                : showFeedback === 'wrong' && !option.correct
                                    ? 'text-slate-300 opacity-50'
                                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-2 border-transparent hover:border-indigo-100'
                                }`}
                        >
                            <span>{option.text}</span>
                            <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
