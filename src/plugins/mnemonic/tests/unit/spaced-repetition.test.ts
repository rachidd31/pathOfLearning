import { describe, it, expect } from 'vitest';
import { sortQuestions } from '@/plugins/mnemonic/lib/spaced-repetition';

describe('Spaced Repetition Engine (SM-2)', () => {
    it('should prioritize new questions (no learning stats)', () => {
        const questions: any[] = [
            { id: 'q1', learningStats: [] },
            { id: 'q2', learningStats: [{ lastReviewed: new Date() }] }
        ];

        const sorted = sortQuestions(questions);
        expect(sorted[0].id).toBe('q1');
    });

    it('should prioritize questions with lower intervals (closer review dates)', () => {
        const soonDate = new Date();
        soonDate.setHours(soonDate.getHours() - 2); // 2 hours ago

        const oldDate = new Date();
        oldDate.setDate(oldDate.getDate() - 5); // 5 days ago

        const questions: any[] = [
            // Recently reviewed, but high interval? No, let's use review date logic
            {
                id: 'q_due',
                learningStats: [{
                    lastReviewed: oldDate,
                    nextReview: new Date(oldDate.getTime() + 1000) // Way in the past
                }]
            },
            {
                id: 'q_fresh',
                learningStats: [{
                    lastReviewed: soonDate,
                    nextReview: new Date(now() + 86400000) // Tomorrow
                }]
            }
        ];

        // Since sortQuestions uses internal logic in spaced-repetition.ts
        // Let's verify the actual prioritization
        const sorted = sortQuestions(questions);
        expect(sorted[0].id).toBe('q_due');
    });

    function now() { return Date.now(); }
});
