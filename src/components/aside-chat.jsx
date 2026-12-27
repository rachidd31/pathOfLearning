'use client';
// Side chat ("incognito"): a separate chat in the canvas for a quick question or task, outside the lesson.
// No lesson context goes in, no tutor state comes back, nothing is saved: the messages live in memory only
// and are gone when the tab is cleared or the page reloads. Plugins still work (/manim, /widget, /notes…).
import React, { useEffect, useRef } from 'react';
import { AssistantRuntimeProvider, useExternalStoreRuntime, SimpleImageAttachmentAdapter } from '@assistant-ui/react';
import { SlashMenu, SlashScope, takeSlash } from '@/components/extensions';
import { ComposerBridge, ComposerPlus } from '@/components/composer-extras';
import { HighlightContext } from '@/components/rich-text';

const images = new SimpleImageAttachmentAdapter();
import { Thread } from '@/components/assistant-ui/elements/thread.aui';
import { EyeOff, Trash2 } from 'lucide-react';
import { byokHeaders } from '@/lib/byok-client';

/** the side chat's messages, kept by the app in memory (never in localStorage) */
export function AsidePanel({ state, setState, model, openExtensions }) {
  const abort = useRef(null);
  const msgs = state.messages; const latest = useRef(msgs); latest.current = msgs;
  const send = async (text, pics = []) => {
    const next = [...latest.current, { role: 'user', text, pics }, { role: 'assistant', text: '', streaming: true }];
    setState((s) => ({ ...s, messages: next, busy: true }));
    const ctl = new AbortController(); abort.current = ctl; let out = '';
    const put = (t, done) => setState((s) => { const m = [...s.messages]; m[m.length - 1] = { role: 'assistant', text: t, streaming: !done }; return { ...s, messages: m, busy: !done }; });
    try {
      const res = await fetch('/api/tutor', { method: 'POST', headers: byokHeaders({ 'content-type': 'application/json' }), signal: ctl.signal,
        body: JSON.stringify({ aside: true, task: 'chat', model: model || undefined, images: pics.length ? pics : undefined, messages: next.filter((m) => !m.streaming && m.text).map((m) => ({ role: m.role, content: m.text })) }) });
      if (!res.ok || !res.body) { let msg = 'The model is not available.'; try { msg = (await res.json()).message || msg; } catch {} put(msg, true); return; }
      const rd = res.body.getReader(); const dec = new TextDecoder();
      for (;;) { const { value, done } = await rd.read(); if (done) break; out += dec.decode(value, { stream: true }); put(out.split('\n@@STATE\n')[0], false); }
      put(out.split('\n@@STATE\n')[0].trim() || '…', true);
    } catch (e) { put((out.split('\n@@STATE\n')[0] || '') + (e?.name === 'AbortError' ? '' : '\n\n(Connection lost.)'), true); }
  };
  // a question sent from the main chat with /aside …
  useEffect(() => { if (state.ask && !state.busy) { const q = state.ask; setState((s) => ({ ...s, ask: '' })); send(q); } }, [state.ask]);
  const runtime = useExternalStoreRuntime({
    messages: msgs, isRunning: !!state.busy,
    onCancel: async () => { abort.current?.abort(); },
    convertMessage: (m, i) => ({ id: 'aside-' + i, role: m.role, content: [{ type: 'text', text: m.text || (m.streaming ? '' : '…') }, ...(m.pics || []).map((image) => ({ type: 'image', image }))], ...(m.role !== 'user' ? { status: m.streaming ? { type: 'running' } : { type: 'complete', reason: 'stop' } } : {}) }),
    onNew: async (message) => {
      const raw = message.content.filter((p) => p.type === 'text').map((p) => p.text).join('\n').trim();
      const tok = takeSlash('aside'); const t = tok ? `/${tok} ${raw}`.trim() : raw;
      const pics = (message.attachments || []).flatMap((a) => a.content || []).filter((p) => p.type === 'image' && p.image).map((p) => p.image).slice(0, 4);
      if (t || pics.length) await send(t || 'What is this?', pics);
    },
    adapters: { attachments: images }
  });
  return (
    <div className="flex h-full min-h-0 flex-col bg-[#F4F1EA]">
      <div className="flex items-center gap-2 border-b-2 border-black bg-neutral-900 px-3 py-1.5 text-white">
        <EyeOff size={14} />
        <span className="font-mono text-[11px] font-black uppercase tracking-wide">Side chat · incognito</span>
        <span className="hidden truncate text-xs text-neutral-400 sm:inline">No lesson context. Nothing is saved or remembered.</span>
        <button type="button" onClick={() => { abort.current?.abort(); setState({ messages: [], busy: false }); }} disabled={!msgs.length}
          className="ml-auto inline-flex items-center gap-1 border-2 border-white px-1.5 py-0.5 font-mono text-[10px] font-black uppercase hover:bg-white hover:text-black disabled:opacity-30">
          <Trash2 size={11} />Clear
        </button>
      </div>
      <div className="min-h-0 flex-1">
        <AssistantRuntimeProvider runtime={runtime}>
          <SlashScope.Provider value="aside"><ComposerBridge.Provider value={{ aside: true, openExtensions }}><HighlightContext.Provider value={false}>
            <Thread components={{ ComposerTop: SlashMenu, ComposerPlus }} />
          </HighlightContext.Provider></ComposerBridge.Provider></SlashScope.Provider>
        </AssistantRuntimeProvider>
      </div>
    </div>);
}
