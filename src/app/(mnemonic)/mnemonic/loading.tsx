export default function Loading() {
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
            <div className="text-center space-y-8 animate-pulse">
                <div className="relative">
                    <div className="w-24 h-24 border-8 border-indigo-100 rounded-full mx-auto"></div>
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-24 border-8 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
                <div className="space-y-3">
                    <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Initialisation...</h2>
                    <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-xs">Préparation de votre session de survie</p>
                </div>
            </div>
        </div>
    );
}
