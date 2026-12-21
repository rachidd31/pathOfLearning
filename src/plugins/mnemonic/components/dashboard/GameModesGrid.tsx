'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface GameModesGridProps {
    facultyId?: string;
    context?: {
        yearId?: string;
        semesterId?: string;
        moduleId?: string;
        elementId?: string;
    };
}

export default function GameModesGrid({ facultyId, context }: GameModesGridProps) {
    // Build query string based on context
    const buildQuery = () => {
        const params = new URLSearchParams({ go: '1' }); // start right away
        if (facultyId) params.set('facultyId', facultyId);

        // Only set if they have a value and are not just empty strings
        if (context?.yearId) params.set('yearId', context.yearId);
        if (context?.semesterId) params.set('semesterId', context.semesterId);
        if (context?.moduleId) params.set('moduleId', context.moduleId);
        if (context?.elementId) params.set('elementId', context.elementId);

        const q = params.toString();
        return q ? `?${q}` : '';
    };

    const queryStr = buildQuery();

    // games come from the workspace registry: built-in modes + games made from the chat; switched-off games are hidden
    const [modes, setModes] = useState<{ title: string; desc: string; icon: string; tag: string; href: string; color: string }[]>([]);
    useEffect(() => {
        const load = () => fetch('/api/mnemonic/workspace').then((r) => r.json()).then((d) => setModes((d.games || []).filter((g: any) => g.active).map((g: any) => ({
            title: g.name, desc: g.description, icon: g.icon, tag: g.kind === 'builtin' ? 'Built-in' : `Custom · v${g.version}`,
            href: g.kind === 'builtin' ? g.route : `/mnemonic/play/${g.slug}`, color: 'group-hover:text-indigo-600'
        })))).catch(() => {});
        load(); window.addEventListener('focus', load); return () => window.removeEventListener('focus', load);
    }, []);

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {modes.map((mode, i) => (
                <Link
                    key={i}
                    href={mode.href + queryStr}
                    className="bg-white border-4 border-black p-6 md:p-8 rounded-[32px] md:rounded-[40px] shadow-[6px_6px_0px_#000] md:shadow-[12px_12px_0px_#000] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all group block"
                >
                    <div className="flex justify-between items-start mb-4 md:mb-6">
                        <span className="text-4xl md:text-5xl">{mode.icon}</span>
                        <span className="bg-black text-white px-2.5 py-1 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest leading-none">
                            {mode.tag}
                        </span>
                    </div>
                    <h3 className={`text-xl md:text-2xl font-black text-slate-900 ${mode.color} transition-colors uppercase tracking-tight`}>
                        {mode.title}
                    </h3>
                    <p className="font-bold text-slate-500 mt-2 md:mt-3 text-xs md:text-sm leading-relaxed opacity-80">
                        {mode.desc}
                    </p>
                </Link>
            ))}
        </div>
    );
}
