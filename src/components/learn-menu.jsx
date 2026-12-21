'use client';
// Right-click anywhere on learning content → one app menu (star, save to list, open as tab, ask, quiz, copy).
// Plus the Saved store (starred items + named lists) and the Saved page.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RichStatic } from '@/components/rich-text';
import { Eye, CornerUpLeft, Brain } from 'lucide-react';
import { Star, Bookmark, BookmarkPlus, Copy, MessageSquare, HelpCircle, Plus, Check, X, Trash2, Search, ExternalLink, FolderPlus, ChevronRight, ChevronDown } from 'lucide-react';

/* ---------------- saved store ---------------- */
export const SAVED_KEY = 'cs.saved';
const EMPTY = { items: [], lists: ['Read later', 'For the exam'] };
const savedKey = (x) => [x.kind, x.conceptId || '', x.tool || '', String(x.term || '').toLowerCase().slice(0, 120)].join('::');

export function useSaved() {
  const [saved, setSaved] = useState(() => { try { const v = JSON.parse(localStorage.getItem(SAVED_KEY) || 'null'); return v && Array.isArray(v.items) ? { lists: [], ...v } : EMPTY; } catch (e) { return EMPTY; } });
  useEffect(() => { try { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)); } catch (e) {} }, [saved]);
  return useMemo(() => {
    const find = (x) => saved.items.find((i) => i.key === savedKey(x));
    // change one entry; it is created on first change and dropped when it is neither starred nor in a list
    const patch = (x, fn) => setSaved((s) => {
      const k = savedKey(x); const cur = s.items.find((i) => i.key === k) || { ...x, key: k, id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), starred: false, lists: [], at: Date.now() };
      const next = fn({ ...cur, lists: [...cur.lists] });
      const items = s.items.filter((i) => i.key !== k);
      return { ...s, items: next.starred || next.lists.length ? [next, ...items] : items };
    });
    return {
      saved, find,
      replace: (v) => setSaved(v && Array.isArray(v.items) ? { lists: [], ...v } : EMPTY),
      isStarred: (x) => !!find(x)?.starred,
      toggleStar: (x) => patch(x, (e) => ({ ...e, starred: !e.starred })),
      toggleList: (x, l) => patch(x, (e) => ({ ...e, lists: e.lists.includes(l) ? e.lists.filter((y) => y !== l) : [...e.lists, l] })),
      addList: (name) => { const n = String(name || '').trim().slice(0, 40); if (n) setSaved((s) => (s.lists.includes(n) ? s : { ...s, lists: [...s.lists, n] })); return n; },
      removeList: (l) => setSaved((s) => ({ lists: s.lists.filter((y) => y !== l), items: s.items.map((i) => ({ ...i, lists: i.lists.filter((y) => y !== l) })).filter((i) => i.starred || i.lists.length) })),
      remove: (id) => setSaved((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) })),
      clear: () => setSaved((s) => ({ ...s, items: [] }))
    };
  }, [saved]);
}

/* ---------------- what did the user right-click? ---------------- */
const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
/**
 * Resolve a right-click into a target. Priority: text selection → element tagged data-learn-term →
 * a short piece of text (heading, chip, list item, label) → the message → the page itself.
 * Returns null where the browser menu should stay (inputs, editable text).
 */
export function resolveTarget(e, page) {
  const el = e.target;
  if (el.closest?.('input, textarea, select, [contenteditable="true"], [data-native-menu]')) return null;
  const sel = window.getSelection?.(); const picked = clean(sel?.toString());
  const msgEl = el.closest?.('[data-learn-message]'); const message = msgEl ? clean(msgEl.innerText).slice(0, 4000) : '';
  const base = { conceptId: page.conceptId, conceptTitle: page.conceptTitle, tool: page.tool, message };
  if (picked && e.currentTarget.contains(sel.anchorNode)) return { ...base, kind: 'text', term: picked.slice(0, 120), detail: picked.length > 120 ? picked.slice(0, 400) : '' };
  const tag = el.closest?.('[data-learn-term]');
  if (tag) return { ...base, kind: tag.dataset.learnKind || 'concept', term: clean(tag.dataset.learnTerm).slice(0, 120), detail: clean(tag.dataset.learnDetail).slice(0, 400), format: tag.dataset.learnFormat };
  // the smallest readable piece under the cursor
  const piece = el.closest?.('h1,h2,h3,h4,h5,button,a,li,dt,dd,td,th,label,strong,b,em,code,span,p,text,tspan,[role="menuitem"]');
  const txt = clean(piece?.textContent);
  if (txt && txt.length <= 90) return { ...base, kind: msgEl ? 'text' : 'concept', term: txt };
  if (msgEl) return { ...base, kind: 'message', term: message.slice(0, 80) + (message.length > 80 ? '…' : ''), detail: message };
  if (page.tool && page.tool !== 'chat') return { ...base, kind: 'tab', term: page.title };
  return null;
}

