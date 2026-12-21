// Items for any format: from the concept itself (instant, offline) or filled by the tutor for that format.
import { FORMAT, FORMATS } from './formats';

const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const sym = (label) => { const w = clip(label, 40).replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean); return ((w[0]?.[0] || 'X').toUpperCase() + (w[1]?.[0] || w[0]?.[1] || '').toLowerCase()); };

/** generic items from what we already know about the concept (no AI) */
export function baseItems(concept, roadNodes) {
  const items = [{ id: 'c', label: concept.title, detail: concept.tagline || '', rank: 1, order: 0 }];
  (roadNodes || []).forEach((n, i) => {
    items.push({ id: n.id, label: n.label, detail: n.desc || '', rank: 2, order: i + 1, parent: 'c', group: n.label });
    (n.subs || []).forEach((s, j) => items.push({ id: s.id, label: s.label, detail: s.desc || '', rank: 3, order: (i + 1) * 10 + j, parent: n.id, group: n.label }));
  });
  (concept.history || []).forEach((h, i) => items.push({ id: 'h' + i, label: clip(h.note, 60), detail: h.note, rank: 4, order: 100 + i, date: h.year, parent: 'c', group: 'History' }));
  (concept.analogies || []).forEach((a, i) => items.push({ id: 'a' + i, label: a.domain, detail: a.text, rank: 4, order: 200 + i, parent: 'c', group: 'Analogies' }));
  if (concept.etymology?.origin) items.push({ id: 'ety', label: 'Name: ' + clip(concept.etymology.word, 30), detail: concept.etymology.origin, rank: 4, order: 300, parent: 'c', group: 'Origin' });
  items.forEach((it) => { it.value = it.value ?? (5 - it.rank) / 4; it.symbol = it.symbol || sym(it.label); });
  return items;
}

/** put items into a format's slots (by rank, then order), add axes/sets defaults */
export function arrange(format, items, meta = {}) {
  const f = FORMAT[format] || FORMATS[0];
  const its = items.map((x) => ({ ...x }));
  if (f.slots) {
    const ids = f.slots.map((s) => s.id);
    const hasSlots = its.some((x) => ids.includes(x.slot));
    if (!hasSlots) {
      // each slot has a rank; items go to slots of their rank (or the nearest), round-robin in order
      const byRank = (r) => { for (let d = 0; d < 4; d++) for (const rr of [r + d, r - d]) { const m = f.slots.filter((x) => x.rank === rr); if (m.length) return m; } return f.slots; };
      const k = {};
      [...its].sort((a, b) => a.rank - b.rank || (a.order ?? 0) - (b.order ?? 0)).forEach((it) => { const pool = byRank(it.rank); k[it.rank] = (k[it.rank] || 0) + 1; it.slot = pool[(k[it.rank] - 1) % pool.length].id; });
    }
  }
  const m = { ...meta };
  if (format === 'matrix' || format === 'alignment') m.axes = m.axes || { x: ['Concrete', 'Abstract'], y: ['Core', 'Detail'] };
  if (format === 'spectrum') m.ends = m.ends || ['Basic', 'Advanced'];
  if (format === 'venn') m.sets = m.sets || [its.find((x) => x.rank === 2)?.label || 'A', its.filter((x) => x.rank === 2)[1]?.label || 'B'];
  if (format === 'bridge') m.relation = m.relation || 'is part of';
  if (format === 'radar') m.criteria = m.criteria || ['Importance', 'Difficulty', 'Exam weight', 'Usefulness', 'Abstractness'];
  return { items: its, meta: m };
}

