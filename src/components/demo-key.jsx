'use client';
// Online demo only: the visitor brings their own API key. Shown in the app header when NEXT_PUBLIC_DEMO_MODE=1.
import React, { useEffect, useState } from 'react';
import { KeyRound, X, ExternalLink } from 'lucide-react';
import { DEMO, DEMO_PROVIDERS } from '@/lib/demo-mode';
import { getVisitorKey, setVisitorKey, forgetVisitorKey, isRemembered, onVisitorKey, providerInfo } from '@/lib/byok-client';

const SEEN = 'pol-key-dialog-seen';
const label = 'font-mono text-[10px] font-black uppercase tracking-widest';
const field = 'h-9 w-full border-2 border-black bg-white px-2 font-mono text-sm outline-none focus:bg-yellow-50';
const btn = 'h-9 border-2 border-black px-3 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none';

export function DemoKeyButton() {
  const [cur, setCur] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setCur(getVisitorKey());
    // first visit in this tab: offer the key screen once
    if (!getVisitorKey() && !sessionStorage.getItem(SEEN)) { sessionStorage.setItem(SEEN, '1'); setOpen(true); }
    const off = onVisitorKey(setCur);
    const ask = () => setOpen(true);
    window.addEventListener('pol-ask-key', ask);
    return () => { off(); window.removeEventListener('pol-ask-key', ask); };
  }, []);
  if (!DEMO) return null;
  return <>
    <button type="button" onClick={() => setOpen(true)} aria-label={cur ? 'Your API key' : 'Add your API key'} title={cur ? `Using your ${providerInfo(cur.provider)?.label} key` : 'Add your own API key to use the tutor'}
      className={`flex h-9 shrink-0 items-center gap-1.5 border-2 border-black px-2.5 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] ${cur ? 'bg-white hover:bg-[var(--cs-accent)]' : 'bg-[#FACC15]'}`}>
      <KeyRound size={15} /><span className="hidden sm:inline">{cur ? 'Your key' : 'Add key'}</span>
    </button>
    {open && <KeyDialog cur={cur} onClose={() => setOpen(false)} />}
  </>;
}

function KeyDialog({ cur, onClose }) {
  const [provider, setProvider] = useState(cur?.provider || 'anthropic');
  const [model, setModel] = useState(cur?.model || providerInfo(cur?.provider || 'anthropic').model);
  const [key, setKey] = useState('');
  const [remember, setRemember] = useState(isRemembered());
  const info = providerInfo(provider);
  const pick = (id) => { setProvider(id); setModel(providerInfo(id).model); };
  const looksOff = key && info.keyStart && !key.trim().startsWith(info.keyStart);
  const save = (e) => { e.preventDefault(); if (!key.trim() && !cur) return; setVisitorKey({ provider, model: model || info.model, key: key.trim() || cur.key }, remember); onClose(); };
  useEffect(() => { const esc = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-3" role="dialog" aria-modal="true" aria-label="Use your own API key">
      <form onSubmit={save} className="max-h-[95svh] w-full max-w-md overflow-y-auto border-2 border-black bg-white p-4 shadow-[6px_6px_0_0_#000]">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <div className={`${label} inline-block border-2 border-black bg-black px-2 py-0.5 text-[#FACC15]`}>Online demo</div>
            <h2 className="mt-2 font-mono text-base font-black uppercase">Bring your own API key</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-8 place-items-center border-2 border-black hover:bg-[#FACC15]"><X size={16} /></button>
        </div>
        <p className="mb-3 text-sm">This demo runs on your own AI account, so you pay your provider for what you use. A few example topics work without a key.</p>

        <label className="mb-3 block"><span className={label}>Provider</span>
          <select className={field} value={provider} onChange={(e) => pick(e.target.value)}>
            {DEMO_PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </label>
        <label className="mb-3 block"><span className={label}>Model</span>
          <input className={field} value={model} onChange={(e) => setModel(e.target.value)} spellCheck={false} autoComplete="off" />
        </label>
        <label className="mb-1 block"><span className={label}>API key</span>
          <input className={field} type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={cur ? 'Saved. Type a new one to replace it' : info.keyStart ? `${info.keyStart}…` : 'Paste your key'} spellCheck={false} autoComplete="off" />
        </label>
        <div className="mb-3 flex items-center justify-between gap-2 text-xs">
          <a href={info.keyUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-[#2563EB] underline">Get a {info.label} key <ExternalLink size={11} /></a>
          {looksOff && <span className="font-bold text-red-700">That doesn't look like a {info.label} key</span>}
        </div>
        <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 accent-black" />Remember on this device</label>

        <div className="mb-4 border-2 border-black bg-[#FACC15]/30 p-2 text-xs leading-relaxed">
          <b>Where your key goes.</b> It stays in this browser tab{remember ? ' and on this device until you forget it' : ' and is gone when you close it'}. With each request it is sent over HTTPS to this site's server, which uses it only in memory to call {info.label} for you. It is never saved or written to logs on the server. Set a spending limit on the key with your provider.
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {cur ? <button type="button" className={`${btn} bg-white hover:bg-red-200`} onClick={() => { forgetVisitorKey(); onClose(); }}>Forget my key</button>
            : <button type="button" className={`${btn} bg-white hover:bg-[var(--cs-accent)]`} onClick={onClose}>Try without a key</button>}
          <button type="submit" disabled={!key.trim() && !cur} className={`${btn} bg-[#2563EB] text-white disabled:opacity-50`}>Use this key</button>
        </div>
      </form>
    </div>
  );
}
