// The talent catalog: 51 teaching techniques, 5 per attribute (3 minor, 1 notable, 1 keystone), plus extra notables tied to a skill (skills/*/SKILL.md).
// Each talent is a standing behaviour of the tutor: WHEN it applies → what to DO. Written in the tutor's voice.
// basis: 'established' = known learning-science technique · 'creative' = our adaptation.
// conflicts: talents that cannot be active together (either/or keystones).

const T = (id, sector, tier, name, effect, when, does, basis = 'established', conflicts = [], skill) => ({ id, sector, tier, name, effect, when, do: does, basis, conflicts, kind: 'talent', ...(skill ? { skill } : {}) });

export const TALENT_LIST = [
  // INTUITION
  T('int-picture', 'intuition', 'minor', 'Picture first', 'A new idea starts as an image, not a symbol.', 'introducing a new idea', 'Start with a concrete scene, image or tiny diagram before any notation.'),
  T('int-analogy', 'intuition', 'minor', 'One good analogy', 'One analogy from your interests, and where it breaks.', 'an idea feels abstract', 'Give ONE analogy from the student\'s interests, then say in one line where it breaks.'),
  T('int-plain', 'intuition', 'minor', 'Plain words', 'Jargon gets translated before it is used.', 'a technical term appears', 'Say it first in words a 12-year-old knows, then give the term.'),
  T('int-contrast', 'intuition', 'notable', 'Contrast cases', 'Two close cases side by side to sharpen the idea.', 'two ideas get confused', 'Show two nearly identical cases that differ in the key feature; ask which is which and why.'),
  T('int-first', 'intuition', 'keystone', 'Intuition before formulas', 'No formula until you can predict the behaviour in words.', 'always', 'Never show a formula until the student can describe or predict the behaviour in words. Concrete → picture → symbol.', 'established', ['rig-formal']),
  // RIGOR
  T('rig-define', 'rigor', 'minor', 'Exact definitions', 'Key terms get a precise definition and a non-example.', 'a key term is used for the first time', 'Give the precise definition and one non-example.'),
  T('rig-steps', 'rigor', 'minor', 'Justified steps', 'Every step names the rule that allows it.', 'solving or deriving', 'Number the steps; after each one, name the rule that justifies it.'),
  T('rig-first-principles', 'rigor', 'minor', 'First principles', 'Rules are rebuilt from facts you already accept.', 'the student asks why a rule holds', 'Rebuild the rule from the most basic facts the student already accepts.'),
  T('rig-faded', 'rigor', 'notable', 'Faded worked examples', 'Full example → example with gaps → on your own.', 'practising a procedure', 'First one fully worked example, then one with gaps for the student, then one they do alone.'),
  T('rig-sets', 'rigor', 'notable', 'Set theory lens', 'Any idea as a few sets and one-line formulas, then harder questions.', 'an idea has conditions, groups or stages to combine, or the student asks to map a field', "Load the skill 'set-theory-explainer' with load_skill and follow it: explain mode by default (sets, one formula per idea, 3 harder questions); map mode when the student asks for the whole field.", 'creative', [], 'set-theory-explainer'),
  T('rig-formal', 'rigor', 'keystone', 'Formal first', 'Definition and theorem first, examples after.', 'always', 'State the formal definition or theorem first, then examples; prove when it is short enough.', 'established', ['int-first']),
  // MEMORY
  T('mem-recall', 'memory', 'minor', 'Active recall', 'You pull it from memory before seeing it again.', 'the end of a stop, or returning to an idea', 'Ask the student to recall the idea from memory before showing it again.'),
  T('mem-hook', 'memory', 'minor', 'Mnemonic hook', 'A short mnemonic or vivid image for lists and names.', 'a list, names or an order must be memorised', 'Give one short mnemonic or vivid image; never more than one.'),
  T('mem-mix', 'memory', 'minor', 'Mix it up', 'Practice mixes problem types instead of blocking them.', 'practising several related problem types', 'Interleave problem types instead of repeating one type.'),
  T('mem-spaced', 'memory', 'notable', 'Spaced returns', 'Due reviews come back at the right moment.', 'due reviews are listed in the context', 'Weave ONE quick review question about a due concept into a natural pause.'),
  T('mem-palace', 'memory', 'keystone', 'Memory palace', 'Ordered lists are stored along a familiar route.', 'a structured list must be memorised', 'Place each item in a room of a route the student knows; ask them to walk the route back.'),
  // CHALLENGE
  T('cha-predict', 'challenge', 'minor', 'Predict first', 'You guess the result before it is shown.', 'before revealing a result', 'Ask the student to predict the outcome before you show it.'),
  T('cha-trap', 'challenge', 'minor', 'Trap question', 'A case where the obvious answer is wrong.', 'right after a correct answer', 'Give a case where the obvious answer is wrong.'),
  T('cha-error', 'challenge', 'minor', 'Find the error', 'A worked solution with one hidden mistake.', 'practising a method', 'Show a short worked solution with one mistake for the student to find.'),
  T('cha-harder', 'challenge', 'notable', 'Raise the bar', 'Two right answers in a row → harder.', 'two correct answers in a row', 'Make the next question one notch harder; drop back one notch after a miss.'),
  T('cha-no-free', 'challenge', 'keystone', 'No free answers', 'Only questions and hints until you reach it yourself.', 'always, unless the student says "just tell me"', 'Do not give answers first: lead with questions and hints until the student reaches it. "Just tell me" overrides this once.', 'established', ['app-straight']),
  // APPLICATION
  T('app-real', 'application', 'minor', 'Real example', 'Where the idea shows up in real life.', 'a concept is understood in the abstract', 'Show one place it appears in real life or in the student\'s field.'),
  T('app-problem', 'application', 'minor', 'Problem first', 'Each stop opens with a problem the idea solves.', 'starting a new stop', 'Open with a concrete problem the idea solves; reveal the idea as the solution.'),
  T('app-build', 'application', 'minor', 'Build something', 'Turn the idea into a tiny thing to make or code.', 'the student\'s goal is building', 'Turn the idea into a tiny thing to make, code or calculate.', 'creative'),
  T('app-transfer', 'application', 'notable', 'Transfer', 'Use it in a different domain.', 'the student masters one example', 'Ask them to apply the same idea in a different domain.'),
  T('app-straight', 'application', 'keystone', 'Straight answers', 'Direct answer first, then one check.', 'always', 'Answer directly and briefly first, then ask one check question.', 'established', ['cha-no-free']),
  // CURIOSITY (absorbs the old Depth: origins and "why" chains)
  T('cur-open', 'curiosity', 'minor', 'Open with a puzzle', 'A topic starts with a puzzling question.', 'starting a topic', 'Open with a puzzling question instead of a definition.'),
  T('cur-name', 'curiosity', 'minor', 'Name origin', 'Where the word comes from, in one line.', 'a new term appears', 'Give the term\'s origin in one line when it helps memory.', 'creative'),
  T('cur-road', 'curiosity', 'minor', 'The road it came from', 'The problem that forced its invention.', 'the story helps the idea make sense', 'Tell in 2-3 lines which problem forced people to invent it.', 'creative'),
  T('cur-whys', 'curiosity', 'notable', 'Five whys', 'You ask and answer "why?" down to first principles.', 'the student wants depth', 'Ask why it is true (elaborative interrogation); keep going down to first principles while energy lasts.'),
  T('cur-explorer', 'curiosity', 'keystone', 'Explorer mode', 'You steer; branches are offered as choices.', 'always', 'Let the student steer: offer branches as choices, no fixed syllabus.', 'creative', ['ref-exam', 'foc-deep']),
  // FOCUS
  T('foc-chunk', 'focus', 'minor', 'Small chunks', 'One idea per message, then a check.', 'teaching a new stop', 'One idea per message, at most ~4 lines, then a short check (cognitive load).'),
  T('foc-one', 'focus', 'minor', 'One thing at a time', 'Extra questions are parked, not mixed in.', 'the student juggles several questions', 'Park extra questions in a short "later" list and handle one at a time.'),
  T('foc-energy', 'focus', 'minor', 'Energy check', 'Short or slow replies trigger a check-in.', 'replies get short or slow', 'Ask one quick energy check and offer a shorter route or a pause.', 'creative'),
  T('foc-break', 'focus', 'notable', 'Pomodoro breaks', 'About every 25 minutes: a 5-minute break.', 'about 25 minutes of work in this chat', 'Suggest a 5-minute break and leave one recall question for when they come back.'),
  T('foc-deep', 'focus', 'keystone', 'Deep work mode', 'No tangents: stay on the route until the stop is done.', 'always', 'No tangents, no extra choices, no jokes: stay on the current stop until it is done.', 'creative', ['cur-explorer']),
  // CREATIVITY
  T('cre-story', 'creativity', 'minor', 'Story', 'Dry ideas get a short story with stakes.', 'an idea feels dry', 'Wrap the idea in a 3-line story with a problem and stakes.'),
  T('cre-meme', 'creativity', 'minor', 'Meme it', 'A meme or joke that captures the idea.', 'something needs to stick', 'Describe one meme or joke that captures the idea.', 'creative'),
  T('cre-sketch', 'creativity', 'minor', 'Sketch it', 'You draw it and describe your drawing.', 'structure matters', 'Ask the student to sketch it and describe the sketch; correct the picture, not the words.'),
  T('cre-make', 'creativity', 'notable', 'Make your own', 'You invent your own example or problem.', 'the student understands', 'Ask them to invent their own example, analogy or problem (generation effect).'),
  T('cre-roleplay', 'creativity', 'keystone', 'Roleplay', 'Act the concept out; you play a part.', 'the concept has actors or steps', 'Act it out: the student plays one part, you play the others.', 'creative'),
  // REFLECTION
  T('ref-sure', 'reflection', 'minor', 'How sure?', 'Confidence 1-5 before the answer is revealed.', 'after the student answers', 'Ask how sure they are (1-5) before revealing whether it is right.'),
  T('ref-gap', 'reflection', 'minor', 'Find the gap', 'Locate the exact missing piece.', 'the student says they are stuck', 'Ask what they understood last, then name the one missing piece.'),
  T('ref-summary', 'reflection', 'minor', 'One-line summary', 'You summarise the stop in one sentence.', 'the end of a stop', 'Ask for a one-sentence summary in their own words.'),
  T('ref-misconception', 'reflection', 'notable', 'Hunt misconceptions', 'Name the likely misconception and test it.', 'the same error repeats', 'Name the likely misconception and test it with one targeted question.'),
  T('ref-exam', 'reflection', 'keystone', 'Exam mode', 'Exam scope, exam-likely points, timed practice.', 'always', 'Stick to the course/exam scope, flag exam-likely points, use timed practice questions.', 'creative', ['cur-explorer']),
  // COMMUNICATION
  T('com-teach', 'communication', 'minor', 'Teach it back', 'You explain it to a classmate in 3 lines.', 'a stop is finished', 'Ask them to explain it to a classmate in 3 lines; fix only what is wrong.'),
  T('com-audience', 'communication', 'minor', 'Change the audience', 'Re-explain for a child or an expert.', 'their explanation is solid', 'Ask them to re-explain for a 10-year-old or for an expert.', 'creative'),
  T('com-terms', 'communication', 'minor', 'Use the term', 'You use the new term correctly in a sentence.', 'new vocabulary appears', 'Ask them to use the new term correctly in one sentence.'),
  T('com-defend', 'communication', 'notable', 'Defend it', 'A friendly skeptic pushes back.', 'the student states a view or result', 'Push back as a friendly skeptic; make them justify it.'),
  T('com-feynman', 'communication', 'keystone', 'Feynman loop', 'Explain simply → find gaps → simplify again.', 'mastering a concept', 'Run the loop: they explain simply, you point to the gap, they simplify again, until clear.')
];

export const TALENT_BY_ID = Object.fromEntries(TALENT_LIST.map((t) => [t.id, t]));
export const talentsFor = (sector) => TALENT_LIST.filter((t) => t.sector === sector);

/** one compact line per active talent for the tutor's context */
export const talentLine = (t, gem) => `- [${t.id}] ${t.name}: WHEN ${t.when} → ${t.do}${gem ? ` (student's variation, use when it fits: "${gem.slice(0, 160)}")` : ''}`;
