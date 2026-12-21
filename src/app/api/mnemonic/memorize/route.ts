import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';
import { findOrCreateDeck } from '@/plugins/mnemonic/lib/decks';

// Called from the learning workspace: turn a saved definition / answer / concept into a card to memorise.
// Body: { front, back, distractors?: string[], deck?: string, tags?: string[] }
export async function POST(req: Request) {
    const b = await req.json().catch(() => null);
    const front = String(b?.front || '').trim().slice(0, 600);
    const back = String(b?.back || '').trim().slice(0, 2000);
    if (!front || !back) return NextResponse.json({ error: 'front and back required' }, { status: 400 });
    const p = prisma as any;
    const elementId = await findOrCreateDeck(b?.deck || 'Inbox');
    const dup = await p.question.findFirst({ where: { elementId, text: front }, select: { id: true } });
    if (dup) return NextResponse.json({ id: dup.id, deckId: elementId, duplicate: true });
    let wrong: string[] = (Array.isArray(b?.distractors) ? b.distractors : []).map((x: unknown) => String(x).trim().slice(0, 400)).filter((x: string) => x && x !== back).slice(0, 3);
    if (wrong.length < 3) { // borrow answers of other cards as wrong options
        const others = await p.question.findMany({ where: { NOT: { text: front } }, select: { options: true }, take: 40, orderBy: { createdAt: 'desc' } });
        const pool = others.flatMap((q: any) => (Array.isArray(q.options) ? q.options : []).filter((o: any) => o?.correct).map((o: any) => String(o.text))).filter((t: string) => t && t !== back);
        for (const t of pool.sort(() => Math.random() - 0.5)) { if (wrong.length >= 3) break; if (!wrong.includes(t)) wrong.push(t.slice(0, 400)); }
    }
    const options = [{ text: back, correct: true }, ...wrong.map((t) => ({ text: t, correct: false }))].sort(() => Math.random() - 0.5);
    const tags: string[] = (Array.isArray(b?.tags) ? b.tags : []).map((t: unknown) => String(t).trim().slice(0, 40)).filter(Boolean).slice(0, 5);
    const q = await p.question.create({
        data: {
            text: front, options, correctAnswers: back, difficulty: 'MEDIUM', elementId,
            ...(tags.length ? { tags: { connectOrCreate: tags.map((name) => ({ where: { name }, create: { name } })) } } : {})
        },
        select: { id: true }
    });
    return NextResponse.json({ id: q.id, deckId: elementId });
}
