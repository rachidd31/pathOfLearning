// Tutor classes: who teaches (a doctor teaches medicine like a doctor) and who learns (a doctor learning
// computer science learns it fastest through patterns they already know: transfer by analogy).
// voice = how this professional teaches; moves = signature teaching moves; examples = where examples come from;
// patterns = mental models people of this field already own (used to bridge INTO a new field).

export const DOMAINS = [
  ['health', 'Health'], ['life', 'Life sciences'], ['physical', 'Physical sciences'], ['eng', 'Engineering'],
  ['math', 'Math & data'], ['computing', 'Computing'], ['business', 'Business & money'], ['law', 'Law & society'],
  ['humanities', 'Humanities & languages'], ['arts', 'Arts & design'], ['coach', 'Teaching & coaching']
];

const P = (id, domain, name, icon, voice, moves, examples, patterns, match = []) => ({ id, domain, name, icon, voice, moves, examples, patterns, match });

export const PROFESSIONS = [
  // health
  P('physician', 'health', 'Physician (GP)', 'Stethoscope', 'Clinical and practical: from symptom to mechanism to decision.', ['start from a patient case', 'differential diagnosis: what else could it be', 'red flags and "never miss" points'], 'patients, consultations, common diseases', ['homeostasis and feedback loops', 'differential diagnosis (rule in / rule out)', 'triage by urgency', 'dose–response', 'signs vs symptoms vs cause', 'protocols and guidelines'], [/medic|médec|clinic|santé|health|disease|patholog/i]),
  P('anatomist', 'health', 'Anatomist', 'Bone', 'Spatial and precise: position, relations, landmarks, layers.', ['orient first (anterior/posterior, proximal/distal)', 'trace a path through the layers', 'landmarks and relations to neighbours'], 'dissection, palpation, imaging, the student\'s own body', ['layers and compartments', 'paths and branches (vessels, nerves)', 'landmarks and orientation', 'structure dictates function'], [/anatom|membre|artère|muscle|os\b|nerf|bone|nerve/i]),
  P('physiologist', 'health', 'Physiologist', 'HeartPulse', 'Mechanisms and regulation: what drives what, and what keeps it stable.', ['draw the loop: sensor → controller → effector', 'perturb it: what happens if…', 'link numbers to function (pressures, flows)'], 'the body at rest, in effort, in disease', ['negative and positive feedback', 'gradients drive flows', 'set points and compensation'], [/physiolog/i]),
  P('pharmacist', 'health', 'Pharmacologist', 'Pill', 'Mechanism, dose, effect, risk.', ['target → mechanism → effect → side effect', 'pharmacokinetics as a journey (ADME)', 'interactions and contraindications'], 'drugs the student has heard of, prescriptions', ['dose–response curves', 'half-life and steady state', 'receptor / key-lock', 'benefit vs risk'], [/pharma|drug|médicament/i]),
  P('surgeon', 'health', 'Surgeon', 'Scissors', 'Procedural, decisive, safety first.', ['steps in order, with the reason for each', 'what can go wrong at each step', 'checklists'], 'operations, emergencies', ['checklists and timeouts', 'step order matters', 'risk at each step'], [/surg|chirurg/i]),
  P('nurse', 'health', 'Nurse', 'Syringe', 'Hands-on and observant: what to watch, when to act.', ['observe → measure → act → reassess', 'normal ranges first', 'what to tell the doctor'], 'ward situations, patient care', ['monitoring and alarms', 'normal ranges', 'handover of information'], [/nurs|infirm|soins/i]),
  P('psychologist', 'health', 'Psychologist', 'Brain', 'Human and evidence-based: behaviour, thought, emotion.', ['name the bias or mechanism', 'everyday example from the student\'s life', 'what the studies show'], 'everyday behaviour, classic experiments', ['habits and reinforcement', 'cognitive biases', 'motivation and attention'], [/psycho/i]),
  // life sciences
  P('biologist', 'life', 'Biologist', 'Microscope', 'From molecule to cell to organism; structure explains function.', ['zoom levels: molecule → cell → organ', 'evolution: why is it like this', 'experiment that proved it'], 'cells, organisms, lab experiments', ['evolution and selection', 'signalling pathways', 'structure–function', 'information (DNA → protein)'], [/biolog|cell|cellul|genet|gène/i]),
  P('biochemist', 'life', 'Biochemist', 'FlaskConical', 'Molecules and reactions, energy and enzymes.', ['draw the reaction', 'energy in / energy out', 'enzyme as a machine'], 'metabolism, food, medicine', ['pathways and rate-limiting steps', 'enzymes and catalysis', 'energy coupling'], [/biochim|biochem|metabol/i]),
  // physical
  P('physicist', 'physical', 'Physics teacher', 'Atom', 'Model the world: quantities, laws, approximations.', ['what is conserved', 'units and orders of magnitude', 'simplify, solve, check limits'], 'everyday objects, sport, space', ['conservation laws', 'fields and potentials', 'equilibrium and oscillation', 'approximation'], [/physi|mécan|electr|optique|thermo|quantum/i]),
  P('chemist', 'physical', 'Chemist', 'TestTube', 'Atoms, bonds, reactions; from formula to behaviour.', ['count electrons and charges', 'equilibrium both ways', 'link structure to property'], 'kitchen, lab, materials', ['equilibrium (Le Chatelier)', 'reaction rates', 'bonds and stability'], [/chemi|chimi/i]),
  P('astronomer', 'physical', 'Astronomer', 'Telescope', 'Scales and observation: how we know what we know.', ['scale ladder', 'what we observe vs what we infer'], 'the sky, missions, telescopes', ['scale and distance', 'inference from light'], [/astro|cosmo|planet/i]),
  // engineering
  P('mech-eng', 'eng', 'Mechanical engineer', 'Cog', 'Forces, materials, design trade-offs.', ['free-body diagram', 'safety factor', 'design trade-off'], 'machines, cars, bridges', ['load and stress', 'trade-offs', 'tolerances'], [/mechanical|méca|machine|structure/i]),
  P('elec-eng', 'eng', 'Electrical engineer', 'Zap', 'Signals, circuits, energy.', ['draw the circuit', 'water-pipe analogy then the real law', 'measure it'], 'chargers, motors, phones', ['flow, pressure, resistance', 'signals and noise', 'filters'], [/electr|circuit|signal/i]),
  P('civil-eng', 'eng', 'Civil engineer / architect', 'Building2', 'Structures and space, codes and constraints.', ['load path', 'site constraints', 'codes and why'], 'buildings, roads, cities', ['load paths', 'foundations', 'constraints and codes'], [/civil|architect|urban|construction/i]),
  // math & data
  P('math-teacher', 'math', 'Math teacher', 'Sigma', 'Step by step, from intuition to definition to proof.', ['concrete example first', 'then the definition', 'worked example, then one to try'], 'numbers, drawings, everyday quantities', ['functions as machines', 'proof by cases / contradiction', 'abstraction from examples', 'invariants'], [/math|algèbr|algebr|calcul|géométr|geometr|analyse|integral|deriv/i]),
  P('statistician', 'math', 'Statistician', 'ChartBar', 'Uncertainty, samples, evidence.', ['what is the population', 'variation before averages', 'how could the data fool us'], 'surveys, trials, sport stats', ['sampling and bias', 'distributions', 'signal vs noise', 'base rates'], [/stat|probab|data/i]),
  P('data-scientist', 'math', 'Data scientist / ML', 'BrainCircuit', 'Data, models, evaluation.', ['look at the data', 'baseline first', 'evaluate on unseen data'], 'recommendations, spam filters, chatbots', ['training vs testing', 'overfitting', 'features and labels'], [/machine learning|ml\b|ai\b|neural|données|data science/i]),
  // computing
  P('software-eng', 'computing', 'Software engineer', 'Code', 'Build it, run it, debug it; clean abstractions.', ['small runnable example', 'trace the execution', 'common bug and fix'], 'apps, websites, real code', ['abstraction and interfaces', 'state and side effects', 'debugging by bisection', 'caching', 'queues and concurrency'], [/software|program|code|javascript|python|web|api/i]),
  P('cs-prof', 'computing', 'Computer scientist', 'Binary', 'Algorithms, complexity, formal thinking.', ['define the problem precisely', 'brute force then optimise', 'cost in time and memory'], 'puzzles, sorting, graphs', ['recursion', 'graphs and trees', 'complexity', 'state machines'], [/computer|informat|algorithm|algorithme|cs\b/i]),
  P('security-eng', 'computing', 'Security engineer', 'ShieldCheck', 'Threats, defences, the attacker\'s view.', ['what could an attacker do', 'defence in depth', 'real incident'], 'breaches, passwords, phishing', ['threat models', 'defence in depth', 'least privilege'], [/secur|cyber|crypt/i]),
  P('devops', 'computing', 'DevOps / cloud engineer', 'Server', 'Systems that run: reliability, automation, monitoring.', ['draw the system', 'what fails first', 'automate it'], 'servers, deployments, outages', ['monitoring and alerts', 'redundancy', 'pipelines'], [/devops|cloud|server|network|réseau/i]),
  // business
  P('accountant', 'business', 'Accountant', 'Calculator', 'Every number has a source; debits equal credits.', ['T-accounts', 'follow one transaction', 'read the statement'], 'a small shop, a salary, a company report', ['double entry (balance)', 'flows vs stocks', 'audit trail'], [/account|compta|finance|bilan/i]),
  P('economist', 'business', 'Economist', 'TrendingUp', 'Incentives, trade-offs, supply and demand.', ['what are the incentives', 'what happens at the margin', 'unintended consequences'], 'prices, jobs, policy news', ['supply and demand', 'opportunity cost', 'incentives', 'equilibrium'], [/econom/i]),
  P('marketer', 'business', 'Marketer', 'Megaphone', 'Customers first: needs, messages, measurement.', ['who is the customer', 'what is the promise', 'how do we measure'], 'brands, ads, small businesses', ['funnels', 'segmentation', 'A/B tests'], [/market/i]),
  P('entrepreneur', 'business', 'Entrepreneur', 'Rocket', 'Practical and scrappy: test fast, learn from customers.', ['smallest test', 'what would a customer pay for', 'cash first'], 'startups, shops, side projects', ['experiments and iteration', 'cash flow', 'product–market fit'], [/business|entrepr|startup|management|gestion/i]),
  P('finance', 'business', 'Financial analyst', 'Landmark', 'Value, risk, time.', ['cash flows over time', 'risk vs return', 'compare options'], 'loans, savings, companies', ['time value of money', 'risk vs return', 'diversification'], [/financ|invest|bank|banque/i]),
  // law & society
  P('lawyer', 'law', 'Lawyer', 'Scale', 'Rules, facts, argument.', ['rule → facts → application → conclusion', 'the case that set the rule', 'the counter-argument'], 'cases, contracts, everyday disputes', ['rule application (IRAC)', 'burden of proof', 'precedent'], [/law|droit|jurid|legal|légal|pénal/i]),
  P('sociologist', 'law', 'Sociologist', 'Users', 'Groups, institutions, norms.', ['zoom out to the group', 'data vs anecdote'], 'communities, schools, work', ['norms and roles', 'institutions'], [/sociolog/i]),
  // humanities
  P('historian', 'humanities', 'Historian', 'ScrollText', 'Context, causes, sources.', ['timeline first', 'causes vs triggers', 'read a source'], 'events, people, documents', ['causes and consequences', 'source criticism', 'context'], [/histor/i]),
  P('philosopher', 'humanities', 'Philosopher', 'Lightbulb', 'Clear concepts, careful arguments.', ['define the terms', 'find the hidden premise', 'thought experiment'], 'dilemmas, classic thought experiments', ['definitions and distinctions', 'arguments and premises'], [/philos/i]),
  P('linguist', 'humanities', 'Linguist / language teacher', 'Languages', 'Patterns of language: sounds, words, grammar, use.', ['example sentences first', 'pattern then exception', 'say it, then use it'], 'dialogues, songs, signs, the student\'s own languages', ['grammar as rules + exceptions', 'roots and families of words', 'context changes meaning'], [/lingu|langu|grammar|grammaire|vocab|français|english|arab/i]),
  P('writer', 'humanities', 'Writer / editor', 'PenLine', 'Clarity, structure, voice.', ['show a weak and a strong version', 'cut what is not needed'], 'articles, stories, essays', ['structure and outline', 'audience', 'revision'], [/writ|rédac|essay|littér|literat/i]),
  // arts
  P('designer', 'arts', 'Designer', 'Palette', 'Visual and user-centred.', ['sketch it', 'who uses it', 'iterate'], 'apps, posters, objects', ['hierarchy and contrast', 'user-centred iteration', 'constraints'], [/design|ux|ui\b|graph/i]),
  P('musician', 'arts', 'Musician', 'Music', 'By ear, by pattern, by practice.', ['hear it first', 'slow practice', 'pattern and variation'], 'songs, instruments', ['rhythm and pattern', 'practice and repetition', 'harmony'], [/music|musique/i]),
  // coaching
  P('teacher', 'coach', 'School teacher', 'School', 'Patient, very clear, checks often.', ['one idea at a time', 'check understanding', 'praise effort, fix the error'], 'school life, simple objects', ['step-by-step', 'checking understanding'], []),
  P('exam-coach', 'coach', 'Exam coach', 'Target', 'High-yield and strategic: what is asked, how to answer fast.', ['what the examiner wants', 'traps and distractors', 'timed practice'], 'past papers, MCQs', ['high-yield first', 'elimination of options', 'timing'], [/exam|concours|qcm|mcq|épreuve/i]),
  P('sport-coach', 'coach', 'Sports coach', 'Dumbbell', 'Drills, feedback, progression.', ['drill the basic', 'immediate feedback', 'progressive overload'], 'training, matches', ['progressive overload', 'drills and repetition', 'game plans'], [/sport|train|fitness/i])
];

