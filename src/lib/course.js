// Course packs: a learner uploads documents (PDF or page photos) and they become the course.
// - pdf.js reads the text layer in the browser; pages with no usable text (scans, photos) are
//   rendered to JPEG and transcribed by the chat's multimodal model (no extra OCR service).
// - The model then extracts outline, definitions, key ideas and the document's own MCQs (+ answer key).
// - Files and page text live in IndexedDB (too big for localStorage); the pack summary lives on the session.
import { parseCards } from '@/lib/cards';

const rid = () => Math.random().toString(36).slice(2, 10);
let libP = null;
export const pdfjs = () => (libP ||= import('pdfjs-dist').then((m) => { m.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'; return m; }));

/* ---------- IndexedDB ---------- */
const DB = 'cs-course', ST = 'files';
let dbP = null;
const idb = () => (dbP ||= new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
const tx = async (mode, fn) => { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(ST, mode); const r = fn(t.objectStore(ST)); t.oncomplete = () => res(r?.result); t.onerror = () => rej(t.error); }); };
export const putFile = (k, v) => tx('readwrite', (s) => s.put(v, k));
export const getFile = (k) => tx('readonly', (s) => s.get(k));
export const delFile = (k) => tx('readwrite', (s) => s.delete(k));

/* ---------- reading ---------- */
const usable = (t) => t.replace(/\s/g, '').length >= 80 && (t.match(/[\p{L}\p{N}]/gu) || []).length / Math.max(1, t.replace(/\s/g, '').length) > 0.6;

async function render(page, maxW = 1400, q = 0.72) {
  const v1 = page.getViewport({ scale: 1 }); const v = page.getViewport({ scale: Math.min(2.5, maxW / v1.width) });
  const c = document.createElement('canvas'); c.width = Math.floor(v.width); c.height = Math.floor(v.height);
  const ctx = c.getContext('2d'); await page.render({ canvasContext: ctx, canvas: c, viewport: v }).promise;
  return c.toDataURL('image/jpeg', q);
}

/** render page n of a stored PDF (page viewer) */
const open = new Map();
export async function pageDataUrl(docId, n, maxW = 1100) {
  let pdf = open.get(docId);
  if (!pdf) {
    const f = await getFile('pdf:' + docId); if (!f) return null;
    if (f.type === 'images') return f.pages[n - 1] || null;
    pdf = await (await pdfjs()).getDocument({ data: f.buf.slice(0) }).promise; open.set(docId, pdf);
  }
  return render(await pdf.getPage(n), maxW, 0.85);
}

const imgFileToDataUrl = (file, max = 1600) => new Promise((res, rej) => {
  const img = new Image(); const url = URL.createObjectURL(file);
  img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.8)); };
  img.onerror = rej; img.src = url;
});

/**
 * Read one document. Returns { id, name, numPages, texts: string[], scanned: number[] }.
 * ask(prompt, pics) → JSON (the tutor.json client). progress({stage, n, total}).
 */
export async function readDoc(file, { ask, progress, signal } = {}) {
  const id = rid(); const name = file.name.replace(/\.[^.]+$/, '');
  let texts = [], scans = [], pics = {}; const figures = {};
  if (/pdf$/i.test(file.type) || /\.pdf$/i.test(file.name)) {
    const buf = await file.arrayBuffer(); await putFile('pdf:' + id, { type: 'pdf', buf });
    const pdf = await (await pdfjs()).getDocument({ data: buf.slice(0) }).promise; open.set(id, pdf);
    for (let n = 1; n <= pdf.numPages; n++) {
      if (signal?.aborted) throw new Error('stopped');
      const page = await pdf.getPage(n); const tc = await page.getTextContent();
      const t = tc.items.map((i) => (i.str || '') + (i.hasEOL ? '\n' : '')).join('').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      texts.push(t); if (!usable(t)) { scans.push(n); pics[n] = await render(page); }
      else { try { const lib = await pdfjs(); const ops = await page.getOperatorList(); if (ops.fnArray.some((f, i) => (f === lib.OPS.paintImageXObject || f === lib.OPS.paintInlineImageXObject) && (ops.argsArray[i]?.[1] || 0) * (ops.argsArray[i]?.[2] || 0) > 150 * 150)) figures[n] = 'figure'; } catch (e) {} }
      progress?.({ stage: 'Reading page', n, total: pdf.numPages });
    }
  } else if (/^image\//.test(file.type)) {
    const url = await imgFileToDataUrl(file); await putFile('pdf:' + id, { type: 'images', pages: [url] });
    texts = ['']; scans = [1]; pics[1] = url;
  } else throw new Error('Only PDF files and page photos for now.');
  // scanned / photographed pages → the multimodal model transcribes them, 3 at a time
  for (let i = 0; i < scans.length; i += 3) {
    if (signal?.aborted) throw new Error('stopped');
    const group = scans.slice(i, i + 3);
    progress?.({ stage: 'Reading scanned page', n: group[0], total: texts.length });
    try {
      const j = await ask(ocrPrompt(group), group.map((n) => pics[n]), 12000);
      for (const p of j?.pages || []) { const n = Number(p.n); if (!group.includes(n)) continue; if (p.text) texts[n - 1] = String(p.text); if (p.figure) figures[n] = String(p.figure).slice(0, 80); }
    } catch (e) { /* keep the empty text; the page stays viewable */ }
  }
  await putFile('text:' + id, texts);
  return { id, name, numPages: texts.length, texts, scanned: scans.length, figures };
}

