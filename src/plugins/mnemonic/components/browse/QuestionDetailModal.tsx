'use client';

import { useState, useEffect } from 'react';
import MnemonicList from '../mnemonics/MnemonicList';
import CommentList from '../comments/CommentList';
import MnemonicGenerator from '../mnemonics/MnemonicGenerator';

interface Question {
    id: string;
    text: string;
    difficulty: string;
    options: any;
}

interface QuestionDetailModalProps {
    question: Question | null;
    onClose: () => void;
}

export default function QuestionDetailModal({ question, onClose }: QuestionDetailModalProps) {
    const [activeTab, setActiveTab] = useState<'options' | 'mnemonics' | 'comments'>('options');
    const [mnemonicRefresh, setMnemonicRefresh] = useState(0);

    if (!question) return null;

    const options = Array.isArray(question.options) ? question.options : [];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" 
                onClick={onClose}
            />
            
            {/* Modal Content */}
            <div className="relative w-full max-w-4xl bg-white rounded-[40px] shadow-2xl border-4 border-black overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-300">
                
                {/* Header */}
                <div className="bg-slate-900 text-white p-6 md:p-8 flex-shrink-0 relative">
                    <button 
                        onClick={onClose}
                        className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all font-black text-xl"
                    >
                        ×
                    </button>
                    
                    <div className="flex gap-3 mb-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                            question.difficulty === 'EASY' ? 'bg-emerald-500/20 text-emerald-400' :
                            question.difficulty === 'HARD' ? 'bg-rose-500/20 text-rose-400' :
                            'bg-amber-500/20 text-amber-400'
                        }`}>
                            {question.difficulty}
                        </span>
                    </div>
                    
                    <h2 className="text-xl md:text-2xl font-black leading-tight pr-12">
                        {question.text}
                    </h2>
                </div>

                {/* Navigation Tabs */}
                <div className="bg-slate-50 border-b-4 border-black px-6 flex-shrink-0 flex gap-4 overflow-x-auto no-scrollbar">
                    {(['options', 'mnemonics', 'comments'] as const).map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-4 font-black text-sm uppercase tracking-tighter transition-all relative ${
                                activeTab === tab ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
                            }`}
                        >
                            {tab}
                            {activeTab === tab && (
                                <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-600 rounded-t-full" />
                            )}
                        </button>
                    ))}
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
                    {activeTab === 'options' && (
                        <div className="space-y-4">
                            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-4">Réponses Possibles</h3>
                            {options.map((opt: any, idx: number) => (
                                <div 
                                    key={idx}
                                    className={`p-5 rounded-2xl border-2 transition-all flex items-center gap-4 ${
                                        opt.correct 
                                        ? 'bg-emerald-50 border-emerald-200 shadow-sm' 
                                        : 'bg-white border-slate-100'
                                    }`}
                                >
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm flex-shrink-0 ${
                                        opt.correct ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'
                                    }`}>
                                        {String.fromCharCode(65 + idx)}
                                    </div>
                                    <p className={`font-bold ${opt.correct ? 'text-emerald-900' : 'text-slate-700'}`}>
                                        {opt.text}
                                    </p>
                                    {opt.correct && (
                                        <span className="ml-auto text-emerald-500 text-xl">✓</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab === 'mnemonics' && (
                        <div className="space-y-8">
                            <div className="bg-indigo-50 border-4 border-indigo-200 rounded-[32px] p-6">
                                <h3 className="text-indigo-900 font-black mb-4">Générer un Aide-Mémoire AI</h3>
                                <MnemonicGenerator 
                                    questionId={question.id} 
                                    onGenerated={() => setMnemonicRefresh(prev => prev + 1)} 
                                />
                            </div>
                            <MnemonicList questionId={question.id} refreshTrigger={mnemonicRefresh} />
                        </div>
                    )}

                    {activeTab === 'comments' && (
                        <CommentList questionId={question.id} />
                    )}
                </div>

                {/* Footer Action */}
                <div className="p-6 bg-slate-50 border-t-4 border-black flex-shrink-0 flex justify-between items-center">
                    <button 
                        onClick={onClose}
                        className="px-8 py-3 bg-white border-2 border-black rounded-xl font-black text-sm hover:bg-slate-100 transition-all shadow-[4px_4px_0px_#000]"
                    >
                        FERMER
                    </button>
                    
                    <button className="flex items-center gap-2 bg-indigo-600 text-white px-8 py-3 rounded-xl font-black text-sm hover:bg-indigo-500 transition-all shadow-[4px_4px_0px_#000]">
                        <span>🚀</span> REVOIR CETTE QUESTION
                    </button>
                </div>
            </div>

            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #e2e8f0;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #cbd5e1;
                }
                .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
        </div>
    );
}
