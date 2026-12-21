'use client';
import dynamic from 'next/dynamic';

// The workspace reads localStorage and window size on first render, so it runs client-only.
const ConceptSurgeon = dynamic(() => import('@/components/ConceptSurgeon'), {
  ssr: false,
  loading: () => <div className="p-6 font-mono text-sm font-extrabold uppercase">Path of Learning · loading the workspace…</div>
});

export default function AppPage() {
  return <ConceptSurgeon />;
}