/**
 * Touch and keyboard: iOS has no contextmenu event, so a 550ms still press opens the menu;
 * Shift+F10 / the Menu key open it on the focused element. Returns props for the wrapper.
 */
export function useLearnPress(open) {
  const t = useRef(null); const start = useRef(null); const fired = useRef(false);
  const cancel = () => { clearTimeout(t.current); t.current = null; };
  return {
    onContextMenu: (e) => { if (fired.current) { e.preventDefault(); fired.current = false; return; } open(e); },
    onPointerDown: (e) => {
      if (e.pointerType !== 'touch') return; cancel(); fired.current = false;
      start.current = { x: e.clientX, y: e.clientY }; const { target, currentTarget, clientX, clientY } = e;
      t.current = setTimeout(() => { fired.current = true; open({ target, currentTarget, clientX, clientY, preventDefault() {} }); navigator.vibrate?.(15); }, 550);
    },
    onPointerMove: (e) => { if (t.current && start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) cancel(); },
    onPointerUp: cancel, onPointerCancel: cancel,
    onClickCapture: (e) => { if (fired.current) { e.preventDefault(); e.stopPropagation(); fired.current = false; } },
    onKeyDown: (e) => {
      if (!(e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) return;
      const el = document.activeElement; if (!el || !e.currentTarget.contains(el)) return;
      const r = el.getBoundingClientRect(); e.preventDefault();
      open({ target: el, currentTarget: e.currentTarget, clientX: r.left + 8, clientY: r.bottom + 4, preventDefault() {} });
    }
  };
}

/* ---------------- the menu ---------------- */
const item = 'flex w-full items-center gap-2.5 px-3 py-1.5 text-left font-mono text-xs font-bold uppercase hover:bg-black hover:text-yellow-300 focus:bg-black focus:text-yellow-300 focus:outline-none disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-white disabled:hover:text-black';
const KIND = { text: 'Selected text', concept: 'Concept', 'map item': 'Map item', message: 'Chat message', qa: 'Q & A', tab: 'Tab', talent: 'Talent' };

export function LearnMenu({ menu, onClose, tools, onOpenTool, onAsk, savedApi, tabActions, fitNote, onMemorize }) {
  const [more, setMore] = useState(false);
  const ref = useRef(null); const [lists, setLists] = useState(false); const [lensOpen, setLensOpen] = useState(!!menu.openLens); const [newList, setNewList] = useState(''); const [copied, setCopied] = useState(false);
  const entry = { kind: menu.kind, term: menu.term, detail: menu.detail || '', conceptId: menu.conceptId || '', conceptTitle: menu.conceptTitle || '', tool: menu.kind === 'tab' ? menu.tool : '', format: menu.format };
  const cur = savedApi.find(entry); const starred = !!cur?.starred;
  useEffect(() => { ref.current?.querySelector('[role="menuitem"]')?.focus(); }, []);
  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const all = [...(ref.current?.querySelectorAll('[role="menuitem"]:not(:disabled)') || [])]; const i = all.indexOf(document.activeElement);
      e.preventDefault(); all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  const left = Math.min(menu.x, window.innerWidth - 270), top = Math.max(8, Math.min(menu.y, window.innerHeight - 480));
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); setCopied(true); setTimeout(onClose, 450); } catch (e) { onClose(); } };
  const isTab = menu.kind === 'tab';
  const subject = menu.kind === 'message' ? 'this message' : `“${menu.term}”`;
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} onContextMenu={(e) => { e.preventDefault(); onClose(); }} />
      <div ref={ref} role="menu" aria-label={`Options for ${menu.term}`} className="fixed z-50 w-64 border-2 border-black bg-white shadow-[4px_4px_0_0_#000]" style={{ left, top }}>
        <div className="border-b-2 border-black bg-yellow-300 px-3 py-2">
          <div className="font-mono text-[10px] font-black uppercase tracking-widest">{KIND[menu.kind] || 'Item'}{menu.conceptTitle && menu.kind !== 'tab' ? ' · ' + menu.conceptTitle.slice(0, 22) : ''}</div>
          <div className="line-clamp-2 text-sm font-black leading-tight">{menu.kind === 'message' ? menu.term : `“${menu.term}”`}</div>
        </div>
        {menu.noTopic ? (
          <div className="p-3 text-sm">
            <p className="font-bold">This thread has no topic yet.</p>
            <p className="mt-1 text-xs text-neutral-600">Tell the tutor what you want to learn in the chat; maps and lenses open for that topic.</p>
          </div>
        ) : (
        <div className="max-h-[400px] overflow-y-auto py-1">
          <button role="menuitem" type="button" onClick={() => { savedApi.toggleStar(entry); onClose(); }} className={item}>
            <Star size={14} className={starred ? 'fill-yellow-400' : ''} />{starred ? 'Unstar' : 'Star'}<span className="ml-auto font-mono text-[9px] text-neutral-400">{starred ? '★' : ''}</span>
          </button>
          <button role="menuitem" type="button" aria-expanded={lists} onClick={() => setLists((v) => !v)} className={item}>
            <BookmarkPlus size={14} />Save to list{cur?.lists.length ? ` (${cur.lists.length})` : ''}<span className="ml-auto">{lists ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</span>
          </button>
          {lists && (
            <div className="mx-2 mb-1 border-2 border-black bg-[var(--cs-bg)] py-1">
              {savedApi.saved.lists.map((l) => { const on = cur?.lists.includes(l); return (
                <button key={l} role="menuitem" type="button" onClick={() => savedApi.toggleList(entry, l)} className={item + ' normal-case'}>
                  <span className={`grid size-4 place-items-center border-2 border-black ${on ? 'bg-black text-yellow-300' : 'bg-white'}`}>{on && <Check size={10} />}</span>{l}
                </button>); })}
              <form onSubmit={(e) => { e.preventDefault(); const n = savedApi.addList(newList); if (n) { savedApi.toggleList(entry, n); setNewList(''); } }} className="flex items-center gap-1 px-2 pt-1">
                <input data-native-menu value={newList} onChange={(e) => setNewList(e.target.value)} placeholder="New list…" aria-label="New list name" className="h-7 min-w-0 flex-1 border-2 border-black bg-white px-1.5 text-xs font-semibold focus:outline-none" />
                <button type="submit" aria-label="Create list" className="grid size-7 place-items-center border-2 border-black bg-yellow-300"><Plus size={13} /></button>
              </form>
            </div>)}
          {!isTab && onMemorize && (
            <button role="menuitem" type="button" onClick={() => { onMemorize(entry); onClose(); }} className={item} title="Send to the memory workspace as a card">
              <Brain size={14} />Memorize<span className="ml-auto font-mono text-[9px] text-neutral-400">→ cards</span>
            </button>)}
          {!isTab && <>
            <div className="my-1 border-t-2 border-black" />
            <button role="menuitem" type="button" onClick={() => { onAsk(menu.kind === 'message' ? `Explain this more simply:\n\n${menu.detail}` : `Explain “${menu.term}”${menu.conceptTitle ? ` in the context of ${menu.conceptTitle}` : ''}.`); onClose(); }} className={item}><MessageSquare size={14} />Explain in chat</button>
            <button role="menuitem" type="button" onClick={() => { onAsk(`Quiz me on ${subject}${menu.conceptTitle ? ` (${menu.conceptTitle})` : ''}: one question at a time, wait for my answer.`); onClose(); }} className={item}><HelpCircle size={14} />Quiz me on it</button>
            <button role="menuitem" type="button" aria-expanded={lensOpen} onClick={() => setLensOpen((v) => !v)} className={item}><ExternalLink size={14} />Open in new tab<span className="ml-auto">{lensOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</span></button>
            {lensOpen && (() => {
              const btn = ({ id, label, Icon, locked }) => (
                <button key={id} role="menuitem" type="button" disabled={locked} title={locked ? 'Unlock this lens in Talents' : label} onClick={() => { onOpenTool(id, menu.term, menu.kind === 'text' ? undefined : menu.conceptId && menu.term === menu.conceptTitle ? menu.conceptId : undefined); onClose(); }}
                  className="flex min-w-0 items-center gap-1.5 border-2 border-black bg-white px-1.5 py-1 font-mono text-[10px] font-black uppercase hover:bg-yellow-300 focus:bg-yellow-300 focus:outline-none disabled:cursor-not-allowed disabled:opacity-35">
                  <Icon size={12} /><span className="truncate">{label}</span>
                </button>);
              const fit = tools.filter((t) => t.fits !== false), rest = tools.filter((t) => t.fits === false);
              return (
                <div className="mx-2 mb-1">
                  {fitNote && <p className="mb-1 font-mono text-[9px] font-bold uppercase text-neutral-500">Fits {fitNote}</p>}
                  <div className="grid grid-cols-2 gap-1">{fit.map(btn)}</div>
                  {rest.length > 0 && <>
                    <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="mt-1 flex w-full items-center gap-1 font-mono text-[9px] font-black uppercase text-neutral-500 hover:text-black">{more ? <ChevronDown size={11} /> : <ChevronRight size={11} />}More · {rest.length} that don’t fit this concept</button>
                    {more && <div className="mt-1 grid grid-cols-2 gap-1 opacity-70">{rest.map(btn)}</div>}
                  </>}
                </div>);
            })()}
          </>}
          {isTab && tabActions && <>
            <div className="my-1 border-t-2 border-black" />
            {tabActions.map((a) => <button key={a.label} role="menuitem" type="button" disabled={a.disabled} onClick={() => { a.run(); onClose(); }} className={item}><a.Icon size={14} />{a.label}</button>)}
          </>}
          <div className="my-1 border-t-2 border-black" />
          <button role="menuitem" type="button" onClick={() => copy(menu.kind === 'message' ? menu.detail : menu.term)} className={item}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy'}</button>
        </div>
        )}
      </div>
    </>
  );
}

