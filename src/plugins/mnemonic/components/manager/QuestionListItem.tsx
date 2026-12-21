'use client';

import { useState } from 'react';
import GameOptionsMenu from '@/plugins/mnemonic/components/common/GameOptionsMenu';

interface QuestionListItemProps {
    question: any; // Using any to avoid complex type duplication for now, ideally strictly typed
}

export default function QuestionListItem({ question }: QuestionListItemProps) {
    // Local state for style preview if we wanted to implement it, 
    // for now we just satisfy the prop requirement.
    const [style, setStyle] = useState({ backgroundColor: 'white', color: '#0f172a' });

    return (
        <div
            className="p-8 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-lg transition-all group relative"
            style={style}
        >
            <div className="absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity">
                <GameOptionsMenu
                    questionId={question.id}
                    currentStyle={style}
                    onStyleChange={(newStyle) => setStyle(prev => ({ ...prev, ...newStyle }))}
                />
            </div>

            <h3 className="text-lg font-bold mb-6 pr-12 line-clamp-3" style={{ color: style.color }}>
                {question.text}
            </h3>

            <div className="space-y-2">
                {(question.options as any[]).slice(0, 3).map((opt: any, i: number) => (
                    <div key={i} className={`flex items-center gap-3 text-sm p-3 rounded-xl ${opt.correct ? 'bg-emerald-50 text-emerald-800 font-bold' : 'bg-slate-50 text-slate-500'}`}>
                        <span className={opt.correct ? 'text-emerald-500' : 'text-slate-300'}>
                            {opt.correct ? '✓' : '•'}
                        </span>
                        <span className="truncate">{opt.text}</span>
                    </div>
                ))}
                {(question.options as any[]).length > 3 && (
                    <p className="text-xs text-slate-400 font-bold text-center pt-2">
                        + {(question.options as any[]).length - 3} autres options
                    </p>
                )}
            </div>
        </div>
    );
}
