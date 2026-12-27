'use client';
// Settings → Models & services. Keys go to the server (/api/settings) and never come back to the browser.
import React, { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, Loader2, Play, Trash2 } from 'lucide-react';
import { byokHeaders } from '@/lib/byok-client';

/* ---------- shared bits (same look as settings.jsx) ---------- */
export const Card = ({ title, right, children }) => (
  <section className="border-2 border-black bg-white shadow-[4px_4px_0_0_#000]">
    {title && <div className="flex items-center gap-2 border-b-2 border-black bg-[var(--cs-bg)] px-4 py-2"><span className="flex-1 font-mono text-[11px] font-black uppercase tracking-widest">{title}</span>{right}</div>}
    <div className="divide-y-2 divide-black/10">{children}</div>
  </section>
);
export const Row = ({ label, hint, children, stack }) => (
  <div className={`flex gap-4 px-4 py-3.5 ${stack ? 'flex-col' : 'flex-col sm:flex-row sm:items-center'}`}>
    <div className="min-w-0 flex-1"><div className="text-sm font-black">{label}</div>{hint && <div className="mt-0.5 text-xs text-neutral-600">{hint}</div>}</div>
    <div className="shrink-0">{children}</div>
  </div>
);
const input = 'h-9 w-full border-2 border-black bg-[var(--cs-bg)] px-3 text-sm font-semibold focus:outline-none focus:bg-white focus:shadow-[2px_2px_0_0_var(--cs-second)] disabled:opacity-50';
const sel = 'h-9 cursor-pointer border-2 border-black bg-white px-2 font-mono text-xs font-bold uppercase shadow-[2px_2px_0_0_#000] focus:outline-none disabled:opacity-50';
export const Btn = ({ children, onClick, danger, dark, icon: Icon, busy, disabled, type = 'button' }) => (
  <button type={type} onClick={onClick} disabled={busy || disabled} className={`inline-flex h-9 items-center gap-1.5 border-2 border-black px-3 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] active:translate-y-0.5 disabled:opacity-50 ${danger ? 'bg-red-300 hover:bg-red-400' : dark ? 'bg-black text-yellow-300 hover:bg-neutral-800' : 'bg-white hover:bg-yellow-300'}`}>
    {busy ? <Loader2 size={14} className="animate-spin" /> : Icon && <Icon size={14} />}{children}
  </button>
);
export const Toggle = ({ on, onChange, label, disabled }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={`relative h-7 w-14 border-2 border-black transition-colors disabled:opacity-50 ${on ? 'bg-yellow-300' : 'bg-neutral-200'}`}>
    <span className={`absolute top-0.5 size-5 border-2 border-black transition-all ${on ? 'left-[30px] bg-black' : 'left-0.5 bg-white'}`} />
  </button>
);
const Chip = ({ ok, children }) => (
  <span className={`inline-flex items-center gap-1 border-2 border-black px-2 py-0.5 font-mono text-[10px] font-black uppercase ${ok === true ? 'bg-emerald-300' : ok === false ? 'bg-neutral-200' : 'bg-yellow-300'}`}>{children}</span>
);
const Result = ({ r }) => r ? (
  <div className={`mx-4 mb-3 border-2 border-black px-3 py-2 font-mono text-[11px] font-bold ${r.ok ? 'bg-emerald-100' : 'bg-red-100'}`}>
    {r.ok ? '✓ ' : '✗ '}{r.message}{r.ms ? ` · ${(r.ms / 1000).toFixed(1)}s` : ''}
    {r.image && <img src={r.image} alt="Test result" className="mt-2 h-32 w-32 border-2 border-black object-cover" />}
  </div>
) : null;

/* ---------- server config hook ---------- */
export function useServerConfig(open) {
  const [cfg, setCfg] = useState(null);
  const [err, setErr] = useState('');
  const [models, setModels] = useState({}); // provider → ids, filled by provider tests
  const load = async () => { try { const r = await fetch('/api/settings'); setCfg(await r.json()); setErr(''); } catch (e) { setErr('Could not reach the server.'); } };
  useEffect(() => { if (open) load(); }, [open]);
  const save = async (patch) => {
    const r = await fetch('/api/settings', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.message || 'Save failed');
    setCfg(j); return j;
  };
  const test = async (kind, id) => {
    try {
      const r = await fetch('/api/settings/test', { method: 'POST', headers: byokHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ kind, id }) });
      const j = await r.json();
      if (kind === 'provider' && j.ok && j.models) setModels((m) => ({ ...m, [id]: j.models }));
      return j;
    } catch (e) { return { ok: false, message: 'Network error' }; }
  };
  return { cfg, err, save, test, models, reload: load };
}

