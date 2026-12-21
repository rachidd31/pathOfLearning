import Link from 'next/link';

export default async function LearnResultsPage({ searchParams }: { searchParams: Promise<{ score?: string; total?: string; facultyId?: string }> }) {
    const searchParamsUnwrapped = await searchParams;
    const score = parseInt(searchParamsUnwrapped.score || '0');
    const total = parseInt(searchParamsUnwrapped.total || '0');
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

    const getMessage = () => {
        if (percentage >= 90) return { emoji: '🌟', title: 'Excellent!', message: 'You mastered this session!' };
        if (percentage >= 70) return { emoji: '🎯', title: 'Great Job!', message: 'You\'re making solid progress!' };
        if (percentage >= 50) return { emoji: '👍', title: 'Good Effort!', message: 'Keep practicing!' };
        return { emoji: '💪', title: 'Keep Going!', message: 'Review these cards more often.' };
    };

    const result = getMessage();

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-8">
            <div className="max-w-2xl w-full">
                <div className="bg-white p-16 rounded-[48px] text-center shadow-sm border border-slate-100">
                    <span className="text-8xl mb-8 block animate-bounce">{result.emoji}</span>

                    <h1 className="text-4xl font-black text-slate-900 mb-4">{result.title}</h1>
                    <p className="text-xl text-slate-600 mb-12">{result.message}</p>

                    <div className="bg-indigo-50 rounded-[32px] p-8 mb-12">
                        <div className="grid grid-cols-3 gap-6">
                            <div>
                                <p className="text-sm font-black text-indigo-600 uppercase tracking-widest mb-2">Total</p>
                                <p className="text-4xl font-black text-slate-900">{total}</p>
                            </div>
                            <div>
                                <p className="text-sm font-black text-emerald-600 uppercase tracking-widest mb-2">Correct</p>
                                <p className="text-4xl font-black text-emerald-700">{score}</p>
                            </div>
                            <div>
                                <p className="text-sm font-black text-slate-600 uppercase tracking-widest mb-2">Score</p>
                                <p className="text-4xl font-black text-indigo-600">{percentage}%</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-4 justify-center flex-wrap">
                        <Link
                            href={searchParamsUnwrapped.facultyId ? `/mnemonic/learn?facultyId=${searchParamsUnwrapped.facultyId}` : "/mnemonic/learn"}
                            className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black hover:scale-105 transition-transform inline-block"
                        >
                            Learn More
                        </Link>
                        <Link
                            href={searchParamsUnwrapped.facultyId ? `/mnemonic/quiz?facultyId=${searchParamsUnwrapped.facultyId}` : "/mnemonic/quiz"}
                            className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black hover:scale-105 transition-transform inline-block"
                        >
                            Take a Quiz
                        </Link>
                        <Link
                            href="/mnemonic"
                            className="bg-white border-2 border-slate-200 text-slate-700 px-8 py-4 rounded-2xl font-black hover:scale-105 transition-transform inline-block"
                        >
                            {searchParamsUnwrapped.facultyId ? 'Return to Dashboard' : 'Go to Dashboard'}
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
