// Memory workspace engine: folders (nested), questions (QCM / cards), games (pluggable), and revisions
// (every update or delete keeps the previous state, so anything can be brought back).
// Used by the UI (/api/mnemonic/workspace) and by the tutor in the main chat (tool "memory_workspace").
import prisma from './prisma';
import { workspaceModuleId } from './decks';

const p = prisma as any;
type Opt = { text: string; correct: boolean };
const clean = (s: unknown, n = 200) => String(s ?? '').trim().slice(0, n);
const slugify = (s: string) => clean(s, 60).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game';

/* ---------------- built-in games (always registered; can be turned off, never lost) ---------------- */
export const BUILTIN_GAMES = [
    { slug: 'learn', name: 'Mode Apprentissage', icon: '📚', route: '/mnemonic/learn', description: 'Spaced repetition (SM-2): see, answer, rate.' },
    { slug: 'quiz', name: 'Mode Quiz', icon: '📝', route: '/mnemonic/quiz', description: 'An exam you configure.' },
    { slug: 'flashcards', name: 'Flashcards', icon: '📇', route: '/mnemonic/flashcards', description: 'Fast review with 3D flip cards.' },
    { slug: 'match', name: 'Mode Match', icon: '🎯', route: '/mnemonic/match', description: 'Match questions and answers against the clock.' },
    { slug: 'browse', name: 'Take a Look', icon: '👀', route: '/mnemonic/browse', description: 'Browse cards at your own pace.' },
    { slug: 'blast', name: 'Mode Blast', icon: '💥', route: '/mnemonic/blast', description: 'Survival: 10 seconds per question.' }
];
export async function ensureGames() {
    for (const g of BUILTIN_GAMES) {
        const hit = await p.game.findUnique({ where: { slug: g.slug } });
        if (!hit) await p.game.create({ data: { ...g, kind: 'builtin' } });
    }
}

/* ---------------- revisions ---------------- */
async function keep(entity: 'folder' | 'question' | 'game', entityId: string, action: string, data: unknown, label = '') {
    await p.revision.create({ data: { entity, entityId, action, data: data as object, label: clean(label, 120) } });
}

/* ---------------- folders ---------------- */
async function allFolders() {
    return p.element.findMany({ select: { id: true, name: true, parentId: true, _count: { select: { questions: true } } }, orderBy: { name: 'asc' } });
}
export async function folderTree() {
    const all = await allFolders();
    const by = new Map<string | null, any[]>();
    for (const f of all) { const k = f.parentId || null; by.set(k, [...(by.get(k) || []), f]); }
    const build = (parent: string | null, path: string): any[] => (by.get(parent) || []).map((f) => {
        const fp = path ? `${path}/${f.name}` : f.name; const children = build(f.id, fp);
        return { id: f.id, name: f.name, path: fp, count: f._count.questions, total: f._count.questions + children.reduce((n, c) => n + c.total, 0), children };
    });
    return build(null, '');
}
const flat = (tree: any[]): any[] => tree.flatMap((f) => [f, ...flat(f.children)]);

/** find a folder by id or by path "A/B/C" (case-insensitive); create missing parts when create=true */
export async function resolveFolder(ref: string, create = false): Promise<string | null> {
    if (!ref) return null;
    const byId = await p.element.findUnique({ where: { id: ref }, select: { id: true } }).catch(() => null);
    if (byId) return byId.id;
    const parts = String(ref).split('/').map((x) => clean(x, 80)).filter(Boolean);
    let parent: string | null = null; const moduleId = create ? await workspaceModuleId() : '';
    for (const name of parts) {
        const siblings: any[] = await p.element.findMany({ where: { parentId: parent }, select: { id: true, name: true } });
        let hit = siblings.find((s) => s.name.toLowerCase() === name.toLowerCase());
        if (!hit) { if (!create) return null; hit = await p.element.create({ data: { name, moduleId, parentId: parent }, select: { id: true, name: true } }); }
        parent = hit.id;
    }
    return parent;
}
export async function descendants(id: string): Promise<string[]> {
    const kids: any[] = await p.element.findMany({ where: { parentId: id }, select: { id: true } });
    const out: string[] = [];
    for (const k of kids) out.push(k.id, ...(await descendants(k.id)));
    return out;
}
const qSelect = { id: true, text: true, options: true, correctAnswers: true, difficulty: true, elementId: true, hint: true, cardType: true, media: true, source: true };

