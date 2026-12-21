'use client';

import { useState, useEffect } from 'react';
import MnemonicGenerator from '@/plugins/mnemonic/components/mnemonics/MnemonicGenerator';
import MnemonicList from '@/plugins/mnemonic/components/mnemonics/MnemonicList';
import CommentList from '@/plugins/mnemonic/components/comments/CommentList';

interface Question {
    id: string;
    text: string;
    options: any; // Using any for now to match the Json type from Prisma
}

import GameOptionsMenu from '../common/GameOptionsMenu';
import { useSessionProgress } from '@/plugins/mnemonic/hooks/useSessionProgress';
import { useEffect as useReactEffect } from 'react';

export default function QuizContainer({
    initialQuestions,
    resumeIndex,
    context
}: {
    initialQuestions: Question[],
    resumeIndex?: string,
    context: any
}) {
    const [currentIndex, setCurrentIndex] = useState(0);

    // Persist progress
    useSessionProgress('quiz', '/mnemonic/quiz', context, currentIndex);

    // Initial Resume
    useReactEffect(() => {
        if (resumeIndex && initialQuestions.length > 0) {
            const idx = parseInt(resumeIndex);
            if (!isNaN(idx) && idx >= 0 && idx < initialQuestions.length) {
                setCurrentIndex(idx);
            }
        }
    }, [initialQuestions.length, resumeIndex]);
    const [selectedOptions, setSelectedOptions] = useState<number[]>([]);
    const [showResult, setShowResult] = useState(false);
    const [score, setScore] = useState(0);
    const [mnemonicRefresh, setMnemonicRefresh] = useState(0);
    const [cardStyle, setCardStyle] = useState({ backgroundColor: 'white', color: '#1e293b' });

    if (initialQuestions.length === 0) {
        return (
            <div className="p-12 text-center text-slate-400 font-bold bg-white rounded-[40px] border border-slate-100">
                Aucune question trouvée.
            </div>
        );
    }

    const currentQuestion = initialQuestions[currentIndex];
    const options = Array.isArray(currentQuestion.options) ? currentQuestion.options : [];

    const handleToggleOption = (index: number) => {
        if (showResult) return;
        if (selectedOptions.includes(index)) {
            setSelectedOptions(selectedOptions.filter(i => i !== index));
        } else {
            setSelectedOptions([...selectedOptions, index]);
        }
    };

    const handleStyleChange = (newStyle: any) => {
        setCardStyle(prev => ({ ...prev, ...newStyle }));
    };

    const handleSubmit = () => {
        setShowResult(true);
        const corrects = options
            .map((o: any, i: number) => o.correct ? i : null)
            .filter((i: number | null): i is number => i !== null);
        const isCorrect = corrects.length === selectedOptions.length && corrects.every(c => selectedOptions.includes(c));
        if (isCorrect) setScore(score + 1);
    };

    const handleNext = () => {
        if (currentIndex < initialQuestions.length - 1) {
            setCurrentIndex(currentIndex + 1);
            setSelectedOptions([]);
            setShowResult(false);
        } else {
            alert(`Terminé ! Score: ${score}/${initialQuestions.length}`);
        }
    };

    return (
        <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-center text-[10px] md:text-sm font-black text-slate-400 uppercase tracking-widest">
                <span>Question {currentIndex + 1} / {initialQuestions.length}</span>
                <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full">Score: {score}</span>
            </div>

            <div className="h-1.5 md:h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                    className="h-full bg-indigo-600 transition-all duration-500"
                    style={{ width: `${((currentIndex + 1) / initialQuestions.length) * 100}%` }}
                />
            </div>

            <div
                className="p-6 md:p-10 rounded-[32px] md:rounded-[48px] shadow-sm border border-slate-50 relative transition-all duration-300"
                style={cardStyle}
            >
                <div className="absolute top-4 right-4 md:top-8 md:right-8 z-10">
                    <GameOptionsMenu
                        questionId={currentQuestion.id}
                        onStyleChange={handleStyleChange}
                        currentStyle={cardStyle}
                    />
                </div>

                <h2 className="text-xl md:text-2xl font-black mb-8 md:mb-10 leading-snug pr-12" style={{ color: cardStyle.color }}>
                    {currentQuestion.text}
                </h2>

                <div className="space-y-3 md:space-y-4">
                    {options.map((option: any, i: number) => {
                        let bgColor = 'bg-white/50 border-slate-100 hover:bg-white/80 text-slate-700';
                        let icon = '';

                        if (selectedOptions.includes(i)) {
                            bgColor = 'bg-white border-indigo-300 text-indigo-900 shadow-lg shadow-indigo-100/50';
                        }

                        if (showResult) {
                            if (option.correct) {
                                bgColor = 'bg-emerald-50 border-emerald-200 text-emerald-900';
                                icon = '✅';
                            } else if (selectedOptions.includes(i)) {
                                bgColor = 'bg-rose-50 border-rose-200 text-rose-900';
                                icon = '❌';
                            }
                        }

                        return (
                            <button
                                key={i}
                                onClick={() => handleToggleOption(i)}
                                className={`w-full p-4 md:p-6 text-left rounded-2xl md:rounded-3xl border-2 transition-all flex justify-between items-center font-bold text-sm md:text-base ${bgColor}`}
                            >
                                <span className="flex-1">{option.text}</span>
                                <span className="ml-3 shrink-0">{icon}</span>
                            </button>
                        );
                    })}
                </div>

                {showResult && (
                    <div className="mt-10 md:mt-12 p-1 border-t border-slate-50/50 pt-10 md:pt-12 grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 animate-in slide-in-from-bottom-4 duration-500">
                        <MnemonicGenerator
                            questionId={currentQuestion.id}
                            onGenerated={() => setMnemonicRefresh(prev => prev + 1)}
                        />
                        <MnemonicList
                            questionId={currentQuestion.id}
                            refreshTrigger={mnemonicRefresh}
                        />
                    </div>
                )}

                <div className="mt-10 md:mt-12 flex justify-end">
                    {!showResult ? (
                        <button
                            onClick={handleSubmit}
                            disabled={selectedOptions.length === 0}
                            className="w-full md:w-auto bg-slate-900 text-white px-8 md:px-10 py-4 md:py-5 rounded-2xl font-black disabled:opacity-50 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-slate-200/50 uppercase tracking-widest text-sm"
                        >
                            VALIDER
                        </button>
                    ) : (
                        <button
                            onClick={handleNext}
                            className="w-full md:w-auto bg-indigo-600 text-white px-8 md:px-10 py-4 md:py-5 rounded-2xl font-black hover:scale-105 active:scale-95 transition-all shadow-xl shadow-indigo-100/50 uppercase tracking-widest text-sm"
                        >
                            {currentIndex < initialQuestions.length - 1 ? 'SUIVANT' : 'TERMINER'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
