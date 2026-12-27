// Medical/science illustrations for notes: searched on Servier Medical Art (CC BY 4.0) then Wikimedia Commons
// (free licenses only), downloaded once into .data/stickers/, located part by part by the vision model (cached).
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { generateText } from 'ai';
import { modelChain } from '@/lib/models';
import { dataDir } from '@/lib/artifact-store';

const DIR = path.join(dataDir(), 'stickers'); // a cache: /tmp on Vercel
const INDEX = path.join(DIR, 'index.json');
const SERVIER = process.env.SERVIER_BASE || 'https://smart.servier.com';
const COMMONS = process.env.COMMONS_API || 'https://commons.wikimedia.org/w/api.php';
const UA = { 'user-agent': 'ConceptSurgeon/1.0 (learning app; local)' };

export type Illustration = { id: string; title: string; url: string; source: 'servier' | 'commons'; license: string; credit: string; page?: string; file?: string; points?: Record<string, { x: number; y: number } | null> };
type Index = { items: Record<string, Illustration>; queries: Record<string, { ids: string[]; at: number }> };
const readIndex = (): Index => { try { return JSON.parse(fs.readFileSync(INDEX, 'utf8')); } catch { return { items: {}, queries: {} }; } };
const writeIndex = (i: Index) => { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(INDEX, JSON.stringify(i)); };
const hid = (s: string) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
export const validId = (id: string) => /^[a-f0-9]{16}$/.test(id);
const get = async (url: string, json = false) => { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(`${r.status} ${url}`); return json ? r.json() : r.text(); };

