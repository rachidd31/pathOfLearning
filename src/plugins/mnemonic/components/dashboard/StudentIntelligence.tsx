'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Stats {
    totalQuestions: number;
    mastery: number;
    dueCount: number;
    totalReviews: number;
}

export default function StudentIntelligence() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch('/api/mnemonic/stats/summary');
                if (res.ok) setStats(await res.json());
            } catch (err) {
                console.error('Failed to load stats:', err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (isLoading || !stats) {
        return <div className="animate-pulse bg-white h-32 rounded-[32px] border-2 border-slate-100"></div>;
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 w-full max-w-7xl">
            {/* Retention Mastery */}
            <div className="bg-white p-6 md:p-8 rounded-[32px] md:rounded-[40px] border border-slate-100 shadow-sm flex flex-col items-center text-center space-y-4">
                <div className="relative w-20 h-20 md:w-24 md:h-24 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                        <circle cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="6" fill="transparent" className="text-slate-100 md:hidden" />
                        <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-100 hidden md:block" />

                        {/* Mobile Circle */}
                        <circle
                            cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="6" fill="transparent"
                            className="text-indigo-600 transition-all duration-1000 md:hidden"
                            strokeDasharray={`${2 * Math.PI * 32}`}
                            strokeDashoffset={`${2 * Math.PI * 32 * (1 - stats.mastery / 100)}`}
                        />
                        {/* Desktop Circle */}
                        <circle
                            cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent"
                            className="text-indigo-600 transition-all duration-1000 hidden md:block"
                            strokeDasharray={`${2 * Math.PI * 40}`}
                            strokeDashoffset={`${2 * Math.PI * 40 * (1 - stats.mastery / 100)}`}
                        />
                    </svg>
                    <span className="absolute text-xl md:text-2xl font-black text-slate-900">{stats.mastery}%</span>
                </div>
                <div>
                    <h3 className="text-[10px] md:text-sm font-black text-slate-400 uppercase tracking-widest">Maîtrise Globale</h3>
                    <p className="text-[9px] md:text-xs font-bold text-slate-500 mt-1">Basée sur l'algorithme SRS</p>
                </div>
            </div>

            {/* Critical Reviews */}
            <div className="bg-indigo-600 p-6 md:p-8 rounded-[32px] md:rounded-[40px] shadow-xl shadow-indigo-100 flex flex-col justify-between text-white relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:scale-110 transition-transform">
                    <span className="text-5xl md:text-6xl">🧠</span>
                </div>
                <div>
                    <h3 className="text-[10px] md:text-sm font-black opacity-60 uppercase tracking-widest">Questions Dues</h3>
                    <div className="text-4xl md:text-5xl font-black mt-2 leading-none">{stats.dueCount}</div>
                </div>
                <Link
                    href="/mnemonic/learn"
                    className="bg-white text-indigo-600 px-6 py-3 rounded-2xl font-black text-[10px] md:text-sm uppercase text-center hover:bg-indigo-50 transition-colors mt-6 shadow-lg shadow-indigo-900/20 tracking-wider"
                >
                    Réviser Maintenant
                </Link>
            </div>

            {/* Engagement Volume */}
            <div className="bg-white p-6 md:p-8 rounded-[32px] md:rounded-[40px] border border-slate-100 shadow-sm flex flex-col justify-between">
                <div className="space-y-4 md:space-y-6">
                    <div>
                        <h3 className="text-[10px] md:text-sm font-black text-slate-400 uppercase tracking-widest">Contenu</h3>
                        <div className="text-2xl md:text-3xl font-black text-slate-900 mt-1">{stats.totalQuestions}</div>
                        <p className="text-[9px] md:text-xs font-bold text-slate-500 uppercase tracking-tighter opacity-70">Questions du cursus</p>
                    </div>
                    <div>
                        <h3 className="text-[10px] md:text-sm font-black text-slate-400 uppercase tracking-widest">Activité</h3>
                        <div className="text-2xl md:text-3xl font-black text-slate-900 mt-1">{stats.totalReviews}</div>
                        <p className="text-[9px] md:text-xs font-bold text-slate-500 uppercase tracking-tighter opacity-70">Réponses enregistrées</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