export async function deleteFolder(ref: string) {
    const id = await resolveFolder(ref); if (!id) throw new Error(`No folder "${ref}"`);
    const ids = [id, ...(await descendants(id))];
    const folders = await p.element.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, parentId: true } });
    const questions = await p.question.findMany({ where: { elementId: { in: ids } }, select: qSelect });
    const root = folders.find((f: any) => f.id === id);
    await keep('folder', id, 'delete', { folders, questions }, `Deleted folder "${root?.name}" (${questions.length} cards)`);
    const qids = questions.map((q: any) => q.id);
    await p.learningStat.deleteMany({ where: { questionId: { in: qids } } });
    await p.comment.deleteMany({ where: { questionId: { in: qids } } });
    await p.aidMemoire.deleteMany({ where: { questionId: { in: qids } } });
    await p.question.deleteMany({ where: { id: { in: qids } } });
    for (const fid of [...ids].reverse()) await p.element.delete({ where: { id: fid } }).catch(() => {});
    return { deleted: root?.name, folders: folders.length, cards: questions.length };
}
export async function renameFolder(ref: string, name: string, parent?: string) {
    const id = await resolveFolder(ref); if (!id) throw new Error(`No folder "${ref}"`);
    const before = await p.element.findUnique({ where: { id }, select: { id: true, name: true, parentId: true } });
    const parentId = parent === undefined ? before.parentId : parent === '' ? null : await resolveFolder(parent, true);
    await keep('folder', id, 'update', { folders: [before], questions: [] }, `Folder "${before.name}" before rename/move`);
    await p.element.update({ where: { id }, data: { name: clean(name || before.name, 80), parentId } });
    return { id, name: clean(name || before.name, 80) };
}

