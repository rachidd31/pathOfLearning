// Card drafts: made in the chat (one at a time, or a wrap-up of the whole session), reviewed, then sent to the memory workspace.
export const CARD_TYPES = [
  ['definition', 'Definition'], ['qa', 'Question → answer'], ['qcm', 'QCM'], ['cloze', 'Fill the blank'], ['trap', 'Trap (common mistake)'], ['example', 'Example → concept']
];
const TYPE_IDS = CARD_TYPES.map((t) => t[0]);
const rid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const SHAPE = `Each card: {"type": one of ${TYPE_IDS.join('|')}, "front": string (what the student sees; for cloze use ___ for the blank), "back": string (the answer, 1-2 short sentences), "hint": string (a memory trick or clue, short), "options": [4 strings] (ONLY for qcm), "answer": index (ONLY for qcm), "concept": string (the concept it belongs to)}`;

export function wrapPrompt({ transcript, topic, instruction, count = 12 }) {
  return `You turn a tutoring session into flashcards so the student can pass an exam on it.
Topic: ${topic || 'the session'}.
Cover the key definitions, the ideas that need a WHY, the student's mistakes and the traps that came up, and a few QCM. Skip small talk. Accurate. Same language as the session. About ${count} cards.
${instruction ? 'The student asks: ' + instruction : ''}
${SHAPE}
Session:
"""${String(transcript).slice(-14000)}"""
Return ONLY JSON: {"cards": [ ... ]}`;
}

export function onePrompt({ text, kind, topic, instruction }) {
  return `Make ONE flashcard so the student remembers this. ${topic ? 'Topic: ' + topic + '.' : ''} Same language as the content. Accurate, short.
${instruction ? 'The student asks: ' + instruction : ''}
Content (${kind || 'text'}):
"""${String(text).slice(0, 3000)}"""
${SHAPE}
Return ONLY JSON: {"cards": [ one card ]}`;
}

export function rephrasePrompt({ card, instruction }) {
  return `Rewrite this flashcard. ${instruction ? 'The student asks: ' + instruction : 'Make it clearer and easier to remember.'}
Keep it accurate and in the same language.
Card: ${JSON.stringify({ type: card.type, front: card.front, back: card.back, hint: card.hint, options: card.options, answer: card.answer })}
${SHAPE}
Return ONLY JSON: {"cards": [ the new card ]}`;
}

export function parseCards(j, extra = {}) {
  const list = Array.isArray(j?.cards) ? j.cards : Array.isArray(j) ? j : j?.front ? [j] : [];
  return list.map((c) => {
    const type = TYPE_IDS.includes(c?.type) ? c.type : 'qa';
    const card = { id: rid(), type, front: String(c?.front || '').slice(0, 600), back: String(c?.back || '').slice(0, 1200), hint: String(c?.hint || '').slice(0, 300), concept: String(c?.concept || '').slice(0, 80), media: [], ...extra };
    if (type === 'qcm' && Array.isArray(c.options) && c.options.length >= 2) { card.options = c.options.slice(0, 6).map((o) => String(o).slice(0, 300)); card.answer = Math.max(0, Math.min(card.options.length - 1, parseInt(c.answer, 10) || 0)); }
    return card;
  }).filter((c) => c.front && (c.back || c.options));
}

/** a plain card when no model is available */
export const plainCard = ({ front, back, type = 'definition', ...extra }) => ({ id: rid(), type, front: String(front).slice(0, 600), back: String(back || '').slice(0, 1200), hint: '', concept: '', media: [], ...extra });

/** what the memory workspace stores for a card */
export function toWorkspaceItem(c) {
  const base = { q: c.front, hint: c.hint, type: c.type, media: c.media || [], source: c.source || null };
  if (c.type === 'qcm' && c.options) return { ...base, options: c.options, answer: c.answer || 0 };
  return { ...base, back: c.back };
}

/** shrink an image file to a JPEG data URL (≤ max px) */
export function imageToDataUrl(file, max = 900) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.82)); };
    img.onerror = rej; img.src = url;
  });
}
export const blobToDataUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