/* ---------- providers ---------- */
async function servier(q: string): Promise<Illustration[]> {
  let pages: { url: string; title: string }[] = [];
  try { const j = await get(`${SERVIER}/wp-json/wp/v2/search?search=${encodeURIComponent(q)}&per_page=10`, true) as any[]; pages = j.filter((x) => /\/smart_image\//.test(x.url)).map((x) => ({ url: x.url, title: String(x.title || '') })); } catch {}
  if (!pages.length) { try { const h = await get(`${SERVIER}/?s=${encodeURIComponent(q)}`) as string; pages = [...new Set([...h.matchAll(/href="(https?:\/\/[^"]*\/smart_image\/[^"#?]+)"/g)].map((m) => m[1]))].map((url) => ({ url, title: '' })); } catch {} }
  const out: Illustration[] = [];
  for (const p of pages.slice(0, 5)) {
    try {
      const h = await get(p.url) as string;
      const img = [...h.matchAll(/https?:\/\/[^"' )]+\/wp-content\/uploads\/\d{4}\/\d{2}\/[^"' )]+\.(?:png|jpe?g|webp)/gi)].map((m) => m[0]).find((u) => !/logo|favicon|ajax|cropped-/i.test(u) && !/-\d+x\d+\.(png|jpe?g|webp)$/i.test(u));
      if (!img) continue;
      const t = (p.title || (h.match(/<title>([^<]+)<\/title>/i)?.[1] || '')).replace(/\s*[-–|].*$/, '').replace(/&#\d+;|&\w+;/g, ' ').trim() || q;
      out.push({ id: hid(img), title: t, url: img, source: 'servier', license: 'CC BY 4.0', credit: 'Servier Medical Art (smart.servier.com), CC BY 4.0', page: p.url });
    } catch {}
  }
  return out;
}
const FREE = /^(cc0|public domain|pd|cc by(-sa)? ?\d(\.\d)?|cc-by(-sa)?-\d(\.\d)?)/i;
async function commons(q: string): Promise<Illustration[]> {
  const u = `${COMMONS}?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap|drawing')}&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=900`;
  const j = await get(u, true) as any; const pages = Object.values(j?.query?.pages || {}) as any[];
  return pages.sort((a, b) => (a.index || 0) - (b.index || 0)).map((p) => {
    const ii = p.imageinfo?.[0]; if (!ii) return null; const m = ii.extmetadata || {}; const lic = String(m.LicenseShortName?.value || '');
    if (!FREE.test(lic) || !/image\/(png|jpeg|svg\+xml|webp)/.test(ii.mime || '')) return null;
    const artist = String(m.Artist?.value || '').replace(/<[^>]+>/g, '').trim().slice(0, 80);
    const url = ii.thumburl || ii.url;
    return { id: hid(url), title: String(p.title || '').replace(/^File:/, '').replace(/\.\w+$/, ''), url, source: 'commons', license: lic, credit: `${artist || 'Wikimedia Commons'} (${lic}), via Wikimedia Commons`, page: ii.descriptionurl } as Illustration;
  }).filter(Boolean) as Illustration[];
}

/** search (cached a week); Servier first, then Commons */
export async function searchIllustrations(q: string): Promise<Illustration[]> {
  const key = q.trim().toLowerCase(); if (!key) return [];
  const idx = readIndex(); const hit = idx.queries[key];
  if (hit && Date.now() - hit.at < 7 * 864e5 && hit.ids.length) return hit.ids.map((id) => idx.items[id]).filter(Boolean);
  let list: Illustration[] = [];
  try { list = await servier(key); } catch {}
  if (list.length < 2) { try { list = [...list, ...(await commons(key))]; } catch {} }
  if (!list.length) return [];
  const idx2 = readIndex(); for (const it of list) idx2.items[it.id] = { ...idx2.items[it.id], ...it }; idx2.queries[key] = { ids: list.map((x) => x.id), at: Date.now() }; writeIndex(idx2);
  return list;
}
export const getIllustration = (id: string) => readIndex().items[id] || null;

/** the image file on disk (downloaded the first time) */
export async function illustrationFile(id: string) {
  const it = getIllustration(id); if (!it) return null;
  if (it.file && fs.existsSync(path.join(DIR, it.file))) return { path: path.join(DIR, it.file), it };
  const r = await fetch(it.url, { headers: UA, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('download failed ' + r.status);
  const type = r.headers.get('content-type') || ''; const ext = /svg/.test(type) ? 'svg' : /jpe?g/.test(type) ? 'jpg' : /webp/.test(type) ? 'webp' : 'png';
  const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > 12e6) throw new Error('image too big');
  const file = `${id}.${ext}`; fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, file), buf);
  const idx = readIndex(); idx.items[id] = { ...idx.items[id], file }; writeIndex(idx);
  return { path: path.join(DIR, file), it: { ...it, file } };
}

/** where each label sits on the image (0–1), asked once to the vision model, cached */
export async function locateParts(id: string, labels: string[], hint = '') {
  const it = getIllustration(id); if (!it) throw new Error('unknown image');
  const want = [...new Set(labels.map((l) => String(l).slice(0, 60)).filter(Boolean))].slice(0, 14);
  const have = it.points || {}; const missing = want.filter((l) => !(l in have));
  if (missing.length) {
    const f = await illustrationFile(id); if (!f) throw new Error('no file');
    if (/\.svg$/.test(f.path)) throw new Error('svg images are not located yet');
    const mime = /\.jpg$/.test(f.path) ? 'image/jpeg' : /\.webp$/.test(f.path) ? 'image/webp' : 'image/png';
    const data = `data:${mime};base64,${fs.readFileSync(f.path).toString('base64')}`;
    const prompt = `This is a medical/science illustration${it.title ? ` ("${it.title}")` : ''}.${hint ? ` Context: ${hint}.` : ''}
For each label below, give the point ON that structure where an arrow tip should touch, as [y, x] in 0–1000 of the whole image (y down). Use null if the structure is not visible in this image.
Labels: ${JSON.stringify(missing)}
Reply ONLY JSON: {"points": {"<label>": [y, x] | null, ...}}`;
    let got: Record<string, any> = {};
    for (const { model } of modelChain('default', 'concept').slice(0, 2)) {
      try {
        const { text } = await generateText({ model, maxOutputTokens: 1500, messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image', image: data }] }] });
        const m = text.match(/\{[\s\S]*\}/); const j = m ? JSON.parse(m[0]) : null; got = j?.points || {}; break;
      } catch {}
    }
    const idx = readIndex(); const cur = idx.items[id]; if (!cur) throw new Error('gone');
    cur.points = { ...(cur.points || {}) };
    for (const l of missing) { const p = got[l]; cur.points[l] = Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(+v)) ? { y: Math.min(1, Math.max(0, +p[0] / 1000)), x: Math.min(1, Math.max(0, +p[1] / 1000)) } : null; }
    writeIndex(idx); return Object.fromEntries(want.map((l) => [l, cur.points![l] ?? null]));
  }
  return Object.fromEntries(want.map((l) => [l, have[l] ?? null]));
}
