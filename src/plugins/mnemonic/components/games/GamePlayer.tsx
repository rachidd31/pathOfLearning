'use client';
// Runs a custom game (HTML made from the chat) in a locked sandbox: scripts only, no same-origin, no network.
// The page gets the cards by postMessage and reports each answer back; answers feed spaced repetition.
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import DeckSelector from '@/plugins/mnemonic/components/shared/DeckSelector';

const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:">`;
const lock = (html: string) => (/<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + CSP) : CSP + html);

export default function GamePlayer({ game, html, elementId }: { game: { slug: string; name: string; icon: string; version: number; active: boolean }; html: string; elementId?: string }) {
    const frame = useRef<HTMLIFrameElement>(null);
    const [scope, setScope] = useState<{ elementId?: string }>({ elementId });
    const [questions, setQuestions] = useState<any[] | null>(null);
    const [score, setScore] = useState({ ok: 0, n: 0, done: false });
    const [run, setRun] = useState(0); const [ready, setReady] = useState(0);
    const doc = useMemo(() => lock(html), [html]);

    useEffect(() => {
        const q = new URLSearchParams({ limit: '30' }); if (scope.elementId) q.set('elementId', scope.elementId);
        fetch('/api/mnemonic/questions?' + q).then((r) => r.json()).then((list) => setQuestions((Array.isArray(list) ? list : []).map((x: any) => ({ id: x.id, text: x.text, options: x.options, hint: x.hint || '', type: x.cardType || 'qcm', media: x.media || [] }))));
    }, [scope.elementId, run]);

    useEffect(() => {
        const onMsg = (e: MessageEvent) => {
            if (e.source !== frame.current?.contentWindow) return; const d = e.data || {};
            if (d.type === 'cs-ready') setReady((x) => x + 1);
            if (d.type === 'cs-answer' && typeof d.id === 'string') {
                setScore((s) => ({ ...s, n: s.n + 1, ok: s.ok + (d.correct ? 1 : 0) }));
                fetch('/api/mnemonic/learning-stats', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ questionId: d.id, button: d.correct ? 'good' : 'again' }) }).catch(() => {});
            }
            if (d.type === 'cs-done') setScore((s) => ({ ...s, done: true }));
        };
        window.addEventListener('message', onMsg); return () => window.removeEventListener('message', onMsg);
    }, [questions]);
    // send the cards once the game is loaded (or says it is ready) and the cards are here
    useEffect(() => { if (ready && questions) frame.current?.contentWindow?.postMessage({ type: 'cs-init', questions }, '*'); }, [ready, questions]);
    const onLoad = () => setReady((x) => x + 1);

    return (
        <main className="min-h-screen flex flex-col p-4 md:p-6 gap-4">
            <header className="flex flex-wrap items-center gap-3">
                <Link href="/mnemonic" className="bg-white border-4 border-black px-4 py-2 rounded-full font-black hover:bg-black hover:text-white transition-all">◀ Memory</Link>
                <h1 className="text-2xl md:text-3xl font-black">{game.icon} {game.name} <span className="text-sm text-slate-500 font-bold">v{game.version}</span></h1>
                <span className="ml-auto bg-black text-white rounded-full px-4 py-1.5 font-black tabular-nums">{score.ok}/{score.n}{score.done ? ' · done' : ''}</span>
                <button type="button" onClick={() => { setScore({ ok: 0, n: 0, done: false }); setRun((x) => x + 1); }} className="border-4 border-black bg-amber-300 rounded-full px-4 py-1.5 font-black">Restart</button>
            </header>
            <div className="bg-white border-4 border-black rounded-[24px] p-4"><DeckSelector value={elementId} onChange={setScope} label="Cards from" /></div>
            {!questions ? <div className="flex-1 grid place-items-center font-black">Loading cards…</div> : questions.length === 0 ? (
                <div className="flex-1 grid place-items-center border-4 border-dashed border-black rounded-[24px] bg-white p-8 text-center font-black">No cards here yet. Add some from the chat.</div>
            ) : (
                <iframe key={run + (scope.elementId || '')} ref={frame} title={game.name} sandbox="allow-scripts" srcDoc={doc} onLoad={onLoad}
                    className="flex-1 min-h-[70vh] w-full border-4 border-black rounded-[24px] bg-white shadow-[8px_8px_0_#000]" />
            )}
        </main>
    );
}
