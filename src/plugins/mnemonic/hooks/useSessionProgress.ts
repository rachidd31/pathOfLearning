'use client';

import { useEffect } from 'react';

// Remembers where the learner is (mode, deck, card index) so the dashboard can offer "Resume".
interface SessionContext {
    elementId?: string;
    moduleId?: string;
    [k: string]: unknown;
}

export const SESSION_KEY = 'med_mnemonic_session_v1';

export function useSessionProgress(
    mode: string,
    path: string,
    context: SessionContext,
    currentIndex?: number
) {
    useEffect(() => {
        const newSession = {
            elementId: context?.elementId || undefined,
            moduleId: context?.moduleId || undefined,
            mode,
            path,
            currentIndex,
            timestamp: new Date().toISOString(),
        };
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(newSession)); } catch (e) { }
    }, [mode, path, context?.elementId, context?.moduleId, currentIndex]);
}
