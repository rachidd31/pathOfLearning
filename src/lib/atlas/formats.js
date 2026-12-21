// Visual Memory Atlas: 41 formats + the roadmap. One item model for all:
// { id, label, detail, rank 1-4 (1 = most important), slot, order, parent, value 0-1, date, group, symbol, links:[{to,label}] }
// basis: 'established' = a known learning technique; 'creative' = an infographic / Reddit format adapted for memorising.
// dims: what the format is built for. ['2d'], ['3d'] or ['2d','3d'].

// slot string: id:label[:rank]. Default rank by position: first = 1, second = 2, last = 4, others = 3.
const S = (s) => { const a = s.split('|'); return a.map((x, i) => { const [id, label, r] = x.split(':'); return { id, label, rank: r ? +r : i === 0 ? 1 : i === a.length - 1 && a.length > 2 ? 4 : i === 1 ? 2 : 3 }; }); };

export const GROUPS = ['Body', 'Places & objects', 'Hierarchy & classification', 'Concepts & relations', 'Process & progression', 'Interactive & creative'];

export const FORMATS = [
  { id: 'roadmap', name: 'Roadmap', group: null, dims: ['2d'], family: 'roadmap', basis: 'established', science: 'Advance organiser, scaffolding',
    structure: 'Layers from simple to advanced, each with subtopics.', organize: 'One layer per step of the course, subtopics beside it.', importance: 'Order = what to learn first.', retrieve: 'Recall each layer and its subtopics top to bottom.', subjects: ['any course'], combos: ['mountain', 'subway'] },

  // 1. Body
  { id: 'body', name: 'Human Body Map', group: 'Body', dims: ['2d', '3d'], family: 'zones', basis: 'established', science: 'Method of loci on the body (Anatomical Memory Mapping), dual coding',
    slots: S('head:Head · key definitions|chest:Chest · core ideas|arms:Arms · examples & uses|stomach:Stomach · supporting explanations|legs:Legs & feet · details & exceptions'),
    structure: 'A standing figure; each body part is a place.', organize: 'Head = definitions, chest = principles, arms = examples, stomach = explanations, legs = minor details.', importance: 'Higher on the body = more important.', retrieve: 'Scan from head to feet and say what lives in each part.', subjects: ['law', 'medicine', 'definitions-heavy courses', 'biology'], combos: ['head', 'tier'] },
  { id: 'head', name: 'Head Map', group: 'Body', dims: ['2d'], family: 'zones', basis: 'creative', science: 'Loci + mnemonic associations to senses',
    slots: S('brain:Brain · the core definition|eyes:Eyes · what to picture|ears:Ears · names & terms|nose:Nose · warning signs / mistakes|mouth:Mouth · how to explain it'),
    structure: 'A face in profile; each feature holds one kind of knowledge.', organize: 'Put definitions in the brain, diagrams in the eyes, vocabulary in the ears, pitfalls in the nose, the explanation in the mouth.', importance: 'Brain is the core; senses are supports.', retrieve: 'Touch each feature mentally: see, hear, smell, say.', subjects: ['vocabulary', 'languages', 'medicine'], combos: ['body'] },
  { id: 'hand', name: 'Hand Map', group: 'Body', dims: ['2d'], family: 'zones', basis: 'established', science: 'Finger mnemonics (five-finger method)',
    slots: S('palm:Palm · the main idea|thumb:Thumb · most important point|index:Index · second point|middle:Middle · third point|ring:Ring · fourth point|pinky:Pinky · smallest detail'),
    structure: 'An open hand: palm + five fingers.', organize: 'Exactly five key points around one idea.', importance: 'Thumb strongest, pinky weakest.', retrieve: 'Count on your fingers: each finger triggers one point.', subjects: ['lists of 5', 'steps', 'exam answers'], combos: ['tier'] },
  { id: 'heart', name: 'Heart Map', group: 'Body', dims: ['2d'], family: 'zones', basis: 'creative', science: 'Spatial metaphor of flow (input → core → output)',
    slots: S('aorta:Aorta · the main result|ra:Right atrium · what comes in (causes)|rv:Right ventricle · first transformation|la:Left atrium · what is added|lv:Left ventricle · the strongest idea'),
    structure: 'Four chambers and the main artery.', organize: 'Causes enter, ideas transform, the result leaves through the aorta.', importance: 'Left ventricle = the strongest idea.', retrieve: 'Follow the blood: in → through → out.', subjects: ['cause & effect', 'physiology', 'economics flows'], combos: ['cycle', 'sankey'] },

  // 2. Places & objects
  { id: 'house', name: 'House Map (Memory Palace)', group: 'Places & objects', dims: ['3d'], family: 'house3d', basis: 'established', science: 'Method of loci (memory palace)',
    slots: S('entrance:Entrance|living:Living room|kitchen:Kitchen|bedroom:Bedroom|bathroom:Bathroom|garden:Garden'),
    structure: 'Rooms visited in a fixed walking route.', organize: 'One topic per room, items placed along the walls in order.', importance: 'Entrance first: put the gateway idea there.', retrieve: 'Walk the route in your head and pick up each object.', subjects: ['long ordered lists', 'speeches', 'history'], combos: ['castle', 'timeline'] },
  { id: 'castle', name: 'Castle Map', group: 'Places & objects', dims: ['3d'], family: 'castle3d', basis: 'creative', science: 'Loci with a defended core (central idea + supports)',
    slots: S('keep:Keep · core idea|tower1:North tower|tower2:East tower|tower3:South tower|tower4:West tower|gate:Gate · entry question|courtyard:Courtyard · examples|moat:Moat · misconceptions'),
    structure: 'A keep, four towers, a gate, a courtyard and a moat.', organize: 'Core idea in the keep; four pillars in the towers; examples in the courtyard; wrong ideas in the moat.', importance: 'Keep > towers > courtyard > moat.', retrieve: 'Storm the castle: gate → courtyard → towers → keep.', subjects: ['theories with 4 pillars', 'law', 'philosophy'], combos: ['house'] },
  { id: 'city', name: 'City Map', group: 'Places & objects', dims: ['3d'], family: 'city3d', basis: 'creative', science: 'Loci at large scale, districts as categories',
    structure: 'A downtown tower and districts of buildings.', organize: 'Each main topic is a district; its facts are buildings.', importance: 'Taller building = more important.', retrieve: 'Fly over the city district by district.', subjects: ['big survey courses', 'geography', 'business'], combos: ['subway', 'network'] },
  { id: 'tree', name: 'Tree Map', group: 'Places & objects', dims: ['2d', '3d'], family: 'zones', basis: 'established', science: 'Hierarchical organisation (knowledge tree)',
    slots: S('fruits:Fruits · applications:4|leaves:Leaves · details:3|branches:Branches · main ideas:2|trunk:Trunk · core concept:1|roots:Roots · prerequisites:4'),
    structure: 'Roots, trunk, branches, leaves, fruits.', organize: 'What you need before = roots; the concept = trunk; ideas = branches; facts = leaves; uses = fruits.', importance: 'Trunk is the core; leaves are the details.', retrieve: 'Climb from roots to fruits.', subjects: ['any concept with prerequisites', 'biology', 'CS'], combos: ['hierarchy', 'mountain'] },
  { id: 'mountain', name: 'Mountain Map', group: 'Places & objects', dims: ['3d'], family: 'mountain3d', basis: 'creative', science: 'Progression metaphor (summit = mastery)',
    structure: 'A peak with camps at each height.', organize: 'Base = basics, camps = levels, summit = the hardest idea.', importance: 'Higher = harder, closer to mastery.', retrieve: 'Climb camp by camp; you cannot skip a camp.', subjects: ['skills', 'math', 'languages'], combos: ['roadmap', 'pyramid'] },
  { id: 'iceberg', name: 'Iceberg Map', group: 'Places & objects', dims: ['2d'], family: 'levels', basis: 'creative', science: 'Surface vs deep structure',
    slots: S('l1:Above water · what everyone knows|l2:Just below · first surprise|l3:Deep · how it really works|l4:Deeper · experts only|l5:Abyss · open questions'),
    structure: 'Tip above water, mass below in depth layers.', organize: 'Common knowledge on top, mechanisms and open problems below.', importance: 'Deeper = less obvious, not less important.', retrieve: 'Dive level by level and explain each.', subjects: ['history', 'psychology', 'controversies'], combos: ['rabbithole'] },
  { id: 'solar', name: 'Solar System Map', group: 'Places & objects', dims: ['3d'], family: 'solar3d', basis: 'creative', science: 'Centrality metaphor (gravity = importance)',
    structure: 'A sun, planets on orbits, moons around planets.', organize: 'Concept = sun; main ideas = planets; their facts = moons.', importance: 'Closer orbit = more central.', retrieve: 'Travel outward planet by planet, then visit its moons.', subjects: ['physics', 'astronomy', 'any concept with satellites'], combos: ['bubble', 'mindmap'] },

  // 3. Hierarchy & classification
  { id: 'hierarchy', name: 'Hierarchy Map', group: 'Hierarchy & classification', dims: ['2d'], family: 'graph', layout: 'tree', basis: 'established', science: 'Hierarchical chunking',
    structure: 'A top-down tree of boxes.', organize: 'General on top, specific below.', importance: 'Higher level = more general.', retrieve: 'Rebuild the tree from the top.', subjects: ['taxonomy', 'law', 'org structures'], combos: ['tree', 'periodic'] },
  { id: 'pyramid', name: 'Pyramid Chart', group: 'Hierarchy & classification', dims: ['2d', '3d'], family: 'levels', shape: 'pyramid', basis: 'established', science: 'Ranked importance (e.g. Maslow, Bloom)',
    slots: S('l1:Top|l2:Upper|l3:Middle|l4:Base'),
    structure: 'Stacked layers, narrow top, wide base.', organize: 'Foundation at the base, the peak idea on top.', importance: 'Top = most important or most advanced.', retrieve: 'Build the pyramid from the base up.', subjects: ['models with levels', 'management', 'education'], combos: ['mountain', 'tier'] },
  { id: 'tier', name: 'Tier List', group: 'Hierarchy & classification', dims: ['2d'], family: 'grid', grid: 'tier', basis: 'creative', science: 'Ranking = elaborative judgement',
    slots: S('S:S · must know|A:A · very important|B:B · important|C:C · useful|D:D · nice to know'),
    structure: 'Rows S to D.', organize: 'Rank every fact by exam weight.', importance: 'S tier is the must-know list.', retrieve: 'Recite S tier first, then each row.', subjects: ['revision before exams', 'any list'], combos: ['body', 'pyramid'] },
  { id: 'alignment', name: 'Alignment Chart', group: 'Hierarchy & classification', dims: ['2d'], family: 'grid', grid: '3x3', basis: 'creative', science: 'Two-axis classification',
    structure: '3 × 3 grid on two axes (classic: lawful–chaotic × good–evil).', organize: 'Choose two axes that matter for the course and place each item.', importance: 'Corners are the extreme cases.', retrieve: 'Name the item in each cell, then justify its axes.', subjects: ['ethics', 'philosophy', 'literature characters'], combos: ['matrix', 'spectrum'] },
  { id: 'periodic', name: 'Periodic Table Layout', group: 'Hierarchy & classification', dims: ['2d'], family: 'grid', grid: 'periodic', basis: 'creative', science: 'Classification grid with symbols',
    structure: 'Cells with a symbol, grouped in coloured columns.', organize: 'Columns = families; each item gets a 1-2 letter symbol.', importance: 'Bigger number = more fundamental.', retrieve: 'Cover the names and decode the symbols.', subjects: ['chemistry', 'classifications', 'programming concepts'], combos: ['hierarchy'] },
  { id: 'nested', name: 'Nested Circles', group: 'Hierarchy & classification', dims: ['2d', '3d'], family: 'levels', shape: 'nested', basis: 'established', science: 'Set inclusion (Euler diagram)',
    slots: S('l1:Core|l2:Inner ring|l3:Middle ring|l4:Outer ring'),
    structure: 'Circles inside circles.', organize: 'Each ring contains the one inside it.', importance: 'Centre = most specific / core.', retrieve: 'Walk from the outside in and say what each ring adds.', subjects: ['sets', 'biology levels', 'law jurisdictions'], combos: ['venn'] },
  { id: 'familytree', name: 'Family Tree', group: 'Hierarchy & classification', dims: ['2d'], family: 'graph', layout: 'tree', bottomUp: true, basis: 'creative', science: 'Genealogy of ideas',
    structure: 'Ancestors on top, descendants below.', organize: 'Which idea gave birth to which.', importance: 'Ancestors = origins.', retrieve: 'Tell the story from the oldest idea down.', subjects: ['history of science', 'languages', 'philosophy schools'], combos: ['timeline'] },
  { id: 'spectrum', name: 'Spectrum Chart', group: 'Hierarchy & classification', dims: ['2d'], family: 'line', line: 'spectrum', basis: 'creative', science: 'Continuum placement',
    structure: 'One line between two opposite ends.', organize: 'Place each item where it sits between the two ends.', importance: 'Extremes define the scale.', retrieve: 'Name the ends, then place items from memory.', subjects: ['politics', 'psychology', 'physics ranges'], combos: ['alignment'] },
  { id: 'matrix', name: '2×2 Matrix', group: 'Hierarchy & classification', dims: ['2d'], family: 'grid', grid: '2x2', basis: 'established', science: 'Two-axis comparison (e.g. Eisenhower, BCG)',
    slots: S('q1:High / High|q2:Low / High|q3:Low / Low|q4:High / Low'),
    structure: 'Four quadrants on two axes.', organize: 'Pick two decisive axes; each quadrant is a type.', importance: 'Top-right is usually the target.', retrieve: 'Draw the axes, then fill each quadrant.', subjects: ['business', 'decision making', 'comparisons'], combos: ['venn', 'alignment'] },

  // 4. Concepts & relations
  { id: 'mindmap', name: 'Mind Map', group: 'Concepts & relations', dims: ['2d'], family: 'graph', layout: 'radial', basis: 'established', science: 'Radiant thinking (Buzan), dual coding',
    structure: 'Centre topic, branches radiating out.', organize: 'Main ideas as branches, facts as twigs.', importance: 'Closer to the centre = more important.', retrieve: 'Redraw from the centre without looking.', subjects: ['brainstorming', 'any chapter summary'], combos: ['bubble', 'concept'] },
  { id: 'concept', name: 'Concept Map', group: 'Concepts & relations', dims: ['2d'], family: 'graph', layout: 'layered', linkLabels: true, basis: 'established', science: 'Novak concept mapping (labelled propositions)',
    structure: 'Boxes joined by labelled arrows ("causes", "is part of").', organize: 'Every link is a sentence: A — verb → B.', importance: 'Most connected = most central.', retrieve: 'Read each arrow as a sentence aloud.', subjects: ['science', 'medicine', 'theory-heavy courses'], combos: ['network'] },
  { id: 'venn', name: 'Venn Diagram', group: 'Concepts & relations', dims: ['2d'], family: 'venn', basis: 'established', science: 'Compare & contrast',
    slots: S('A:Only A|B:Only B|AB:Both'),
    structure: 'Two overlapping circles.', organize: 'Differences on the sides, similarities in the middle.', importance: 'The overlap is what exams love.', retrieve: 'List differences, then shared traits.', subjects: ['comparing two theories', 'biology', 'history'], combos: ['matrix', 'bridge'] },
  { id: 'network', name: 'Network Graph', group: 'Concepts & relations', dims: ['2d', '3d'], family: 'graph', layout: 'force', basis: 'established', science: 'Associative memory networks',
    structure: 'Nodes and links, no fixed hierarchy.', organize: 'Link every idea to the ideas it touches.', importance: 'Bigger node = more links.', retrieve: 'Start anywhere and follow links.', subjects: ['interdisciplinary topics', 'CS', 'sociology'], combos: ['concept', 'city'] },
  { id: 'bubble', name: 'Bubble Map', group: 'Concepts & relations', dims: ['2d'], family: 'graph', layout: 'bubble', basis: 'established', science: 'Thinking Maps (Hyerle): describing qualities',
    structure: 'Centre bubble with adjective bubbles around.', organize: 'Each bubble = one property of the concept.', importance: 'Bigger bubble = more defining property.', retrieve: 'Describe the concept with all its bubbles.', subjects: ['definitions', 'characters', 'materials'], combos: ['mindmap'] },
  { id: 'bridge', name: 'Bridge Map', group: 'Concepts & relations', dims: ['2d'], family: 'bridge', basis: 'established', science: 'Thinking Maps: analogies (A is to B as C is to D)',
    structure: 'Pairs connected by the same relating factor.', organize: 'Choose one relation, list pairs that share it.', importance: 'The relating factor is the key.', retrieve: 'Say "A is to B as…" for every pair.', subjects: ['vocabulary', 'analogies', 'chemistry reactions'], combos: ['venn'] },
  { id: 'compass', name: 'Compass Chart', group: 'Concepts & relations', dims: ['2d'], family: 'zones', basis: 'established', science: 'Compass Points thinking routine (Project Zero), adapted',
    slots: S('center:Centre · the concept|N:North · what it is (nature)|E:East · examples|S:South · so what? consequences|W:West · where it comes from'),
    structure: 'Four directions around a centre.', organize: 'N = nature, E = examples, S = consequences, W = origins.', importance: 'North is the anchor.', retrieve: 'Never Eat Soggy Waffles: N → E → S → W.', subjects: ['any concept', 'history', 'social sciences'], combos: ['body'] },
  { id: 'radar', name: 'Radar Chart', group: 'Concepts & relations', dims: ['2d'], family: 'radar', basis: 'creative', science: 'Multi-criteria profile',
    structure: 'Axes from the centre, a shape joins the scores.', organize: 'Each axis = a criterion; score each item 0–5.', importance: 'Bigger area = stronger item.', retrieve: 'Sketch the shape, then say each score.', subjects: ['comparing options', 'skills', 'materials'], combos: ['matrix'] },
  { id: 'spiral', name: 'Spiral Diagram', group: 'Concepts & relations', dims: ['2d', '3d'], family: 'spiral', basis: 'established', science: 'Spiral curriculum (Bruner)',
    structure: 'A spiral: each turn revisits ideas deeper.', organize: 'Order from first contact to deepest version.', importance: 'Outer turns = deeper understanding.', retrieve: 'Follow the spiral and add depth each turn.', subjects: ['math', 'languages', 'any course revisited'], combos: ['cycle', 'mountain'] },

  // 5. Process & progression
  { id: 'cycle', name: 'Cycle Map', group: 'Process & progression', dims: ['2d'], family: 'cycle', basis: 'established', science: 'Cyclic process (Thinking Maps: flow)',
    structure: 'Steps on a circle with arrows.', organize: 'Each step leads to the next and back to the start.', importance: 'Step 1 is where you enter the cycle.', retrieve: 'Go round the circle without notes.', subjects: ['biology cycles', 'economics', 'water cycle'], combos: ['heart', 'flowchart'] },
  { id: 'timeline', name: 'Timeline', group: 'Process & progression', dims: ['2d'], family: 'line', line: 'timeline', basis: 'established', science: 'Chronological encoding',
    structure: 'Events on a time axis.', organize: 'Dates in order, one line per event.', importance: 'Turning points are marked bigger.', retrieve: 'Recite the dates left to right.', subjects: ['history', 'history of science', 'law cases'], combos: ['familytree', 'house'] },
  { id: 'flowchart', name: 'Flowchart', group: 'Process & progression', dims: ['2d'], family: 'graph', layout: 'flow', basis: 'established', science: 'Procedural memory',
    structure: 'Boxes and arrows top to bottom, diamonds for choices.', organize: 'One action per box, in order.', importance: 'Decisions are the hard parts.', retrieve: 'Run the procedure on an example.', subjects: ['algorithms', 'procedures', 'diagnosis'], combos: ['decision', 'cycle'] },
  { id: 'decision', name: 'Decision Tree', group: 'Process & progression', dims: ['2d'], family: 'graph', layout: 'tree', yesNo: true, basis: 'established', science: 'Dichotomous keys',
    structure: 'Questions branching yes / no to answers.', organize: 'Each question splits the cases in two.', importance: 'The first question is the most discriminating.', retrieve: 'Classify a new case by answering the questions.', subjects: ['diagnosis', 'classification', 'law tests'], combos: ['flowchart', 'hierarchy'] },
  { id: 'funnel', name: 'Funnel Chart', group: 'Process & progression', dims: ['2d'], family: 'levels', shape: 'funnel', basis: 'creative', science: 'Narrowing (broad → specific)',
    slots: S('l1:Broad|l2:Narrower|l3:Specific|l4:Result'),
    structure: 'Wide top narrowing to a point.', organize: 'From the general idea to the precise result.', importance: 'The bottom is the conclusion.', retrieve: 'Narrow down step by step.', subjects: ['research method', 'marketing', 'essays'], combos: ['pyramid'] },
  { id: 'sankey', name: 'Sankey Diagram', group: 'Process & progression', dims: ['2d'], family: 'sankey', basis: 'creative', science: 'Flow quantities',
    structure: 'Flows split from sources to targets; width = amount.', organize: 'What feeds what, and how much.', importance: 'Wider flow = bigger share.', retrieve: 'Trace each flow and its size.', subjects: ['energy', 'economics', 'biology pathways'], combos: ['heart', 'cycle'] },
  { id: 'subway', name: 'Subway Map', group: 'Process & progression', dims: ['2d'], family: 'subway', basis: 'creative', science: 'Route learning with transfer stations',
    structure: 'Coloured lines with stations; shared stations are transfers.', organize: 'Each line = a theme; stations = ideas in order.', importance: 'Transfer stations link themes.', retrieve: 'Ride each line and name the stops.', subjects: ['big courses', 'curricula', 'history'], combos: ['city', 'roadmap'] },
  { id: 'rabbithole', name: 'Rabbit Hole Chart', group: 'Process & progression', dims: ['2d'], family: 'levels', shape: 'hole', basis: 'creative', science: 'Curiosity-driven depth',
    slots: S('l1:Entrance|l2:Tunnel|l3:Deeper|l4:Bottom'),
    structure: 'A burrow going down into a deeper question.', organize: 'Each level answers the question above and raises a new one.', importance: 'The bottom is the deepest why.', retrieve: 'Ask "why?" at each level.', subjects: ['philosophy', 'science questions', 'mysteries'], combos: ['iceberg'] },
  { id: 'icebergdepth', name: 'Iceberg Depth Chart', group: 'Process & progression', dims: ['2d'], family: 'levels', shape: 'iceberg', basis: 'creative', science: 'Depth tiers (Reddit iceberg format)',
    slots: S('l1:Tier 1 · known|l2:Tier 2|l3:Tier 3|l4:Tier 4|l5:Tier 5 · obscure'),
    structure: 'Numbered tiers sinking into dark water.', organize: 'Popular facts on top, obscure ones at the bottom.', importance: 'Bottom tiers = expert trivia.', retrieve: 'Name 3 facts per tier.', subjects: ['history', 'pop culture of a field', 'trivia'], combos: ['iceberg'] },

  // 6. Interactive & creative
  { id: 'bracket', name: 'Bracket Chart', group: 'Interactive & creative', dims: ['2d'], family: 'bracket', basis: 'creative', science: 'Pairwise comparison',
    structure: 'A tournament: items face off, winners advance.', organize: 'Pair items; the more important one advances.', importance: 'The champion is the key idea.', retrieve: 'Replay each match and justify the winner.', subjects: ['ranking theories', 'debate prep'], combos: ['tier'] },
  { id: 'bingo', name: 'Bingo Card', group: 'Interactive & creative', dims: ['2d'], family: 'grid', grid: 'bingo', basis: 'creative', science: 'Retrieval practice game',
    structure: '5 × 5 card with a free centre.', organize: 'One term per cell.', importance: 'Centre = the concept.', retrieve: 'Mark a cell when you can define it; get a line.', subjects: ['vocabulary', 'revision games'], combos: ['wordcloud'] },
  { id: 'wordcloud', name: 'Word Cloud', group: 'Interactive & creative', dims: ['2d'], family: 'cloud', basis: 'creative', science: 'Salience by size',
    structure: 'Words sized by importance.', organize: 'Key terms of the chapter.', importance: 'Bigger = more important.', retrieve: 'Define the biggest words first.', subjects: ['reading summaries', 'languages'], combos: ['bingo', 'bubble'] }
];

export const FORMAT = Object.fromEntries(FORMATS.map((f) => [f.id, f]));
