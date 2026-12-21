// Learner memory. Five layers (see docs/decisions/0005-memory.md):
//  working = last messages + running chat summary · episodes = one summary per chunk of a session (searchable)
//  facts = typed, dated facts about the student (closed, never overwritten) · knowledge = concept levels + FSRS review cards
//  procedural = teaching roads that worked / failed (record.roads)
// Operations: retain (each turn, from update_state) · recall (before each turn) · consolidate (every ~8 turns / leaving a chat)
import { fsrs, createEmptyCard, Rating } from 'ts-fsrs';

const F = fsrs({ enable_fuzz: true, learning_steps: [], relearning_steps: [], request_retention: 0.9 });
const DAY = 864e5;

/* ---------- knowledge: FSRS review cards ---------- */
export const learnCard = (now = new Date()) => F.next(createEmptyCard(now), now, Rating.Good).card;
export const reviewCard = (card, pass, now = new Date()) => F.next(card || createEmptyCard(now), now, pass ? Rating.Good : Rating.Again).card;
export const isDue = (node, now = Date.now()) => !!node.card && new Date(node.card.due).getTime() <= now;
/** give old records (level ≥ 3, no card) a card due where the old ×3 rule would have put it */
export function migrateCards(nodes) {
  let changed = false; const out = { ...nodes };
  for (const [id, n] of Object.entries(nodes)) if (n.level >= 3 && !n.card) {
    const c = learnCard(new Date(n.last || Date.now())); c.due = new Date((n.last || Date.now()) + DAY * Math.pow(3, Math.min(n.passes || 0, 4)));
    out[id] = { ...n, card: c }; changed = true;
  }
  return changed ? out : nodes;
}
export function dueList(nodes, routeIds = [], now = Date.now()) {
  return Object.entries(nodes).filter(([id, n]) => isDue(n, now) && !routeIds.includes(id))
    .sort((a, b) => new Date(a[1].card.due) - new Date(b[1].card.due)).slice(0, 3)
    .map(([id, n]) => ({ id, title: n.title, level: n.level, overdueDays: Math.max(0, Math.round((now - new Date(n.card.due)) / DAY)) }));
}

/* ---------- concept ids: merge "limit" / "limits" / "Limits of functions"? (only exact-ish matches) ---------- */
const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim()
  .split(' ').map((w) => (w.length > 3 && /ies$/.test(w) ? w.slice(0, -3) + 'y' : w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w)).join(' ');
export function canonId(id, title, nodes) {
  if (nodes[id]) return id;
  const k1 = norm(id.replace(/-/g, ' ')), k2 = norm(title);
  for (const [nid, n] of Object.entries(nodes)) { const a = norm(nid.replace(/-/g, ' ')), b = norm(n.title); if (a === k1 || b === k2 || a === k2 || b === k1) return nid; }
  return id;
}

/* ---------- facts: typed, dated, superseded instead of overwritten ---------- */
export const FACT_TYPES = ['goal', 'level', 'style', 'priorities', 'knows', 'interest', 'misconception', 'struggle', 'preference', 'background'];
const SINGLE = new Set(['goal', 'level', 'style', 'priorities', 'knows']);
const words = (s) => new Set(norm(s).split(' ').filter((w) => w.length > 2));
const jaccard = (a, b) => { const A = words(a), B = words(b); if (!A.size || !B.size) return 0; let i = 0; A.forEach((w) => B.has(w) && i++); return i / (A.size + B.size - i); };
export const activeFacts = (facts = []) => facts.filter((f) => !f.to);

export function retainFacts(facts = [], incoming = [], source = 'tutor', now = Date.now()) {
  let out = [...facts];
  for (const raw of incoming) {
    const type = FACT_TYPES.includes(raw?.type) ? raw.type : null; const text = String(raw?.text || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!type || text.length < 2) continue;
    const same = out.filter((f) => !f.to && f.type === type);
    const match = same.find((f) => jaccard(f.text, text) >= 0.6 || norm(f.text) === norm(text));
    if (match) { out = out.map((f) => (f === match ? { ...f, seen: (f.seen || 1) + 1, last: now } : f)); continue; }
    if (SINGLE.has(type)) out = out.map((f) => (f.type === type && !f.to ? { ...f, to: now } : f)); // close the old value, keep it as history
    out.push({ id: 'f' + now.toString(36) + Math.random().toString(36).slice(2, 6), type, text, concept: raw.concept ? String(raw.concept).slice(0, 60) : undefined, source, from: now, last: now, seen: 1 });
  }
  return prune(out);
}
export function resolveFacts(facts = [], resolved = [], now = Date.now()) {
  if (!resolved?.length) return facts;
  return facts.map((f) => (!f.to && (f.type === 'misconception' || f.type === 'struggle') && resolved.some((r) => f.id === r || jaccard(f.text, r) >= 0.5) ? { ...f, to: now, resolved: true } : f));
}
const prune = (facts) => { const open = facts.filter((f) => !f.to); const closed = facts.filter((f) => f.to).sort((a, b) => b.to - a.to).slice(0, 200); return [...open.slice(-120), ...closed]; };

