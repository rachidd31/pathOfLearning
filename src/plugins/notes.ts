// Handwritten notes (Notability look): the tutor writes the note as JSON blocks; NotePage draws it on paper with
// handwriting fonts, pen colors and hand-drawn marks. The student's pen strokes are saved with the note.
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { tool, jsonSchema } from 'ai';
import { searchIllustrations, locateParts } from '@/lib/illustrations';

const DIR = path.join(process.cwd(), '.data', 'notes');
export const validId = (id: string) => /^[a-z0-9]{4,30}$/.test(id);
const TYPES = ['heading', 'text', 'bullets', 'box', 'mnemonic', 'table', 'flow', 'compare', 'sticky', 'formula', 'divider', 'figure', 'diagram', 'hub', 'strip', 'sticker'];

/** turn every image query ("heart anterior view") into a downloaded illustration; collect the credits */
export async function resolveImages(blocks: any[]) {
  const credits = new Set<string>(); const cache = new Map<string, any>();
  const pick = async (q: string) => { const k = String(q || '').trim().toLowerCase(); if (!k) return null; if (cache.has(k)) return cache.get(k); let r = null; try { const l = await searchIllustrations(k); r = l[0] ? { id: l[0].id, title: l[0].title, credit: l[0].credit } : null; } catch {} cache.set(k, r); if (r) credits.add(r.credit); return r; };
  // diagram/hub: try the top pictures and keep the one where most labels are really visible (a coronal slice can't show the lobes)
  const best = async (q: string, labels: string[]) => {
    let list: any[] = []; try { list = (await searchIllustrations(String(q || '').trim().toLowerCase())).slice(0, 4); } catch {}
    let top: any = null, score = -1;
    for (const it of list) {
      let pts: any = {}; try { pts = await locateParts(it.id, labels, q); } catch {}
      const n = labels.filter((l) => pts[l]).length; if (n > score) { score = n; top = it; }
      if (n >= Math.ceil(labels.length * 0.8)) break;
    }
    if (top) credits.add(top.credit);
    return top ? { id: top.id, title: top.title, credit: top.credit, found: score, of: labels.length } : null;
  };
  for (const b of blocks) {
    const labels = b.type === 'diagram' ? (b.labels || []).map(String) : b.type === 'hub' ? (b.items || []).map((it: any) => String(it.label || it.title || '')).filter(Boolean) : [];
    if ((b.type === 'diagram' || b.type === 'hub') && b.image && !b.img && labels.length) b.img = await best(b.image, labels.slice(0, 12));
    if (['diagram', 'hub', 'sticker'].includes(b.type) && b.image && !b.img) b.img = await pick(b.image);
    if (b.type === 'strip') for (const p of b.panels || []) if (p.image && !p.img) p.img = await pick(p.image);
  }
  return [...credits];
}
export const readNote = (id: string) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8')); } catch { return null; } };
export function writeNote(id: string, n: any) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, id + '.json'), JSON.stringify(n)); }
export async function saveNote(note: any) {
  if (!note || !Array.isArray(note.blocks) || !note.blocks.length) return { ok: false as const, error: 'note.blocks must be a non-empty array' };
  const bad = note.blocks.find((b: any) => !TYPES.includes(b?.type)); if (bad) return { ok: false as const, error: `unknown block type "${bad?.type}". Use ${TYPES.join(', ')}.` };
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const credits = await resolveImages(note.blocks);
  const n = { credits, title: String(note.title || 'Notes').slice(0, 80), subtitle: note.subtitle ? String(note.subtitle).slice(0, 160) : undefined, paper: ['lined', 'grid', 'dots', 'plain', 'dark'].includes(note.paper) ? note.paper : 'lined', highlight: note.highlight, blocks: note.blocks.slice(0, 60), strokes: [], at: Date.now() };
  if (JSON.stringify(n).length > 200_000) return { ok: false as const, error: 'note too big' };
  writeNote(id, n); return { ok: true as const, id };
}

