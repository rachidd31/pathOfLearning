'use client';
// Profile menu (sidebar footer) + Settings window. Neo-brutalist, same tokens as the workspace.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ModelsSection, useServerConfig } from '@/components/settings-models';
import {
  User, SlidersHorizontal, Palette, Cpu, MessagesSquare, Layers, Brain, MousePointerClick, BarChart3,
  Database, Keyboard, Info, Search, X, ChevronUp, Settings as SettingsIcon, Download, Upload, Trash2,
  Zap, KeyRound, ListChecks, Binary, Globe, Mic, ImageIcon
} from 'lucide-react';

import { applyTheme } from '@/lib/themes';
import { AppearancePreview } from '@/components/settings-appearance';

export const SETTINGS_KEY = 'cs.settings';
export const DEFAULT_SETTINGS = {
  name: '', color: '#FACC15', goal: '', level: '', about: '',
  replyLang: 'auto', length: 'telegraphic', showChoices: true, highlight: true, checks: true, photos: true,
  readAloud: false, voiceName: '', voiceRate: 1, dictation: false, dictationLang: 'en-US',
  textSize: 'm', reduceMotion: false, restoreTabs: true, menuOff: []
};

export function useSettings() {
  const [settings, setSettings] = useState(() => {
    try { return { ...DEFAULT_SETTINGS, ...(JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')) }; } catch (e) { return DEFAULT_SETTINGS; }
  });
  useEffect(() => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {} }, [settings]);
  useEffect(() => { applyTheme(settings); }, [settings.theme, settings.textSize, settings.fontPx, settings.font, settings.mono, settings.reduceMotion]);
  const set = (patch) => setSettings((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }));
  return [settings, set];
}

/** One line for the tutor's context block. */
export function settingsContext(s, interests) {
  const parts = [];
  if (s.name) parts.push(`name=${s.name}`);
  if (s.goal) parts.push(`goal=${s.goal}`);
  if (s.level) parts.push(`level=${s.level}`);
  parts.push(`reply language=${s.replyLang === 'auto' ? 'same as the student' : s.replyLang}`);
  parts.push(`answer length=${s.length}${s.length === 'detailed' ? ' (still no fluff; fuller explanations allowed)' : ''}`);
  parts.push(`highlights=${s.highlight === false ? 'off (write no {{ }} marks)' : 'on'}`);
  if (s.about) parts.push(`about them: ${s.about.slice(0, 280)}`);
  return `Student settings (set by the student): ${parts.join('; ')}.`;
}

const initials = (name) => (String(name || '').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2) || 'U').toUpperCase();

export function Avatar({ settings, size = 32 }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center border-2 border-black font-mono font-black text-black" style={{ width: size, height: size, background: settings.color, fontSize: size * 0.38 }}>
      {initials(settings.name)}
    </span>
  );
}

/* ---------------- profile menu ---------------- */
export function ProfileMenu({ settings, cloud, onOpen }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  const go = (sec) => { setOpen(false); onOpen(sec); };
  const Item = ({ icon: Icon, label, hint, sec }) => (
    <button role="menuitem" type="button" onClick={() => go(sec)} className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-semibold hover:bg-black hover:text-yellow-300 focus:bg-black focus:text-yellow-300 focus:outline-none">
      <Icon size={16} /><span className="flex-1">{label}</span>{hint && <span className="font-mono text-[10px] opacity-60">{hint}</span>}
    </button>
  );
  return (
    <div ref={ref} className="relative">
      {open && (
        <div role="menu" className="absolute bottom-full left-0 right-0 mb-2 border-2 border-black bg-white shadow-[4px_4px_0_0_#000]">
          <Item icon={User} label="Profile" sec="profile" />
          <Item icon={SettingsIcon} label="Settings" hint="Ctrl+," sec="general" />
          <Item icon={Cpu} label="Models & services" sec="quick-setup" />
          <Item icon={BarChart3} label="Learning progress" sec="progress" />
          <div className="border-t-2 border-black" />
          <Item icon={Keyboard} label="Shortcuts" sec="shortcuts" />
          <Item icon={Info} label="About" sec="about" />
        </div>
      )}
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={`flex w-full items-center gap-2.5 border-2 border-black px-2.5 py-2 text-left shadow-[3px_3px_0_0_#000] transition-transform active:translate-y-0.5 ${open ? 'bg-yellow-300' : 'bg-white hover:bg-yellow-100'}`}>
        <Avatar settings={settings} size={30} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-sm font-black">{settings.name || 'Set your name'}</span>
          <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-500">Learner · {cloud ? 'synced' : 'this device'}</span>
        </span>
        <ChevronUp size={16} className={open ? '' : 'rotate-180'} />
      </button>
    </div>
  );
}

