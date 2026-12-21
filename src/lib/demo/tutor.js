// Demo tutor: answers like the real one (same text + @@STATE format, same JSON shapes) from ./topics.js.
// tutor-client.ts falls back to it when the real model fails (no API key) and the topic is one of the examples.
import { TOPICS, findTopic, topicByTitle } from './topics';

export const DEMO_NOTE = '\n\n_Demo answer: no model is connected. Add one in Settings → Models & services for real answers._';
const MORE = /simpl|again|don.?t get|lost|confus|example|slower/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// only the student's words: drop the rulebook (first message, before "\n\n---\n") and the context block (before [STUDENT])
const userTurns = (messages) => messages.filter((m) => m.role === 'user').map((m) => String(m.content).split('[STUDENT]').pop().split('\n\n---\n').pop().trim());

/** chat turn → { text } where text = reply + "\n@@STATE\n" + json, streamed through onText */
export async function demoChat(messages, opts = {}) {
  const turns = userTurns(messages);
  const topic = turns.map(findTopic).find(Boolean);
  if (!topic) return null;
  const first = turns.findIndex((t) => findTopic(t) === topic);
  const after = turns.slice(first + 1);
  const steps = topic.steps; const last = after[after.length - 1] || '';
  // each reply after the opening moves one stop forward, unless the student asks for it again
  const repeat = after.length > 0 && MORE.test(last);
  const adv = after.filter((t) => !MORE.test(t)).length;
  const route = steps.map((s) => ({ id: s.id, title: s.title, delta: s.delta }));
  let say, st;
  if (!after.length) {
    say = topic.opening.text;
    st = { destination: topic.destination, route, at: 0, levels: [], signal: 'none', energy: 'ok', choices: topic.opening.choices, remember: topic.remember || [] };
  } else if (!repeat && adv > steps.length) {
    say = `You reached **${topic.destination}**. Done: ${steps.map((s) => s.title).join(' → ')}.\n\nNext: open the **Map** tab to see it all, or **Review** tomorrow to lock it in.`;
    st = { destination: topic.destination, route: [], at: steps.length, levels: steps.map((s) => ({ id: s.id, title: s.title, level: 3 })), signal: 'flow', energy: 'ok', choices: ['Quiz me on all of it', 'Open the map', 'Start a new topic'], arrived: true };
  } else {
    const i = Math.max(0, Math.min(steps.length - 1, adv - 1));
    const s = steps[i];
    say = repeat ? `Again, simpler.\n\n**${s.title}** in one line: ${s.delta}.\n\n${(topic.concept?.analogies?.[0]?.text) || s.text.split('\n')[0]}\n\n**Check:** ${s.check}` : `**${i + 1}/${steps.length} · ${s.title}**\n\n${s.text}\n\n**Check:** ${s.check}`;
    st = {
      destination: topic.destination, route: route.slice(i), at: i,
      levels: steps.slice(0, i).map((x) => ({ id: x.id, title: x.title, level: 3 })).concat([{ id: s.id, title: s.title, level: repeat ? 1 : 2 }]),
      signal: repeat ? 'jam' : 'thinking', energy: 'ok',
      choices: i === steps.length - 1 ? ['Got it, finish', 'Explain again simpler', 'Give me an example'] : ['Got it, next', 'Explain again simpler', 'Give me an example'],
      shown: [['intuition', 'rigor', 'application', 'memory'][i % 4]]
    };
  }
  const text = say + (after.length ? '' : DEMO_NOTE);
  // stream it like a model would
  let out = '';
  for (const w of text.split(/(?<=\s)/)) { out += w; opts.onText?.({ text: out, delta: w }); await sleep(12); if (opts.signal?.aborted) break; }
  const full = out + '\n@@STATE\n' + JSON.stringify(st);
  return { text: full, truncated: false };
}

/* ---------- JSON tasks ---------- */
const between = (p, a) => { const i = p.indexOf(a); if (i < 0) return ''; const j = p.indexOf('"', i + a.length); return j < 0 ? '' : p.slice(i + a.length, j); };
const nodesOf = (topic) => topic.concept ? topic.concept.mapNodes : topic.steps.map((s) => ({ label: s.title, desc: s.delta, subs: [] }));