export const NOTES_GUIDE = `A handwritten study note, like the best Notability/GoodNotes notes: dense but airy, colorful, visual, made for revision.
note = { title, subtitle?, paper?: "lined"|"grid"|"dots"|"plain"|"dark", highlight?: "yellow"|"green"|"pink"|"blue"|"orange", blocks: [...] } (8–30 blocks)
Inline marks in any text: ==highlight== (key terms, max 1–2 per line), __underline__, ((circle)) (numbers, values), [[box]], ~~crossed~~ (wrong idea), **bold**, {red|colored ink} (red|blue|green|purple|orange|pink|grey), $math$.
Blocks:
- { type: "heading", text, level?: 1|2, color? }  — level 1 = section (red by default), level 2 = sub-section underlined
- { type: "text", text }  — one or two short lines, never paragraphs
- { type: "bullets", items: ["…", { text, sub: ["…"] }], numbered?, marker?: "→"|"★"|"✓", color? }
- { type: "box", style: "definition"|"mnemonic"|"warning"|"tip"|"highyield"|"trap"|"example"|"formula", title?, text?, items?, label? }
- { type: "mnemonic", word: "MONA", title?, items: ["Morphine", "Oxygen", "Nitrates", "Aspirin"] }  (one item per letter)
- { type: "table", headers: [...], rows: [[...], ...] }  — drug tables, comparisons (≤ 5 columns, short cells)
- { type: "flow", steps: ["…", "…"], direction?: "down"|"right", labels?: ["arrow 1 text", …] }  — pathways, mechanisms, algorithms
- { type: "compare", left: { title, items }, right: { title, items } }
- { type: "sticky", text }  — a post-it with a memory hook or a personal tip
- { type: "formula", tex }  — one key equation
- { type: "divider" }
- { type: "figure", page, d? }  — a figure from the student's course pack (only when a course is loaded)
ILLUSTRATIONS (real medical/science artwork is found and downloaded for you; "image" is a short English search query: organ/structure + view, e.g. "heart anterior view", "heart section", "neuron", "kidney nephron", "mitosis prophase", "lungs", "skull lateral"):
- { type: "diagram", image, labels: ["Aorta", "Left ventricle", …] (4–10 structures visible on that image; the arrows are placed for you), caption?, size?: "m"|"l" }
- { type: "hub", image, items: [{ label: "structure on the image", title?, text: "1–2 short lines" }] (4–8) }  — the organ in the middle, boxes around it with arrows to each part (the best layout for anatomy and systems)
- { type: "strip", panels: [{ image, title, items: ["…"] }] (2–6) }  — stages/phases side by side (cell cycle, cardiac cycle, embryology, disease progression)
- { type: "sticker", image, size?: "s"|"m", side?: "left"|"right", caption? }  — a small picture to anchor a section
Pick the VIEW that shows every label you list: lobes/sulci/gyri → "brain lateral view"; basal ganglia/thalamus/ventricles → "brain coronal section"; brainstem/cerebellum/corpus callosum → "brain midsagittal section"; heart chambers/valves → "heart frontal section"; vessels → "heart anterior view". Only label structures that are visible in that view; put the rest in a box or table.
For anatomy, physiology, pathology, histology, microbiology or any visual subject: ALWAYS put at least one hub or diagram (the core image the student will picture) and a sticker or strip when it helps; text alone is not enough.
Style rules: start with the picture for visual subjects (hub/diagram near the top), short phrases, abbreviations a student would write (→, ↑, ↓, ≈, Δ, Tx, Dx, Sx), one idea per line, mix block types (never 5 bullets blocks in a row), at least one box, one visual (flow/table/compare/mnemonic) and one sticky. Facts must be correct.`;

export const notesTool = () => tool({
  description: `Write beautiful handwritten-style study notes (Notability look) that open in the canvas: paper, handwriting, colored pens, highlights, circled values, boxes, mnemonics, tables, pathways, post-its. The student can draw on them, print them as PDF and turn the boxes into flashcards. Use it when the student asks for notes, a summary sheet, revision notes, a cheat sheet or "notes like Notability".
${NOTES_GUIDE}
On success put the returned marker alone on its own line in your reply, then one line about the note.`,
  inputSchema: jsonSchema<{ note: any }>({ type: 'object', properties: { note: { type: 'object', description: 'The note JSON: { title, blocks: [...] }' } }, required: ['note'] }),
  execute: async ({ note }) => { const n = typeof note === 'string' ? (() => { try { return JSON.parse(note); } catch { return null; } })() : note; const r = await saveNote(n); return r.ok ? { ok: true, marker: `[notes:${r.id}]` } : r; }
});
