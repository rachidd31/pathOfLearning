'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { SESSION_KEY } from '@/plugins/mnemonic/hooks/useSessionProgress';

interface SavedSession {
    elementId?: string;
    moduleId?: string;
    path?: string;
    mode?: string;
    currentIndex?: number;
    timestamp: string;
}

const MODE_LABEL: Record<string, string> = { learn: 'Apprentissage', quiz: 'Quiz', flashcards: 'Flashcards', match: 'Match', blast: 'Blast' };

export default function ResumeButton({ deckName }: { deckName?: (id?: string) => string | undefined }) {
    const [session, setSession] = useState<SavedSession | null>(null);

    useEffect(() => {
        try {
            const parsed = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
            if (parsed && parsed.path) setSession(parsed);
        } catch (e) {
            console.error('Failed to parse saved session', e);
        }
    }, []);

    if (!session || !session.path) return null;

    const q = new URLSearchParams({ go: '1' });
    if (session.elementId) q.set('elementId', session.elementId);
    if (session.moduleId) q.set('moduleId', session.moduleId);
    if (session.currentIndex !== undefined && session.currentIndex > 0) q.set('resumeIndex', String(session.currentIndex));
    const resumeUrl = `${session.path}?${q.toString()}`;
    const deck = deckName?.(session.elementId) || 'Toutes les cartes';
    const when = new Date(session.timestamp);

    return (
        <div className="w-full animate-in fade-in slide-in-from-top-4 duration-700">
            <Link
                href={resumeUrl}
                className="group flex items-center justify-between bg-indigo-600 border-4 border-black p-6 md:p-8 rounded-[32px] md:rounded-[40px] shadow-[8px_8px_0px_#000] hover:shadow-[12px_12px_0px_#000] hover:-translate-y-1 transition-all"
            >
                <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-white border-4 border-black rounded-2xl flex items-center justify-center text-3xl shadow-[4px_4px_0px_#000]">
                        🚀
                    </div>
                    <div>
                        <h3 className="text-white text-xl md:text-2xl font-black uppercase tracking-tight leading-none mb-2">
                            Reprendre la session
                        </h3>
                        <p className="text-indigo-200 font-bold text-sm md:text-base">
                            {MODE_LABEL[session.mode || ''] || 'Session'} · {deck}{session.currentIndex ? ` · carte ${session.currentIndex + 1}` : ''} · {isNaN(+when) ? '' : when.toLocaleString()}
                        </p>
                    </div>
                </div>
                <div className="hidden md:flex items-center gap-3 bg-black/20 px-6 py-3 rounded-2xl text-white font-black group-hover:translate-x-2 transition-transform">
                    GO ➜
                </div>
            </Link>
        </div>
    );
}
