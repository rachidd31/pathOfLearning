import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/plugins/mnemonic/lib/prisma';
import QuestionListItem from '@/plugins/mnemonic/components/manager/QuestionListItem';

interface PageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ sort?: 'alpha' | 'modified' }>;
}

export default async function ElementManagerPage({ params, searchParams }: PageProps) {
    const { id } = await params;
    const { sort } = await searchParams;

    const currentSort = sort || 'modified';

    const element = await prisma.element.findUnique({
        where: { id },
        include: {
            questions: {
                orderBy: currentSort === 'alpha' ? { text: 'asc' } : { updatedAt: 'desc' }
            }
        }
    });

    if (!element) return notFound();

    return (
        <div className="min-h-screen bg-[#F8FAFC] p-8 md:p-12">
            <header className="max-w-7xl mx-auto mb-12">
                <Link
                    href="/mnemonic/manager"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-xl text-slate-500 font-bold hover:text-indigo-600 hover:scale-105 transition-all mb-8 shadow-sm border border-slate-100"
                >
                    <span>←</span> Back to decks
                </Link>

                <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                    <div>
                        <div className="flex items-center gap-3 text-sm font-bold text-slate-400 mb-2 uppercase tracking-wider">
                            <span>Deck</span>
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter mb-4">
                            {element.name}
                        </h1>
                        <p className="text-xl text-slate-500 font-medium">
                            <span className="font-black text-indigo-600">{element.questions.length}</span> questions disponibles
                        </p>
                    </div>

                    <div className="flex gap-4">
                        <Link
                            href={`/mnemonic/manager/create?elementId=${element.id}`}
                            className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black hover:bg-slate-800 transition-all shadow-xl shadow-slate-200"
                        >
                            ➕ Ajouter une question
                        </Link>
                        <Link
                            href={`/mnemonic/quiz?moduleId=${element.moduleId}&elementId=${element.id}`}
                            className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-200"
                        >
                            🎓 Lancer le Quiz
                        </Link>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto">
                {element.questions.length > 0 && (
                    <div className="flex items-center gap-2 mb-10 bg-slate-100/50 p-1.5 rounded-[20px] w-fit border border-slate-200/60">
                        <Link
                            href={`/mnemonic/manager/element/${id}?sort=modified`}
                            className={`px-6 py-2.5 rounded-[14px] font-black text-sm transition-all ${currentSort === 'modified' ? 'bg-white text-slate-900 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            🕒 RÉCENTS
                        </Link>
                        <Link
                            href={`/mnemonic/manager/element/${id}?sort=alpha`}
                            className={`px-6 py-2.5 rounded-[14px] font-black text-sm transition-all ${currentSort === 'alpha' ? 'bg-white text-slate-900 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            🔤 ALPHABÉTIQUE
                        </Link>
                    </div>
                )}

                {element.questions.length === 0 ? (
                    <div className="py-20 text-center bg-white rounded-[40px] border border-slate-100">
                        <div className="text-6xl mb-6">📭</div>
                        <h3 className="text-2xl font-black text-slate-900 mb-2">C'est vide !</h3>
                        <p className="text-slate-500 font-bold mb-8">Aucune question n'a encore été ajoutée à cet élément.</p>
                        <Link
                            href={`/mnemonic/manager/create?elementId=${element.id}`}
                            className="inline-block bg-slate-100 text-slate-900 px-8 py-3 rounded-xl font-black hover:bg-slate-200 transition-colors"
                        >
                            Créer la première question
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {element.questions.map((question) => (
                            <QuestionListItem key={question.id} question={question} />
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