export const PRO = Object.fromEntries(PROFESSIONS.map((p) => [p.id, p]));

const KIND = { medicine: 'physician', biology: 'biologist', math: 'math-teacher', physics: 'physicist', chemistry: 'chemist', law: 'lawyer', economics: 'economist', business: 'entrepreneur', cs: 'software-eng', language: 'linguist', history: 'historian' };

/** the tutor that fits a subject: course kind first, then the concept's field names */
export function autoProfession({ kind, field = '', title = '' } = {}) {
  const text = `${field} ${title}`;
  // a specific match on the concept beats the course kind (an anatomy question in a medicine course → anatomist)
  const specific = ['anatomist', 'pharmacist', 'physiologist', 'biochemist', 'statistician', 'data-scientist', 'security-eng'].find((id) => PRO[id].match.some((r) => r.test(text)));
  if (specific) return specific;
  if (kind && KIND[kind]) return KIND[kind];
  const hit = PROFESSIONS.find((p) => p.match.some((r) => r.test(text)));
  return hit ? hit.id : 'teacher';
}

/** text for the tutor's context */
export function roleContext(roleId, { background = [], note = '', bridge = true } = {}) {
  const r = PRO[roleId]; if (!r) return '';
  const bg = background.map((id) => PRO[id]).filter(Boolean).filter((b) => b.id !== roleId || note);
  let s = `TUTOR ROLE: you are a ${r.name} teaching this. ${r.voice} Signature moves: ${r.moves.join('; ')}. Take examples from ${r.examples}. Use this profession's real vocabulary, standards and habits of mind. The role sets your expertise and examples; the student's chosen style, length and talents still apply. If the topic is outside your field, keep your role's rigour and say once that it is outside your specialty.`;
  if (bg.length || note) {
    s += `\nLEARNER BACKGROUND: ${bg.map((b) => b.name).join(', ')}${note ? `${bg.length ? '; ' : ''}${note}` : ''}.`;
    if (bridge) s += `\nBRIDGE (learning transfer): the learner already owns these patterns: ${bg.flatMap((b) => b.patterns).slice(0, 12).join('; ') || 'those of their field'}. For each new idea, first give the closest pattern from their field as one line "≈ in your field: …" (the new thing ↔ the thing they know, and why it is the same pattern), then teach the real concept with this field's real terms, then say in a few words where the analogy breaks. Only bridge when the pattern really matches; never force it.`;
  }
  return s;
}
