'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

export default function GlobalSearch() {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<{ questions: any[], mnemonics: any[] }>({ questions: [], mnemonics: [] });
    const [isLoading, setIsLoading] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const router = useRouter();
    const searchRef = useRef<HTMLDivElement>(null);

    // Keyboard Shortcut (Ctrl+K)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey && e.key === 'k') {
                e.preventDefault();
                setIsOpen(prev => !prev);
            }
            if (e.key === 'Escape') setIsOpen(false);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Fetch Results
    useEffect(() => {
        if (query.length < 2) {
            setResults({ questions: [], mnemonics: [] });
            return;
        }
        const delayDebounceFn = setTimeout(async () => {
            setIsLoading(true);
            try {
                const res = await fetch(`/api/mnemonic/search?q=${encodeURIComponent(query)}`);
                if (res.ok) setResults(await res.json());
            } catch (err) {
                console.error('Search failed:', err);
            } finally {
                setIsLoading(false);
            }
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [query]);

    if (!isOpen) return null;

    const flattenedResults = [
        ...results.questions.map(q => ({ ...q, type: 'Question' })),
        ...results.mnemonics.map(m => ({ ...m, type: 'Mnemonic' }))
    ];

    return (
        <div className="fixed inset-0 z-[200] flex items-start justify-center pt-[10vh] bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div
                ref={searchRef}
                className="w-full max-w-2xl bg-white rounded-[32px] shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200"
            >
                {/* Search Input */}
                <div className="flex items-center p-6 border-b border-slate-100">
                    <span className="text-2xl mr-4 opacity-50">🔍</span>
                    <input
                        autoFocus
                        type="text"
                        placeholder="Rechercher une question ou un mnemonic... (ex: Infarctus)"
                        className="flex-1 text-xl font-bold outline-none placeholder:text-slate-300"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                    <div className="flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-lg text-xs font-black text-slate-400">
                        ESC
                    </div>
                </div>

                {/* Results Area */}
                <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2">
                    {isLoading ? (
                        <div className="p-8 text-center text-slate-400 font-bold animate-pulse">
                            Recherche en cours...
                        </div>
                    ) : flattenedResults.length > 0 ? (
                        flattenedResults.map((item, idx) => (
                            <button
                                key={`${item.type}-${item.id}`}
                                onClick={() => {
                                    setIsOpen(false);
                                    router.push(item.type === 'Question' ? `/mnemonic/learn?elementId=${item.elementId}` : `/mnemonic/learn?questionId=${item.questionId}`);
                                }}
                                className="w-full text-left p-4 rounded-2xl hover:bg-indigo-50 transition-all flex items-center justify-between group"
                            >
                                <div className="space-y-1">
                                    <div className="text-xs font-black text-indigo-500 uppercase tracking-widest">{item.type}</div>
                                    <div className="text-slate-900 font-bold line-clamp-1">{item.text || item.mnemonic}</div>
                                </div>
                                <span className="opacity-0 group-hover:opacity-100 text-indigo-600 font-black">ENTRER ↵</span>
                            </button>
                        ))
                    ) : query.length >= 2 ? (
                        <div className="p-12 text-center text-slate-400 font-bold">
                            Aucun résultat trouvé pour "{query}"
                        </div>
                    ) : (
                        <div className="p-12 text-center text-slate-300 font-bold uppercase tracking-widest text-sm">
                            Commencez à taper pour rechercher...
                        </div>
                    )}
                </div>

                {/* Footer Tips */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest flex justify-between">
                    <span>Ctrl + K pour ouvrir</span>
                    <span>Antigravity Search Engine v1.0</span>
                </div>
            </div>

            {/* Backdrop Close Layer */}
            <div className="fixed inset-0 -z-10" onClick={() => setIsOpen(false)}></div>
        </div>
    );
}