/* ---------------- the Saved page ---------------- */
const KIND_TONE = { text: 'bg-white', concept: 'bg-yellow-300', 'map item': 'bg-blue-200', message: 'bg-emerald-200', qa: 'bg-[var(--cs-accent)]', tab: 'bg-black text-yellow-300', talent: 'bg-pink-200' };
export function SavedView({ savedApi, onOpen, onAsk, onJump, onMemorize }) {
  const { saved } = savedApi; const [reading, setReading] = useState(null); const [view, setView] = useState('all'); const [q, setQ] = useState(''); const [open, setOpen] = useState(null); const [newList, setNewList] = useState('');
  const list = saved.items.filter((i) => (view === 'all' || (view === 'starred' ? i.starred : i.lists.includes(view))) && (!q || (i.term + ' ' + i.detail + ' ' + (i.conceptTitle || '')).toLowerCase().includes(q.toLowerCase())));
  const count = (v) => saved.items.filter((i) => (v === 'all' ? true : v === 'starred' ? i.starred : i.lists.includes(v))).length;
  const Tab = ({ id, label, icon }) => (
    <button type="button" onClick={() => setView(id)} aria-pressed={view === id} className={`flex w-full items-center gap-2 border-2 border-black px-2.5 py-1.5 text-left font-mono text-[11px] font-black uppercase ${view === id ? 'bg-black text-yellow-300 shadow-[2px_2px_0_0_var(--cs-accent)]' : 'bg-white hover:bg-yellow-100'}`}>
      {icon}<span className="flex-1 truncate">{label}</span><span className="tabular-nums">{count(id)}</span>
    </button>);
  return (
    <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-[230px_1fr]">
      <nav aria-label="Saved lists" className="space-y-1.5">
        <h2 className="mb-2 flex items-center gap-2 text-2xl font-black"><Bookmark size={22} />Saved</h2>
        <Tab id="all" label="Everything" icon={<Bookmark size={13} />} />
        <Tab id="starred" label="Starred" icon={<Star size={13} />} />
        <div className="pt-2 font-mono text-[10px] font-black uppercase tracking-widest text-neutral-500">Lists</div>
        {saved.lists.map((l) => (
          <div key={l} className="group flex items-stretch gap-1"><div className="min-w-0 flex-1"><Tab id={l} label={l} icon={<FolderPlus size={13} />} /></div>
            <button type="button" aria-label={`Delete list ${l}`} title="Delete list (items stay if starred or in another list)" onClick={() => { if (confirm(`Delete the list “${l}”?`)) { savedApi.removeList(l); if (view === l) setView('all'); } }} className="hidden border-2 border-black bg-white px-1.5 hover:bg-red-200 group-hover:block"><Trash2 size={12} /></button>
          </div>))}
        <form onSubmit={(e) => { e.preventDefault(); const n = savedApi.addList(newList); if (n) { setNewList(''); setView(n); } }} className="flex gap-1 pt-1">
          <input value={newList} onChange={(e) => setNewList(e.target.value)} placeholder="New list…" aria-label="New list name" className="h-8 min-w-0 flex-1 border-2 border-black bg-white px-2 text-sm font-semibold focus:outline-none" />
          <button type="submit" aria-label="Create list" className="grid size-8 place-items-center border-2 border-black bg-yellow-300 shadow-[2px_2px_0_0_#000]"><Plus size={14} /></button>
        </form>
      </nav>
      <section className="min-w-0">
        <div className="mb-3 flex items-center gap-2 border-2 border-black bg-white px-2 shadow-[3px_3px_0_0_#000]">
          <Search size={15} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search saved concepts, notes, tabs…" aria-label="Search saved" className="h-10 min-w-0 flex-1 bg-transparent text-sm font-semibold focus:outline-none" />
        </div>
        {!list.length && (
          <div className="border-2 border-dashed border-black bg-white p-8 text-center">
            <Star size={28} className="mx-auto" />
            <p className="mt-2 font-black">{saved.items.length ? 'Nothing here.' : 'Nothing saved yet.'}</p>
            <p className="mt-1 text-sm text-neutral-600">Right-click any concept, map item, message or tab, then pick <b>Star</b> or <b>Save to list</b>.</p>
          </div>)}
        <ul className="grid gap-3 lg:grid-cols-2">
          {list.map((i) => (
            <li key={i.id} className="flex flex-col border-2 border-black bg-white shadow-[3px_3px_0_0_#000]">
              <div className="flex items-start gap-2 p-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap gap-1">
                    <span className={`border border-black px-1 font-mono text-[9px] font-black uppercase ${KIND_TONE[i.kind] || 'bg-white'}`}>{KIND[i.kind] || i.kind}</span>
                    {i.conceptTitle && <span className="border border-black bg-[var(--cs-bg)] px-1 font-mono text-[9px] font-black uppercase">{i.conceptTitle}</span>}
                    {i.lists.map((l) => <span key={l} className="border border-black bg-blue-100 px-1 font-mono text-[9px] font-black uppercase">{l}</span>)}
                  </div>
                  <button type="button" onClick={() => (i.kind === 'message' || i.kind === 'qa' ? setOpen(open === i.id ? null : i.id) : onOpen(i))} className="mt-1 text-left font-black leading-tight hover:underline">{i.kind === 'qa' && <span className="mr-1 font-mono text-[10px]">Q</span>}{i.term}</button>
                  {i.detail && <p className={`mt-0.5 whitespace-pre-wrap text-xs text-neutral-600 ${open === i.id ? '' : 'line-clamp-2'}`}>{i.kind === 'qa' && <b className="mr-1 font-mono text-[10px] text-black">A</b>}{i.detail}</p>}
                </div>
                {onMemorize && i.kind !== 'tab' && <button type="button" aria-label={`Memorize ${i.term}`} title="Memorize: send to the memory workspace" onClick={() => onMemorize(i)} className="p-1 hover:bg-yellow-100"><Brain size={17} /></button>}
                <button type="button" aria-label={i.starred ? 'Unstar' : 'Star'} onClick={() => savedApi.toggleStar(i)} className="p-1 hover:bg-yellow-100"><Star size={17} className={i.starred ? 'fill-yellow-400' : ''} /></button>
              </div>
              <div className="mt-auto flex border-t-2 border-black">
                {i.kind === 'qa' ? <>
                  <button type="button" onClick={() => setReading(i)} className="flex flex-1 items-center justify-center gap-1.5 py-1.5 font-mono text-[10px] font-black uppercase hover:bg-yellow-300"><Eye size={12} />View</button>
                  <button type="button" onClick={() => (onJump ? onJump(i) : onOpen(i))} disabled={!i.sid} title={i.sid ? 'Open the thread at this answer' : 'Saved before this was possible'} className="flex flex-1 items-center justify-center gap-1.5 border-l-2 border-black py-1.5 font-mono text-[10px] font-black uppercase hover:bg-yellow-300 disabled:opacity-35"><CornerUpLeft size={12} />Go to chat</button>
                </> : <>
                <button type="button" onClick={() => onOpen(i)} className="flex flex-1 items-center justify-center gap-1.5 py-1.5 font-mono text-[10px] font-black uppercase hover:bg-yellow-300"><ExternalLink size={12} />Open</button>
                <button type="button" onClick={() => onAsk(i.kind === 'qa' ? `Let's go back to this. I asked: ${i.q || i.term}\n\nYou answered:\n${i.detail}` : i.kind === 'message' ? `Let's go back to this:\n\n${i.detail}` : `Explain “${i.term}”${i.conceptTitle ? ` in the context of ${i.conceptTitle}` : ''}.`)} className="flex flex-1 items-center justify-center gap-1.5 border-l-2 border-black py-1.5 font-mono text-[10px] font-black uppercase hover:bg-yellow-300"><MessageSquare size={12} />Ask</button>
                </>}
                <button type="button" onClick={() => savedApi.remove(i.id)} className="flex items-center justify-center gap-1.5 border-l-2 border-black px-3 py-1.5 font-mono text-[10px] font-black uppercase hover:bg-red-200" aria-label={`Remove ${i.term}`}><X size={12} /></button>
              </div>
            </li>))}
        </ul>
      </section>
      {reading && <SavedReader item={reading} onClose={() => setReading(null)} onJump={onJump} />}
    </div>
  );
}