/* ---------------- questions (QCM and cards) ---------------- */
function normOptions(q: any): Opt[] {
    if (Array.isArray(q.options) && q.options.length) {
        const ans = Array.isArray(q.answers) ? q.answers.map(Number) : q.answer != null ? [Number(q.answer)] : [];
        return q.options.slice(0, 8).map((o: any, i: number) => (typeof o === 'object' && o ? { text: clean(o.text, 400), correct: !!o.correct } : { text: clean(o, 400), correct: ans.includes(i) }));
    }
    if (q.back) return [{ text: clean(q.back, 600), correct: true }];
    throw new Error('A question needs options (QCM) or back (card).');
}
export async function addQuestions(folder: string, items: any[]) {
    const elementId = await resolveFolder(folder || 'Inbox', true);
    const out: string[] = [];
    for (const it of (items || []).slice(0, 100)) {
        const text = clean(it.q ?? it.text ?? it.front, 600); if (!text) continue;
        let options = normOptions(it); if (!options.some((o) => o.correct)) options[0].correct = true;
        if (options.length === 1) { // a card: borrow wrong options from the folder so QCM games still work
            const others = await p.question.findMany({ where: { elementId, NOT: { text } }, select: { options: true }, take: 30 });
            const pool = others.flatMap((x: any) => (x.options || []).filter((o: Opt) => o.correct).map((o: Opt) => o.text)).filter((t: string) => t !== options[0].text);
            options = [...options, ...pool.sort(() => Math.random() - 0.5).slice(0, 3).map((t: string) => ({ text: t, correct: false }))];
        }
        const media = Array.isArray(it.media) ? it.media.filter((m: any) => m && /^data:(image|audio)\//.test(String(m.src || '')) && String(m.src).length < 2.2e6).slice(0, 4).map((m: any) => ({ kind: m.kind === 'audio' ? 'audio' : 'image', src: String(m.src) })) : [];
        const q = await p.question.create({ data: {
            text, options, correctAnswers: options.filter((o) => o.correct).map((o) => o.text).join(' | '), difficulty: ['EASY', 'MEDIUM', 'HARD'].includes(it.difficulty) ? it.difficulty : 'MEDIUM', elementId,
            hint: it.hint ? clean(it.hint, 300) : null, cardType: it.type ? clean(it.type, 20) : null, ...(media.length ? { media } : {}), ...(it.source ? { source: it.source } : {})
        }, select: { id: true } });
        out.push(q.id);
    }
    return { folderId: elementId, added: out.length, ids: out };
}
export async function listQuestions(folder: string, limit = 50) {
    const id = await resolveFolder(folder); if (!id) throw new Error(`No folder "${folder}"`);
    const qs = await p.question.findMany({ where: { elementId: id }, select: qSelect, take: Math.min(200, limit), orderBy: { createdAt: 'asc' } });
    return qs.map((q: any) => ({ id: q.id, q: q.text, options: q.options }));
}
export async function updateQuestion(id: string, patch: any) {
    const before = await p.question.findUnique({ where: { id }, select: qSelect }); if (!before) throw new Error(`No question ${id}`);
    await keep('question', id, 'update', before, `Card "${before.text.slice(0, 60)}" before edit`);
    const data: any = {};
    if (patch.q || patch.text) data.text = clean(patch.q || patch.text, 600);
    if (patch.options || patch.back) { data.options = normOptions(patch); data.correctAnswers = data.options.filter((o: Opt) => o.correct).map((o: Opt) => o.text).join(' | '); }
    if (patch.folder) data.elementId = await resolveFolder(patch.folder, true);
    await p.question.update({ where: { id }, data });
    return { id, updated: Object.keys(data) };
}
export async function deleteQuestion(id: string) {
    const before = await p.question.findUnique({ where: { id }, select: qSelect }); if (!before) throw new Error(`No question ${id}`);
    await keep('question', id, 'delete', before, `Deleted card "${before.text.slice(0, 60)}"`);
    await p.learningStat.deleteMany({ where: { questionId: id } }); await p.comment.deleteMany({ where: { questionId: id } }); await p.aidMemoire.deleteMany({ where: { questionId: id } });
    await p.question.delete({ where: { id } });
    return { deleted: id };
}

/* ---------------- games ---------------- */
const gSelect = { id: true, slug: true, name: true, description: true, icon: true, kind: true, route: true, active: true, version: true, updatedAt: true };
export async function listGames(all = true) { await ensureGames(); return p.game.findMany({ where: all ? {} : { active: true }, select: gSelect, orderBy: [{ kind: 'asc' }, { createdAt: 'asc' }] }); }
export async function getGame(slug: string) { await ensureGames(); return p.game.findFirst({ where: { OR: [{ slug }, { id: slug }] } }); }
export async function createGame(g: any) {
    if (!g?.html || String(g.html).length < 50) throw new Error('A game needs html: a whole self-contained page.');
    let slug = slugify(g.slug || g.name); if (await p.game.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const row = await p.game.create({ data: { slug, name: clean(g.name || slug, 60), description: clean(g.description, 300), icon: clean(g.icon || '🎮', 8), kind: 'custom', html: String(g.html).slice(0, 200000) }, select: gSelect });
    return row;
}
export async function updateGame(ref: string, patch: any) {
    const g = await getGame(ref); if (!g) throw new Error(`No game "${ref}"`);
    if (g.kind === 'builtin' && patch.html) throw new Error('Built-in games cannot be rewritten. Create a new custom game instead (you can base it on this one).');
    await keep('game', g.id, 'update', g, `Game "${g.name}" v${g.version}`);
    const data: any = { version: g.version + 1 };
    for (const k of ['name', 'description', 'icon']) if (patch[k] != null) data[k] = clean(patch[k], k === 'description' ? 300 : 60);
    if (patch.html) data.html = String(patch.html).slice(0, 200000);
    if (patch.active != null) data.active = !!patch.active;
    return p.game.update({ where: { id: g.id }, data, select: gSelect });
}
export async function setGameActive(ref: string, active: boolean) {
    const g = await getGame(ref); if (!g) throw new Error(`No game "${ref}"`);
    return p.game.update({ where: { id: g.id }, data: { active }, select: gSelect });
}
export async function deleteGame(ref: string) {
    const g = await getGame(ref); if (!g) throw new Error(`No game "${ref}"`);
    if (g.kind === 'builtin') return setGameActive(ref, false); // built-ins are only switched off
    await keep('game', g.id, 'delete', g, `Deleted game "${g.name}" v${g.version}`);
    await p.game.delete({ where: { id: g.id } });
    return { deleted: g.name };
}

/* ---------------- history: list + restore ---------------- */
export async function history(filter: { entity?: string; entityId?: string; query?: string } = {}, limit = 30) {
    let entityId = filter.entityId;
    if (!entityId && filter.entity === 'game' && filter.query) { const g = await getGame(slugify(filter.query)) || await getGame(filter.query); if (g) entityId = g.id; }
    const rows = await p.revision.findMany({
        where: { ...(filter.entity ? { entity: filter.entity } : {}), ...(entityId ? { entityId } : {}), ...(filter.query && !entityId ? { label: { contains: filter.query } } : {}) },
        orderBy: { createdAt: 'desc' }, take: Math.min(100, limit), select: { id: true, entity: true, entityId: true, action: true, label: true, createdAt: true }
    });
    return rows;
}
export async function restore(revisionId: string) {
    const r = await p.revision.findUnique({ where: { id: revisionId } }); if (!r) throw new Error(`No revision ${revisionId}`);
    const d: any = r.data;
    if (r.entity === 'game') {
        const cur = await p.game.findUnique({ where: { id: r.entityId } });
        const data = { slug: d.slug, name: d.name, description: d.description, icon: d.icon, kind: d.kind, route: d.route, html: d.html, active: true };
        if (cur) { await keep('game', cur.id, 'update', cur, `Game "${cur.name}" v${cur.version} (before restoring v${d.version})`); await p.game.update({ where: { id: cur.id }, data: { ...data, slug: cur.slug, version: cur.version + 1 } }); }
        else { const clash = await p.game.findUnique({ where: { slug: d.slug } }); await p.game.create({ data: { ...data, id: r.entityId, slug: clash ? `${d.slug}-${Date.now().toString(36).slice(-4)}` : d.slug, version: (d.version || 1) + 1 } }); }
        return { restored: 'game', name: d.name, fromVersion: d.version };
    }
    if (r.entity === 'question') {
        const cur = await p.question.findUnique({ where: { id: r.entityId }, select: qSelect });
        const elementId = (await p.element.findUnique({ where: { id: d.elementId }, select: { id: true } }))?.id || (await resolveFolder('Inbox', true));
        if (cur) { await keep('question', cur.id, 'update', cur, `Card before restore`); await p.question.update({ where: { id: cur.id }, data: { text: d.text, options: d.options, correctAnswers: d.correctAnswers, elementId } }); }
        else await p.question.create({ data: { id: d.id, text: d.text, options: d.options, correctAnswers: d.correctAnswers, difficulty: d.difficulty || 'MEDIUM', elementId, hint: d.hint ?? null, cardType: d.cardType ?? null, ...(d.media ? { media: d.media } : {}), ...(d.source ? { source: d.source } : {}) } });
        return { restored: 'card', text: d.text };
    }
    if (r.entity === 'folder') {
        const moduleId = await workspaceModuleId(); let folders = 0, cards = 0;
        const pending = [...(d.folders || [])];
        for (let guard = 0; pending.length && guard < 500; guard++) { // parents first
            const f = pending.shift();
            const parentOk = !f.parentId || (await p.element.findUnique({ where: { id: f.parentId }, select: { id: true } }));
            if (!parentOk && pending.some((x: any) => x.id === f.parentId)) { pending.push(f); continue; }
            const cur = await p.element.findUnique({ where: { id: f.id } });
            if (cur) await p.element.update({ where: { id: f.id }, data: { name: f.name, parentId: parentOk ? f.parentId : null } });
            else { await p.element.create({ data: { id: f.id, name: f.name, moduleId, parentId: parentOk ? f.parentId : null } }); folders++; }
        }
        for (const q of d.questions || []) if (!(await p.question.findUnique({ where: { id: q.id }, select: { id: true } }))) { await p.question.create({ data: { id: q.id, text: q.text, options: q.options, correctAnswers: q.correctAnswers, difficulty: q.difficulty || 'MEDIUM', elementId: q.elementId, hint: q.hint ?? null, cardType: q.cardType ?? null, ...(q.media ? { media: q.media } : {}), ...(q.source ? { source: q.source } : {}) } }); cards++; }
        return { restored: 'folder', name: d.folders?.[0]?.name, folders, cards };
    }
    throw new Error('Unknown revision type');
}

/* ---------------- one entry point (UI + chat tool) ---------------- */
export async function overview() {
    const tree = await folderTree(); const games = await listGames();
    return { folders: flat(tree).map((f) => ({ path: f.path, id: f.id, cards: f.count })), games: games.map((g: any) => ({ slug: g.slug, name: g.name, kind: g.kind, active: g.active, version: g.version })) };
}
export async function run(action: string, a: any = {}) {
    switch (action) {
        case 'overview': return overview();
        case 'tree': return folderTree();
        case 'create_folder': return { id: await resolveFolder(a.path || a.name, true), path: a.path || a.name };
        case 'rename_folder': case 'move_folder': return renameFolder(a.folder || a.path, a.name, a.parent);
        case 'delete_folder': return deleteFolder(a.folder || a.path);
        case 'add_questions': return addQuestions(a.folder || a.path, a.items || a.questions || []);
        case 'list_questions': return listQuestions(a.folder || a.path, a.limit);
        case 'update_question': return updateQuestion(a.id, a);
        case 'delete_question': return deleteQuestion(a.id);
        case 'list_games': return listGames();
        case 'create_game': return createGame(a);
        case 'update_game': return updateGame(a.game || a.slug, a);
        case 'activate_game': return setGameActive(a.game || a.slug, true);
        case 'deactivate_game': return setGameActive(a.game || a.slug, false);
        case 'delete_game': return deleteGame(a.game || a.slug);
        case 'history': return history({ entity: a.entity, entityId: a.entityId, query: a.query || a.game || a.folder }, a.limit);
        case 'restore': return restore(a.revision || a.id);
        default: throw new Error(`Unknown action "${action}"`);
    }
}

/** a folder and all its sub-folders (for "study this folder") */
export async function folderScope(id: string) { return [id, ...(await descendants(id))]; }
