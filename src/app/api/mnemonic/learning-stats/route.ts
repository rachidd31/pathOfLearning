import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';
import { calculateNextReview, createNewCard, buttonToQuality, ReviewSchema } from '@/plugins/mnemonic/lib/spaced-repetition';

// GET: Fetch learning stats for a question
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const questionId = searchParams.get('questionId');

    if (!questionId) {
        return NextResponse.json({ error: 'questionId required' }, { status: 400 });
    }

    const stats = await prisma.learningStat.findFirst({
        where: { questionId },
        orderBy: { lastReviewed: 'desc' },
    });

    return NextResponse.json(stats || null);
}

// POST: Update learning stats after review
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const validated = ReviewSchema.parse(body);
        const { questionId, sessionId, button } = validated;

        // Get existing stat or create default state
        const stat = await prisma.learningStat.findFirst({
            where: { questionId },
            orderBy: { lastReviewed: 'desc' },
        });

        // Map existing stat to the SM-2 card structure
        const currentCard = stat
            ? {
                easeFactor: stat.easeFactor,
                interval: Math.max(0, Math.floor((new Date(stat.nextReview || new Date()).getTime() - new Date(stat.lastReviewed).getTime()) / (1000 * 60 * 60 * 24))),
                repetitions: stat.reviewCount,
                nextReview: stat.nextReview || new Date(),
            }
            : createNewCard();

        // Calculate next review using SM-2
        const quality = buttonToQuality(button);
        const updatedCard = calculateNextReview(currentCard, quality);

        // Update or create stat
        const newStat = await prisma.learningStat.upsert({
            where: {
                id: stat?.id || 'new_placeholder', // cuid fallback
            },
            create: {
                questionId,
                sessionId,
                mastery: quality >= 3 ? Math.min(3, (stat?.mastery || 0) + 1) : 0,
                lastReviewed: new Date(),
                nextReview: updatedCard.nextReview,
                reviewCount: 1,
                easeFactor: updatedCard.easeFactor,
            },
            update: {
                mastery: quality >= 3 ? Math.min(3, (stat?.mastery || 0) + 1) : Math.max(0, (stat?.mastery || 0) - 1),
                lastReviewed: new Date(),
                nextReview: updatedCard.nextReview,
                reviewCount: { increment: 1 },
                easeFactor: updatedCard.easeFactor,
                sessionId: sessionId || undefined,
            },
        });

        return NextResponse.json(newStat);
    } catch (error: any) {
        console.error('Learning stats error:', error);
        return NextResponse.json({ error: error.message || 'Failed to update stats' }, { status: 400 });
    }
}
