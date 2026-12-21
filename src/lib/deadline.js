// "Time to goal": how long the learner has before an exam (or interview, talk, project).
// The same topic is taught very differently with 3 hours left than with 3 weeks left,
// so the bucket below changes the tutor's strategy. The bucket is computed from the date
// each turn, so "in 3 days" becomes "tomorrow" on its own.

export const GOALS = [['exam', 'Exam'], ['interview', 'Interview'], ['talk', 'Presentation'], ['project', 'Project']];

const H = 36e5, D = 864e5;
const tonight = () => { const d = new Date(); d.setHours(21, 0, 0, 0); return d.getTime() < Date.now() + H ? Date.now() + 3 * H : d.getTime(); };
const tomorrow9 = () => { const d = new Date(Date.now() + D); d.setHours(9, 0, 0, 0); return d.getTime(); };

/** quick picks in the + menu */
export const QUICK = [
  { id: '3h', label: 'In a few hours', hint: 'Triage: only what will be asked', at: () => Date.now() + 3 * H },
  { id: 'today', label: 'Later today', hint: 'Triage, then one full run-through', at: tonight },
  { id: 'tomorrow', label: 'Tomorrow', hint: 'Cram smart: core list, recall, one mock', at: tomorrow9 },
  { id: '3d', label: 'In 3 days', hint: 'Short plan, spaced recall', at: () => Date.now() + 3 * D },
  { id: '1w', label: 'In 1 week', hint: 'Day-by-day plan', at: () => Date.now() + 7 * D },
  { id: '3w', label: 'In 3 weeks', hint: 'Understand first, then practice', at: () => Date.now() + 21 * D },
  { id: '2m', label: 'In a month or more', hint: 'Deep route, no rush', at: () => Date.now() + 60 * D }
];

/** strategy buckets, from the time left */
export const BUCKETS = [
  { id: 'triage', max: 12 * H, name: 'TRIAGE', rule: 'Hours left. Only high-yield points likely to be asked; worked examples and past-paper-style questions; no history, etymology or side topics; no new deep theory; 25-minute sprints; end with a 5-line cheat sheet. If it is late, remind them to sleep.' },
  { id: 'cram', max: 36 * H, name: 'CRAM-SMART', rule: 'About a day left. List the core topics by exam weight, cover each with one example + one recall question, do one timed mini-mock, then fix mistakes. Protect sleep.' },
  { id: 'sprint', max: 8 * D, name: 'SPRINT PLAN', rule: 'Days left. Give a day-by-day plan, interleave topics, short daily recall of earlier days, one full mock on the last day before.' },
  { id: 'build', max: 35 * D, name: 'BUILD', rule: 'Weeks left. Understanding first, then practice: weekly plan, spaced repetition, harder problems, mocks in the final week.' },
  { id: 'deep', max: Infinity, name: 'DEEP', rule: 'A month or more. Full route with the why behind each idea, history and connections welcome, projects, a checkpoint every 2 weeks.' }
];

export const bucketOf = (at, now = Date.now()) => BUCKETS.find((b) => at - now <= b.max) || BUCKETS[BUCKETS.length - 1];

export function timeLeft(at, now = Date.now()) {
  const ms = at - now; if (ms <= 0) return 'now';
  if (ms < H) return Math.max(1, Math.round(ms / 6e4)) + ' min';
  if (ms < 48 * H) return Math.round(ms / H) + 'h';
  if (ms < 14 * D) return Math.round(ms / D) + ' days';
  return Math.round(ms / (7 * D)) + ' weeks';
}

/** short label for the composer chip, e.g. "Exam · 21h left" */
export function chipLabel(d, now = Date.now()) {
  if (!d?.at) return '';
  const g = (GOALS.find(([k]) => k === d.goal) || GOALS[0])[1];
  return d.at <= now ? `${g} · now` : `${g} · ${timeLeft(d.at, now)} left`;
}

/** line for the tutor's context block */
export function deadlineContext(d, now = Date.now()) {
  if (!d?.at) return 'Time to goal: none set (teach at the normal pace).';
  const g = (GOALS.find(([k]) => k === d.goal) || GOALS[0])[1].toLowerCase();
  if (d.at <= now) return `Time to goal: the ${g} is now or already passed (${new Date(d.at).toLocaleString()}). Ask how it went; offer a debrief.`;
  const b = bucketOf(d.at, now);
  return `Time to goal: ${g} in ${timeLeft(d.at, now)} (${new Date(d.at).toLocaleString()}), set by the student. Mode ${b.name}: ${b.rule}${d.note ? ` Student note: ${String(d.note).slice(0, 160)}.` : ''}`;
}
