// Renders tutor text: **bold**, "- " bullets, `code`, ``` blocks, LaTeX (\[ \], \( \), $$ $$) via KaTeX,
// and learning highlights; SVG visuals via DOMPurify.
//
// Highlights: the tutor marks a few words with {{c:…}} core idea, {{t:…}} new term, {{x:…}} trap.
// At most MAX_MARKS per message are shown (signaling helps only when sparse); the rest, and all of them
// when the learner turned highlights off, render as plain text.
import katex from 'katex';
import DOMPurify from 'dompurify';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const MATH = /(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$)/;

export const MAX_MARKS = 6;
const MARK = /\{\{([ctx]):([^{}\n]{1,80}?)\}\}/g;
const MARK_META: Record<string, [string, string]> = { c: ['hl-c', 'Core idea'], t: ['hl-t', 'New term'], x: ['hl-x', 'Trap: common mistake'] };

/** remove highlight marks, keeping the words (also a half-streamed "{{c:" opener) */
export const stripMarks = (t: string) => String(t || '').replace(MARK, '$2').replace(/\{\{[ctx]:(?=[^}]*$)/g, '');

// a Markdown table (header row, --- row, body rows) → <table>
const TABLE = /^ {0,3}\|.*\|[ \t]*\n {0,3}\|[ \t:|-]+\|[ \t]*\n(?: {0,3}\|.*\|[ \t]*(?:\n|$))*/gm;
function table(block: string) {
  const rows = block.trim().split('\n').map((r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
  const [head, , ...body] = rows;
  return `<table class="rt-table"><thead><tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
export function richHTML(t: string, opts: { marks?: boolean } = {}) {
  let n = 0;
  const src = String(t || '').replace(/\{\{[ctx]:(?=[^}]*$)/g, ''); // a mark still being streamed
  return src.split(MATH).map((part, i) => {
    if (i % 2) {
      const display = part.startsWith('\\[') || part.startsWith('$$');
      try { return katex.renderToString(part.slice(2, -2), { displayMode: display, throwOnError: false, trust: false }); } catch { return esc(part); }
    }
    // code first, so nothing inside it is formatted
    return part.split(/(```[\s\S]*?```|`[^`\n]+`)/).map((seg, j) => {
      if (j % 2) return seg.startsWith('```') ? `<pre class="rt-pre"><code>${esc(seg.slice(3, -3).replace(/^[\w-]*\n/, ''))}</code></pre>` : `<code class="rt-code">${esc(seg.slice(1, -1))}</code>`;
      return esc(seg).replace(TABLE, table)
        .replace(MARK, (_m, k: string, w: string) => {
          if (!opts.marks || n >= MAX_MARKS) return w;
          n++; const [cls, title] = MARK_META[k];
          return `<mark class="hl ${cls}" data-learn-term="${w}" data-learn-kind="concept" title="${title} · click for options" tabindex="0">${w}</mark>`;
        })
        .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/__([^_\n]+)__/g, '<b>$1</b>')
        .replace(/(^|[^\w*\\])\*(?=\S)([^*\n]*?\S)\*(?!\*)/g, '$1<i>$2</i>').replace(/(^|[^\w])_(?=\S)([^_\n]*?\S)_(?!\w)/g, '$1<i>$2</i>')
        .replace(/~~([^~\n]+)~~/g, '<s>$1</s>')
        .replace(/^(\s*)[-*+] (?=\S)/gm, (_m, sp: string) => `${sp}• `)
        // headings, rules, quotes: block elements without the line break that follows them
        .replace(/^ {0,3}(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$\n?/gm, (_m, h: string, x: string) => `<span class="rt-h rt-h${Math.min(h.length, 4)}">${x}</span>`)
        .replace(/^&gt; ?(.*)$\n?/gm, '<span class="rt-quote">$1</span>')
        .replace(/^ {0,3}(?:-{3,}|\*{3,}|_{3,})[ \t]*$\n?/gm, '<hr class="rt-hr">')
        // [text](https://…) links
        .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a class="rt-a" href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
        // course citations [p.14] / [d2 p.14] → a chip that opens the page
        .replace(/\[(?:d(\d+)\s*)?p\.?\s*(\d+)\]/g, (_m, d: string, p: string) => `<button type="button" class="cs-cite" data-d="${d || 1}" data-p="${p}" title="Open page ${p}">${d ? `d${d} ` : ''}p.${p}</button>`);
    }).join('');
  }).join('');
}

export function cleanSvg(v?: string) {
  if (!v || typeof window === 'undefined') return '';
  const c = DOMPurify.sanitize(String(v), { USE_PROFILES: { svg: true }, FORBID_TAGS: ['foreignObject', 'image', 'use', 'style', 'a'], FORBID_ATTR: ['href', 'xlink:href'] });
  return c && c.includes('<svg') ? c : '';
}
