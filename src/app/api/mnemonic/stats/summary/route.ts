import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';
import { calculateMastery } from '@/plugins/mnemonic/lib/spaced-repetition';

export async function GET() {
    try {
        const p = prisma as any;

        const [totalQuestions, totalReviews, dueNow] = await Promise.all([
            p.question.count(),
            p.learningStat.count(),
            p.learningStat.count({
                where: { nextReview: { lte: new Date() } }
            })
        ]);

        // Calculate average retention
        const stats = await p.learningStat.findMany({
            select: {
                lastReviewed: true,
                nextReview: true,
                reviewCount: true,
                easeFactor: true
            }
        });

        const totalMastery = stats.reduce((acc: number, s: any) => {
            // Calculate interval in days
            const last = new Date(s.lastReviewed);
            const next = s.nextReview ? new Date(s.nextReview) : new Date();
            const interval = Math.max(0, Math.floor((next.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)));

            return acc + calculateMastery({
                interval: interval,
                easeFactor: s.easeFactor,
                repetitions: s.reviewCount,
                nextReview: next
            });
        }, 0);

        const avgMastery = stats.length > 0 ? Math.round(totalMastery / stats.length) : 0;

        return NextResponse.json({
            totalQuestions,
            mastery: avgMastery,
            dueCount: dueNow,
            totalReviews
        });
    } catch (error: any) {
        console.error('Stats summary error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
