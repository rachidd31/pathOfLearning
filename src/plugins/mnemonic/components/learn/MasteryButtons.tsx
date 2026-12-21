'use client';

import { useState } from 'react';
import { getIntervalPreviews, createNewCard } from '@/plugins/mnemonic/lib/spaced-repetition';

interface MasteryButtonsProps {
    onAnswer: (button: 'again' | 'hard' | 'good' | 'easy') => void;
    disabled?: boolean;
    currentCard?: {
        easeFactor: number;
        interval: number;
        repetitions: number;
        nextReview: Date;
    };
}

export default function MasteryButtons({ onAnswer, disabled, currentCard }: MasteryButtonsProps) {
    const card = currentCard || createNewCard();
    const intervals = getIntervalPreviews(card);

    const buttons = [
        { id: 'again', label: 'Again', color: 'bg-rose-500 hover:bg-rose-600', interval: intervals.again },
        { id: 'hard', label: 'Hard', color: 'bg-amber-500 hover:bg-amber-600', interval: intervals.hard },
        { id: 'good', label: 'Good', color: 'bg-emerald-500 hover:bg-emerald-600', interval: intervals.good },
        { id: 'easy', label: 'Easy', color: 'bg-indigo-500 hover:bg-indigo-600', interval: intervals.easy },
    ] as const;

    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {buttons.map((btn) => (
                <button
                    key={btn.id}
                    onClick={() => onAnswer(btn.id as any)}
                    disabled={disabled}
                    className={`${btn.color} text-white p-6 rounded-2xl font-black disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-95 flex flex-col items-center gap-2`}
                >
                    <span className="text-lg">{btn.label}</span>
                    <span className="text-xs opacity-75 font-medium">{btn.interval}</span>
                </button>
            ))}
        </div>
    );
}