/* ---------------- settings window ---------------- */
const NAV = [
  { group: 'Personal', items: [
    { id: 'profile', label: 'Profile', icon: User, keys: 'name avatar color goal level interests about me' },
    { id: 'general', label: 'General', icon: SlidersHorizontal, keys: 'language reply tabs startup' },
    { id: 'appearance', label: 'Appearance', icon: Palette, keys: 'theme colour color sidebar background accent text size font motion animation length short telegraphic detailed choices buttons highlight keywords conversation replies' }
  ] },
  { group: 'Models & services', items: [
    { id: 'quick-setup', label: 'Quick setup', icon: Zap, keys: 'start connect test setup', models: true },
    { id: 'providers', label: 'Providers', icon: KeyRound, keys: 'api key anthropic openai google gemini openrouter gateway ollama local', models: true },
    { id: 'llm', label: 'Language models', icon: Cpu, keys: 'claude haiku sonnet opus gpt tier quick balanced deep', models: true },
    { id: 'tasks', label: 'Task models', icon: ListChecks, keys: 'jobs chat concept roadmap lens', models: true },
    { id: 'embedding', label: 'Embedding models', icon: Binary, keys: 'vectors memory search rag', models: true },
    { id: 'search', label: 'Search', icon: Globe, keys: 'web tavily brave exa internet', models: true },
    { id: 'voice', label: 'Voice', icon: Mic, keys: 'read aloud speak dictation microphone tts stt', models: true },
    { id: 'multimodal', label: 'Multimodal generation', icon: ImageIcon, keys: 'image photo picture vision', models: true }
  ] },
  { group: 'Tutor', items: [
    { id: 'memory', label: 'Memory', icon: Brain, keys: 'what the tutor knows forget profile concepts' }
  ] },
  { group: 'Workspace', items: [
    { id: 'lenses', label: 'Right-click menu', icon: MousePointerClick, keys: 'lenses tabs analogies history simulation map' },
    { id: 'progress', label: 'Learning progress', icon: BarChart3, keys: 'stats sessions messages concepts talents' }
  ] },
  { group: 'System', items: [
    { id: 'data', label: 'Data', icon: Database, keys: 'export import backup clear reset storage sync' },
    { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard, keys: 'keyboard keys' },
    { id: 'about', label: 'About', icon: Info, keys: 'version license' }
  ] }
];
const ALL_NAV = NAV.flatMap((g) => g.items);

const Card = ({ title, children }) => (
  <section className="border-2 border-black bg-white shadow-[4px_4px_0_0_#000]">
    {title && <div className="border-b-2 border-black bg-[var(--cs-bg)] px-4 py-2 font-mono text-[11px] font-black uppercase tracking-widest">{title}</div>}
    <div className="divide-y-2 divide-black/10">{children}</div>
  </section>
);
const Row = ({ label, hint, children, stack }) => (
  <div className={`flex gap-4 px-4 py-3.5 ${stack ? 'flex-col' : 'flex-col sm:flex-row sm:items-center'}`}>
    <div className="min-w-0 flex-1">
      <div className="text-sm font-black">{label}</div>
      {hint && <div className="mt-0.5 text-xs text-neutral-600">{hint}</div>}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);
