'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { use } from 'react';
import UltimateSearch from '@/plugins/mnemonic/components/search/UltimateSearch';
import QuestionDetailModal from '@/plugins/mnemonic/components/browse/QuestionDetailModal';

interface Theme {
    id: string;
    name: string;
}

interface Question {
    id: string;
    text: string;
    difficulty: string;
    options: any;
}

export default function BrowsePage({ searchParams }: { searchParams: Promise<{ facultyId?: string }> }) {
    const searchParamsUnwrapped = use(searchParams);
    const [themes, setThemes] = useState<Theme[]>([]);
    const [selectedTheme, setSelectedTheme] = useState<string>('all');
    const [selectedTab, setSelectedTab] = useState<'all' | 'again' | 'learned' | 'coming'>('all');
    const [questions, setQuestions] = useState<Question[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchFilters, setSearchFilters] = useState<any>({});
    const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);

    // Fetch themes on mount
    useEffect(() => {
        fetch('/api/mnemonic/hierarchy?type=themes')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) {
                    setThemes(data);
                } else {
                    setThemes([]);
                }
            })
            .catch(() => setThemes([]));
    }, []);

    // Fetch questions based on selected theme and tab
    useEffect(() => {
        const fetchQuestions = async () => {
            setIsLoading(true);
            try {
                const params = new URLSearchParams();
                if (selectedTheme !== 'all') {
                    params.set('themeId', selectedTheme);
                }
                if (searchFilters.difficulty && searchFilters.difficulty !== 'ALL') {
                    params.set('difficulty', searchFilters.difficulty);
                }
                params.set('limit', '50');

                const response = await fetch(`/api/mnemonic/questions?${params}`);
                const data = await response.json();

                // Client-side text search
                let filtered = data;
                if (searchTerm) {
                    filtered = data.filter((q: Question) =>
                        q.text.toLowerCase().includes(searchTerm.toLowerCase())
                    );
                }

                setQuestions(filtered);
            } catch (err) {
                console.error('Failed to fetch questions:', err);
                setQuestions([]);
            } finally {
                setIsLoading(false);
            }
        };

        fetchQuestions();
    }, [selectedTheme, selectedTab, searchTerm, searchFilters]);

    const tabs = [
        { id: 'all', label: 'All', icon: '📚' },
        { id: 'again', label: 'À revoir', icon: '🔄' },
        { id: 'learned', label: 'Appris', icon: '⭐' },
        { id: 'coming', label: 'I am coming', icon: '🚀' }
    ] as const;

    return (
        <div className="h-screen bg-[#F8FAFC] flex flex-col">
            {/* Header */}
            <header className="bg-white border-b-4 border-black px-6 md:px-8 py-3 flex-shrink-0 z-30">
                <div className="flex justify-between items-center">
                    <div>
                        <Link
                            href="/mnemonic"
                            className="text-indigo-600 font-bold mb-1 inline-block hover:underline text-sm"
                        >
                            ← Dashboard
                        </Link>
                        <h1 className="text-2xl md:text-4xl font-black text-slate-900 tracking-tighter uppercase">Take a Look Mode 👀</h1>
                    </div>
                </div>
            </header>

            <div className="flex-1 flex overflow-hidden">
                {/* Sidebar */}
                <aside className={`${isSidebarOpen ? 'w-64 md:w-80' : 'w-0'} bg-white border-r-4 border-black overflow-hidden transition-all duration-300 flex-shrink-0 relative`}>
                    <div className="p-4 md:p-6 overflow-y-auto h-full">
                        {/* All Categories */}
                        <button
                            onClick={() => setSelectedTheme('all')}
                            className={`w-full text-left p-4 rounded-2xl font-black transition-all mb-4 ${selectedTheme === 'all'
                                ? 'bg-indigo-600 text-white shadow-lg'
                                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                                }`}
                        >
                            📑 All Categories
                        </button>

                        {/* Category List */}
                        <div className="space-y-2">
                            <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3 ml-1">Categories</p>
                            {themes.map(theme => (
                                <button
                                    key={theme.id}
                                    onClick={() => setSelectedTheme(theme.id)}
                                    className={`w-full text-left px-4 py-3 rounded-xl font-bold transition-all text-sm ${selectedTheme === theme.id
                                        ? 'bg-indigo-100 text-indigo-700 border-2 border-indigo-300'
                                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                                        }`}
                                >
                                    {theme.name}
                                </button>
                            ))}
                        </div>
                    </div>
                </aside>

                {/* Main Content */}
                <main className="flex-1 flex flex-col overflow-hidden">
                    {/* Tabs */}
                    <div className="bg-white border-b-4 border-black p-3 md:p-4 flex-shrink-0 flex items-center gap-4">
                        {/* Toggle Sidebar Button */}
                        <button
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                            className="p-2 md:p-3 bg-slate-100 hover:bg-slate-200 rounded-xl font-black transition-all flex-shrink-0"
                            title={isSidebarOpen ? "Hide Sidebar" : "Show Sidebar"}
                        >
                            {isSidebarOpen ? '◀' : '▶'}
                        </button>

                        <div className="flex gap-2 md:gap-3 overflow-x-auto pb-2 flex-1">
                            {tabs.map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setSelectedTab(tab.id)}
                                    className={`px-4 md:px-6 py-2 md:py-3 rounded-2xl font-black transition-all whitespace-nowrap flex items-center gap-2 text-sm md:text-base ${selectedTab === tab.id
                                        ? 'bg-slate-900 text-white shadow-lg scale-105'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                >
                                    <span>{tab.icon}</span>
                                    <span>{tab.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Questions Grid */}
                    <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-[#F8FAFC]">
                        {/* Search Component */}
                        <div className="mb-6 md:mb-8">
                            <UltimateSearch
                                onSearchChange={(term, filters) => {
                                    setSearchTerm(term);
                                    setSearchFilters(filters);
                                }}
                                placeholder="Search questions by text..."
                            />
                        </div>

                        {isLoading ? (
                            <div className="flex items-center justify-center h-full">
                                <div className="text-center">
                                    <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                                    <p className="text-slate-600 font-black text-xl">Loading questions...</p>
                                </div>
                            </div>
                        ) : questions.length === 0 ? (
                            <div className="flex items-center justify-center h-full">
                                <div className="text-center">
                                    <div className="text-6xl mb-4">🤷‍♂️</div>
                                    <h3 className="text-2xl font-black text-slate-900 mb-2">No Questions Found</h3>
                                    <p className="text-slate-500 font-bold">Try selecting a different category or tab.</p>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
                                {questions.map((question, idx) => (
                                    <div
                                        key={question.id}
                                        onClick={() => setSelectedQuestion(question)}
                                        className="bg-white border-4 border-black rounded-[24px] md:rounded-[32px] p-4 md:p-6 shadow-[6px_6px_0px_#000] md:shadow-[8px_8px_0px_#000] hover:shadow-[12px_12px_0px_#000] hover:-translate-y-1 transition-all cursor-pointer group"
                                    >
                                        <div className="flex justify-between items-start mb-3 md:mb-4">
                                            <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-xs font-black uppercase">
                                                Q{idx + 1}
                                            </span>
                                            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${question.difficulty === 'EASY' ? 'bg-emerald-50 text-emerald-600' :
                                                question.difficulty === 'HARD' ? 'bg-rose-50 text-rose-600' :
                                                    'bg-amber-50 text-amber-600'
                                                }`}>
                                                {question.difficulty}
                                            </span>
                                        </div>
                                        <p className="text-slate-900 font-bold text-base md:text-lg leading-relaxed group-hover:text-indigo-600 transition-colors">
                                            {question.text}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* Question Detail Modal */}
            {selectedQuestion && (
                <QuestionDetailModal 
                    question={selectedQuestion} 
                    onClose={() => setSelectedQuestion(null)} 
                />
            )}
        </div>
    );
}
