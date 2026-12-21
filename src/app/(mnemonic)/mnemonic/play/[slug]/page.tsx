import { getGame } from '@/plugins/mnemonic/lib/workspace';
import GamePlayer from '@/plugins/mnemonic/components/games/GamePlayer';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function PlayPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ elementId?: string }> }) {
    const { slug } = await params; const { elementId } = await searchParams;
    const g = await getGame(slug);
    if (!g || g.kind !== 'custom' || !g.html) return (
        <main className="min-h-screen grid place-items-center p-8 text-center"><div><p className="text-3xl font-black">Game not found</p><Link href="/mnemonic" className="underline font-bold">Back</Link></div></main>
    );
    return <GamePlayer game={{ slug: g.slug, name: g.name, icon: g.icon, version: g.version, active: g.active }} html={g.html} elementId={elementId} />;
}