const ocrPrompt = (ns) => `These images are pages ${ns.join(', ')} of a course document, in that order. Transcribe each page faithfully in its own language.
Keep headings, numbered lists, MCQ numbers and option letters, tables as lines ("a | b | c"), math as LaTeX in $...$. Mark unreadable words as [?]. Do not summarize or add anything.
If the page has a drawing, photo, diagram or schema, set "figure" to a 3–8 word description, else null.
Return {"pages":[{"n":${ns[0]},"text":"...","figure":null}]} with one entry per page.`;

/* ---------- extracting ---------- */
const chunks = (texts, max = 22000) => {
  const out = []; let cur = [], len = 0;
  texts.forEach((t, i) => { const s = `=== p.${i + 1} ===\n${t}\n`; if (len + s.length > max && cur.length) { out.push(cur); cur = []; len = 0; } cur.push(s); len += s.length; });
  if (cur.length) out.push(cur); return out.map((c) => c.join('\n'));
};

const extractPrompt = (name, part, of, text) => `You read part ${part}/${of} of the course document "${name}". Pages are marked "=== p.N ===".
Extract what a student needs to learn it and pass the exam. Use ONLY this text.
Return JSON:
{"title":"course title if printed, else null",
 "kind":"math|physics|chemistry|biology|medicine|law|economics|business|cs|language|history|other",
 "outline":[{"chapter":"chapter or section title","pages":[first,last],"concepts":[{"title":"short concept name","pages":[n]}]}],
 "definitions":[{"term":"...","def":"the document's definition, close to its words, ≤ 60 words","page":n}],
 "keyIdeas":[{"text":"formula, rule, property or must-know fact, ≤ 40 words","page":n}],
 "mcqs":[{"num":"number as printed or null","q":"question","options":["option text without its letter"],"answer":index or null,"page":n}],
 "answerKey":[{"num":"12","answer":"B"}]}
Rules: page = the marker of the page where it appears. Keep the document's language. Formulas in LaTeX $...$.
"answer" only when this text marks it (a ✓, bold, "Réponse:", a corrected key); else null. "answerKey" = answer tables/lists printed here (e.g. "1-B 2-D").
Concepts are teachable ideas (6–12 per chapter at most), not every sentence. Empty lists when none.

${text}`;

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const LET = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 5 };

