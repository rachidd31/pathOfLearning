// Neo-brutalist colour themes. Ink and borders stay black; a theme only sets 4 colours:
// accent (highlights, active things), second (links, "you are here", new terms), page background, sidebar.
// Accents are light enough for black text; seconds are dark enough for white text.

export const THEMES = [
  { id: 'classic', name: 'Classic', accent: '#FACC15', second: '#2563EB', bg: '#FAF9F2', sidebar: '#FFFFFF' },
  { id: 'bubblegum', name: 'Bubblegum', accent: '#FF90E8', second: '#0F766E', bg: '#F4F4F0', sidebar: '#FFFFFF' },
  { id: 'lime', name: 'Lime', accent: '#A3E635', second: '#7C3AED', bg: '#F7FEE7', sidebar: '#FFFFFF' },
  { id: 'tomato', name: 'Tomato', accent: '#FF8A5B', second: '#1D4ED8', bg: '#FFF7ED', sidebar: '#FFEDD5' },
  { id: 'ocean', name: 'Ocean', accent: '#7DD3FC', second: '#BE123C', bg: '#F0F9FF', sidebar: '#FFFFFF' },
  { id: 'lilac', name: 'Lilac', accent: '#C4B5FD', second: '#15803D', bg: '#FAF5FF', sidebar: '#F5F3FF' },
  { id: 'sand', name: 'Sand', accent: '#FCD34D', second: '#9A3412', bg: '#F5F0E6', sidebar: '#EDE4D3' },
  { id: 'mono', name: 'Mono', accent: '#E5E5E5', second: '#171717', bg: '#FFFFFF', sidebar: '#FAFAFA' }
];

// swatches offered for each colour when editing one part of the preview
export const SWATCHES = {
  accent: ['#FACC15', '#FF90E8', '#A3E635', '#FF8A5B', '#7DD3FC', '#C4B5FD', '#FCD34D', '#5EEAD4', '#FDA4AF', '#E5E5E5'],
  second: ['#2563EB', '#0F766E', '#7C3AED', '#1D4ED8', '#BE123C', '#15803D', '#9A3412', '#171717', '#C026D3', '#0369A1'],
  bg: ['#FAF9F2', '#F4F4F0', '#F7FEE7', '#FFF7ED', '#F0F9FF', '#FAF5FF', '#F5F0E6', '#FFFFFF', '#FEF2F2', '#ECFDF5'],
  sidebar: ['#FFFFFF', '#FAF9F2', '#FFEDD5', '#F5F3FF', '#EDE4D3', '#FAFAFA', '#FEF9C3', '#E0F2FE', '#DCFCE7', '#FCE7F3']
};

// text fonts and label (mono) fonts; '' = the system font
export const FONTS = [
  { id: '', name: 'System', stack: 'ui-sans-serif, system-ui, sans-serif', note: 'Your device’s font' },
  { id: 'inter', name: 'Inter', stack: "'Inter Variable', ui-sans-serif, sans-serif", note: 'Neutral, very clear' },
  { id: 'space-grotesk', name: 'Space Grotesk', stack: "'Space Grotesk Variable', ui-sans-serif, sans-serif", note: 'Bold, brutalist' },
  { id: 'archivo', name: 'Archivo', stack: "'Archivo Variable', ui-sans-serif, sans-serif", note: 'Sturdy grotesque' },
  { id: 'ibm-plex-sans', name: 'IBM Plex Sans', stack: "'IBM Plex Sans', ui-sans-serif, sans-serif", note: 'Technical, calm' },
  { id: 'lexend', name: 'Lexend', stack: "'Lexend Variable', ui-sans-serif, sans-serif", note: 'Made for reading fluency' },
  { id: 'atkinson', name: 'Atkinson Hyperlegible', stack: "'Atkinson Hyperlegible', ui-sans-serif, sans-serif", note: 'For low vision' },
  { id: 'opendyslexic', name: 'OpenDyslexic', stack: "'OpenDyslexic', ui-sans-serif, sans-serif", note: 'For dyslexia' },
  { id: 'literata', name: 'Literata', stack: "'Literata Variable', ui-serif, Georgia, serif", note: 'Serif for long reading' }
];
export const MONOS = [
  { id: '', name: 'System mono', stack: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
  { id: 'jetbrains', name: 'JetBrains Mono', stack: "'JetBrains Mono Variable', ui-monospace, monospace" },
  { id: 'space-mono', name: 'Space Mono', stack: "'Space Mono', ui-monospace, monospace" },
  { id: 'ibm-plex-mono', name: 'IBM Plex Mono', stack: "'IBM Plex Mono', ui-monospace, monospace" }
];
export const SIZE_MIN = 13, SIZE_MAX = 21;
/** base font size in px: the slider value, else the old S/M/L setting */
export const fontPx = (s) => (typeof s?.fontPx === 'number' ? Math.min(SIZE_MAX, Math.max(SIZE_MIN, s.fontPx)) : { s: 15, m: 16, l: 17.5 }[s?.textSize] || 16);

export const themeOf = (t) => {
  const base = THEMES.find((x) => x.id === t?.id) || THEMES[0];
  return { ...base, ...(t || {}) };
};

const HEX = /^#[0-9a-f]{6}$/i;
/** write the theme + text size + motion onto <html> */
export function applyTheme(settings) {
  if (typeof document === 'undefined') return;
  const t = themeOf(settings?.theme); const r = document.documentElement.style;
  for (const [k, v] of [['--cs-accent', t.accent], ['--cs-second', t.second], ['--cs-bg', t.bg], ['--cs-sidebar', t.sidebar]]) if (HEX.test(v)) r.setProperty(k, v);
  r.fontSize = fontPx(settings) + 'px';
  r.setProperty('--cs-font', (FONTS.find((f) => f.id === (settings?.font || '')) || FONTS[0]).stack);
  r.setProperty('--cs-mono', (MONOS.find((f) => f.id === (settings?.mono || '')) || MONOS[0]).stack);
  document.documentElement.classList.toggle('reduce-motion', !!settings?.reduceMotion);
}
