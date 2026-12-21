import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/plugins/mnemonic/lib/prisma';
import QuestionCreator from '@/plugins/mnemonic/components/manager/QuestionCreator';

interface PageProps {
    searchParams: Promise<{ elementId?: string }>;
}

async function CreatorContent({ searchParams }: PageProps) {
    const { elementId } = await searchParams;
    let preselectedElementName = '';
    let hierarchyContext = '';

    if (elementId) {
        const element = await prisma.element.findUnique({ where: { id: elementId } });
        if (element) { preselectedElementName = element.name; hierarchyContext = 'Deck'; }
    }

    return (
        <QuestionCreator
            preselectedElementId={elementId}
            preselectedElementName={preselectedElementName}
            hierarchyContext={hierarchyContext}
        />
    );
}

export default function CreateQuestionPage({ searchParams }: PageProps) {
    return (
        <div className="min-h-screen bg-[#F8FAFC] p-8 md:p-12">
            <header className="max-w-4xl mx-auto mb-12">
                <Link
                    href="/mnemonic/manager"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-xl text-slate-500 font-bold hover:text-indigo-600 hover:scale-105 transition-all mb-8 shadow-sm border border-slate-100"
                >
                    <span>←</span> Back to decks
                </Link>
            </header>

            <Suspense fallback={<div className="text-center p-20">Chargement...</div>}>
                <CreatorContent searchParams={searchParams} />
            </Suspense>
        </div>
    );
}
