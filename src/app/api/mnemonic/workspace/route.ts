import { NextResponse } from 'next/server';
import { run, folderTree, listGames } from '@/plugins/mnemonic/lib/workspace';

// GET → folders tree + games. POST { action, ...args } → one workspace action (same actions the chat tutor uses).
export async function GET() {
    try { return NextResponse.json({ tree: await folderTree(), games: await listGames() }); }
    catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 }); }
}
export async function POST(req: Request) {
    const { action, ...args } = await req.json().catch(() => ({}));
    try { return NextResponse.json({ ok: true, result: await run(String(action || ''), args) }); }
    catch (e) { return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 400 }); }
}