const TIERS = [['quick', 'Quick', 'Short drills, quick checks.'], ['default', 'Balanced', 'Everyday tutoring.'], ['complex', 'Deep', 'Hard proofs, building new concepts.']];
const TASKS = [['chat', 'Chat with the tutor', 'Every reply in the conversation.'], ['concept', 'Build a new concept', 'When you open a word that is not on the map yet.'], ['roadmap', 'Deepen a map', 'The "Deepen this map" button.'], ['lens', 'Lens cards', 'Gist, Memes, Quiz, Story… cards.'], ['memory', 'Memory', 'Summarising sessions into long-term memory.']];
const SUGGEST = {
  anthropic: ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'],
  openai: [], google: [], openrouter: [], gateway: ['anthropic/claude-sonnet-5.5'], ollama: [], custom: []
};

function ReadOnlyNote({ cfg }) {
  if (!cfg || cfg.writable) return null;
  return <div className="border-2 border-black bg-yellow-300 px-4 py-3 text-sm font-semibold shadow-[4px_4px_0_0_#000]">Read-only here (hosted). Set these with environment variables in your hosting dashboard. Run the app locally to change them from this window.</div>;
}

/* ---------- model picker (provider + model id) ---------- */
function ModelPicker({ value, onSave, onTest, cfg, models, loadModels, filter = () => true, allowNone, testLabel = 'Test' }) {
  const [prov, setProv] = useState(value?.provider || '');
  const [model, setModel] = useState(value?.model || '');
  const [busy, setBusy] = useState(''); const [res, setRes] = useState(null);
  useEffect(() => { setProv(value?.provider || ''); setModel(value?.model || ''); }, [value?.provider, value?.model]);
  const options = Object.entries(cfg.providers).filter(([id, p]) => filter(id, p));
  const [listId] = useState(() => 'models-' + Math.random().toString(36).slice(2, 8));
  const ids = [...new Set([...(models[prov] || []), ...(SUGGEST[prov] || [])])];
  const dirty = prov !== (value?.provider || '') || model !== (value?.model || '');
  const run = async (what, fn) => { setBusy(what); setRes(null); try { setRes(await fn()); } catch (e) { setRes({ ok: false, message: e.message }); } setBusy(''); };
  return (
    <>
      <div className="flex flex-col gap-2 px-4 pb-3.5 sm:flex-row">
        <select aria-label="Provider" className={sel + ' sm:w-48'} value={prov} disabled={!cfg.writable} onChange={(e) => { setProv(e.target.value); setModel(''); if (e.target.value && !models[e.target.value]) loadModels(e.target.value); }}>
          {allowNone && <option value="">None</option>}
          {!allowNone && !prov && <option value="">Choose provider</option>}
          {options.map(([id, p]) => <option key={id} value={id}>{p.label}{p.ready ? '' : ' (not connected)'}</option>)}
        </select>
        <input aria-label="Model id" className={input + ' flex-1'} list={listId} value={model} disabled={!cfg.writable || !prov} placeholder={prov ? 'Model id, e.g. ' + (SUGGEST[prov]?.[0] || 'pick from the list') : ''} onChange={(e) => setModel(e.target.value)} />
        <datalist id={listId}>{ids.map((m) => <option key={m} value={m} />)}</datalist>
        <div className="flex gap-2">
          {cfg.writable && <Btn dark icon={Check} busy={busy === 'save'} disabled={!dirty || (prov && !model)} onClick={() => run('save', async () => { await onSave(prov ? { provider: prov, model: model.trim() } : null); return { ok: true, message: 'Saved' }; })}>Save</Btn>}
          {onTest && <Btn icon={Play} busy={busy === 'test'} disabled={dirty || !value} onClick={() => run('test', onTest)}>{testLabel}</Btn>}
        </div>
      </div>
      <Result r={res} />
    </>
  );
}

