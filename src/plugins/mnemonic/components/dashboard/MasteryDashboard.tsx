'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Stats {
    mastery: { [key: number]: number };
    dueToday: number;
    recentSessions: any[];
    counts: { mnemonics: number; comments: number };
}

interface MasteryDashboardProps {
    facultyId?: string;
    context?: {
        facultyId?: string;
        yearId?: string;
        semesterId?: string;
        moduleId?: string;
        elementId?: string;
    };
}

export default function MasteryDashboard({ facultyId, context }: MasteryDashboardProps) {
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(true);

    const contextKey = JSON.stringify(context || {});

    useEffect(() => {
        fetchStats();
    }, [facultyId, contextKey]);

    const fetchStats = async () => {
        try {
            const params = new URLSearchParams();
            if (facultyId) params.append('facultyId', facultyId);

            if (context) {
                if (context.facultyId) params.append('facultyId', context.facultyId);
                if (context.yearId) params.append('yearId', context.yearId);
                if (context.semesterId) params.append('semesterId', context.semesterId);
                if (context.moduleId) params.append('moduleId', context.moduleId);
                if (context.elementId) params.append('elementId', context.elementId);
            }

            const url = `/api/mnemonic/stats/advanced?${params.toString()}`;

            const response = await fetch(url);
            if (response.ok) {
                const data = await response.json();
                setStats(data);
            }
        } catch (err) {
            console.error('Failed to fetch stats:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-pulse">
                <div className="h-64 bg-white/50 rounded-[48px] border-2 border-dashed border-slate-200"></div>
                <div className="h-64 bg-white/50 rounded-[48px] border-2 border-dashed border-slate-200"></div>
            </div>
        );
    }

    if (!stats) return null;

    const totalMastered = Object.values(stats.mastery).reduce((a, b) => a + b, 0);
    const masteryLevels = [
        { level: 0, label: 'À revoir', color: 'bg-rose-500', masterLabel: 'Niveau 0' },
        { level: 1, label: 'Appris', color: 'bg-amber-500', masterLabel: 'Niveau 1' },
        { level: 2, label: 'Maîtrisé', color: 'bg-emerald-500', masterLabel: 'Niveau 2' },
        { level: 3, label: 'Expert', color: 'bg-indigo-600', masterLabel: 'Niveau 3' },
    ];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 animate-in fade-in duration-500">
            {/* Mastery Bar Chart */}
            <div className="lg:col-span-2 bg-white p-6 md:p-10 rounded-[40px] md:rounded-[48px] shadow-sm border border-slate-100">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10">
                    <h3 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">Distribution Maîtrise</h3>
                    <span className="text-[10px] md:text-xs font-black text-slate-400 font-mono tracking-widest uppercase bg-slate-50 px-3 py-1 rounded-lg">
                        {totalMastered} Questions
                    </span>
                </div>

                <div className="space-y-5 md:space-y-6">
                    {masteryLevels.map((m) => {
                        const count = stats.mastery[m.level] || 0;
                        const percent = totalMastered > 0 ? (count / totalMastered) * 100 : 0;

                        return (
                            <div key={m.level} className="space-y-2">
                                <div className="flex justify-between text-[10px] md:text-xs font-black uppercase tracking-widest">
                                    <span className="text-slate-500">{m.label}</span>
                                    <span className="text-slate-900">{count}</span>
                                </div>
                                <div className="h-2.5 md:h-3 bg-slate-50 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full ${m.color} transition-all duration-1000 ease-out shadow-sm`}
                                        style={{ width: `${percent}%` }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Due Today & Quick Insights */}
            <div className="space-y-6 md:space-y-8">
                <div className="bg-indigo-600 p-8 md:p-10 rounded-[40px] md:rounded-[48px] text-white shadow-xl shadow-indigo-100 flex flex-col justify-between min-h-[220px] md:min-h-[260px] relative overflow-hidden group">
                    <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
                    <div>
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-60">À réviser</span>
                        <p className="text-5xl md:text-7xl font-black mt-2 tracking-tighter leading-none">{stats.dueToday}</p>
                    </div>
                    <Link href="/mnemonic/learn" className="bg-white text-indigo-600 py-4 rounded-2xl font-black text-center hover:bg-slate-50 transition-all mt-6 shadow-lg shadow-indigo-900/20 uppercase text-[10px] md:text-xs tracking-widest">
                        Réviser maintenant
                    </Link>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm text-center">
                        <p className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Mnemonics</p>
                        <p className="text-xl md:text-2xl font-black text-slate-900">{stats.counts.mnemonics}</p>
                    </div>
                    <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm text-center">
                        <p className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Comms</p>
                        <p className="text-xl md:text-2xl font-black text-slate-900">{stats.counts.comments}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
