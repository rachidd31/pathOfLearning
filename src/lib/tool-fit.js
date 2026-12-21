// Which lenses fit which concept. A math simulation for a history topic is noise and wastes a model call,
// so each concept gets 1–2 "kinds" of knowledge (from the concept card, or guessed from its field) and
// each lens lists the kinds it serves. Lenses that don't fit are not removed: menus show them under "More".

export const KINDS = ['quantitative', 'process', 'historical', 'language', 'conceptual', 'skill'];
export const KIND_LABEL = { quantitative: 'numbers & formulas', process: 'systems & processes', historical: 'events & people', language: 'words & languages', conceptual: 'ideas & theories', skill: 'practical skill' };

// lens → kinds it serves ('all' = every concept)
const FIT = {
  map: 'all', eli5: 'all', analogies: 'all', gist: 'all', quiz: 'all', memes: 'all', story: 'all', debate: 'all', history: 'all',
  etymology: ['quantitative', 'process', 'historical', 'language', 'conceptual'],
  category: ['quantitative', 'process', 'language', 'conceptual'],
  simulation: ['quantitative', 'process'],
  diagram: ['quantitative', 'process', 'conceptual', 'skill']
};

// field → kinds, for concepts built before kinds existed
const BY_FIELD = [
  [/math|statist|physic|chemi|engineer|econom|financ|account/i, ['quantitative', 'process']],
  [/computer|program|software|data|network|electr|biolog|medic|anatom|ecolog|systems/i, ['process', 'conceptual']],
  [/histor|politic|war|archae|civiliz|religio/i, ['historical', 'conceptual']],
  [/language|linguist|literat|grammar|writing|poetry|translation/i, ['language', 'conceptual']],
  [/music|sport|art|design|cook|craft|business|marketing|management|fitness/i, ['skill', 'conceptual']],
  [/philosoph|psycholog|sociolog|ethic|law/i, ['conceptual']]
];

/** the concept's kinds: from the card when present, else guessed from father / parentGroup / title */
export function conceptKinds(c) {
  if (!c) return [];
  const own = (c.kinds || []).filter((k) => KINDS.includes(k));
  if (own.length) return own.slice(0, 2);
  const text = `${c.father || ''} ${c.parentGroup || ''} ${c.title || ''}`;
  for (const [re, kinds] of BY_FIELD) if (re.test(text)) return kinds;
  return ['conceptual'];
}

/** does this lens fit the concept? unknown lenses and unknown concepts fit (never hide by mistake) */
export function toolFits(tool, concept) {
  const f = FIT[tool]; if (!f || f === 'all' || !concept) return true;
  const k = conceptKinds(concept); return !k.length || k.some((x) => f.includes(x));
}