/** merge one document's extraction parts into the course pack */
export function mergeInto(pack, doc, d, parts) {
  const defs = new Map(pack.definitions.map((x) => [norm(x.term), x]));
  const concepts = new Map(); for (const ch of pack.outline) for (const c of ch.concepts) concepts.set(norm(c.title), c);
  const kinds = { ...(pack.kinds || {}) };
  const key = new Map(); const mcqs = [];
  for (const j of parts) {
    if (!j || typeof j !== 'object') continue;
    if (j.kind) kinds[j.kind] = (kinds[j.kind] || 0) + 1;
    if (j.title && !pack.title) pack.title = String(j.title).slice(0, 90);
    for (const ch of j.outline || []) {
      const title = String(ch.chapter || '').slice(0, 90); if (!title) continue;
      let C = pack.outline.find((x) => x.d === d && norm(x.chapter) === norm(title));
      if (!C) { C = { id: rid(), chapter: title, d, pages: (ch.pages || []).map(Number).filter(Boolean).slice(0, 2), concepts: [] }; pack.outline.push(C); }
      for (const c of ch.concepts || []) {
        const t = String(c.title || '').slice(0, 80); if (!t) continue; const k = norm(t); const pages = (c.pages || []).map(Number).filter(Boolean).slice(0, 6);
        const had = concepts.get(k);
        if (had) { if (had.d !== d) (had.also ||= []).push({ d, pages }); continue; }
        const nc = { id: rid(), title: t, d, pages }; C.concepts.push(nc); concepts.set(k, nc);
      }
    }
    for (const x of j.definitions || []) {
      const k = norm(x.term); if (!k || !x.def) continue; const had = defs.get(k);
      if (had) { if (had.d !== d || had.page !== Number(x.page)) (had.also ||= []).push({ d, page: Number(x.page) || null }); continue; }
      const nd = { id: rid(), term: String(x.term).slice(0, 90), def: String(x.def).slice(0, 600), d, page: Number(x.page) || null }; pack.definitions.push(nd); defs.set(k, nd);
    }
    for (const x of j.keyIdeas || []) if (x?.text) pack.keyIdeas.push({ id: rid(), text: String(x.text).slice(0, 400), d, page: Number(x.page) || null });
    for (const x of j.answerKey || []) if (x?.num != null && x.answer != null) key.set(String(x.num).replace(/\D/g, ''), String(x.answer).trim().toLowerCase());
    for (const x of j.mcqs || []) {
      const options = (x.options || []).map((o) => String(o).replace(/^\s*[a-fA-F][).:-]\s+/, '').slice(0, 300)).filter(Boolean);
      if (!x.q || options.length < 2) continue;
      const a = Number.isInteger(x.answer) && x.answer >= 0 && x.answer < options.length ? x.answer : null;
      mcqs.push({ id: rid(), num: x.num != null ? String(x.num).replace(/\D/g, '') : null, q: String(x.q).slice(0, 700), options: options.slice(0, 6), answer: a, d, page: Number(x.page) || null });
    }
  }
  // match the printed answer key to questions with no marked answer
  for (const m of mcqs) if (m.answer == null && m.num && key.has(m.num)) { const v = key.get(m.num); const i = v in LET ? LET[v] : Number(v) - 1; if (i >= 0 && i < m.options.length) { m.answer = i; m.fromKey = true; } }
  const seen = new Set(pack.mcqs.map((m) => norm(m.q)));
  for (const m of mcqs) { const k = norm(m.q); if (!seen.has(k)) { seen.add(k); pack.mcqs.push(m); } }
  pack.kinds = kinds; pack.kind = Object.entries(kinds).sort((a, b) => b[1] - a[1])[0]?.[0] || pack.kind || 'other';
  return pack;
}

export const emptyPack = () => ({ id: rid(), title: '', kind: 'other', kinds: {}, docs: [], outline: [], definitions: [], keyIdeas: [], mcqs: [], status: 'reading', progress: null, at: Date.now() });

/**
 * Read + extract a list of files into a pack. update(pack) is called with a fresh copy after each step.
 */
export async function buildCourse(files, { ask, update, signal, base } = {}) {
  const pack = base ? structuredClone(base) : emptyPack(); pack.status = 'reading';
  const push = () => update?.(structuredClone(pack));
  for (const file of files) {
    const d = pack.docs.length + 1; pack.docs.push({ id: null, name: file.name.replace(/\.[^.]+$/, ''), numPages: 0, scanned: 0 });
    const doc = await readDoc(file, { ask, signal, progress: (p) => { pack.progress = { ...p, doc: d, docs: pack.docs.length, name: file.name }; push(); } });
    pack.docs[d - 1] = { id: doc.id, name: doc.name, numPages: doc.numPages, scanned: doc.scanned, figures: doc.figures };
    const cs = chunks(doc.texts); const parts = [];
    for (let i = 0; i < cs.length; i++) {
      if (signal?.aborted) throw new Error('stopped');
      pack.progress = { stage: 'Finding chapters, definitions and questions', n: i + 1, total: cs.length, unit: 'part', doc: d, docs: pack.docs.length, name: file.name }; push();
      try { parts.push(await ask(extractPrompt(doc.name, i + 1, cs.length, cs[i]), undefined, 12000)); } catch (e) { parts.push(null); }
    }
    mergeInto(pack, doc, d, parts);
    if (!pack.title) pack.title = doc.name;
    push();
  }
  pack.status = 'ready'; pack.progress = null; pack.at = Date.now(); push();
  return pack;
}

