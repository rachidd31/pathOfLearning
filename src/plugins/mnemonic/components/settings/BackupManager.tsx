'use client';

import { useState } from 'react';

export default function BackupManager() {
    const [isExporting, setIsExporting] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

    const handleExport = async () => {
        setIsExporting(true);
        setStatus(null);
        try {
            const response = await fetch('/api/mnemonic/data/export');
            if (response.ok) {
                const data = await response.json();
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `medmnemonic_backup_${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setStatus({ type: 'success', message: 'Exportation réussie !' });
            } else {
                throw new Error('Export failed');
            }
        } catch (err) {
            console.error(err);
            setStatus({ type: 'error', message: 'Échec de l\'exportation.' });
        } finally {
            setIsExporting(false);
        }
    };

    const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!confirm('Attention : L\'importation peut écraser ou modifier vos données existantes. Continuer ?')) {
            e.target.value = '';
            return;
        }

        setIsImporting(true);
        setStatus(null);
        try {
            const text = await file.text();
            const data = JSON.parse(text);

            const response = await fetch('/api/mnemonic/data/import', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            if (response.ok) {
                setStatus({ type: 'success', message: 'Importation terminée avec succès !' });
                // Optional: reload the page to show new data
                setTimeout(() => window.location.reload(), 2000);
            } else {
                const error = await response.json();
                throw new Error(error.error || 'Import failed');
            }
        } catch (err: any) {
            console.error(err);
            setStatus({ type: 'error', message: `Échec de l'importation : ${err.message}` });
        } finally {
            setIsImporting(false);
            e.target.value = '';
        }
    };

    return (
        <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm space-y-8">
            <div>
                <h3 className="text-xl font-black text-slate-900 mb-2">Sauvegarde & Restauration</h3>
                <p className="text-slate-500 text-sm font-medium">Exportez vos données pour les sauvegarder ou importez un fichier de sauvegarde.</p>
            </div>

            {status && (
                <div className={`p-4 rounded-2xl text-sm font-bold ${status.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'
                    }`}>
                    {status.message}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                    onClick={handleExport}
                    disabled={isExporting}
                    className="bg-slate-900 text-white p-6 rounded-3xl font-black flex items-center justify-center gap-3 hover:bg-slate-800 disabled:opacity-50 transition-all"
                >
                    {isExporting ? 'Exportation...' : (
                        <>
                            <span>📥</span> Export JSON
                        </>
                    )}
                </button>

                <label className="relative cursor-pointer">
                    <input
                        type="file"
                        accept=".json"
                        onChange={handleImport}
                        disabled={isImporting}
                        className="hidden"
                    />
                    <div className="bg-white border-2 border-dashed border-slate-200 p-6 rounded-3xl font-black text-slate-600 flex items-center justify-center gap-3 hover:border-indigo-300 hover:text-indigo-600 transition-all h-full">
                        {isImporting ? 'Importation...' : (
                            <>
                                <span>📤</span> Import JSON
                            </>
                        )}
                    </div>
                </label>
            </div>
        </div>
    );
}
