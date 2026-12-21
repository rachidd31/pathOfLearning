'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';

interface GameOptionsMenuProps {
    questionId: string;
    onStyleChange: (style: { backgroundColor?: string; color?: string }) => void;
    currentStyle?: { backgroundColor?: string; color?: string };
}

export default function GameOptionsMenu({ questionId, onStyleChange, currentStyle }: GameOptionsMenuProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [activeSubmenu, setActiveSubmenu] = useState<'none' | 'bg' | 'text'>('none');
    const menuRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setActiveSubmenu('none');
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const colors = [
        { name: 'Default', bg: 'white', text: '#0f172a' }, // Slate-900
        { name: 'Dark', bg: '#1e293b', text: 'white' }, // Slate-800
        { name: 'Cream', bg: '#fffdd0', text: '#57534e' },
        { name: 'Rose', bg: '#ffe4e6', text: '#881337' },
        { name: 'Indigo', bg: '#e0e7ff', text: '#312e81' },
    ];

    const textColors = [
        { name: 'Black', value: '#000000' },
        { name: 'Slate', value: '#334155' },
        { name: 'White', value: '#ffffff' },
        { name: 'Indigo', value: '#4f46e5' },
        { name: 'Rose', value: '#e11d48' },
    ];

    return (
        <div className="relative z-50" ref={menuRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 rounded-full hover:bg-black/5 transition-colors"
                title="Options"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400">
                    <circle cx="12" cy="12" r="1" />
                    <circle cx="19" cy="12" r="1" />
                    <circle cx="5" cy="12" r="1" />
                </svg>
            </button>

            {isOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 animate-in fade-in zoom-in-95 duration-200">

                    {/* EDIT & CREATE LINKS */}
                    <div className="border-b border-slate-100 pb-2 mb-2">
                        <Link
                            href={`/mnemonic/manager/edit/${questionId}`}
                            className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-600 font-bold text-sm transition-colors"
                        >
                            <span>✏️</span> Edit Question
                        </Link>
                        <Link
                            href="/mnemonic/manager"
                            className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-600 font-bold text-sm transition-colors"
                        >
                            <span>➕</span> Create New
                        </Link>
                    </div>

                    {/* STYLE OPTION: BACKGROUND */}
                    <div className="px-3 py-2">
                        <button
                            onClick={() => setActiveSubmenu(activeSubmenu === 'bg' ? 'none' : 'bg')}
                            className="flex justify-between items-center w-full text-slate-600 font-bold text-sm mb-2 hover:text-indigo-600"
                        >
                            <span>🎨 Card Color</span>
                            <span className="text-xs">▼</span>
                        </button>

                        {activeSubmenu === 'bg' && (
                            <div className="grid grid-cols-5 gap-1 mb-2">
                                {colors.map((c) => (
                                    <button
                                        key={c.name}
                                        onClick={() => onStyleChange({ backgroundColor: c.bg })}
                                        className="w-full aspect-square rounded-full border border-slate-200 shadow-sm hover:scale-110 transition-transform"
                                        style={{ backgroundColor: c.bg }}
                                        title={c.name}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* STYLE OPTION: TEXT COLOR */}
                    <div className="px-3 py-2">
                        <button
                            onClick={() => setActiveSubmenu(activeSubmenu === 'text' ? 'none' : 'text')}
                            className="flex justify-between items-center w-full text-slate-600 font-bold text-sm mb-2 hover:text-indigo-600"
                        >
                            <span>✒️ Font Color</span>
                            <span className="text-xs">▼</span>
                        </button>

                        {activeSubmenu === 'text' && (
                            <div className="grid grid-cols-5 gap-1">
                                {textColors.map((c) => (
                                    <button
                                        key={c.name}
                                        onClick={() => onStyleChange({ color: c.value })}
                                        className="w-full aspect-square rounded-full border border-slate-200 shadow-sm hover:scale-110 transition-transform"
                                        style={{ backgroundColor: c.value }}
                                        title={c.name}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                </div>
            )}
        </div>
    );
}