/* ---------- sections ---------- */
export function ModelsSection({ id, sc, go, settings, set }) {
  const { cfg, err, save, test, models } = sc;
  if (err) return <div className="border-2 border-black bg-red-200 p-4 text-sm font-semibold">{err}</div>;
  if (!cfg) return <div className="flex items-center gap-2 p-4 font-mono text-xs font-bold uppercase"><Loader2 size={14} className="animate-spin" />Loading…</div>;
  const loadModels = (p) => test('provider', p);
  const ready = Object.entries(cfg.providers).filter(([, p]) => p.ready);
  const chatRef = cfg.llm[cfg.tasks.chat];

  if (id === 'quick-setup') return <QuickSetup cfg={cfg} ready={ready} chatRef={chatRef} go={go} test={test} settings={settings} />;
  if (id === 'providers') return <><ReadOnlyNote cfg={cfg} />{Object.entries(cfg.providers).map(([pid, p]) => <ProviderCard key={pid} id={pid} p={p} cfg={cfg} save={save} test={test} models={models[pid]} />)}</>;
  if (id === 'llm') return (
    <>
      <ReadOnlyNote cfg={cfg} />
      {TIERS.map(([t, l, d]) => (
        <Card key={t} title={`${l} model`} right={<Chip ok={cfg.providers[cfg.llm[t].provider]?.ready}>{cfg.providers[cfg.llm[t].provider]?.label}</Chip>}>
          <div className="px-4 pt-3 pb-2 text-xs text-neutral-600">{d} Used by: {TASKS.filter(([k]) => cfg.tasks[k] === t).map(([, n]) => n).join(', ') || 'nothing yet'}.</div>
          <ModelPicker value={cfg.llm[t]} cfg={cfg} models={models} loadModels={loadModels} onSave={(ref) => save({ llm: { [t]: ref } })} onTest={() => test('llm', t)} />
        </Card>
      ))}
    </>
  );
  if (id === 'tasks') return (
    <>
      <ReadOnlyNote cfg={cfg} />
      <Card title="Which model does each job">
        {TASKS.map(([k, l, d]) => (
          <Row key={k} label={l} hint={`${d} Now: ${cfg.llm[cfg.tasks[k]].model}`}>
            <div role="radiogroup" aria-label={l} className="flex border-2 border-black shadow-[2px_2px_0_0_#000]">
              {TIERS.map(([t, tl], i) => (
                <button key={t} type="button" role="radio" aria-checked={cfg.tasks[k] === t} disabled={!cfg.writable} onClick={() => save({ tasks: { [k]: t } })} className={`px-3 py-1.5 font-mono text-[11px] font-black uppercase disabled:cursor-not-allowed ${i ? 'border-l-2 border-black' : ''} ${cfg.tasks[k] === t ? 'bg-black text-yellow-300' : 'bg-white hover:bg-yellow-100'}`}>{tl}</button>
              ))}
            </div>
          </Row>
        ))}
      </Card>
    </>
  );
  if (id === 'embedding') return (
    <>
      <ReadOnlyNote cfg={cfg} />
      <Card title="Embedding model" right={<Chip ok={cfg.embedding ? true : false}>{cfg.embedding ? 'Set' : 'Off'}</Chip>}>
        <div className="px-4 pt-3 pb-2 text-xs text-neutral-600">Turns text into vectors so the app can find related ideas and past notes. Next step: memory search across your chats. Anthropic has no embedding models; use OpenAI, Gemini, the Gateway or Ollama (e.g. <code>nomic-embed-text</code>).</div>
        <ModelPicker value={cfg.embedding} allowNone cfg={cfg} models={models} loadModels={loadModels} filter={(_, p) => p.embed} onSave={(ref) => save({ embedding: ref })} onTest={() => test('embedding')} />
      </Card>
    </>
  );
  if (id === 'search') return <SearchSection cfg={cfg} save={save} test={test} />;
  if (id === 'voice') return <VoiceSection settings={settings} set={set} />;
  if (id === 'multimodal') return (
    <>
      <Card title="Input">
        <Row label="Photos to the tutor" hint="The + button in the composer. Send a photo of homework or a whiteboard.">
          <Toggle label="Photos to the tutor" on={settings.photos !== false} onChange={(v) => set({ photos: v })} />
        </Row>
      </Card>
      <ReadOnlyNote cfg={cfg} />
      <Card title="Image generation" right={<Chip ok={cfg.image ? true : false}>{cfg.image ? 'Set' : 'Off'}</Chip>}>
        <div className="px-4 pt-3 pb-2 text-xs text-neutral-600">Draws pictures for lenses (next step: the Diagram lens). The tutor already draws SVG diagrams without this. Testing makes one real image and costs a little.</div>
        <ModelPicker value={cfg.image} allowNone cfg={cfg} models={models} loadModels={loadModels} filter={(_, p) => p.image} onSave={(ref) => save({ image: ref })} onTest={() => test('image')} testLabel="Generate test" />
      </Card>
    </>
  );
  return null;
}

