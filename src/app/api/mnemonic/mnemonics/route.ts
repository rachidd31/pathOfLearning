import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';
import { generateMnemonic, type MnemonicStyle } from '@/plugins/mnemonic/lib/gemini';
import { z } from 'zod';
import { rateLimit } from '@/plugins/mnemonic/lib/rate-limiter';

const CreateMnemonicSchema = z.object({
    questionId: z.string().cuid(),
    style: z.string(),
});

const VoteMnemonicSchema = z.object({
    mnemonicId: z.string().cuid(),
    delta: z.number().int().min(-1).max(1),
});

// GET: Fetch mnemonics for a question
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const questionId = searchParams.get('questionId');

    if (!questionId) {
        return NextResponse.json({ error: 'questionId required' }, { status: 400 });
    }

    const mnemonics = await prisma.aidMemoire.findMany({
        where: { questionId },
        orderBy: { votes: 'desc' },
    });

    return NextResponse.json(mnemonics);
}

// POST: Generate and save a new mnemonic
export async function POST(request: Request) {
    try {
        // 1. Rate Limiting (Protection for expensive AI calls)
        const identifier = request.headers.get('x-forwarded-for') || 'anonymous';
        const limiter = rateLimit(identifier, { limit: 5, windowMs: 60 * 1000 }); // 5 requests per minute

        if (!limiter.success) {
            return NextResponse.json(
                { error: 'Too many requests. Please try again later.' },
                {
                    status: 429,
                    headers: { 'Retry-After': Math.ceil((limiter.reset - Date.now()) / 1000).toString() }
                }
            );
        }

        const body = await request.json();
        const validated = CreateMnemonicSchema.parse(body);
        const { questionId, style } = validated;

        // Get the question
        const question = await prisma.question.findUnique({
            where: { id: questionId },
        });

        if (!question) {
            return NextResponse.json({ error: 'Question not found' }, { status: 404 });
        }

        // Parse options to get correct answer
        const options = Array.isArray(question.options) ? question.options as { text: string; correct: boolean }[] : [];
        const correctAnswers = options
            .filter(o => o.correct)
            .map(o => o.text)
            .join(', ');

        // Generate mnemonic using AI
        const result = await generateMnemonic({
            question: question.text,
            correctAnswer: correctAnswers,
            style: style as MnemonicStyle,
        });

        // Save to database
        const mnemonic = await prisma.aidMemoire.create({
            data: {
                questionId,
                mnemonic: result.mnemonic,
                explanation: result.explanation,
                visualPrompt: result.visualPrompt,
                style,
                votes: 0,
            },
        });

        return NextResponse.json(mnemonic);
    } catch (error: any) {
        console.error('Mnemonic generation error:', error);
        return NextResponse.json({ error: error.message || 'Failed to generate mnemonic' }, { status: 500 });
    }
}

// PATCH: Update votes for a mnemonic
export async function PATCH(request: Request) {
    try {
        const body = await request.json();
        const validated = VoteMnemonicSchema.parse(body);
        const { mnemonicId, delta } = validated;

        const mnemonic = await prisma.aidMemoire.update({
            where: { id: mnemonicId },
            data: {
                votes: { increment: delta },
            },
        });

        return NextResponse.json(mnemonic);
    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Validation failed' }, { status: 400 });
    }
}
