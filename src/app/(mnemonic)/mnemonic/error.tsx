'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
            <div className="bg-white max-w-xl w-full p-12 md:p-16 rounded-[48px] shadow-2xl shadow-slate-200 text-center border border-slate-100">
                <div className="w-24 h-24 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-5xl mx-auto mb-8 animate-bounce">
                    ⚠️
                </div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-4">Oups ! Une erreur est survenue.</h1>
                <p className="text-slate-500 font-medium text-lg mb-12">
                    Le système a rencontré une anomalie inattendue. Nos ingénieurs (et peut-être quelques robots) s'en occupent !
                </p>

                <div className="flex flex-col gap-4">
                    <button
                        onClick={() => reset()}
                        className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black hover:bg-slate-800 transition-all shadow-xl shadow-slate-200"
                    >
                        Réessayer 🔄
                    </button>
                    <Link
                        href="/mnemonic"
                        className="w-full bg-slate-100 text-slate-600 py-5 rounded-2xl font-black hover:bg-slate-200 transition-all"
                    >
                        Retour à l'accueil
                    </Link>
                </div>

                <div className="mt-8 pt-8 border-t border-slate-50">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Code d'erreur : {error.digest || 'UNKNOWN_ANOMALY'}</p>
                </div>
            </div>
        </div>
    );
}