function QuickSetup({ cfg, ready, chatRef, go, test, settings }) {
  const [res, setRes] = useState(null); const [busy, setBusy] = useState(false);
  const voiceOk = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const steps = [
    { n: 1, label: 'Connect a provider', done: ready.length > 0, info: ready.length ? ready.map(([, p]) => p.label).join(', ') : 'Add an API key, or run Ollama for free local models.', to: 'providers' },
    { n: 2, label: 'Choose the chat model', done: !!cfg.providers[chatRef.provider]?.ready, info: `${cfg.providers[chatRef.provider]?.label} · ${chatRef.model}`, to: 'llm' },
    { n: 3, label: 'Test it', done: res?.ok, info: res ? res.message : 'Sends one tiny message.', action: true }
  ];
  const extras = [
    ['Web search', cfg.search.provider !== 'none' && cfg.search.options[cfg.search.provider]?.ready, cfg.search.tutorCanSearch ? 'Tutor can search' : '', 'search'],
    ['Embeddings', !!cfg.embedding, cfg.embedding ? cfg.embedding.model : '', 'embedding'],
    ['Voice', voiceOk && (settings.readAloud || settings.dictation), [settings.readAloud && 'Read aloud', settings.dictation && 'Dictation'].filter(Boolean).join(' · '), 'voice'],
    ['Image generation', !!cfg.image, cfg.image ? cfg.image.model : '', 'multimodal']
  ];
  return (
    <>
      <Card title="Set up chat first">
        {steps.map((s) => (
          <div key={s.n} className="flex items-center gap-3 px-4 py-3.5">
            <span className={`flex size-8 shrink-0 items-center justify-center border-2 border-black font-mono text-sm font-black ${s.done ? 'bg-emerald-300' : 'bg-white'}`}>{s.done ? <Check size={16} /> : s.n}</span>
            <div className="min-w-0 flex-1"><div className="text-sm font-black">{s.label}</div><div className="truncate text-xs text-neutral-600">{s.info}</div></div>
            {s.action ? <Btn dark icon={Play} busy={busy} onClick={async () => { setBusy(true); setRes(await test('llm', cfg.tasks.chat)); setBusy(false); }}>Test</Btn> : <Btn onClick={() => go(s.to)}>Open →</Btn>}
          </div>
        ))}
      </Card>
      <Card title="Optional">
        {extras.map(([l, ok, info, to]) => (
          <div key={l} className="flex items-center gap-3 px-4 py-2.5">
            <span className="min-w-0 flex-1 text-sm font-bold">{l}</span>
            <span className="truncate font-mono text-[11px] text-neutral-600">{info}</span>
            <Chip ok={!!ok}>{ok ? 'On' : 'Off'}</Chip>
            <button type="button" onClick={() => go(to)} className="font-mono text-[11px] font-black uppercase underline underline-offset-2 hover:text-blue-600">Set</button>
          </div>
        ))}
      </Card>
    </>
  );
}