/** prompt for the tutor to fill one format for one concept (returns JSON) */
export function fillPrompt(format, concept, roadNodes) {
  const f = FORMAT[format];
  const slots = f.slots ? `Slots (use these exact ids in "slot"): ${f.slots.map((s) => `${s.id} = ${s.label}`).join('; ')}.` : '';
  const extra = {
    matrix: 'Also return meta.axes = {"x":[left,right],"y":[top,bottom]} that matter for this concept; slot q1=top-right, q2=top-left, q3=bottom-left, q4=bottom-right.',
    alignment: 'Return meta.axes = {"x":[left,middle,right],"y":[top,middle,bottom]} adapted to the concept; each item gets "col" 0-2 and "row" 0-2.',
    spectrum: 'Return meta.ends = [left end, right end]; each item gets "value" 0-1 = its position.',
    venn: 'Return meta.sets = [A name, B name] (two things to compare); slot A, B or AB.',
    bridge: 'Return meta.relation (one relating factor, e.g. "is the cause of"); items come in pairs: give each pair the same "group", first item of the pair has "order" even, second odd.',
    radar: 'Return meta.criteria = 5 criteria; each item (max 3 items) gets "scores": [5 numbers 0-5].',
    timeline: 'Each item gets "date" (year or period).',
    periodic: 'Each item gets "group" (family = column, max 6 families) and "symbol" (1-2 letters).',
    concept: 'Give "links": [{"to": id, "label": verb phrase}] so each link reads as a sentence.',
    decision: 'Items are questions and answers: questions have children through "parent"; each child gets "label" starting with "Yes:" or "No:" when it answers a question.',
    flowchart: 'Items are steps in order ("order"); a decision step has "decision": true.',
    sankey: 'Give "parent" for flows (parent → item) and "value" 0-1 = the share.',
    subway: 'Each item gets "group" = its line (max 4 lines, 3-6 stations each) and "order" along the line; reuse the same label on two lines for a transfer.',
    familytree: 'Use "parent" for "came from"; oldest ideas at the top.',
    bracket: 'Exactly 8 items, each with "rank" (1 strongest).',
    bingo: '24 short terms (2-3 words).',
    wordcloud: '20-30 key terms with "value" 0-1 = weight.',
    house: 'One room per main topic, 2-3 items per room in walking order.',
    city: 'Main topics are districts ("group"); each fact is a building with "value" = height.',
    solar: 'Main ideas are planets (rank 2, parent = sun id "c"); facts are moons (parent = a planet id).',
    mountain: 'rank 4 = base (basics) … rank 1 = summit (hardest idea).'
  }[format] || '';
  return `Fill a "${f.name}" memory map for the concept "${concept.title}" (${concept.father || ''}${concept.parentGroup ? ' / ' + concept.parentGroup : ''}). Purpose: help a university student memorise it and recall it actively.
Map: ${f.structure} ${f.organize} Importance: ${f.importance}
Known layers: ${(roadNodes || []).map((n) => n.label).join(', ')}.
${slots}
${extra}
Rules: accurate, short labels (max 6 words), "detail" max 20 words. 8-24 items. rank: 1 most important … 4 minor. The concept itself is item id "c" with rank 1. Ids: short kebab-case, unique.
Return ONLY JSON: {"items":[{"id":string,"label":string,"detail":string,"rank":1-4,"slot":string?,"order":number?,"parent":string?,"value":number?,"date":string?,"group":string?,"symbol":string?,"links":[{"to":string,"label":string}]?,"col":number?,"row":number?,"scores":[numbers]?,"decision":boolean?}],"meta":{}}`;
}

export function cleanFill(j) {
  const items = (Array.isArray(j?.items) ? j.items : []).slice(0, 40).map((x, i) => ({
    id: clip(x.id || 'i' + i, 40), label: clip(x.label, 60), detail: clip(x.detail, 200), rank: Math.min(4, Math.max(1, +x.rank || 3)),
    slot: x.slot ? clip(x.slot, 20) : undefined, order: Number.isFinite(+x.order) ? +x.order : i, parent: x.parent ? clip(x.parent, 40) : undefined,
    value: Number.isFinite(+x.value) ? Math.max(0, Math.min(1, +x.value)) : undefined, date: x.date ? clip(x.date, 20) : undefined, group: x.group ? clip(x.group, 40) : undefined,
    symbol: x.symbol ? clip(x.symbol, 3) : undefined, links: Array.isArray(x.links) ? x.links.slice(0, 6).map((l) => ({ to: clip(l.to, 40), label: clip(l.label, 30) })) : undefined,
    col: Number.isFinite(+x.col) ? +x.col : undefined, row: Number.isFinite(+x.row) ? +x.row : undefined, scores: Array.isArray(x.scores) ? x.scores.slice(0, 8).map((n) => Math.max(0, Math.min(5, +n || 0))) : undefined, decision: !!x.decision
  })).filter((x) => x.label);
  if (!items.some((x) => x.id === 'c') && items.length) items[0].id = 'c';
  items.forEach((it) => { it.symbol = it.symbol || sym(it.label); if (it.value === undefined) it.value = (5 - it.rank) / 4; });
  return { items, meta: j?.meta && typeof j.meta === 'object' ? j.meta : {} };
}

