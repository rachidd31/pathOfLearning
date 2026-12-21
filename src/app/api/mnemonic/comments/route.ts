import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';
import { z } from 'zod';

const CommentSchema = z.object({
    questionId: z.string().cuid(),
    text: z.string().min(1).max(1000),
    authorName: z.string().optional(),
});

// GET: Fetch comments for a specific question
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const questionId = searchParams.get('questionId');

    if (!questionId) {
        return NextResponse.json({ error: 'questionId required' }, { status: 400 });
    }

    const comments = await prisma.comment.findMany({
        where: { questionId },
        orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(comments);
}

// POST: Add a new comment to a question
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const validated = CommentSchema.parse(body);
        const { questionId, text, authorName } = validated;

        const comment = await (prisma.comment as any).create({
            data: {
                questionId,
                text,
                authorName: authorName || 'Étudiant Anonyme',
            },
        });

        return NextResponse.json(comment);
    } catch (error: any) {
        console.error('Comment creation error:', error);
        return NextResponse.json({ error: error.message || 'Failed to add comment' }, { status: 400 });
    }
}

// DELETE: Remove a comment
export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'id required' }, { status: 400 });
        }

        await prisma.comment.delete({
            where: { id },
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: 'Failed to delete comment' }, { status: 500 });
    }
}