const Select = ({ value, onChange, options, label }) => (
  <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-9 min-w-44 cursor-pointer border-2 border-black bg-white px-2 font-mono text-xs font-bold uppercase shadow-[2px_2px_0_0_#000] focus:outline-none focus:shadow-[2px_2px_0_0_var(--cs-second)]">
    {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>
);
const Toggle = ({ on, onChange, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-7 w-14 border-2 border-black transition-colors ${on ? 'bg-yellow-300' : 'bg-neutral-200'}`}>
    <span className={`absolute top-0.5 size-5 border-2 border-black bg-black transition-all ${on ? 'left-[30px]' : 'left-0.5 bg-white'}`} />
  </button>
);
const Segmented = ({ value, onChange, options, label }) => (
  <div role="radiogroup" aria-label={label} className="flex border-2 border-black shadow-[2px_2px_0_0_#000]">
    {options.map(([v, l], i) => (
      <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)} className={`px-3 py-1.5 font-mono text-[11px] font-black uppercase ${i ? 'border-l-2 border-black' : ''} ${value === v ? 'bg-black text-yellow-300' : 'bg-white hover:bg-yellow-100'}`}>{l}</button>
    ))}
  </div>
);
const Btn = ({ children, onClick, danger, icon: Icon }) => (
  <button type="button" onClick={onClick} className={`inline-flex items-center gap-1.5 border-2 border-black px-3 py-1.5 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000] active:translate-y-0.5 ${danger ? 'bg-red-300 hover:bg-red-400' : 'bg-white hover:bg-yellow-300'}`}>
    {Icon && <Icon size={14} />}{children}
  </button>
);
const input = 'w-full border-2 border-black bg-[var(--cs-bg)] px-3 py-2 text-sm font-semibold focus:outline-none focus:bg-white focus:shadow-[2px_2px_0_0_var(--cs-second)]';

export function SettingsDialog({ talents, talentsBadge, open, section, setSection, onClose, settings, set, interests, setInterests, record, setRecord, stats, tutorState, cloud, menuTools, storageKeys, sessions, onConsolidate }) {
  const [q, setQ] = useState('');
  const sc = useServerConfig(open);
  const [newInterest, setNewInterest] = useState('');
  const fileRef = useRef(null);
  const panelRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    setQ('');
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    panelRef.current?.focus();
    return () => document.removeEventListener('keydown', esc);
  }, [open, onClose]);
  const nav = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return NAV;
    return NAV.map((g) => ({ ...g, items: g.items.filter((i) => (i.label + ' ' + i.keys).toLowerCase().includes(t)) })).filter((g) => g.items.length);
  }, [q]);
  if (!open) return null;
  // the old Conversation section now lives in Appearance's preview
  const cur = ALL_NAV.find((i) => i.id === (section === 'conversation' ? 'appearance' : section)) || ALL_NAV[0];

  const addInterest = () => {
    const v = newInterest.trim().slice(0, 30);
    if (v && !interests.some((x) => x.toLowerCase() === v.toLowerCase())) setInterests([...interests, v].slice(0, 16));
    setNewInterest('');
  };

  const exportData = () => {
    const dump = {};
    storageKeys.forEach((k) => { try { const v = localStorage.getItem(k); if (v) dump[k] = JSON.parse(v); } catch (e) {} });
    const blob = new Blob([JSON.stringify({ app: 'concept-surgeon', exportedAt: new Date().toISOString(), data: dump }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `concept-surgeon-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const importData = async (file) => {
    try {
      const j = JSON.parse(await file.text());
      if (j.app !== 'concept-surgeon' || !j.data) throw new Error('bad');
      if (!window.confirm('Replace the data on this device with this backup? The page will reload.')) return;
      Object.entries(j.data).forEach(([k, v]) => { if (storageKeys.includes(k)) localStorage.setItem(k, JSON.stringify(v)); });
      location.reload();
    } catch (e) { window.alert('This file is not a Path of Learning backup.'); }
  };
  const clearAll = () => {
    if (!window.confirm('Delete all chats, progress, talents and settings on this device? This cannot be undone.')) return;
    storageKeys.forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} });
    location.reload();
  };

  const body = {
    profile: (
      <>
        <Card title="You">
          <div className="flex items-center gap-4 px-4 py-4">
            <Avatar settings={settings} size={64} />
            <div className="min-w-0 flex-1 space-y-2">
              <input className={input} placeholder="Your name" value={settings.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} aria-label="Display name" />
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-black uppercase">Color</span>
                {['#FACC15', '#60A5FA', '#86EFAC', '#FCA5A5', '#C4B5FD', '#FDBA74'].map((c) => (
                  <button key={c} type="button" aria-label={`Avatar color ${c}`} onClick={() => set({ color: c })} className={`size-6 border-2 border-black ${settings.color === c ? 'shadow-[2px_2px_0_0_#000] -translate-y-0.5' : ''}`} style={{ background: c }} />
                ))}
              </div>
            </div>
          </div>
        </Card>
        <Card title="How you learn">
          <Row label="Why you're here" hint="The tutor picks the route with this.">
            <Segmented label="Goal" value={settings.goal} onChange={(v) => set({ goal: v })} options={[['class', 'Class'], ['curiosity', 'Curiosity'], ['building', 'Building']]} />
          </Row>
          <Row label="Level" hint="Where your pickup point usually is.">
            <Select label="Level" value={settings.level} onChange={(v) => set({ level: v })} options={[['', 'Let the tutor find out'], ['middle school', 'Middle school'], ['high school', 'High school'], ['university', 'University'], ['self-taught', 'Self-taught'], ['professional', 'Professional']]} />
          </Row>
          <Row label="About you" hint="Anything the tutor should know. Max 280 characters." stack>
            <textarea className={input + ' min-h-20 resize-y'} maxLength={280} value={settings.about} onChange={(e) => set({ about: e.target.value })} placeholder="e.g. Software engineer, I like seeing the code version of an idea." aria-label="About you" />
          </Row>
          <Row label="Interests" hint="Used for examples and analogies." stack>
            <div className="flex flex-wrap gap-1.5">
              {interests.map((x) => (
                <span key={x} className="inline-flex items-center gap-1 border-2 border-black bg-yellow-300 px-2 py-0.5 font-mono text-[11px] font-black uppercase">
                  {x}<button type="button" aria-label={`Remove ${x}`} onClick={() => setInterests(interests.filter((y) => y !== x))} className="hover:text-red-700"><X size={12} /></button>
                </span>
              ))}
              <form onSubmit={(e) => { e.preventDefault(); addInterest(); }} className="flex">
                <input value={newInterest} onChange={(e) => setNewInterest(e.target.value)} placeholder="Add (football, MMA, music…)" className="h-7 w-52 border-2 border-black bg-white px-2 text-xs font-semibold focus:outline-none" aria-label="New interest" />
                <button type="submit" className="h-7 border-2 border-l-0 border-black bg-black px-2 font-mono text-[11px] font-black text-yellow-300">ADD</button>
              </form>
            </div>
          </Row>
        </Card>
      </>
    ),
    general: (
      <Card title="Language & startup">
        <Row label="Tutor reply language" hint="Auto answers in the language you write in.">
          <Select label="Tutor reply language" value={settings.replyLang} onChange={(v) => set({ replyLang: v })} options={[['auto', 'Auto'], ['English', 'English'], ['French', 'Français'], ['Moroccan Darija', 'Darija'], ['Arabic', 'العربية'], ['Spanish', 'Español']]} />
        </Row>
        <Row label="Reopen my tabs" hint="Keep open tabs after a page reload.">
          <Toggle label="Reopen my tabs" on={settings.restoreTabs} onChange={(v) => set({ restoreTabs: v })} />
        </Row>
      </Card>
    ),
    appearance: <AppearancePreview settings={settings} set={set} />,
    talents,
    memory: <MemorySection record={record} setRecord={setRecord} sessions={sessions || []} onConsolidate={onConsolidate} />,
    lenses: (
      <Card title="Options when you right-click a selection">
        {menuTools.map((t) => {
          const on = !settings.menuOff.includes(t.id);
          return (
            <Row key={t.id} label={<span className="inline-flex items-center gap-2"><t.Icon size={15} />{t.label}</span>}>
              <Toggle label={t.label} on={on} onChange={(v) => set({ menuOff: v ? settings.menuOff.filter((x) => x !== t.id) : [...settings.menuOff, t.id] })} />
            </Row>
          );
        })}
      </Card>
    ),
    progress: (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {stats.map(([label, value, sub]) => (
          <div key={label} className="border-2 border-black bg-white p-4 shadow-[4px_4px_0_0_#000]">
            <div className="font-mono text-[10px] font-black uppercase tracking-widest text-neutral-500">{label}</div>
            <div className="mt-1 text-3xl font-black tabular-nums">{value}</div>
            {sub && <div className="text-xs text-neutral-600">{sub}</div>}
          </div>
        ))}
      </div>
    ),
    data: (
      <Card title="Your data">
        <Row label="Export" hint="Download chats, progress, talents and settings as one JSON file.">
          <Btn icon={Download} onClick={exportData}>Export</Btn>
        </Row>
        <Row label="Import" hint="Restore a backup on this device.">
          <Btn icon={Upload} onClick={() => fileRef.current?.click()}>Import</Btn>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importData(f); e.target.value = ''; }} />
        </Row>
        <Row label="Delete everything on this device" hint={cloud ? 'Cloud copies in Supabase are not deleted.' : 'Cannot be undone. Export first.'}>
          <Btn danger icon={Trash2} onClick={clearAll}>Delete</Btn>
        </Row>
      </Card>
    ),
    shortcuts: (
      <Card title="Keyboard & mouse">
        {[['Ctrl + ,', 'Open settings'], ['Read-aloud button', 'Speak a tutor reply (turn on in Voice)'], ['Enter', 'Send message'], ['Shift + Enter', 'New line'], ['Select text + right-click', 'Open it in a new tab'], ['Middle-click a tab', 'Close the tab'], ['Esc', 'Close a menu or this window']].map(([k, d]) => (
          <div key={k} className="flex items-center justify-between gap-4 px-4 py-2.5">
            <span className="text-sm">{d}</span>
            <kbd className="border-2 border-black bg-[var(--cs-bg)] px-2 py-0.5 font-mono text-[11px] font-black shadow-[2px_2px_0_0_#000]">{k}</kbd>
          </div>
        ))}
      </Card>
    ),
    about: (
      <Card title="Path of Learning">
        <div className="space-y-2 px-4 py-4 text-sm">
          <img src="/brand/logo.png" alt="Path of Learning" className="mb-2 h-28 w-auto" /><p><b>Path of Learning.</b> A tutor that drives you from where you are to the concept, by the shortest honest route.</p>
          <p className="text-neutral-600">Next.js · React · AI SDK + Claude · assistant-ui (MIT) · shadcn/ui · Supabase · KaTeX.</p>
        </div>
      </Card>
    )
  }[cur.id] || (cur.models ? <ModelsSection id={cur.id} sc={sc} go={setSection} settings={settings} set={set} /> : null);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-3 sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Settings" className="flex h-full max-h-[860px] w-full max-w-6xl overflow-hidden border-2 border-black bg-[var(--cs-bg)] shadow-[8px_8px_0_0_#000] focus:outline-none">
        <aside className="hidden w-64 shrink-0 flex-col border-r-2 border-black bg-white md:flex">
          <div className="flex items-center justify-between border-b-2 border-black px-4 py-3">
            <span className="font-mono text-sm font-black uppercase tracking-wider">Settings</span>
          </div>
          <div className="p-3">
            <label className="flex items-center gap-2 border-2 border-black bg-[var(--cs-bg)] px-2.5 focus-within:bg-white focus-within:shadow-[2px_2px_0_0_var(--cs-second)]">
              <Search size={15} className="text-neutral-500" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search settings" className="h-9 w-full bg-transparent text-sm font-semibold focus:outline-none" aria-label="Search settings" />
            </label>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 pb-4">
            {nav.map((g) => (
              <div key={g.group} className="mt-3 first:mt-0">
                <div className="px-2 pb-1 font-mono text-[10px] font-black uppercase tracking-widest text-neutral-500">{g.group}</div>
                {g.items.map((i) => (
                  <button key={i.id} type="button" onClick={() => setSection(i.id)} aria-current={cur.id === i.id ? 'page' : undefined} className={`mb-1 flex w-full items-center gap-2.5 border-2 px-2.5 py-1.5 text-left text-sm font-bold ${cur.id === i.id ? 'border-black bg-yellow-300 shadow-[2px_2px_0_0_#000]' : 'border-transparent hover:border-black hover:bg-[#FDF0C4]'}`}>
                    <i.icon size={16} /><span className="flex-1">{i.label}</span>{i.id === 'talents' && talentsBadge && <span className="font-mono text-[10px] tabular-nums">{talentsBadge}</span>}
                  </button>
                ))}
              </div>
            ))}
            {!nav.length && <div className="px-2 py-3 text-sm text-neutral-600">No match.</div>}
          </nav>
        </aside>
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-3 border-b-2 border-black bg-white px-4 py-3">
            <select aria-label="Section" value={cur.id} onChange={(e) => setSection(e.target.value)} className="h-9 border-2 border-black bg-white px-2 font-mono text-xs font-black uppercase md:hidden">
              {ALL_NAV.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
            </select>
            <h2 className="hidden flex-1 text-xl font-black md:block">{cur.label}</h2>
            <span className="flex-1 md:hidden" />
            <button type="button" onClick={onClose} aria-label="Close settings" className="inline-flex size-9 items-center justify-center border-2 border-black bg-white shadow-[2px_2px_0_0_#000] hover:bg-red-300"><X size={18} /></button>
          </div>
          <div className={`flex-1 overflow-y-auto ${cur.wide ? 'p-0' : 'p-4 sm:p-6'}`}>
            {cur.wide ? <div className="h-full min-h-0">{body}</div> : <div className="mx-auto max-w-3xl space-y-5">{body}</div>}
          </div>
        </main>
      </div>
    </div>
  );
}

