'use client';

import { useState, useEffect, useCallback } from 'react';

interface UltimateSearchProps {
    onSearchChange: (searchTerm: string, filters: SearchFilters) => void;
    placeholder?: string;
}

export interface SearchFilters {
    difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | 'ALL';
    themeId?: string;
}

export default function UltimateSearch({ onSearchChange, placeholder = "Search questions..." }: UltimateSearchProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState<SearchFilters>({ difficulty: 'ALL' });
    const [isExpanded, setIsExpanded] = useState(false);

    // Debounced search
    useEffect(() => {
        const timer = setTimeout(() => {
            onSearchChange(searchTerm, filters);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchTerm, filters, onSearchChange]);

    const handleDifficultyChange = (difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'ALL') => {
        setFilters(prev => ({ ...prev, difficulty }));
    };

    return (
        <div className="bg-white border-4 border-black rounded-[32px] shadow-[8px_8px_0px_#000] overflow-hidden">
            {/* Search Input */}
            <div className="p-4 md:p-6">
                <div className="flex gap-3 items-center">
                    <div className="flex-1 relative">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={placeholder}
                            className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 md:px-6 py-3 md:py-4 text-base md:text-lg font-bold focus:border-black focus:outline-none transition-all hover:bg-white pr-12"
                        />
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 font-black text-xl"
                            >
                                ×
                            </button>
                        )}
                    </div>
                    <button
                        onClick={() => setIsExpanded(!isExpanded)}
                        className={`px-4 md:px-6 py-3 md:py-4 rounded-xl font-black transition-all flex items-center gap-2 whitespace-nowrap ${isExpanded ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                    >
                        <span>🎯</span>
                        <span className="hidden md:inline">Filters</span>
                    </button>
                </div>
            </div>

            {/* Expanded Filters */}
            {isExpanded && (
                <div className="border-t-4 border-black bg-slate-50 p-4 md:p-6 animate-in slide-in-from-top-4 duration-300">
                    <div className="flex flex-wrap gap-3 items-center">
                        <span className="text-xs font-black uppercase tracking-widest text-slate-400">Difficulty:</span>
                        {(['ALL', 'EASY', 'MEDIUM', 'HARD'] as const).map(diff => (
                            <button
                                key={diff}
                                onClick={() => handleDifficultyChange(diff)}
                                className={`px-4 py-2 rounded-xl font-bold text-sm transition-all ${filters.difficulty === diff
                                        ? diff === 'EASY' ? 'bg-emerald-600 text-white'
                                            : diff === 'HARD' ? 'bg-rose-600 text-white'
                                                : diff === 'MEDIUM' ? 'bg-amber-600 text-white'
                                                    : 'bg-slate-900 text-white'
                                        : 'bg-white border-2 border-slate-200 text-slate-600 hover:border-slate-400'
                                    }`}
                            >
                                {diff}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Search Stats */}
            {searchTerm && (
                <div className="border-t-4 border-black bg-indigo-50 px-4 md:px-6 py-3">
                    <p className="text-sm font-bold text-indigo-700">
                        🔍 Searching for: <span className="font-black">"{searchTerm}"</span>
                    </p>
                </div>
            )}
        </div>
    );
}
