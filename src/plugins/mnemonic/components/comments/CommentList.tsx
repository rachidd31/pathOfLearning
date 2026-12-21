'use client';

import { useState, useEffect } from 'react';

interface Comment {
    id: string;
    text: string;
    user: string;
    createdAt: string;
}

interface CommentListProps {
    questionId: string;
}

export default function CommentList({ questionId }: CommentListProps) {
    const [comments, setComments] = useState<Comment[]>([]);
    const [newComment, setNewComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchComments();
    }, [questionId]);

    const fetchComments = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`/api/mnemonic/comments?questionId=${questionId}`);
            if (response.ok) {
                const data = await response.json();
                setComments(data);
            }
        } catch (err) {
            console.error('Failed to fetch comments:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        setIsSubmitting(true);
        try {
            const response = await fetch('/api/mnemonic/comments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    questionId,
                    text: newComment,
                }),
            });

            if (response.ok) {
                const comment = await response.json();
                setComments([comment, ...comments]);
                setNewComment('');
            }
        } catch (err) {
            console.error('Failed to add comment:', err);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between px-2">
                <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                    <span>💬</span> Commentaires
                </h3>
                <span className="bg-slate-100 text-slate-500 px-3 py-1 rounded-full text-xs font-bold">
                    {comments.length}
                </span>
            </div>

            <form onSubmit={handleSubmit} className="relative group">
                <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Ajouter une explication ou poser une question..."
                    className="w-full p-6 bg-slate-50 rounded-[32px] border-2 border-transparent focus:border-indigo-500 min-h-[120px] outline-none transition-all font-medium text-slate-700 placeholder:text-slate-400"
                />
                <button
                    type="submit"
                    disabled={isSubmitting || !newComment.trim()}
                    className="absolute bottom-4 right-4 bg-slate-900 text-white px-6 py-2 rounded-2xl font-black text-sm hover:bg-slate-800 disabled:opacity-50 transition-all flex items-center gap-2"
                >
                    {isSubmitting ? '...' : (
                        <>
                            <span>Envoyer</span>
                            <span className="text-lg">↗️</span>
                        </>
                    )}
                </button>
            </form>

            <div className="space-y-4">
                {isLoading ? (
                    <div className="flex justify-center p-8">
                        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                ) : comments.length === 0 ? (
                    <div className="text-center p-12 bg-slate-50 rounded-[32px] border border-dashed border-slate-200">
                        <p className="text-slate-400 font-bold">Soyez le premier à commenter !</p>
                    </div>
                ) : (
                    comments.map((comment) => (
                        <div key={comment.id} className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-center mb-4">
                                <span className="text-indigo-600 font-black text-xs uppercase tracking-widest bg-indigo-50 px-3 py-1 rounded-full">
                                    {comment.user}
                                </span>
                                <span className="text-slate-400 text-[10px] font-bold">
                                    {new Date(comment.createdAt).toLocaleDateString()}
                                </span>
                            </div>
                            <p className="text-slate-700 font-medium leading-relaxed whitespace-pre-wrap">
                                {comment.text}
                            </p>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