/* ---------- episodes + recall ---------- */
export function toB64(vec) {
  if (!vec?.length) return undefined; const n = Math.hypot(...vec) || 1; const b = new Int8Array(vec.length);
  vec.forEach((v, i) => (b[i] = Math.max(-127, Math.min(127, Math.round((v / n) * 127))))); let s = ''; new Uint8Array(b.buffer).forEach((x) => (s += String.fromCharCode(x))); return btoa(s);
}
export function fromB64(s) { if (!s) return null; const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Int8Array(u.buffer); }
const cos = (a, b) => { if (!a || !b || a.length !== b.length) return 0; let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return d / (Math.sqrt(x * y) || 1); };

/** hybrid recall over episodes: keyword overlap + vector similarity (when both have vectors) + a little recency */
export function recallEpisodes(episodes = [], query, { exclude, k = 3, qvec, now = Date.now() } = {}) {
  const q = words(query); if (!q.size && !qvec) return [];
  const qv = qvec ? (qvec instanceof Int8Array ? qvec : fromB64(qvec)) : null;
  return episodes.filter((e) => e.sessionId !== exclude).map((e) => {
    const w = words(e.summary + ' ' + (e.concepts || []).join(' ') + ' ' + (e.stuck || []).join(' ')); let hit = 0; q.forEach((x) => w.has(x) && hit++);
    const lex = hit / Math.max(3, q.size); const vec = qv && e.vec ? Math.max(0, cos(qv, fromB64(e.vec))) : 0;
    const rec = Math.exp(-(now - e.at) / (60 * DAY)) * 0.1;
    return { e, score: (qv && e.vec ? 0.45 * lex + 0.55 * vec : lex) + rec, lex, vec };
  }).filter((x) => x.lex > 0.15 || x.vec > 0.35).sort((a, b) => b.score - a.score).slice(0, k).map((x) => x.e);
}
export const pruneEpisodes = (eps) => [...eps].sort((a, b) => b.at - a.at).slice(0, 300);

/* ---------- consolidation prompt ---------- */
export function consolidatePrompt(messages, facts, concept) {
  const t = messages.map((m) => `${m.role === 'user' ? 'STUDENT' : 'TUTOR'}: ${String(m.text || '').replace(/@@STATE[\s\S]*$/, '').slice(0, 600)}`).join('\n');
  return `You keep the long-term memory of a tutor. Read this part of a tutoring chat (topic: ${concept || 'unknown'}).
Known facts about the student (do not repeat these): ${activeFacts(facts).map((f) => `${f.type}: ${f.text}`).join('; ') || 'none'}.
CHAT:
${t}
Return ONLY JSON: {"summary": string (max 60 words, what happened and where the student is now), "concepts": [concept titles touched], "stuck": [where they struggled], "worked": [teaching approaches that worked], "facts": [{"type": one of ${FACT_TYPES.join('|')}, "text": string (max 20 words), "concept": string?}] (only NEW durable facts about the student, not about the topic), "resolved": [texts of misconceptions the student clearly fixed]}`;
}

/* ---------- what goes into the tutor's context ---------- */
const ago = (t, now = Date.now()) => { const d = Math.round((now - t) / DAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : new Date(t).toISOString().slice(0, 10); };
export function memoryContext({ facts = [], episodes = [], sessionSummary, due = [], routeIds = [], now = Date.now() }) {
  const act = activeFacts(facts);
  const order = ['goal', 'level', 'misconception', 'struggle', 'knows', 'style', 'priorities', 'preference', 'background', 'interest'];
  const pick = act.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || (b.seen || 1) - (a.seen || 1)).slice(0, 14);
  const lines = [];
  lines.push(`Memory — facts about the student (dated): ${pick.map((f) => `${f.type}: ${f.text}${f.concept ? ' [' + f.concept + ']' : ''} (${ago(f.from, now)})`).join('; ') || 'none yet'}.`);
  if (sessionSummary) lines.push(`Earlier in this chat: ${sessionSummary}`);
  if (episodes.length) lines.push(`Related past sessions (background only; do not steer the topic toward them): ${episodes.map((e) => `${ago(e.at, now)}: ${e.summary}${e.stuck?.length ? ' Stuck on: ' + e.stuck.join(', ') + '.' : ''}`).join(' | ')}`);
  lines.push(`Due return trips (FSRS): ${JSON.stringify(due)}.`);
  return lines.join('\n');
}
