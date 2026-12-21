'use client';

import { useState } from 'react';
import { useToast } from '@/plugins/mnemonic/components/ui/ToastContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface QuestionCreatorProps {
    preselectedElementId?: string;
    preselectedElementName?: string;
    hierarchyContext?: string;
}

export default function QuestionCreator({ preselectedElementId, preselectedElementName, hierarchyContext }: QuestionCreatorProps) {
    const { showToast } = useToast();
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form State
    const [questionText, setQuestionText] = useState('');
    const [options, setOptions] = useState([
        { text: '', correct: false },
        { text: '', correct: false },
        { text: '', correct: false },
        { text: '', correct: false },
    ]);

    const handleOptionChange = (index: number, field: 'text' | 'correct', value: string | boolean) => {
        const newOptions = [...options];
        if (field === 'text') {
            newOptions[index].text = value as string;
        } else if (field === 'correct') {
            newOptions[index].correct = value as boolean;
        }
        setOptions(newOptions);
    };

    const addOption = () => {
        setOptions([...options, { text: '', correct: false }]);
    };

    const removeOption = (index: number) => {
        if (options.length <= 2) return;
        setOptions(options.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        // Validation
        if (!questionText.trim()) {
            showToast('La question ne peut pas être vide.', 'error');
            setIsSubmitting(false);
            return;
        }
        if (options.some(o => !o.text.trim())) {
            showToast('Toutes les options doivent avoir du texte.', 'error');
            setIsSubmitting(false);
            return;
        }
        if (!options.some(o => o.correct)) {
            showToast('Au moins une option doit être correcte.', 'error');
            setIsSubmitting(false);
            return;
        }
        if (!preselectedElementId) {
            showToast('Aucun élément sélectionné.', 'error');
            setIsSubmitting(false);
            return;
        }

        try {
            const payload = {
                text: questionText,
                options: options.map(o => ({ text: o.text, correct: o.correct })),
                elementId: preselectedElementId,
                difficulty: 'MEDIUM' // Default
            };

            const res = await fetch('/api/mnemonic/questions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to create question');
            }

            // Success
            showToast('Question créée avec succès !', 'success');
            router.push(`/mnemonic/manager/element/${preselectedElementId}`);
            router.refresh();
        } catch (err: any) {
            showToast(err.message, 'error');
            setIsSubmitting(false);
        }
    };

    return (
        <div className="bg-white p-8 md:p-12 rounded-[48px] border border-slate-100 shadow-sm max-w-4xl mx-auto">
            <div className="mb-10">
                {hierarchyContext && (
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">{hierarchyContext}</p>
                )}
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                    Ajouter une question {preselectedElementName ? `à : ${preselectedElementName}` : ''}
                </h2>
            </div>


            <form onSubmit={handleSubmit} className="space-y-8">
                {/* Question Text */}
                <div className="space-y-4">
                    <label className="block text-slate-900 font-black text-lg">Énoncé de la question</label>
                    <textarea
                        value={questionText}
                        onChange={(e) => setQuestionText(e.target.value)}
                        placeholder="Ex: Quel est le traitement de première intention..."
                        className="w-full h-32 p-6 rounded-3xl bg-slate-50 border-2 border-slate-100 focus:border-indigo-500 focus:bg-white outline-none transition-all font-medium text-lg resize-none"
                    />
                </div>

                {/* Options */}
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <label className="block text-slate-900 font-black text-lg">Options de réponse</label>
                        <button type="button" onClick={addOption} className="text-sm font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-xl transition-all">
                            + Ajouter une option
                        </button>
                    </div>

                    <div className="space-y-4">
                        {options.map((option, index) => (
                            <div key={index} className="flex items-center gap-4 group">
                                <button
                                    type="button"
                                    onClick={() => handleOptionChange(index, 'correct', !option.correct)}
                                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl border-2 transition-all ${option.correct
                                        ? 'bg-emerald-500 border-emerald-500 text-white'
                                        : 'bg-white border-slate-200 text-slate-300 hover:border-emerald-200'
                                        }`}
                                >
                                    {option.correct ? '✓' : ''}
                                </button>
                                <div className="flex-1 relative">
                                    <input
                                        type="text"
                                        value={option.text}
                                        onChange={(e) => handleOptionChange(index, 'text', e.target.value)}
                                        placeholder={`Option ${index + 1}`}
                                        className={`w-full p-4 rounded-2xl bg-white border-2 outline-none transition-all font-bold ${option.correct ? 'border-emerald-500/30 bg-emerald-50/10' : 'border-slate-100 focus:border-indigo-500'
                                            }`}
                                    />
                                    {options.length > 2 && (
                                        <button
                                            type="button"
                                            onClick={() => removeOption(index)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-red-500 transition-colors bg-white hover:bg-red-50 p-1.5 rounded-lg opacity-0 group-hover:opacity-100"
                                        >
                                            🗑️
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                    <p className="text-xs text-slate-400 font-bold text-center">
                        Cliquez sur le carré à gauche pour marquer la/les bonne(s) réponse(s).
                    </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-4 pt-8 border-t border-slate-100">
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex-1 bg-slate-900 text-white h-16 rounded-[24px] font-black text-lg hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? 'Enregistrement...' : 'Enregistrer la question'}
                    </button>
                    <Link
                        href={preselectedElementId ? `/mnemonic/manager/element/${preselectedElementId}` : '/mnemonic/manager'}
                        className="px-8 h-16 flex items-center justify-center rounded-[24px] font-black text-slate-500 hover:bg-slate-50 transition-all"
                    >
                        Annuler
                    </Link>
                </div>
            </form>
        </div>
    );
}
