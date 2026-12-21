// Demo data for the 5 example questions on the welcome screen.
// Used only when no model answers (no API key): the demo tutor (./tutor.js) serves chat turns,
// concept cards, roadmaps, maps, lens cards, explanations and review questions from here.
// Each topic: match (words in the student's message), concept (same shape as generateConcept builds),
// steps (one teaching turn per route stop), opening (first reply + choices), remember (facts to store).

const svg = (s) => s.replace(/\s+/g, ' ').trim();

export const TOPICS = [
  {
    key: 'calculus', match: ['calculus'], destination: 'Calculus',
    opening: { text: 'Calculus. Two ideas: **how fast** things change, and **how much** piles up. How?', choices: ['From zero, step by step', 'Start with a real example', 'Give me the big picture'] },
    remember: [{ type: 'background', text: 'Starting calculus from zero' }],
    steps: [
      { id: 'rates-of-change', title: 'Rates of change', delta: 'speed = change ÷ time', text: 'A car goes 120 km in 2 hours. Average speed: \\( \\frac{120}{2} = 60 \\) km/h.\n\nThat is a **rate of change**: how much one thing changes per unit of another.\n\n- Steep road → big rate\n- Flat road → rate 0\n\nCalculus asks: what is the rate **at one instant**, not over 2 hours?', check: 'A bottle fills 3 L in 6 minutes. Rate?' },
      { id: 'limits', title: 'Limits', delta: 'zoom in until the gap vanishes', text: 'To get speed at one instant, shrink the time window: 1 h, 1 min, 1 s, 0.001 s…\n\nThe averages settle on one number. That number is the **limit**.\n\n\\[ v = \\lim_{h \\to 0} \\frac{d(t+h)-d(t)}{h} \\]\n\nYou never divide by zero: you watch where the values *head*.', check: 'Why can’t we just put h = 0?' },
      { id: 'derivatives', title: 'Derivatives', delta: 'the instant rate = slope of the curve', text: 'The limit above has a name: the **derivative**. On a graph it is the **slope of the tangent** at a point.\n\nRule you will use most: \\( (x^n)\' = n\\,x^{n-1} \\).\n\nSo if \\( d(t) = t^2 \\), speed is \\( 2t \\): at t = 3 s, speed = 6.', check: 'Derivative of x³?' },
      { id: 'integrals', title: 'Integrals', delta: 'add up thin slices = area', text: 'Now the reverse: you know the speed at every instant. How far did you go?\n\nCut time into thin slices, multiply speed × tiny time, add them all. That sum is the **integral** = the **area under the curve**.\n\n\\[ \\int_0^3 2t\\,dt = 9 \\]\n\nDerivative and integral undo each other: that is the **Fundamental Theorem of Calculus**.', check: 'Area under y = 2 from x = 0 to 5?' }
    ]
  },
  {
    key: 'entropy', match: ['entropy'], destination: 'Entropy',
    opening: { text: 'Entropy, through football. How?', choices: ['From zero, step by step', 'Football first, then the physics', 'Just the big idea'] },
    remember: [{ type: 'interest', text: 'Football' }],
    steps: [
      { id: 'microstates', title: 'Microstates', delta: 'count the ways', text: 'Picture the 22 players before kick-off: one exact formation. After 10 minutes of play: they are *everywhere*.\n\nWhy? There is **one** way to stand in formation and **millions** of ways to be scattered.\n\nEach exact arrangement = a **microstate**. "Scattered" = a **macrostate** made of a huge number of microstates.', check: 'Which macrostate has more microstates: "all players in one box" or "spread over the pitch"?' },
      { id: 'boltzmann', title: 'Boltzmann’s formula', delta: 'S = k ln W', text: 'Entropy counts those ways:\n\n\\[ S = k_B \\ln W \\]\n\n- \\( W \\) = number of microstates\n- \\( \\ln \\) makes it add up nicely: two systems → entropies **add**\n- \\( k_B \\approx 1.38\\times10^{-23} \\) J/K turns the count into physics units', check: 'If W doubles, does S double?' },
      { id: 'second-law', title: 'The second law', delta: 'isolated systems drift to more ways', text: '**Second law:** in an isolated system, entropy does not go down.\n\nNot a force pushing it: just odds. Messy states are so much more numerous that the system almost surely ends in one.\n\nThat is why heat flows hot → cold and why time has a direction.', check: 'Can a room’s air gather itself in one corner?' },
      { id: 'everyday-entropy', title: 'Entropy in real life', delta: 'melting, mixing, engines, information', text: 'You see it daily:\n\n- Ice melts in a warm drink\n- Milk mixes into coffee, never un-mixes\n- No engine turns heat into work at 100%\n- Shannon (1948): the same formula measures **information**, how surprising a message is\n\nTo **lower** entropy locally (a fridge, a tidy room), you pay with energy and raise it elsewhere.', check: 'A fridge makes its inside colder. Does it break the second law?' }
    ],
    concept: {
      father: 'Physics', parentGroup: 'Thermodynamics', title: 'Entropy', tagline: 'A count of how many ways a system can be arranged; the most numerous wins.',
      etymology: { word: 'Entropy', origin: 'Greek en- "in" + tropē "a turning, transformation". Coined by Rudolf Clausius in 1865.', insight: 'Clausius wanted a word for the "transformation content" of energy, built to sound like "energy".' },
      history: [{ year: '1824', note: 'Sadi Carnot studies the limits of heat engines.' }, { year: '1865', note: 'Clausius names entropy and states the second law with it.' }, { year: '1877', note: 'Boltzmann links it to counting: S = k log W.' }, { year: '1948', note: 'Shannon uses the same math for information.' }],
      eli5: 'Shake a box of red and blue marbles. They mix and never sort themselves again. There are far more mixed arrangements than sorted ones, so mixed is what you get. Entropy is the count of those arrangements.',
      analogies: [{ domain: 'Football', text: 'One way to line up in formation, millions of ways to be scattered after kick-off: the match drifts to scattered.' }, { domain: 'Bedroom', text: 'A tidy room has few "correct" places for things; a messy room has countless. Without effort, it gets messy.' }],
      category: 'A statistical law: systems move toward the macrostate with the most microstates.',
      mapNodes: [
        { label: 'Microstates', desc: 'Exact arrangements vs the overall picture.', subs: ['Microstate vs macrostate', 'Counting arrangements', 'Why messy is likely', 'Coins and dice'] },
        { label: 'Boltzmann’s formula', desc: 'S = k ln W turns counting into physics.', subs: ['W = number of ways', 'Why a logarithm', 'Units: J/K', 'Entropies add'] },
        { label: 'Second law', desc: 'Isolated systems never lose entropy.', subs: ['Isolated systems', 'Heat flows hot to cold', 'Irreversibility', 'Arrow of time'] },
        { label: 'Entropy in real life', desc: 'Melting, mixing, engines, information.', subs: ['Melting and mixing', 'Engine efficiency', 'Fridges pay energy', 'Shannon entropy'] }
      ],
      simulation: {
        prompt: 'Gas in the left half of a box. The wall is removed.',
        svg: svg(`<svg viewBox='0 0 260 175' xmlns='http://www.w3.org/2000/svg'><rect x='10' y='20' width='240' height='120' fill='none' stroke='#000' stroke-width='3'/><line x1='130' y1='20' x2='130' y2='140' stroke='#2563EB' stroke-width='3' stroke-dasharray='6 5'/>${[[30,40],[60,55],[95,35],[45,80],[80,95],[110,70],[35,120],[70,125],[105,110],[55,100],[90,60],[115,125]].map(([x,y])=>`<circle cx='${x}' cy='${y}' r='6' fill='#FACC15' stroke='#000' stroke-width='2'/>`).join('')}<text x='130' y='160' font-size='12' text-anchor='middle' font-family='monospace'>wall removed →</text></svg>`),
        question: 'After a minute, where is the gas most likely to be?', options: ['Still all on the left', 'Spread evenly in the whole box', 'All on the right'], correct: 'Spread evenly in the whole box'
      }
    }
  },
  {
    key: 'sql-joins', match: ['sql', 'join'], destination: 'SQL Joins',
    opening: { text: 'SQL joins, for your analyst job. How?', choices: ['From zero, step by step', 'Show me a real query', 'Only the join types'] },
    remember: [{ type: 'background', text: 'Works (or wants to work) as a data analyst' }],
    steps: [
      { id: 'keys', title: 'Keys', delta: 'tables link through ids', text: 'Two tables:\n\n- **customers**(id, name)\n- **orders**(id, customer_id, total)\n\ncustomers.id is the **primary key**. orders.customer_id is a **foreign key**: it points to a customer. One customer → many orders.\n\nA join = matching rows on those keys.', check: 'Why link with customer_id and not the customer’s name?' },
      { id: 'inner-join', title: 'INNER JOIN', delta: 'keep only matches', text: 'SELECT c.name, o.total\nFROM customers c\nJOIN orders o ON o.customer_id = c.id;\n\nJOIN = INNER JOIN: a row appears only if **both** sides match. Customers with no orders disappear.', check: 'Ali has no orders. Is he in the result?' },
      { id: 'left-join', title: 'LEFT JOIN', delta: 'keep every row on the left', text: 'SELECT c.name, o.total\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id;\n\nEvery customer stays. No match → o.total is **NULL**.\n\nAnalyst trick: find customers who never ordered:\n... WHERE o.id IS NULL;', check: 'What does WHERE o.id IS NULL return after a LEFT JOIN?' },
      { id: 'analyst-joins', title: 'Joins at work', delta: 'aggregate after joining, watch duplicates', text: 'Revenue per customer:\n\nSELECT c.name, SUM(o.total) AS revenue\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nGROUP BY c.name;\n\n**Trap:** joining two "many" tables (orders and payments) multiplies rows and inflates sums. Aggregate first, then join.', check: 'Revenue looks 3× too big after a join. First suspect?' }
    ],
    concept: {
      father: 'Computer Science', parentGroup: 'Databases', title: 'SQL Joins', tagline: 'Combining rows from two tables by matching a key.',
      etymology: { word: 'Join', origin: 'Latin iungere "to yoke together", via Old French joindre.', insight: 'A join yokes two tables together on a shared key.' },
      history: [{ year: '1970', note: 'Edgar F. Codd (IBM) publishes the relational model.' }, { year: '1974', note: 'Chamberlin and Boyce design SEQUEL, later SQL.' }, { year: '1986', note: 'SQL becomes an ANSI standard.' }, { year: '1992', note: 'SQL-92 adds the explicit JOIN … ON syntax used today.' }],
      eli5: 'You have a list of people and a list of orders with a person number on each. A join puts each order next to the right person by matching the numbers.',
      analogies: [{ domain: 'Wedding', text: 'Guest list + seating chart, matched by guest number: INNER shows seated guests, LEFT shows every guest, seated or not.' }, { domain: 'Football', text: 'Players table + goals table on player_id: a LEFT JOIN still lists players who never scored.' }],
      category: 'An operation from relational algebra: combining two sets on a matching condition.',
      mapNodes: [
        { label: 'Keys', desc: 'Primary and foreign keys link tables.', subs: ['Primary key', 'Foreign key', 'One-to-many', 'Why ids, not names'] },
        { label: 'INNER JOIN', desc: 'Only rows that match on both sides.', subs: ['ON condition', 'Table aliases', 'Joining 3 tables', 'Lost rows'] },
        { label: 'LEFT JOIN', desc: 'Keep every row of the left table.', subs: ['NULLs for no match', 'Find missing rows', 'RIGHT = flipped LEFT', 'FULL OUTER JOIN'] },
        { label: 'Joins at work', desc: 'Aggregates, duplicates, performance.', subs: ['GROUP BY after join', 'Fan-out duplicates', 'Self-join', 'Indexes on keys'] }
      ],
      simulation: {
        prompt: 'customers and orders, linked by customer_id.',
        svg: svg(`<svg viewBox='0 0 260 175' xmlns='http://www.w3.org/2000/svg' font-family='monospace' font-size='11'><rect x='10' y='20' width='100' height='120' fill='#fff' stroke='#000' stroke-width='3'/><rect x='10' y='20' width='100' height='22' fill='#FACC15' stroke='#000' stroke-width='3'/><text x='18' y='36' font-weight='bold'>customers</text><text x='18' y='62'>1 Sara</text><text x='18' y='88'>2 Omar</text><text x='18' y='114'>3 Ali</text><rect x='150' y='20' width='100' height='120' fill='#fff' stroke='#000' stroke-width='3'/><rect x='150' y='20' width='100' height='22' fill='#2563EB' stroke='#000' stroke-width='3'/><text x='158' y='36' fill='#fff' font-weight='bold'>orders</text><text x='158' y='62'>#7 → 1</text><text x='158' y='88'>#8 → 1</text><text x='158' y='114'>#9 → 2</text><line x1='110' y1='58' x2='150' y2='58' stroke='#000' stroke-width='2'/><line x1='110' y1='58' x2='150' y2='84' stroke='#000' stroke-width='2'/><line x1='110' y1='84' x2='150' y2='110' stroke='#000' stroke-width='2'/><text x='130' y='160' text-anchor='middle'>Ali has no orders</text></svg>`),
        question: 'Which join still shows Ali?', options: ['INNER JOIN', 'customers LEFT JOIN orders', 'orders LEFT JOIN customers'], correct: 'customers LEFT JOIN orders'
      }
    }
  },
  {
    key: 'probability', match: ['probability', 'probabilit'], destination: 'Probability',
    opening: { text: 'Probability exam in 2 weeks. Plan: 4 blocks, 3 days each, last 2 days past papers. How?', choices: ['Start block 1 now', 'Test my level first', 'Show the full plan'] },
    remember: [{ type: 'background', text: 'Probability exam in 2 weeks' }],
    steps: [
      { id: 'sample-spaces', title: 'Counting', delta: 'list outcomes, count them', text: '**Days 1–3.** Probability of an event = favourable outcomes ÷ all outcomes (when all are equally likely).\n\nTwo dice: 6 × 6 = **36** outcomes. Sum = 7: (1,6) (2,5) (3,4) (4,3) (5,2) (6,1) → 6 outcomes.\n\n\\[ P(7) = \\frac{6}{36} = \\frac{1}{6} \\]\n\nCounting tools: permutations (order matters), combinations \\( \\binom{n}{k} \\) (order doesn’t).', check: 'How many 3-person teams from 10 people?' },
      { id: 'rules', title: 'Rules', delta: 'complement, OR, AND, given', text: '**Days 4–6.** The four rules that solve most exam questions:\n\n- Complement: \\( P(\\text{not }A) = 1 - P(A) \\)\n- OR: \\( P(A\\cup B) = P(A)+P(B)-P(A\\cap B) \\)\n- AND (independent): \\( P(A\\cap B) = P(A)P(B) \\)\n- Given: \\( P(A\\mid B) = \\frac{P(A\\cap B)}{P(B)} \\)\n\nExam tip: "at least one" → use the complement.', check: 'P(at least one six in 3 rolls)?' },
      { id: 'bayes', title: 'Bayes’ theorem', delta: 'flip the condition', text: '**Days 7–9.** A test is 99% accurate; the disease hits 1 in 1000. You test positive. Chance you are sick?\n\n\\[ P(S\\mid +) = \\frac{P(+\\mid S)P(S)}{P(+)} \\approx 9\\% \\]\n\nMost positives come from the 999 healthy people. Always draw the **tree** first.', check: 'Why is the answer so low?' },
      { id: 'random-variables', title: 'Random variables', delta: 'expected value, variance, distributions', text: '**Days 10–12.** A random variable gives a number to each outcome.\n\n- Expected value \\( E[X] = \\sum x\\,p(x) \\): the long-run average\n- Variance: how spread out\n- **Binomial**: n tries, success p: \\( P(k) = \\binom{n}{k}p^k(1-p)^{n-k} \\)\n- **Normal**: the bell curve\n\n**Days 13–14:** two timed past papers, then fix every mistake.', check: 'E[X] for one fair die?' }
    ],
    concept: {
      father: 'Mathematics', parentGroup: 'Statistics', title: 'Probability', tagline: 'A number from 0 to 1 for how likely something is.',
      etymology: { word: 'Probability', origin: 'Latin probabilis "credible, provable", from probare "to test".', insight: 'Originally "worth believing"; the math made the belief measurable.' },
      history: [{ year: '1654', note: 'Pascal and Fermat solve a gambling problem by letter.' }, { year: '1713', note: 'Jacob Bernoulli proves the law of large numbers.' }, { year: '1763', note: 'Bayes’ essay on inverse probability is published.' }, { year: '1933', note: 'Kolmogorov gives the axioms used today.' }],
      eli5: 'Probability says how often something would happen if you tried many times. A fair coin lands heads about half the time, so P(heads) = 1/2.',
      analogies: [{ domain: 'Football', text: 'A penalty taker who scores 80 of 100 has about 0.8 chance on the next one.' }, { domain: 'Weather', text: '"70% rain" means: on days like this, it rained about 7 times out of 10.' }],
      category: 'A measure on a set of outcomes: a function from events to [0, 1].',
      mapNodes: [
        { label: 'Counting', desc: 'Outcomes, events, permutations, combinations.', subs: ['Sample space', 'Events', 'Permutations', 'Combinations'] },
        { label: 'Rules', desc: 'Complement, OR, AND, conditional.', subs: ['Complement rule', 'Addition rule', 'Independence', 'Conditional probability'] },
        { label: 'Bayes’ theorem', desc: 'Update a belief with evidence.', subs: ['Tree diagrams', 'Base rates', 'Medical test trap', 'The formula'] },
        { label: 'Random variables', desc: 'Numbers with chances attached.', subs: ['Expected value', 'Variance', 'Binomial', 'Normal'] }
      ],
      simulation: {
        prompt: 'All 36 outcomes of two dice; the sum-7 diagonal is marked.',
        svg: svg(`<svg viewBox='0 0 260 175' xmlns='http://www.w3.org/2000/svg'>${Array.from({ length: 36 }, (_, k) => { const i = k % 6, j = Math.floor(k / 6); const hit = i + j === 5; return `<rect x='${70 + i * 20}' y='${15 + j * 20}' width='18' height='18' fill='${hit ? '#FACC15' : '#fff'}' stroke='#000' stroke-width='${hit ? 2.5 : 1}'/>`; }).join('')}<text x='130' y='150' font-size='12' text-anchor='middle' font-family='monospace'>sum = 7: 6 of 36</text></svg>`),
        question: 'Two dice: probability the sum is 7?', options: ['1/6', '1/12', '7/36'], correct: '1/6'
      }
    }
  },
  {
    key: 'emc2', match: ['mc²', 'mc2', 'mc^2', 'e = mc', 'e=mc', 'mass-energy', 'mass–energy'], destination: 'Mass–energy equivalence',
    opening: { text: 'E = mc². Intuition first. How?', choices: ['Intuition, step by step', 'Where we see it in real life', 'Just the key idea'] },
    remember: [{ type: 'preference', text: 'Wants intuition before math' }],
    steps: [
      { id: 'mass-is-energy', title: 'Mass is energy', delta: 'a body at rest still holds energy', text: 'Old view: mass and energy are different things.\n\nEinstein (1905): heat a cup of tea and it gets a tiny bit **heavier**. Energy has mass; mass is a very packed form of energy.\n\n\\[ E = mc^2 \\] = the energy a body has **just by existing**, at rest.', check: 'Does a hot cup weigh more than the same cup cold?' },
      { id: 'why-c-squared', title: 'Why c²', delta: 'a huge conversion factor', text: '\\( c \\) = speed of light ≈ \\( 3\\times10^8 \\) m/s, so \\( c^2 \\approx 9\\times10^{16} \\).\n\nIt is a **conversion rate** between kg and joules, and it is enormous:\n\n1 gram → \\( 0.001 \\times 9\\times10^{16} = 9\\times10^{13} \\) J ≈ a 20-kiloton bomb.\n\nUnits check: kg·(m/s)² = joule ✔', check: 'Why don’t we notice mass changes in daily life?' },
      { id: 'where-it-shows', title: 'Where we see it', delta: 'stars, reactors, PET scans', text: '- **The Sun** fuses hydrogen into helium; the helium is ~0.7% lighter. That missing mass is sunlight.\n- **Nuclear plants**: split uranium; pieces weigh slightly less; the difference is heat.\n- **PET scans**: an electron meets a positron, both vanish, two gamma rays appear with exactly \\( 2mc^2 \\).', check: 'Where does the Sun’s energy come from, in mass terms?' },
      { id: 'myths', title: 'Common myths', delta: 'what E = mc² does NOT say', text: 'Myths to drop:\n\n- "Mass turns into pure energy" → in fission only ~0.1% of mass is released; the rest stays matter.\n- "It only works for nukes" → chemistry obeys it too; the change is just too small to weigh.\n- "It is the whole story" → for moving things: \\( E^2 = (pc)^2 + (mc^2)^2 \\).', check: 'Light has no mass. Can it still carry energy?' }
    ],
    concept: {
      father: 'Physics', parentGroup: 'Special relativity', title: 'Mass–energy equivalence', tagline: 'Mass is a form of energy: E = mc².',
      etymology: { word: 'Energy', origin: 'Greek energeia "activity, being at work", from en- "in" + ergon "work".', insight: 'Energy is "work stored inside"; Einstein showed mass is part of that store.' },
      history: [{ year: '1905', note: 'Einstein: "Does the inertia of a body depend upon its energy content?"' }, { year: '1932', note: 'Cockcroft and Walton split lithium; the mass loss matches the energy.' }, { year: '1938', note: 'Fission discovered (Hahn, Strassmann); explained by Meitner and Frisch.' }, { year: '1945', note: 'First nuclear reactors and weapons show the scale of c².' }],
      eli5: 'Everything with mass is like a tightly packed battery. E = mc² tells how much energy is packed inside: a lot, because c² is huge.',
      analogies: [{ domain: 'Money', text: 'Mass is like gold and energy like cash: always exchangeable, and c² is the exchange rate.' }, { domain: 'Football', text: 'A ball at rest already "has" energy in its mass, like a player standing still who could still sprint.' }],
      category: 'A conservation law: mass and energy are one conserved quantity in two forms.',
      mapNodes: [
        { label: 'Mass is energy', desc: 'Rest energy and the 1905 idea.', subs: ['Rest energy', 'Hot tea weighs more', 'One conserved quantity', '1905 paper'] },
        { label: 'Why c²', desc: 'The conversion factor and its size.', subs: ['Speed of light', 'Units check', '1 gram = 9×10¹³ J', 'Why we don’t notice'] },
        { label: 'Where we see it', desc: 'Sun, reactors, particle physics.', subs: ['Fusion in the Sun', 'Fission', 'Binding energy', 'Annihilation / PET'] },
        { label: 'Common myths', desc: 'What the equation does not say.', subs: ['Not all mass converts', 'Chemistry too', 'Moving bodies', 'Light has no mass'] }
      ],
      simulation: {
        prompt: 'A balance: 1 gram of mass on one side, its energy on the other.',
        svg: svg(`<svg viewBox='0 0 260 175' xmlns='http://www.w3.org/2000/svg' font-family='monospace'><line x1='130' y1='40' x2='130' y2='140' stroke='#000' stroke-width='4'/><polygon points='105,150 155,150 130,135' fill='#000'/><line x1='50' y1='50' x2='210' y2='50' stroke='#000' stroke-width='4'/><line x1='60' y1='50' x2='60' y2='80' stroke='#000' stroke-width='2'/><line x1='200' y1='50' x2='200' y2='80' stroke='#000' stroke-width='2'/><rect x='35' y='80' width='50' height='26' fill='#FACC15' stroke='#000' stroke-width='3'/><text x='60' y='98' font-size='12' text-anchor='middle'>1 g</text><rect x='160' y='80' width='80' height='26' fill='#2563EB' stroke='#000' stroke-width='3'/><text x='200' y='98' font-size='11' fill='#fff' text-anchor='middle'>? joules</text><text x='130' y='170' font-size='12' text-anchor='middle'>E = m × c²</text></svg>`),
        question: 'Fully converted, 1 gram gives about…', options: ['9 J', '9 × 10³ J', '9 × 10¹³ J'], correct: '9 × 10¹³ J'
      }
    }
  }
];

export const findTopic = (text) => { const t = String(text || '').toLowerCase(); return TOPICS.find((x) => x.match.some((m) => t.includes(m))) || null; };
export const topicByTitle = (prompt) => { const p = String(prompt || '').toLowerCase(); return TOPICS.find((x) => p.includes('"' + x.destination.toLowerCase() + '"') || (x.concept && p.includes('"' + x.concept.title.toLowerCase() + '"'))) || findTopic(p); };
