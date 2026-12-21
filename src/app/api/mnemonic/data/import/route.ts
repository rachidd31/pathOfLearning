import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';

export async function POST(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const elementId = searchParams.get('elementId');

        if (!elementId) {
            return NextResponse.json({ error: 'Target Element ID required' }, { status: 400 });
        }

        const data = await request.json();
        const { questions } = data;

        if (!questions || !Array.isArray(questions)) {
            return NextResponse.json({ error: 'Invalid data bundle: questions array required' }, { status: 400 });
        }

        const result = await prisma.$transaction(async (tx) => {
            let importedCount = 0;

            for (const q of questions) {
                // We create new questions for the target element rather than upserting by ID,
                // to avoid ID collisions or unintentional overwrites across elements.
                const createdQuestion = await tx.question.create({
                    data: {
                        text: q.text,
                        options: q.options,
                        difficulty: q.difficulty || 'MEDIUM',
                        elementId: elementId,
                    },
                });

                // Mnemonics
                if (q.mnemonics && Array.isArray(q.mnemonics)) {
                    for (const m of q.mnemonics) {
                        await tx.aidMemoire.create({
                            data: {
                                mnemonic: m.mnemonic,
                                explanation: m.explanation,
                                style: m.style,
                                votes: m.votes || 0,
                                questionId: createdQuestion.id
                            },
                        });
                    }
                }

                importedCount++;
            }

            return { success: true, count: importedCount };
        });

        return NextResponse.json(result);
    } catch (error: any) {
        console.error('Import error:', error);
        return NextResponse.json({ error: error.message || 'Failed to import questions' }, { status: 500 });
    }
}