/** Read a saved question + answer, rendered like the chat (math, highlights, code). */
function SavedReader({ item, onClose, onJump }) {
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-label="Saved answer" className="flex max-h-[88vh] w-full max-w-3xl flex-col border-2 border-black bg-[var(--cs-bg)] shadow-[6px_6px_0_0_#000]">
        <div className="flex items-center gap-2 border-b-2 border-black bg-white px-3 py-2">
          <span className="border border-black bg-[var(--cs-accent)] px-1 font-mono text-[9px] font-black uppercase">Q &amp; A</span>
          {item.conceptTitle && <span className="border border-black px-1 font-mono text-[9px] font-black uppercase">{item.conceptTitle}</span>}
          <span className="flex-1 truncate font-mono text-[10px] text-neutral-500">{item.at || item.savedAt ? new Date(item.at || item.savedAt).toLocaleDateString() : ''}</span>
          {onJump && item.sid && <button type="button" onClick={() => { onClose(); onJump(item); }} className="flex items-center gap-1.5 border-2 border-black bg-white px-2 py-1 font-mono text-[10px] font-black uppercase hover:bg-yellow-300"><CornerUpLeft size={12} />Go to chat</button>}
          <button type="button" aria-label="Close" onClick={onClose} className="grid size-8 place-items-center border-2 border-black bg-white hover:bg-red-200"><X size={15} /></button>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {item.q && <div className="flex justify-end"><div className="max-w-[85%] whitespace-pre-wrap border-2 border-black bg-[var(--cs-accent)] px-3 py-2 font-semibold shadow-[3px_3px_0_0_#000]">{item.q}</div></div>}
          <div className="border-l-4 border-black bg-white/60 px-4 py-2 leading-relaxed"><RichStatic text={item.raw || item.detail} /></div>
        </div>
      </div>
    </div>
  );
}