/* ---------- using the pack ---------- */
const textCache = new Map();
export async function courseTexts(pack) {
  const out = [];
  for (let i = 0; i < (pack?.docs || []).length; i++) {
    const id = pack.docs[i].id; if (!id) continue;
    let t = textCache.get(id); if (!t) { try { t = (await getFile('text:' + id)) || []; } catch (e) { t = []; } textCache.set(id, t); }
    t.forEach((text, j) => out.push({ d: i + 1, n: j + 1, text }));
  }
  return out;
}

const STOP = new Set('the and for are with that this from what how why les des une est pour dans que qui sur par pas avec plus son ses aux ces cette'.split(' '));
const toks = (s) => norm(s).split(' ').filter((w) => w.length > 2 && !STOP.has(w));

/** top pages for a query (keyword overlap, rarer words weigh more) */
export function retrieve(pages, query, k = 4) {
  const q = [...new Set(toks(query))]; if (!q.length || !pages.length) return [];
  const docs = pages.map((p) => { const ws = toks(p.text); const tf = new Map(); ws.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1)); return { p, tf, len: ws.length || 1 }; });
  const df = new Map(q.map((w) => [w, docs.filter((x) => x.tf.has(w)).length]));
  const N = docs.length;
  return docs.map((x) => ({ p: x.p, s: q.reduce((a, w) => a + (x.tf.has(w) ? (1 + Math.log(x.tf.get(w))) * Math.log(1 + N / (df.get(w) || 1)) : 0), 0) / Math.sqrt(Math.log(10 + x.len)) }))
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, k).map((x) => x.p);
}

export const cite = (pack, d, n) => (pack.docs.length > 1 ? `[d${d} p.${n}]` : `[p.${n}]`);
const range = (p) => (!p?.length ? '' : p.length > 1 && p[1] !== p[0] ? `p.${p[0]}–${p[1]}` : `p.${p[0]}`);

/** context block for the tutor: outline + the pages that match what the student just said */
export async function courseContext(pack, query) {
  if (!pack || pack.status !== 'ready') return '';
  const pages = await courseTexts(pack);
  const hits = retrieve(pages, query, 4);
  const docs = pack.docs.map((x, i) => `d${i + 1}="${x.name}" (${x.numPages} pages)`).join('; ');
  const outline = pack.outline.map((c) => `${pack.docs.length > 1 ? `d${c.d} ` : ''}${c.chapter} (${range(c.pages)}): ${c.concepts.map((x) => x.title).join(', ')}`).join('\n').slice(0, 2500);
  const figs = pack.docs.flatMap((x, i) => Object.entries(x.figures || {}).map(([n, f]) => ({ d: i + 1, n: Number(n), f })));
  const body = hits.map((h) => `${cite(pack, h.d, h.n)}${figs.some((g) => g.d === h.d && g.n === h.n) ? ' (this page has a figure)' : ''}\n${h.text.slice(0, 2200)}`).join('\n\n');
  const figLine = figs.length ? `Pages with figures: ${figs.slice(0, 40).map((g) => `${pack.docs.length > 1 ? `d${g.d} ` : ''}p.${g.n}${g.f !== 'figure' ? ` (${g.f})` : ''}`).join(', ')}.
FIGURES: when a figure of the course helps (anatomy, diagram, schema, graph), put ${pack.docs.length > 1 ? '[fig d1 p.9]' : '[fig p.9]'} alone on its own line where it should appear; the app shows that figure cropped with its parts labelled. Then explain using the figure's labels (A, B…) when it has some.` : '';
  return `Course pack "${pack.title}" (${pack.kind}); documents: ${docs}.
COURSE RULES: teach from these documents first. After a fact taken from them, cite the page like ${pack.docs.length > 1 ? '[d1 p.14] (document number + page)' : '[p.14]'}. When you add something that is not in the documents, say "(beyond the course)". Use the document's terms and notation.
Course outline:
${outline}
${figLine}
${body ? `Pages that match the student's message:\n${body}` : 'No page matches this message; use the outline.'}`;
}

