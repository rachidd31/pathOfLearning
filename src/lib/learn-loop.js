// The learning loop: Teach → Probe → Grade → Update (→ Choose, later).
// Every tutor turn that teaches with a technique logs an event; a short check question (probe) follows;
// its result — and the later spaced review of the same concept — is credited to the techniques used.
import { reviewCard } from '@/lib/memory';

const LOG_MAX = 600;
const DAY = 864e5;

/** Should this teaching turn get a check question? Not every turn: at most one open probe, and not the same concept twice in a row. */
export function shouldProbe(session, conceptId) {
  if (!conceptId) return false;
  const ms = session.messages || [];
  const lastProbe = [...ms].reverse().find((m) => m.role === 'probe');
  if (lastProbe && !lastProbe.p?.result) return false; // one open check at a time
  const since = lastProbe ? ms.length - 1 - ms.lastIndexOf(lastProbe) : 99;
  if (lastProbe && lastProbe.p?.concept === conceptId && since < 6) return false;
  return since >= 2; // at least one exchange between checks
}

/** Prompt for one transfer question (multiple choice) about what was just taught. */
export function probePrompt({ concept, explanation, language }) {
  return `Write ONE check question to test whether the student understood "${concept}" from the explanation below.
Rules: test UNDERSTANDING, not memory of the wording: use a NEW example, case or number not present in the explanation. 4 options, exactly one correct, wrong options must be plausible mistakes a beginner makes. Short. ${language ? 'Language: ' + language + '.' : 'Same language as the explanation.'} Math in $...$.
Explanation:
"""${String(explanation).slice(0, 2500)}"""
Return ONLY JSON: {"q": string, "options": [4 strings], "answer": 0-3, "why": string (one sentence: why the right answer is right), "misconception": string (the mistake the most tempting wrong option reveals)}`;
}

export function parseProbe(j) {
  if (!j || typeof j.q !== 'string' || !Array.isArray(j.options) || j.options.length < 2) return null;
  const options = j.options.slice(0, 4).map((o) => String(o).slice(0, 300));
  const answer = Math.max(0, Math.min(options.length - 1, parseInt(j.answer, 10) || 0));
  return { q: String(j.q).slice(0, 600), options, answer, why: String(j.why || '').slice(0, 400), misconception: String(j.misconception || '').slice(0, 200) };
}

/** log a teaching event (returns new record + event id) */
export function logTeach(record, { id, sid, concept, conceptTitle, techniques, kind }) {
  const ev = { id: id || 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: Date.now(), sid, concept, title: conceptTitle, tech: techniques, kind: kind || 'any', now: null, later: null };
  return { record: { ...record, learnLog: [...(record.learnLog || []), ev].slice(-LOG_MAX) }, id: ev.id };
}

const FIELDS = ['feel', 'clear', 'now', 'later'];

/** add (+1) or remove (-1) one result of an event from its techniques' counts (overall + per concept kind) */
function count(record, ev, field, pass, sign) {
  const talentStats = { ...(record.talentStats || {}) }; const techStats = { ...(record.techStats || {}) };
  for (const t of ev.tech || []) {
    const ts = { ...(talentStats[t] || {}) }; const f = { ...(ts[field] || { n: 0, ok: 0 }) };
    f.n = Math.max(0, f.n + sign); if (pass) f.ok = Math.max(0, (f.ok || 0) + sign); ts[field] = f; talentStats[t] = ts;
    const k = `${t}|${ev.kind}|${field}`; const g = { ...(techStats[k] || { n: 0, ok: 0 }) };
    g.n = Math.max(0, g.n + sign); if (pass) g.ok = Math.max(0, (g.ok || 0) + sign); techStats[k] = g;
  }
  return { ...record, talentStats, techStats };
}

/**
 * Set one outcome of a teaching event and re-credit its techniques (replaces any earlier value of that field).
 * field: 'feel' (👍/👎) · 'clear' (no confusion on the next turn) · 'now' (check right after) · 'later' (spaced review)
 * pass: true / false / null (remove)
 */
export function setOutcome(record, eventId, field, pass, extra = {}) {
  if (!FIELDS.includes(field)) return record;
  const log = [...(record.learnLog || [])]; const i = log.findIndex((e) => e.id === eventId); if (i < 0) return record;
  let r = record; const ev = log[i]; const prev = ev[field];
  if (prev && prev.pass != null) r = count(r, ev, field, prev.pass, -1);
  const next = pass == null ? null : { ...extra, pass: !!pass, at: Date.now() };
  log[i] = { ...ev, [field]: next };
  if (next) r = count(r, log[i], field, next.pass, +1);
  return { ...r, learnLog: log };
}

