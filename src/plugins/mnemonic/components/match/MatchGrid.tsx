'use client';

import { useState, useEffect } from 'react';
import { Question } from '@/plugins/mnemonic/lib/types/academic';

interface Card {
    id: string; // unique card id (index)
    contentId: string; // original question id for matching
    type: 'question' | 'answer';
    text: string;
    isMatched: boolean;
}

interface MatchGridProps {
    questions: Question[];
    onFinish: (stats: { time: number; score: number }) => void;
}

export default function MatchGrid({ questions, onFinish }: MatchGridProps) {
    const [cards, setCards] = useState<Card[]>([]);
    const [selected, setSelected] = useState<number[]>([]);
    const [matches, setMatches] = useState(0);
    const [time, setTime] = useState(0);
    const [timerActive, setTimerActive] = useState(true);

    // Initialize cards
    useEffect(() => {
        const gameCards: Card[] = [];
        questions.forEach((q, idx) => {
            // Add Question Card
            gameCards.push({
                id: `q-${idx}`,
                contentId: q.id,
                type: 'question',
                text: q.text,
                isMatched: false,
            });

            // Add Answer Card (Correct ones joined)
            const options = Array.isArray(q.options)
                ? q.options as { text: string; correct: boolean }[]
                : [];

            const correctText = options.filter(o => o.correct).map(o => o.text).join(', ') || 'Error';

            gameCards.push({
                id: `a-${idx}`,
                contentId: q.id,
                type: 'answer',
                text: correctText,
                isMatched: false,
            });
        });

        setCards(gameCards.sort(() => Math.random() - 0.5));
    }, [questions]);

    // Timer
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (timerActive) {
            interval = setInterval(() => setTime((t) => t + 1), 1000);
        }
        return () => clearInterval(interval!);
    }, [timerActive]);

    const handleCardClick = (index: number) => {
        if (selected.length === 2 || cards[index].isMatched || selected.includes(index)) return;

        const newSelected = [...selected, index];
        setSelected(newSelected);

        if (newSelected.length === 2) {
            const first = cards[newSelected[0]];
            const second = cards[newSelected[1]];

            if (first.contentId === second.contentId && first.type !== second.type) {
                setTimeout(() => {
                    setCards((prev) =>
                        prev.map((c, i) =>
                            i === newSelected[0] || i === newSelected[1] ? { ...c, isMatched: true } : c
                        )
                    );
                    setSelected([]);
                    const newMatches = matches + 1;
                    setMatches(newMatches);
                    if (newMatches === questions.length) {
                        setTimerActive(false);
                        onFinish({ time, score: questions.length });
                    }
                }, 500);
            } else {
                setTimeout(() => setSelected([]), 1000);
            }
        }
    };

    const formatTime = (s: number) => {
        const mins = Math.floor(s / 60);
        const secs = s % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center bg-white px-8 py-4 rounded-3xl border border-slate-100 shadow-sm">
                <div className="flex items-center gap-4">
                    <span className="text-2xl font-bold">Matchés:</span>
                    <span className="text-3xl font-black text-indigo-600">{matches} / {questions.length}</span>
                </div>
                <div className="flex items-center gap-4">
                    <span className="text-2xl font-bold">Timer:</span>
                    <span className="text-3xl font-black text-slate-900">{formatTime(time)}</span>
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {cards.map((card, i) => (
                    <button
                        key={card.id}
                        onClick={() => handleCardClick(i)}
                        disabled={card.isMatched}
                        className={`relative aspect-[3/2] rounded-[32px] p-6 text-sm font-bold transition-all duration-300 text-center flex flex-col items-center justify-center border-4 overflow-hidden shadow-sm hover:shadow-md active:scale-95 ${card.isMatched
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-300 scale-90 opacity-50 cursor-default'
                            : selected.includes(i)
                                ? 'bg-indigo-600 border-indigo-200 text-white scale-105 shadow-xl shadow-indigo-100 z-10'
                                : 'bg-white border-transparent text-slate-700 hover:border-indigo-100'
                            }`}
                    >
                        <span className={`absolute top-4 left-4 text-[10px] font-black uppercase tracking-widest ${selected.includes(i) ? 'text-white/40' : 'text-slate-300'}`}>
                            {card.type === 'question' ? 'Question' : 'Réponse'}
                        </span>
                        <div className={`line-clamp-4 leading-snug ${card.text.length > 50 ? 'text-xs' : 'text-sm'}`}>
                            {card.text}
                        </div>
                        {card.isMatched && <span className="absolute text-4xl opacity-20">✓</span>}
                    </button>
                ))}
            </div>
        </div>
    );
}