function demoFill(prompt, topic) {
  const c = topic.concept || { title: topic.destination, mapNodes: nodesOf(topic) };
  const slotLine = (prompt.match(/Slots \(use these exact ids in "slot"\): ([^\n]+)/) || [])[1] || '';
  const slots = slotLine.split(';').map((x) => x.split('=')[0].trim()).filter(Boolean);
  const items = [{ id: 'c', label: c.title, detail: c.tagline || '', rank: 1, slot: slots[0] }];
  c.mapNodes.forEach((n, i) => {
    const id = 'n' + (i + 1);
    items.push({ id, label: n.label, detail: n.desc, rank: 2, parent: 'c', order: i, slot: slots.length ? slots[i % slots.length] : undefined, group: n.label, date: c.history?.[i]?.year, links: i < c.mapNodes.length - 1 ? [{ to: 'n' + (i + 2), label: 'leads to' }] : undefined });
    (n.subs || []).forEach((s, k) => items.push({ id: id + 's' + k, label: s, detail: '', rank: k < 2 ? 3 : 4, parent: id, order: k, slot: slots.length ? slots[i % slots.length] : undefined, group: n.label, value: 1 - k * 0.2 }));
  });
  return { items: items.slice(0, 40), meta: { sets: [c.mapNodes[0]?.label, c.mapNodes[1]?.label], ends: [c.mapNodes[0]?.label, c.mapNodes[c.mapNodes.length - 1]?.label], criteria: ['Basic', 'Visual', 'Practical', 'Abstract', 'Tested'], relation: 'leads to' } };
}

function demoExplain(prompt, topic) {
  const part = between(prompt, 'Explain the part "');
  const c = topic.concept; const nodes = nodesOf(topic);
  const n = nodes.find((x) => x.label === part) || nodes.find((x) => (x.subs || []).includes(part));
  const step = topic.steps.find((s) => s.title === (n?.label || part)) || topic.steps[0];
  const a = c?.analogies?.[nodes.indexOf(n) % 2 || 0];
  return {
    what: n && n.label === part ? `${part}: ${n.desc}` : `${part} is a piece of “${n?.label || topic.destination}”: ${String(n?.desc || step.delta).replace(/\.$/, '')}.`,
    why: `Without it, the next step of ${topic.destination} (${step.delta}) does not make sense.`,
    example: step.text.split('\n').find((l) => l.trim().length > 30) || step.delta,
    analogy: a ? `${a.domain}: ${a.text}` : step.delta,
    mistake: `Memorising “${part}” as a word instead of being able to use it on a fresh example.`,
    check: step.check
  };
}

function demoCard(prompt, topic) {
  const c = topic.concept; const p = prompt.toLowerCase();
  const t = (h, body, extra = {}) => ({ headline: h, body, svg: '', question: '', options: [], correct: '', ...extra });
  if (!c) { const s = topic.steps[0]; return t(s.title, s.text, { question: s.check }); }
  if (p.includes('simulat') || p.includes('diagram')) return t(c.simulation.prompt, c.tagline, { svg: c.simulation.svg, question: c.simulation.question, options: c.simulation.options, correct: c.simulation.correct });
  if (p.includes('etymolog') || p.includes('word origin')) return t(`Where “${c.etymology.word}” comes from`, `${c.etymology.origin}\n\n${c.etymology.insight}`);
  if (p.includes('history') || p.includes('timeline')) return t(`${c.title} through time`, c.history.map((h) => `- **${h.year}** ${h.note}`).join('\n'));
  if (p.includes('analog')) return t('Think of it like…', c.analogies.map((a) => `- **${a.domain}:** ${a.text}`).join('\n'));
  if (p.includes('quiz') || p.includes('test')) return t('Quick check', c.tagline, { question: c.simulation.question, options: c.simulation.options, correct: c.simulation.correct });
  if (p.includes('categor') || p.includes('pattern')) return t('The pattern behind it', c.category);
  if (p.includes('meme')) return t('Meme: Drake format', `- ❌ Memorising ${c.title} as a definition\n- ✅ ${c.eli5.split('.')[0]}.`);
  return t(`${c.title}, simply`, c.eli5);
}

export function demoJson(prompt) {
  const topic = topicByTitle(prompt);
  if (!topic) return null;
  const c = topic.concept;
  if (prompt.startsWith('Build a concept card')) return c ? { ...c, mapNodes: c.mapNodes } : null;
  if (prompt.includes('learning roadmap')) return { nodes: nodesOf(topic).map((n, i) => ({ label: n.label, desc: n.desc, needs: [['intuition', 'rigor'], ['rigor', 'memory'], ['application', 'challenge'], ['application', 'reflection']][i % 4], subs: (n.subs || []).map((s) => ({ label: s, desc: '' })) })) };
  if (prompt.includes('memory map')) return demoFill(prompt, topic);
  if (prompt.includes('Explain the part')) return demoExplain(prompt, topic);
  if (prompt.includes('recall question')) { const s = topic.steps.find((x) => prompt.includes(`"${x.title}"`)) || topic.steps[0]; return { question: s.check, answer: `${s.title}: ${s.delta}.` }; }
  if (prompt.includes('Make ONE learning card')) return demoCard(prompt, topic);
  return null;
}

export const DEMO_TOPICS = TOPICS.map((t) => t.destination);
