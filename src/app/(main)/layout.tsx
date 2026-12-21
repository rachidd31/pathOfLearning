import type { Metadata } from 'next';
import 'katex/dist/katex.min.css';
// fonts the learner can pick in Settings → Appearance (all OFL, self-hosted via Fontsource; a file loads only when used)
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/archivo';
import '@fontsource-variable/lexend';
import '@fontsource-variable/literata';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/700.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '@fontsource/opendyslexic/400.css';
import '@fontsource/opendyslexic/700.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Path of Learning',
  description: 'A learning workspace: an AI tutor, concept roadmaps and a talent tree of learning techniques.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
