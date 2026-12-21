'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import FlashCard from '@/plugins/mnemonic/components/flashcards/FlashCard';
import FlashcardConfigForm, { type FlashcardConfig } from '@/plugins/mnemonic/components/flashcards/FlashcardConfig';
import { Question } from '@/plugins/mnemonic/lib/types/academic';
import { useSessionProgress } from '@/plugins/mnemonic/hooks/useSessionProgress';
import { use } from 'react';


export default function FlashcardsPage({ searchParams }: { searchParams: Promise<{ moduleId?: string; elementId?: string; facultyId?: string; limit?: string }> }) {
    const [params, setParams] = useState<{ moduleId?: string; elementId?: string; facultyId?: string; limit?: string } | null>(null);
    const [questions, setQuestions] = useState<Question[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [isStarted, setIsStarted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isInitializing, setIsInitializing] = useState(true);
    const searchParamsUnwrapped = use(searchParams);

    // Persist progress
    useSessionProgress('flashcards', '/mnemonic/flashcards', params || {}, currentIndex);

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

    useEffect(() => {
        // Auto-start if params exist
        const init = async () => {
            const p = await searchParams;
            setParams(p);
            if (p.moduleId || p.elementId || (p as any).go) {
                handleStart({
                    facultyId: p.facultyId || '',
                    moduleId: p.moduleId || '',
                    elementId: p.elementId || '',
                    limit: parseInt(p.limit || '20'),
                    difficulty: 'ALL'
                });
            } else {
                setIsInitializing(false);
            }
        };
        init();
    }, [searchParams]);

    const handleStart = async (config: FlashcardConfig) => {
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
                // Shuffle the questions initially
                setQuestions(data.sort(() => Math.random() - 0.5));
                setIsStarted(true);
                setCurrentIndex(0);
                setIsFlipped(false);
            }
        } catch (err) {
            console.error('Failed to fetch questions:', err);
        } finally {
            setIsLoading(false);
        }
    };
    // ... rest of the file stays same

    const nextCard = () => {
        if (currentIndex < questions.length - 1) {
            setIsFlipped(false);
            setTimeout(() => setCurrentIndex(currentIndex + 1), 150);
        }
    };

    const prevCard = () => {
        if (currentIndex > 0) {
            setIsFlipped(false);
            setTimeout(() => setCurrentIndex(currentIndex - 1), 150);
        }
    };

    const shuffleCards = () => {
        setQuestions([...questions].sort(() => Math.random() - 0.5));
        setCurrentIndex(0);
        setIsFlipped(false);
    };

    const [touchStart, setTouchStart] = useState<{ x: number, y: number } | null>(null);

    const handleTouchStart = (e: React.TouchEvent) => {
        setTouchStart({
            x: e.touches[0].clientX,
            y: e.touches[0].clientY
        });
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (touchStart === null) return;
        const touchEnd = {
            x: e.changedTouches[0].clientX,
            y: e.changedTouches[0].clientY
        };

        const diffX = touchStart.x - touchEnd.x;
        const diffY = touchStart.y - touchEnd.y;

        // Check if swipe is more vertical than horizontal and meets threshold
        if (Math.abs(diffY) > Math.abs(diffX) && Math.abs(diffY) > 80) {
            if (diffY > 0) {
                // Swipe Up -> Learned
                handleLearned();
            } else {
                // Swipe Down -> Again
                handleAgain();
            }
        }
        setTouchStart(null);
    };

    const [notification, setNotification] = useState<{ message: string, type: 'success' | 'info' } | null>(null);

    const showNotification = (message: string, type: 'success' | 'info') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 2000);
    };

    const handleLearned = () => {
        showNotification('Carte marquée comme apprise ! ⭐', 'success');
        nextCard();
    };

    const handleAgain = () => {
        showNotification('Révision programmée ! 🔄', 'info');
        nextCard();
    };

    if (isLoading) {
        return (
            <div className="h-screen bg-[#F8FAFC] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 font-black text-xl">Préparation de vos cartes...</p>
                </div>
            </div>
        );
    }

    if (!isStarted && !isInitializing) {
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
                        <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Mode Flashcards</h1>
                    </div>
                </header>
                <main className="max-w-4xl mx-auto">
                    <FlashcardConfigForm onStart={handleStart} />
                </main>
            </div>
        );
    }

    return (
        <div
            className="h-screen bg-[#F8FAFC] flex flex-col overflow-hidden relative select-none"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
        >
            {/* Notification Overlay */}
            {notification && (
                <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-8 fade-in duration-300">
                    <div className={`px-8 py-4 rounded-3xl border-4 border-black font-black text-white shadow-[8px_8px_0px_#000] uppercase tracking-tighter flex items-center gap-3 ${notification.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}>
                        {notification.message}
                    </div>
                </div>
            )}

            <header className="px-8 py-6 flex justify-between items-center z-20">
                <div className="flex-1">
                    <Link
                        href="/mnemonic"
                        className="text-slate-400 font-black text-xs md:text-sm hover:text-indigo-600 transition-colors uppercase tracking-widest inline-block"
                    >
                        ← Dashboard
                    </Link>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mt-2 max-w-[200px]">
                        <div
                            className="h-full bg-indigo-600 transition-all duration-500"
                            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                        />
                    </div>
                </div>

                <h1 className="text-sm md:text-xl font-black text-slate-900 tracking-tight uppercase px-4 text-center">
                    Flashcards
                </h1>

                {isStarted && questions.length > 0 && (
                    <div className="text-right flex-1">
                        <p className="text-sm font-black text-slate-900">{currentIndex + 1} / {questions.length}</p>
                    </div>
                )}
            </header>

            <main className="flex-1 flex items-center justify-center px-12 md:px-24 relative">
                {isInitializing ? (
                    <div className="flex flex-col items-center gap-6">
                        <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-slate-600 font-black text-xl">Initialisation...</p>
                    </div>
                ) : questions.length === 0 ? (
                    <div className="bg-white p-20 rounded-[48px] border border-slate-100 text-center shadow-2xl">
                        <h3 className="text-2xl font-black text-slate-900 mb-4">C'est vide !</h3>
                        <button onClick={() => setIsStarted(false)} className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black hover:scale-105 transition-transform">
                            Modifier la sélection
                        </button>
                    </div>
                ) : (
                    <>
                        {/* LEFT SIDE: PREVIOUS & AGAIN */}
                        <div className="absolute left-0 top-0 bottom-0 w-16 md:w-48 z-10 flex flex-col items-center justify-center gap-12 group">
                            <button
                                onClick={prevCard}
                                disabled={currentIndex === 0}
                                className="w-full flex-1 flex items-center justify-center hover:bg-black/[0.02] disabled:opacity-0 transition-all cursor-pointer"
                            >
                                <span className="text-3xl md:text-6xl text-slate-200 group-hover:text-indigo-600 group-hover:scale-125 transition-all font-black">
                                    ‹
                                </span>
                            </button>

                            <button
                                onClick={handleAgain}
                                className="mb-20 px-4 md:px-8 py-4 md:py-6 bg-rose-50 border-4 border-rose-100 text-rose-600 rounded-[24px] md:rounded-[32px] font-black hover:bg-rose-100 hover:scale-110 transition-all shadow-lg shadow-rose-100 flex flex-col items-center gap-1 group/btn -translate-x-4 md:-translate-x-8"
                            >
                                <span className="text-xl md:text-2xl group-hover/btn:rotate-12 transition-transform">🔄</span>
                                <span className="text-[8px] md:text-[10px] uppercase tracking-widest">À REVOIR</span>
                            </button>
                        </div>

                        <div className="w-full max-w-4xl h-full flex flex-col items-center justify-center">
                            <FlashCard
                                hint={(questions[currentIndex] as any).hint}
                                media={(questions[currentIndex] as any).media}
                                id={questions[currentIndex].id}
                                front={questions[currentIndex].text}
                                back={
                                    Array.isArray(questions[currentIndex].options)
                                        ? questions[currentIndex].options
                                            .filter((o: any) => o.correct)
                                            .map((o: any) => o.text)
                                            .join(', ')
                                        : 'Réponse non disponible'
                                }
                                isFlipped={isFlipped}
                                onFlip={() => setIsFlipped(!isFlipped)}
                            />
                        </div>

                        {/* RIGHT SIDE: NEXT & LEARNED */}
                        <div className="absolute right-0 top-0 bottom-0 w-16 md:w-48 z-10 flex flex-col items-center justify-center gap-12 group">
                            <button
                                onClick={nextCard}
                                disabled={currentIndex === questions.length - 1}
                                className="w-full flex-1 flex items-center justify-center hover:bg-black/[0.02] disabled:opacity-0 transition-all cursor-pointer"
                            >
                                <span className="text-3xl md:text-6xl text-slate-200 group-hover:text-indigo-600 group-hover:scale-125 transition-all font-black">
                                    ›
                                </span>
                            </button>

                            <button
                                onClick={handleLearned}
                                className="mb-20 px-4 md:px-8 py-4 md:py-6 bg-emerald-50 border-4 border-emerald-100 text-emerald-600 rounded-[24px] md:rounded-[32px] font-black hover:bg-emerald-100 hover:scale-110 transition-all shadow-lg shadow-emerald-100 flex flex-col items-center gap-1 group/btn translate-x-4 md:translate-x-8"
                            >
                                <span className="text-xl md:text-2xl group-hover/btn:bounce transition-transform">⭐</span>
                                <span className="text-[8px] md:text-[10px] uppercase tracking-widest">APPRIS</span>
                            </button>
                        </div>
                    </>
                )}
            </main>

            <footer className="p-8 text-center flex justify-center gap-12 z-20">
                <button
                    onClick={shuffleCards}
                    className="flex items-center gap-2 text-slate-400 font-black hover:text-indigo-600 transition-all text-xs uppercase tracking-widest"
                >
                    <span>🔀</span> Mélanger
                </button>
            </footer>

            <style jsx>{`
                @keyframes bounce {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-5px); }
                }
                .hover\:bounce:hover {
                    animation: bounce 0.5s ease infinite;
                }
            `}</style>
        </div>
    );
}