function ProviderCard({ id, p, cfg, save, test, models }) {
  const [key, setKey] = useState(''); const [base, setBase] = useState(p.baseURL || '');
  const [busy, setBusy] = useState(''); const [res, setRes] = useState(null);
  useEffect(() => setBase(p.baseURL || ''), [p.baseURL]);
  const hasBase = ['openrouter', 'ollama', 'custom'].includes(id);
  const run = async (w, fn) => { setBusy(w); setRes(null); try { setRes(await fn()); } catch (e) { setRes({ ok: false, message: e.message }); } setBusy(''); };
  const dirty = !!key.trim() || (hasBase && base !== (p.baseURL || ''));
  return (
    <Card title={p.label} right={<Chip ok={p.ready}>{p.ready ? (p.keySource === 'env' ? 'Connected · .env' : 'Connected') : 'Not connected'}</Chip>}>
      <form onSubmit={(e) => { e.preventDefault(); if (dirty) run('save', async () => { await save({ providers: { [id]: { ...(key.trim() ? { apiKey: key } : {}), ...(hasBase ? { baseURL: base } : {}) } } }); setKey(''); return { ok: true, message: 'Saved on this machine' }; }); }} className="space-y-2 px-4 py-3.5">
        <div className="flex items-center gap-2 text-xs text-neutral-600"><span className="flex-1">{p.hint}{p.env ? <> Env var: <code className="font-bold">{p.env}</code></> : null}</span>{p.keyUrl && <a href={p.keyUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-[11px] font-black uppercase underline">Get a key<ExternalLink size={11} /></a>}</div>
        {(p.needsKey || id === 'custom') && (
          <input type="password" autoComplete="off" aria-label={`${p.label} API key`} className={input} disabled={!cfg.writable} value={key} onChange={(e) => setKey(e.target.value)} placeholder={p.keyMask ? `Current: ${p.keyMask}  (type to replace)` : 'Paste API key'} />
        )}
        {hasBase && <input aria-label={`${p.label} base URL`} className={input} disabled={!cfg.writable} value={base} onChange={(e) => setBase(e.target.value)} placeholder="https://…/v1" />}
        <div className="flex flex-wrap gap-2 pt-1">
          {cfg.writable && <Btn type="submit" dark icon={Check} busy={busy === 'save'} disabled={!dirty}>Save</Btn>}
          <Btn icon={Play} busy={busy === 'test'} disabled={!p.ready} onClick={() => run('test', () => test('provider', id))}>Test</Btn>
          {cfg.writable && p.keySource === 'saved' && <Btn danger icon={Trash2} busy={busy === 'rm'} onClick={() => run('rm', async () => { await save({ providers: { [id]: { apiKey: null } } }); return { ok: true, message: 'Key removed' + (p.env ? ' (the .env key, if any, still applies)' : '') }; })}>Remove key</Btn>}
        </div>
      </form>
      <Result r={res} />
      {models && models.length > 0 && <div className="max-h-28 overflow-y-auto px-4 pb-3 font-mono text-[10px] text-neutral-600">{models.slice(0, 120).join(' · ')}</div>}
    </Card>
  );
}

function SearchSection({ cfg, save, test }) {
  const [key, setKey] = useState(''); const [busy, setBusy] = useState(''); const [res, setRes] = useState(null);
  const cur = cfg.search.provider; const opt = cfg.search.options[cur];
  const run = async (w, fn) => { setBusy(w); setRes(null); try { setRes(await fn()); } catch (e) { setRes({ ok: false, message: e.message }); } setBusy(''); };
  return (
    <>
      <ReadOnlyNote cfg={cfg} />
      <Card title="Web search">
        <Row label="Search provider" hint="Lets the tutor check dates, sources and new facts.">
          <select aria-label="Search provider" className={sel} value={cur} disabled={!cfg.writable} onChange={(e) => { setRes(null); setKey(''); save({ search: { provider: e.target.value } }); }}>
            <option value="none">None</option>
            {Object.entries(cfg.search.options).map(([id, o]) => <option key={id} value={id}>{o.label}{o.ready ? '' : ' (no key)'}</option>)}
          </select>
        </Row>
        {cur !== 'none' && (
          <form onSubmit={(e) => { e.preventDefault(); if (key.trim()) run('save', async () => { await save({ search: { keys: { [cur]: key } } }); setKey(''); return { ok: true, message: 'Saved on this machine' }; }); }} className="space-y-2 px-4 py-3.5">
            <div className="flex items-center gap-2 text-xs text-neutral-600"><span className="flex-1">Env var: <code className="font-bold">{opt.env}</code></span><a href={opt.keyUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-[11px] font-black uppercase underline">Get a key<ExternalLink size={11} /></a></div>
            <input type="password" autoComplete="off" aria-label={`${opt.label} API key`} className={input} disabled={!cfg.writable} value={key} onChange={(e) => setKey(e.target.value)} placeholder={opt.keyMask ? `Current: ${opt.keyMask}  (type to replace)` : 'Paste API key'} />
            <div className="flex gap-2">
              {cfg.writable && <Btn type="submit" dark icon={Check} busy={busy === 'save'} disabled={!key.trim()}>Save</Btn>}
              <Btn icon={Play} busy={busy === 'test'} disabled={!opt.ready} onClick={() => run('test', () => test('search', cur))}>Test</Btn>
            </div>
          </form>
        )}
        <Result r={res} />
        <Row label="Tutor can search the web" hint="When on, the tutor may look things up before answering. Slower, and each search uses your provider's quota.">
          <Toggle label="Tutor can search the web" disabled={!cfg.writable || cur === 'none' || !opt?.ready} on={cfg.search.tutorCanSearch && cur !== 'none'} onChange={(v) => save({ search: { tutorCanSearch: v } })} />
        </Row>
      </Card>
    </>
  );
}

function VoiceSection({ settings, set }) {
  const [voices, setVoices] = useState([]);
  const tts = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const stt = typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  useEffect(() => {
    if (!tts) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load(); window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, [tts]);
  const sorted = useMemo(() => [...voices].sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name)), [voices]);
  const sample = () => {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance('Calculus comes from the Latin for small pebble.');
    const v = voices.find((x) => x.name === settings.voiceName); if (v) u.voice = v;
    u.rate = settings.voiceRate || 1; window.speechSynthesis.speak(u);
  };
  return (
    <>
      <Card title="Read aloud" right={<Chip ok={tts}>{tts ? 'Browser voice' : 'Not supported'}</Chip>}>
        <Row label="Read-aloud button" hint="Adds a speaker button under each tutor reply. Uses your browser's voices: free, offline, private.">
          <Toggle label="Read-aloud button" disabled={!tts} on={!!settings.readAloud} onChange={(v) => set({ readAloud: v })} />
        </Row>
        <Row label="Voice">
          <select aria-label="Voice" className={sel + ' max-w-64'} disabled={!tts} value={settings.voiceName || ''} onChange={(e) => set({ voiceName: e.target.value })}>
            <option value="">System default</option>
            {sorted.map((v) => <option key={v.name} value={v.name}>{v.lang} · {v.name}</option>)}
          </select>
        </Row>
        <Row label={`Speed · ${(settings.voiceRate || 1).toFixed(1)}×`}>
          <div className="flex items-center gap-3">
            <input type="range" min="0.6" max="1.6" step="0.1" aria-label="Speed" value={settings.voiceRate || 1} onChange={(e) => set({ voiceRate: +e.target.value })} className="w-40 accent-black" />
            <Btn icon={Play} disabled={!tts} onClick={sample}>Try</Btn>
          </div>
        </Row>
      </Card>
      <Card title="Dictation" right={<Chip ok={stt}>{stt ? 'Supported' : 'Not in this browser'}</Chip>}>
        <Row label="Microphone button" hint="Talk instead of typing. Chrome and Edge send audio to their speech service; Firefox has no support.">
          <Toggle label="Microphone button" disabled={!stt} on={!!settings.dictation} onChange={(v) => set({ dictation: v })} />
        </Row>
        <Row label="Dictation language">
          <select aria-label="Dictation language" className={sel} disabled={!stt} value={settings.dictationLang || 'en-US'} onChange={(e) => set({ dictationLang: e.target.value })}>
            {[['en-US', 'English'], ['fr-FR', 'Français'], ['ar-MA', 'العربية (المغرب)'], ['es-ES', 'Español']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Row>
      </Card>
    </>
  );
}
