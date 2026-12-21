import { NextResponse } from 'next/server';
import { listDecks, findOrCreateDeck } from '@/plugins/mnemonic/lib/decks';

// GET → all decks with card counts; POST {name} → create (or find) a deck
export async function GET() {
    try { return NextResponse.json(await listDecks()); }
    catch (e) { return NextResponse.json({ error: String(e) }, { status: 500 }); }
}
export async function POST(req: Request) {
    const { name } = await req.json().catch(() => ({}));
    if (!name || !String(name).trim()) return NextResponse.json({ error: 'name required' }, { status: 400 });
    return NextResponse.json({ id: await findOrCreateDeck(String(name)) });
}
