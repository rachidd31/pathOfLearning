// Memory workspace: a "deck" is an Element. The old school levels (faculty → year → semester → module)
// stay in the database only as a hidden folder that new decks live in; nothing in the UI shows them.
import prisma from './prisma';

const ROOT = 'Memory workspace';

export async function workspaceModuleId(): Promise<string> {
    const p = prisma as any;
    let mod = await p.module.findFirst({ where: { name: 'Decks', semester: { name: ROOT } }, select: { id: true } });
    if (mod) return mod.id;
    let fac = await p.faculty.findUnique({ where: { name: ROOT } });
    if (!fac) fac = await p.faculty.create({ data: { name: ROOT, filiere: ROOT, cycle: '-' } });
    let year = await p.year.findFirst({ where: { facultyId: fac.id } });
    if (!year) year = await p.year.create({ data: { name: ROOT, facultyId: fac.id } });
    let sem = await p.semester.findFirst({ where: { yearId: year.id, name: ROOT } });
    if (!sem) sem = await p.semester.create({ data: { name: ROOT, yearId: year.id } });
    mod = await p.module.create({ data: { name: 'Decks', semesterId: sem.id } });
    return mod.id;
}

export async function findOrCreateDeck(name: string): Promise<string> {
    const clean = String(name || 'Inbox').trim().slice(0, 80) || 'Inbox';
    const p = prisma as any;
    const hit = await p.element.findFirst({ where: { name: clean } });
    if (hit) return hit.id;
    const moduleId = await workspaceModuleId();
    const el = await p.element.create({ data: { name: clean, moduleId } });
    return el.id;
}

export async function listDecks() {
    const p = prisma as any;
    const now = new Date();
    const els = await p.element.findMany({ select: { id: true, name: true, parentId: true, _count: { select: { questions: true } } }, orderBy: { name: 'asc' } });
    const stats = await p.learningStat.findMany({ select: { mastery: true, nextReview: true, question: { select: { elementId: true } } } });
    const by: Record<string, { due: number; learned: number }> = {};
    for (const s of stats) {
        const k = s.question?.elementId; if (!k) continue;
        const b = (by[k] = by[k] || { due: 0, learned: 0 });
        if (s.nextReview && new Date(s.nextReview) <= now) b.due++;
        if (s.mastery >= 2) b.learned++;
    }
    const byId = new Map(els.map((e: any) => [e.id, e]));
    const path = (e: any): string => { const parts = [e.name]; let x = e; for (let i = 0; i < 20 && x.parentId && byId.get(x.parentId); i++) { x = byId.get(x.parentId); parts.unshift(x.name); } return parts.join(' / '); };
    // totals include sub-folders
    const kids = (id: string): any[] => els.filter((e: any) => e.parentId === id).flatMap((e: any) => [e, ...kids(e.id)]);
    return els.map((e: any) => {
        const all = [e, ...kids(e.id)];
        const sum = (f: (x: any) => number) => all.reduce((n: number, x: any) => n + f(x), 0);
        return { id: e.id, name: path(e), parentId: e.parentId || null, depth: path(e).split(' / ').length - 1, count: sum((x) => x._count.questions), due: sum((x) => by[x.id]?.due || 0), learned: sum((x) => by[x.id]?.learned || 0) };
    }).sort((a: any, b: any) => a.name.localeCompare(b.name));
}
