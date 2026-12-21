// Plugin registry. Each plugin is a separate app mounted under its own path, opened from the sidebar.
// To add one: put its pages in src/app/(<id>)/<id>/, its code in src/plugins/<id>/, and list it here.
export const PLUGINS = [
  {
    id: 'mnemonic',
    name: 'Med Mnemonic',
    href: '/mnemonic',
    blurb: 'UIASS medical survival guide: learn, quiz, flashcards, match, blast, AI mnemonics.',
    icon: 'stethoscope'
  }
];
