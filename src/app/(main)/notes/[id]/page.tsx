'use client';
// A note on its own page: share, print, save as PDF.
import { use, useEffect } from 'react';
import { NotesPanel } from '@/components/notes/NotesCard';

export default function NotePrintPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ print?: string }> }) {
  const { id } = use(params); const sp = use(searchParams);
  useEffect(() => { if (sp.print) { const t = setTimeout(() => window.print(), 2500); return () => clearTimeout(t); } }, [sp.print]);
  return <div className="h-svh"><NotesPanel id={id} standalone /></div>;
}