/* ---------- recommendation system ---------- */
const CUES = {
  timeline: ['history', 'century', 'era', 'revolution', 'war', 'evolution of', 'discovered', 'dynasty'],
  cycle: ['cycle', 'loop', 'recurring', 'circulation', 'feedback', 'krebs', 'water cycle', 'business cycle'],
  flowchart: ['algorithm', 'procedure', 'steps', 'process', 'method', 'protocol', 'how to'],
  decision: ['diagnos', 'classify', 'identify', 'test', 'criteria', 'key'],
  hierarchy: ['types', 'classification', 'taxonomy', 'kinds', 'categories', 'levels', 'structure'],
  periodic: ['element', 'chemistry', 'families', 'table', 'catalog'],
  venn: ['compare', 'vs', 'versus', 'difference', 'similar'],
  matrix: ['strategy', 'trade-off', 'priority', 'risk', 'two factors'],
  spectrum: ['range', 'degree', 'scale', 'continuum', 'from'],
  alignment: ['ethic', 'moral', 'character', 'philosoph'],
  body: ['definition', 'law', 'anatomy', 'medicine', 'terms', 'principle'],
  heart: ['flow', 'cause', 'effect', 'circulation', 'heart'],
  solar: ['physics', 'gravity', 'astronomy', 'orbit', 'central'],
  sankey: ['energy', 'budget', 'flow', 'distribution', 'input', 'output'],
  pyramid: ['hierarchy of', 'foundation', 'maslow', 'bloom', 'levels of'],
  nested: ['subset', 'contains', 'includes', 'set', 'scope'],
  network: ['network', 'system', 'interaction', 'ecosystem', 'connections', 'graph'],
  concept: ['theory', 'mechanism', 'relationship', 'causes', 'model'],
  familytree: ['origin', 'descended', 'school of', 'influence', 'lineage', 'language'],
  mountain: ['skill', 'mastery', 'practice', 'advanced', 'progression'],
  spiral: ['calculus', 'algebra', 'language', 'revisit', 'deeper'],
  iceberg: ['hidden', 'deep', 'surface', 'misconception', 'myth'],
  tree: ['root', 'branch', 'prerequisite', 'foundation', 'grows'],
  house: ['list', 'sequence', 'speech', 'memorize', 'ordered'],
  subway: ['course', 'curriculum', 'path', 'routes', 'module'],
  funnel: ['narrow', 'research', 'filter', 'selection', 'conversion']
};
const FIELD = {
  Biology: ['body', 'cycle', 'hierarchy', 'heart'], Medicine: ['body', 'decision', 'heart'], History: ['timeline', 'familytree', 'house'],
  Mathematics: ['tree', 'spiral', 'concept', 'mountain'], Physics: ['concept', 'cycle', 'solar', 'spectrum'], Chemistry: ['periodic', 'cycle', 'flowchart'],
  'Computer Science': ['flowchart', 'decision', 'network', 'hierarchy'], Economics: ['sankey', 'matrix', 'cycle'], Philosophy: ['alignment', 'familytree', 'iceberg'],
  Law: ['body', 'decision', 'castle'], Psychology: ['iceberg', 'spectrum', 'pyramid'], Linguistics: ['familytree', 'tree', 'bridge'], Business: ['matrix', 'funnel', 'sankey']
};

/** rank formats for a concept. Returns [{id, score, why}] best first. */
export function recommend(concept, roadNodes, { dims } = {}) {
  const text = [concept.title, concept.tagline, concept.category, concept.father, concept.parentGroup, ...(roadNodes || []).flatMap((n) => [n.label, n.desc])].join(' ').toLowerCase();
  const scores = {}; const why = {};
  const add = (id, s, r) => { scores[id] = (scores[id] || 0) + s; (why[id] = why[id] || []).push(r); };
  Object.entries(CUES).forEach(([id, words]) => { const hit = words.filter((w) => text.includes(w)); if (hit.length) add(id, hit.length * 2, `mentions “${hit[0]}”`); });
  const field = Object.keys(FIELD).find((k) => String(concept.father || '').toLowerCase().includes(k.toLowerCase()));
  if (field) FIELD[field].forEach((id, i) => add(id, 3 - i * 0.5, `${field} course`));
  if ((concept.history || []).length >= 3) add('timeline', 2, `${concept.history.length} dated events`);
  const n = (roadNodes || []).length;
  if (n >= 4) { add('mountain', 1, `${n} layers to climb`); add('roadmap', 1, `${n} layers`); }
  if (n === 5) add('hand', 1.5, 'exactly 5 key points');
  if ((concept.analogies || []).length >= 2) add('bridge', 1, 'has analogies');
  add('body', 1, 'good default for definitions'); add('mindmap', 0.8, 'works for any chapter');
  return FORMATS.filter((f) => f.id !== 'roadmap' && (!dims || f.dims.some((d) => dims.includes(d))))
    .map((f) => ({ id: f.id, score: scores[f.id] || 0, why: (why[f.id] || []).slice(0, 2).join(' · ') }))
    .sort((a, b) => b.score - a.score);
}