/* ---------------- memory ---------------- */
const day = (t) => (t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '');
const TYPE_LABEL = { goal: 'Goal', level: 'Level', style: 'Style', priorities: 'Priorities', knows: 'Already knows', interest: 'Interest', misconception: 'Misconception', struggle: 'Struggle', preference: 'Preference', background: 'Background' };
function MemorySection({ record, setRecord, sessions, onConsolidate }) {
  const [hist, setHist] = useState(false); const [busy, setBusy] = useState(''); const [tab, setTab] = useState('facts');
  const facts = record.facts || []; const open = facts.filter((f) => !f.to); const closed = facts.filter((f) => f.to).sort((a, b) => b.to - a.to);
  const eps = [...(record.episodes || [])].sort((a, b) => b.at - a.at);
  const nodes = Object.entries(record.nodes || {}).sort((a, b) => (a[1].card ? new Date(a[1].card.due) : Infinity) - (b[1].card ? new Date(b[1].card.due) : Infinity) || b[1].level - a[1].level);
  const title = (sid) => sessions.find((x) => x.id === sid)?.title || 'Deleted chat';
  const delFact = (id) => setRecord((r) => ({ ...r, facts: (r.facts || []).filter((f) => f.id !== id) }));
  const FactRow = ({ f }) => (
    <div className="flex items-center gap-3 px-4 py-2">
      <span className={`w-28 shrink-0 font-mono text-[10px] font-black uppercase ${f.type === 'misconception' || f.type === 'struggle' ? 'text-red-700' : ''}`}>{TYPE_LABEL[f.type] || f.type}</span>
      <span className={`min-w-0 flex-1 text-sm ${f.to ? 'text-neutral-500 line-through' : ''}`}>{f.text}{f.concept ? <span className="ml-1 border border-black px-1 font-mono text-[9px] font-black uppercase">{f.concept}</span> : null}</span>
      <span className="shrink-0 font-mono text-[10px] text-neutral-500">{day(f.from)}{f.to ? ' → ' + day(f.to) + (f.resolved ? ' ✓' : '') : ''}{f.seen > 1 ? ' ×' + f.seen : ''}</span>
      <button type="button" aria-label={`Forget ${f.text}`} onClick={() => delFact(f.id)} className="border-2 border-transparent p-1 hover:border-black hover:bg-red-300"><Trash2 size={14} /></button>
    </div>
  );
  return (
    <>
      <div className="flex border-2 border-black shadow-[2px_2px_0_0_#000]" role="tablist">
        {[['facts', `Facts · ${open.length}`], ['episodes', `Sessions · ${eps.length}`], ['concepts', `Concepts · ${nodes.length}`]].map(([id, l], i) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`flex-1 py-2 font-mono text-[11px] font-black uppercase ${i ? 'border-l-2 border-black' : ''} ${tab === id ? 'bg-black text-yellow-300' : 'bg-white hover:bg-yellow-100'}`}>{l}</button>))}
      </div>
      {tab === 'facts' && (
        <Card title="What the tutor knows about you">
          {open.length ? open.sort((a, b) => b.from - a.from).map((f) => <FactRow key={f.id} f={f} />) : <div className="px-4 py-4 text-sm text-neutral-600">Nothing yet. It fills in as you talk.</div>}
          {closed.length > 0 && <button type="button" onClick={() => setHist((h) => !h)} className="w-full px-4 py-2 text-left font-mono text-[11px] font-black uppercase hover:bg-[var(--cs-bg)]">{hist ? '▾' : '▸'} History · {closed.length} older or fixed</button>}
          {hist && closed.map((f) => <FactRow key={f.id} f={f} />)}
        </Card>
      )}
      {tab === 'episodes' && (
        <Card title="Session memory" >
          <Row2 onConsolidate={onConsolidate} busy={busy} setBusy={setBusy} />
          {eps.length ? eps.map((e) => (
            <div key={e.id} className="flex gap-3 px-4 py-2.5">
              <div className="w-20 shrink-0 font-mono text-[10px] font-black uppercase">{day(e.at)}<div className="truncate font-normal normal-case text-neutral-500" title={title(e.sessionId)}>{title(e.sessionId)}</div></div>
              <div className="min-w-0 flex-1 text-sm"><p>{e.summary}</p>
                <div className="mt-1 flex flex-wrap gap-1">{(e.concepts || []).map((c) => <span key={c} className="border border-black bg-yellow-100 px-1 font-mono text-[9px] font-black uppercase">{c}</span>)}{(e.stuck || []).map((c) => <span key={c} className="border border-black bg-red-100 px-1 font-mono text-[9px] font-black uppercase">stuck: {c}</span>)}{e.vec && <span className="border border-black px-1 font-mono text-[9px] font-black uppercase">vector</span>}</div>
              </div>
              <button type="button" aria-label="Forget this session memory" onClick={() => setRecord((r) => ({ ...r, episodes: (r.episodes || []).filter((x) => x.id !== e.id) }))} className="h-fit border-2 border-transparent p-1 hover:border-black hover:bg-red-300"><Trash2 size={14} /></button>
            </div>)) : <div className="px-4 py-4 text-sm text-neutral-600">No session memory yet. Each chat is summarised every 8 messages and when you leave it.</div>}
        </Card>
      )}
      {tab === 'concepts' && (
        <Card title="Your concepts · reviews scheduled with FSRS">
          {nodes.length ? <div className="max-h-[420px] overflow-y-auto">{nodes.map(([id, n]) => { const due = n.card ? new Date(n.card.due) : null; const late = due && due <= new Date(); return (
            <div key={id} className="flex items-center gap-3 px-4 py-2">
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{n.title}</span>
              <span className="flex gap-0.5" aria-label={`Level ${n.level} of 5`}>{[1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-3 w-4 border border-black ${i <= n.level ? 'bg-black' : 'bg-white'}`} />)}</span>
              <span className={`w-28 shrink-0 text-right font-mono text-[10px] font-black uppercase ${late ? 'text-red-700' : 'text-neutral-500'}`}>{due ? (late ? 'review due' : 'review ' + day(due)) : 'not learned yet'}</span>
            </div>); })}</div> : <div className="px-4 py-4 text-sm text-neutral-600">No concepts yet.</div>}
        </Card>
      )}
      <Card title="Reset">
        <Row label="Forget everything" hint="Clears facts, session memory and concept levels. Chats stay.">
          <Btn danger icon={Trash2} onClick={() => { if (window.confirm('Forget all facts, session memory and concept levels? This cannot be undone.')) setRecord({ nodes: {}, roads: { work: {}, fail: {} }, profile: {}, facts: [], episodes: [] }); }}>Forget</Btn>
        </Row>
      </Card>
    </>
  );
}
function Row2({ onConsolidate, busy, setBusy }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className="flex-1 text-xs text-neutral-600">Summaries of your chats. The tutor recalls the related ones when you start a new chat.</span>
      <Btn icon={Brain} onClick={async () => { setBusy('c'); const ok = await onConsolidate?.(); setBusy(ok ? 'done' : 'none'); setTimeout(() => setBusy(''), 2500); }}>{busy === 'c' ? 'Saving…' : busy === 'done' ? 'Saved' : busy === 'none' ? 'Nothing new' : 'Save this chat now'}</Btn>
    </div>
  );
}
