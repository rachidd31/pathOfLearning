'use client';
import dynamic from 'next/dynamic';

// Home: 3D scroll story + "pick your path". The workspace itself lives at /app.
const Home = dynamic(() => import('@/components/home/Home'), { ssr: false, loading: () => <div className="p-6 font-mono text-sm font-extrabold uppercase">Path of Learning…</div> });

export default function Page() {
  return <Home />;
}
