'use client';

import { useState, useEffect } from 'react';
import QuizContainer from '@/plugins/mnemonic/components/quiz/QuizContainer';
import QuizConfigForm, { type QuizConfig } from '@/plugins/mnemonic/components/quiz/QuizConfigForm';
import Link from 'next/link';
import { Question } from '@/plugins/mnemonic/lib/types/academic';
import { use } from 'react';

export default function QuizPage({ searchParams }: { searchParams: Promise<{ moduleId?: string; elementId?: string; facultyId?: string; limit?: string; resumeIndex?: string }> }) {
    const searchParamsUnwrapped = use(searchParams);
    const [params, setParams] = useState<{ moduleId?: string; elementId?: string; facultyId?: string; limit?: string; resumeIndex?: string } | null>(null);
    const [questions, setQuestions] = useState<Question[]>([]);
    const [isStarted, setIsStarted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isInitializing, setIsInitializing] = useState(true);

    useEffect(() => {
        // Auto-start if params exist
        const init = () => {
            const p = searchParamsUnwrapped;
            setParams(p);
            if (p.moduleId || p.elementId || (p as any).go) {
                handleStartQuiz({
                    facultyId: p.facultyId || '',
                    moduleId: p.moduleId || '',
                    elementId: p.elementId || '',
                    limit: parseInt(p.limit || '10'),
                    difficulty: 'ALL'
                });
            } else {
                setIsInitializing(false);
            }
        };
        init();
    }, [searchParamsUnwrapped]);

    const handleStartQuiz = async (config: QuizConfig) => {
        setIsLoading(true);
        setIsInitializing(false);
        try {
            const params = new URLSearchParams();
            if (config.facultyId) params.set('facultyId', config.facultyId);
            if (config.moduleId) params.set('moduleId', config.moduleId);
            if (config.elementId) params.set('elementId', config.elementId);
            if (config.difficulty && config.difficulty !== 'ALL') params.set('difficulty', config.difficulty);
            params.set('limit', config.limit.toString());

            const response = await fetch(`/api/mnemonic/questions?${params}`);
            if (response.ok) {
                const data = await response.json();
                setQuestions(data);
                setIsStarted(true);
            }
        } catch (err) {
            console.error('Failed to fetch questions:', err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] p-8">
            <header className="max-w-4xl mx-auto mb-12 flex justify-between items-center">
                <div>
                    <Link
                        href="/mnemonic"
                        className="text-indigo-600 font-bold mb-2 inline-block hover:underline"
                    >
                        ← Dashboard
                    </Link>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Quiz Personnalisé</h1>
                </div>
            </header>

            <main className="max-w-4xl mx-auto">
                {isInitializing ? (
                    <div className="bg-white p-20 rounded-[48px] border border-slate-100 flex flex-col items-center gap-6">
                        <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-slate-600 font-black text-xl">Initialisation...</p>
                    </div>
                ) : isLoading ? (
                    <div className="bg-white p-20 rounded-[48px] border border-slate-100 flex flex-col items-center gap-6">
                        <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-slate-600 font-black text-xl">Préparation des questions...</p>
                    </div>
                ) : !isStarted ? (
                    <QuizConfigForm onStart={handleStartQuiz} />
                ) : (
                    <QuizContainer
                        initialQuestions={questions}
                        resumeIndex={searchParamsUnwrapped.resumeIndex}
                        context={params || {}}
                    />
                )}
            </main>
        </div>
    );
}
