import { z } from 'zod';

/**
 * SM-2 Spaced Repetition Algorithm
 * Based on SuperMemo 2 algorithm for optimal learning intervals
 */

export const SessionSchema = z.object({
    sessionId: z.string().optional(),
    questionsAnswered: z.number().optional(),
    correctAnswers: z.number().optional(),
    endSession: z.boolean().optional(),
});

export const ReviewSchema = z.object({
    questionId: z.string(),
    sessionId: z.string().optional(),
    button: z.enum(['again', 'hard', 'good', 'easy']),
});

export interface ReviewResult {
    quality: 0 | 1 | 2 | 3 | 4 | 5; // 0=complete blackout, 5=perfect response
}

export interface SpacedRepetitionCard {
    easeFactor: number;
    interval: number; // days
    repetitions: number;
    nextReview: Date;
}

/**
 * Calculate next review schedule based on SM-2 algorithm
 * @param card Current card state
 * @param quality Quality of recall (0-5)
 * @returns Updated card with new schedule
 */
export function calculateNextReview(
    card: SpacedRepetitionCard,
    quality: ReviewResult['quality']
): SpacedRepetitionCard {
    let { easeFactor, interval, repetitions } = card;

    // If quality < 3, reset the card (start over)
    if (quality < 3) {
        repetitions = 0;
        interval = 1;
    } else {
        // Successful recall
        if (repetitions === 0) {
            interval = 1;
        } else if (repetitions === 1) {
            interval = 6;
        } else {
            interval = Math.round(interval * easeFactor);
        }
        repetitions += 1;
    }

    // Update ease factor
    easeFactor = Math.max(
        1.3,
        easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
    );

    // Calculate next review date
    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + interval);

    return {
        easeFactor,
        interval,
        repetitions,
        nextReview,
    };
}

/**
 * Initialize a new card with default values
 */
export function createNewCard(): SpacedRepetitionCard {
    return {
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        nextReview: new Date(),
    };
}

/**
 * Determine if a card is due for review
 */
export function isDue(card: SpacedRepetitionCard): boolean {
    return new Date() >= card.nextReview;
}

/**
 * Convert learning button to quality score
 */
export function buttonToQuality(button: 'again' | 'hard' | 'good' | 'easy'): ReviewResult['quality'] {
    switch (button) {
        case 'again': return 0;
        case 'hard': return 3;
        case 'good': return 4;
        case 'easy': return 5;
    }
}

/**
 * Get preview of next intervals for each button
 */
export function getIntervalPreviews(card: SpacedRepetitionCard): {
    again: string;
    hard: string;
    good: string;
    easy: string;
} {
    const formatInterval = (days: number) => {
        if (days < 1) return '< 1 day';
        if (days === 1) return '1 day';
        if (days < 7) return `${days} days`;
        if (days < 30) return `${Math.round(days / 7)} weeks`;
        return `${Math.round(days / 30)} months`;
    };

    const again = calculateNextReview(card, 0);
    const hard = calculateNextReview(card, 3);
    const good = calculateNextReview(card, 4);
    const easy = calculateNextReview(card, 5);

    return {
        again: formatInterval(again.interval),
        hard: formatInterval(hard.interval),
        good: formatInterval(good.interval),
        easy: formatInterval(easy.interval),
    };
}

/**
 * Sort questions by review priority
 * Prioritize: 1) Overdue cards, 2) New cards, 3) Upcoming cards
 */
export function sortQuestions(questions: any[]) {
    const now = new Date();
    return [...questions].sort((a: any, b: any) => {
        const aStat = a.learningStats?.[0];
        const bStat = b.learningStats?.[0];

        // New cards first (no stats)
        if (!aStat && bStat) return -1;
        if (aStat && !bStat) return 1;
        if (!aStat && !bStat) return 0;

        // Then overdue cards
        const aOverdue = aStat.nextReview ? new Date(aStat.nextReview) < now : true;
        const bOverdue = bStat.nextReview ? new Date(bStat.nextReview) < now : true;

        if (aOverdue && !bOverdue) return -1;
        if (!aOverdue && bOverdue) return 1;

        // Sort by next review date
        return (new Date(aStat.nextReview).getTime() || 0) - (new Date(bStat.nextReview).getTime() || 0);
    });
}

/**
 * Calculate mastery level (0-100) based on SRS state
 */
export function calculateMastery(card: SpacedRepetitionCard): number {
    if (card.repetitions === 0) return 0;

    // Weighted combination of interval and ease factor
    // High interval (e.g. 1 year) + High Ease = 100%
    // Low interval + Reset = 0%

    const intervalScore = Math.min(100, (card.interval / 180) * 100); // 180 days maxes the interval part
    const easeScore = ((card.easeFactor - 1.3) / (2.5 - 1.3)) * 100; // Normalized ease factor

    const mastery = (intervalScore * 0.7) + (easeScore * 0.3);
    return Math.min(100, Math.round(mastery));
}