/**
 * Grade the immediate check: credit techniques, start/advance the concept's FSRS card (so it comes back later = delayed check).
 * result: { pass, ms, conf: 'guess'|'unsure'|'sure'|null }
 */
export function applyProbe(record, eventId, result) {
  const ev = (record.learnLog || []).find((e) => e.id === eventId); if (!ev) return record;
  let r = setOutcome(record, eventId, 'now', !!result.pass && result.conf !== 'guess', { ms: result.ms, conf: result.conf || null, correct: !!result.pass });
  const id = ev.concept; const nodes = { ...(r.nodes || {}) };
  const x = { ...(nodes[id] || { title: ev.title || id, level: 0, passes: 0 }) };
  x.card = reviewCard(x.card, !!result.pass); x.last = Date.now();
  if (result.pass) { x.passes = (x.passes || 0) + 1; x.level = Math.max(x.level || 0, 2); } else x.level = Math.max(0, (x.level || 0) - 1);
  nodes[id] = x;
  return { ...r, nodes, reviewLog: [...(r.reviewLog || []), { id, at: Date.now(), pass: !!result.pass, src: 'check' }].slice(-2000) };
}

/** a later review of a concept (spaced): credit the techniques that taught it (events ≥ 12h old, not yet credited) */
export function applyDelayed(record, conceptId, pass) {
  let r = record; const cut = Date.now() - DAY / 2;
  for (const e of [...(record.learnLog || [])]) if (e.concept === conceptId && !e.later && e.at <= cut) r = setOutcome(r, e.id, 'later', pass);
  return r;
}

/** the student's message says they did not understand the last explanation */
const CONFUSED = /(did ?n['’]?t|do ?n['’]?t|did not|do not|still (do ?n['’]?t|not))\s+(get|understand|follow)|not clear|unclear|confus|i['’]?m lost|lost me|makes? no sense|explain (it |that |this )?(again|differently|another way|simpler|more simply)|rephrase|re-?explain|say it (again|differently)|^\s*(huh|what)\s*\?*\s*$|\?{2,}|pas compris|comprends? (pas|rien)|je ne comprends|j['’]ai pas compris|r[ée]-?explique|reformule|plus simplement|ma ?fhem|ma ?fhm|mafhemt|ma fhamt|fhemni|ما فهمت|مافهمت|ما فهمتش|لم أفهم|ما فهمتكش|عاود شرح|اشرح مرة/i;
export const isConfused = (text) => CONFUSED.test(String(text || ''));

/** reward of a technique (0..1): 0.1·liked + 0.2·no confusion + 0.3·check now + 0.4·check later, each with a weak prior */
export function techScore(stat) {
  const rate = (f) => ((stat?.[f]?.ok || 0) + 1) / ((stat?.[f]?.n || 0) + 2);
  const score = 0.1 * rate('feel') + 0.2 * rate('clear') + 0.3 * rate('now') + 0.4 * rate('later');
  return { score, feel: stat?.feel?.n || 0, clear: stat?.clear?.n || 0, checks: stat?.now?.n || 0, later: stat?.later?.n || 0 };
}

/** one line for the tutor's context: the last check and how the techniques are doing */
export function loopContext(record, session) {
  const last = [...(session.messages || [])].reverse().find((m) => m.role === 'probe' && m.p?.result);
  const parts = [];
  if (last) {
    const p = last.p; const r = p.result;
    parts.push(r.skipped ? `Last check on "${p.title}": skipped.` : `Last check on "${p.title}": ${r.pass ? 'CORRECT' : `WRONG (chose "${p.options[r.choice]}"${p.misconception ? `; likely misconception: ${p.misconception}` : ''})`}${r.conf ? `, confidence ${r.conf}` : ''}, ${Math.round((r.ms || 0) / 1000)}s. ${r.pass ? 'Move on or deepen.' : 'Fix this before moving on, with a DIFFERENT technique than last time.'}`);
  }
  const ts = Object.entries(record.talentStats || {}).filter(([, s]) => ['feel', 'clear', 'now', 'later'].reduce((n, f) => n + (s[f]?.n || 0), 0) >= 3)
    .map(([id, s]) => [id, techScore(s)]).sort((a, b) => b[1].score - a[1].score);
  if (ts.length) parts.push(`Measured techniques for THIS student (score, best first): ${ts.slice(0, 6).map(([id, s]) => `${id} ${Math.round(s.score * 100)}%`).join(', ')}. Prefer the top ones; avoid low ones unless nothing else fits.`);
  return parts.length ? 'Learning loop: ' + parts.join(' ') : '';
}