/** card drafts from the pack: definitions + MCQs with a known answer */
export function packCards(pack, { defs = true, mcqs = true } = {}) {
  const src = (d, page) => ({ course: pack.id, doc: pack.docs[d - 1]?.name || '', page });
  const list = [];
  if (defs) for (const x of pack.definitions) list.push(...parseCards({ type: 'definition', front: x.term, back: x.def }, {}).map((c) => ({ ...c, source: src(x.d, x.page), concept: x.term.slice(0, 80) })));
  if (mcqs) for (const m of pack.mcqs) if (m.answer != null) list.push(...parseCards({ type: 'qcm', front: m.q, options: m.options, answer: m.answer }, {}).map((c) => ({ ...c, source: src(m.d, m.page) })));
  return list;
}

/** citation in text: [p.14] or [d2 p.14] */
export const CITE = /\[(?:d(\d+)\s*)?p\.?\s*(\d+)\]/g;

/* ---------- figures: crop + labelled parts ---------- */
export const FIG = /\[fig\s+(?:d(\d+)\s*)?p\.?\s*(\d+)\]/gi;

const figPrompt = (hint) => `This is one page of a course document.${hint ? ` Context: ${hint}.` : ''}
Find the main figure (drawing, photo, diagram, schema) on the page and the parts a student must know on it.
Return JSON: {"title":"what the figure shows, ≤ 8 words","box":[ymin,xmin,ymax,xmax],
 "labels":[{"text":"part name (use the page's own letter labels like \\"A — artère axillaire\\" when the page labels them)","point":[y,x]}]}
Coordinates are 0–1000 on the whole page image (y down, x right). box = tight box around the figure only (not the question text).
point = on the part itself (where the arrow tip should touch). 3–10 labels, in the page's language. No figure → {"box":null,"labels":[]}.`;

const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

/** crop the page's main figure and locate its parts. Cached in IndexedDB per page. ask(prompt, pics) → JSON */
const figRuns = new Map();
export function pageFigure(docId, n, ask, opts = {}) {
  const key = `fig:${docId}:${n}`;
  if (!opts.redo && figRuns.has(key)) return figRuns.get(key);
  const run = figure1(docId, n, ask, opts).finally(() => setTimeout(() => figRuns.delete(key), 1000));
  figRuns.set(key, run); return run;
}
async function figure1(docId, n, ask, { hint = '', redo = false } = {}) {
  const key = `fig:${docId}:${n}`;
  if (!redo) { try { const c = await getFile(key); if (c) return c; } catch (e) {} }
  const page = await pageDataUrl(docId, n, 1600); if (!page) throw new Error('page not available');
  const j = await ask(figPrompt(hint), [page], 3000);
  const img = await loadImg(page); const W = img.width, H = img.height;
  let [y0, x0, y1, x1] = Array.isArray(j?.box) && j.box.length === 4 ? j.box.map(Number) : [0, 0, 1000, 1000];
  if (!(y1 > y0 && x1 > x0)) [y0, x0, y1, x1] = [0, 0, 1000, 1000];
  const pad = 15; y0 = Math.max(0, y0 - pad); x0 = Math.max(0, x0 - pad); y1 = Math.min(1000, y1 + pad); x1 = Math.min(1000, x1 + pad);
  const cx = Math.round((x0 / 1000) * W), cy = Math.round((y0 / 1000) * H), cw = Math.round(((x1 - x0) / 1000) * W), ch = Math.round(((y1 - y0) / 1000) * H);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; c.getContext('2d').drawImage(img, cx, cy, cw, ch, 0, 0, cw, ch);
  const labels = (j?.labels || []).filter((l) => l?.text && Array.isArray(l.point)).slice(0, 12).map((l) => {
    const [py, px] = l.point.map(Number);
    return { text: String(l.text).slice(0, 60), x: Math.min(1, Math.max(0, (px - x0) / (x1 - x0))), y: Math.min(1, Math.max(0, (py - y0) / (y1 - y0))) };
  });
  const out = { img: c.toDataURL('image/jpeg', 0.9), w: cw, h: ch, title: String(j?.title || '').slice(0, 80), labels, at: Date.now() };
  try { await putFile(key, out); } catch (e) {}
  return out;
}
