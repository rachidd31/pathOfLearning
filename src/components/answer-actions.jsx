'use client';
// Buttons under each tutor answer: copy · like · dislike · share · save (question + answer) · retry.
import React, { createContext, useContext, useState } from 'react';
import { useAuiState, ActionBarPrimitive } from '@assistant-ui/react';
import { Copy, Check, ThumbsUp, ThumbsDown, Share, Bookmark, RefreshCw, Brain } from 'lucide-react';

/** The app provides: get(id) → {q, a, fb, saved} | null, feedback(id, 'up'|'down'), toggleSave(id) */
export const AnswerActionsContext = createContext(null);

const Btn = ({ label, on, onClick, children }) => (
  <button type="button" aria-label={label} title={label} aria-pressed={on === undefined ? undefined : on} onClick={onClick}
    className={`aui-answer-btn grid size-7 place-items-center rounded-md hover:bg-black/5 hover:text-black ${on ? 'text-black' : ''}`}>{children}</button>
);

async function toClipboard(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    try { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); return true; } catch (e2) { return false; }
  }
}

export function AnswerActions() {
  const api = useContext(AnswerActionsContext);
  const id = useAuiState((s) => s.message.id);
  const custom = useAuiState((s) => s.message.metadata?.custom);
  const [flash, setFlash] = useState('');
  if (!api || custom?.note || custom?.probe || custom?.course) return null;
  const d = api.get(id); if (!d || !d.a) return null;
  const blink = (k) => { setFlash(k); setTimeout(() => setFlash(''), 1400); };
  const share = async () => {
    const text = d.q ? `Q: ${d.q}\n\nA: ${d.a}` : d.a;
    if (navigator.share) { try { await navigator.share({ title: d.q ? d.q.slice(0, 80) : 'Answer', text }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
    if (await toClipboard(text)) blink('share');
  };
  return (
    <ActionBarPrimitive.Root hideWhenRunning autohide="not-last" className="aui-assistant-action-bar-root text-muted-foreground -ms-1 flex gap-0.5">
      <Btn label={flash === 'copy' ? 'Copied' : 'Copy'} onClick={async () => { if (await toClipboard(d.a)) blink('copy'); }}>{flash === 'copy' ? <Check size={16} /> : <Copy size={16} />}</Btn>
      <Btn label="Good answer" on={d.fb === 'up'} onClick={() => api.feedback(id, 'up')}><ThumbsUp size={16} className={d.fb === 'up' ? 'fill-[var(--cs-accent)]' : ''} /></Btn>
      <Btn label="Bad answer" on={d.fb === 'down'} onClick={() => api.feedback(id, 'down')}><ThumbsDown size={16} className={d.fb === 'down' ? 'fill-red-300' : ''} /></Btn>
      <Btn label={flash === 'share' ? 'Copied to share' : 'Share'} onClick={share}>{flash === 'share' ? <Check size={16} /> : <Share size={16} />}</Btn>
      <Btn label={d.saved ? 'Saved — click to remove' : d.file ? 'Save file' : 'Save question + answer'} on={d.saved} onClick={() => api.toggleSave(id)}><Bookmark size={16} className={d.saved ? 'fill-[var(--cs-accent)]' : ''} /></Btn>
      {api.memorize && <Btn label="Memorize: send to the memory workspace" onClick={() => api.memorize(id)}><Brain size={16} /></Btn>}
      {!d.file && <ActionBarPrimitive.Reload asChild><Btn label="Retry"><RefreshCw size={16} /></Btn></ActionBarPrimitive.Reload>}
    </ActionBarPrimitive.Root>
  );
}
