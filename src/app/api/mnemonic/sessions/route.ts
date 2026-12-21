import { folderScope } from '@/plugins/mnemonic/lib/workspace';
import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';
import { sortQuestions, SessionSchema } from '@/plugins/mnemonic/lib/spaced-repetition';

// GET: Start or resume a learning session
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const elementId = searchParams.get('elementId');
    const moduleId = searchParams.get('moduleId');
    const facultyId = searchParams.get('facultyId');

    // Build where clause
    const whereClause: any = {};
    if (elementId) {
        whereClause.elementId = { in: await folderScope(elementId) };
    } else if (moduleId) {
        whereClause.element = { moduleId };
    } else if (facultyId) {
        whereClause.element = {
            module: {
                semester: {
                    year: { facultyId }
                }
            }
        };
    }

    // Find questions that are due for review (or new)
    const questions = await prisma.question.findMany({
        where: whereClause,
        include: {
            learningStats: {
                orderBy: { lastReviewed: 'desc' },
                take: 1,
            },
        },
        take: 50, // Fetch a larger pool to sort
    });

    // Use centralized prioritizer
    const sorted = sortQuestions(questions);

    return NextResponse.json(sorted.slice(0, 20)); // Return top 20 prioritized
}

// POST: Create a new learning session
export async function POST() {
    try {
        const session = await prisma.learningSession.create({
            data: {
                startTime: new Date(),
                questionsAnswered: 0,
                correctAnswers: 0,
            },
        });
        return NextResponse.json(session);
    } catch (error: any) {
        return NextResponse.json({ error: 'Failed to create session' }, { status: 500 });
    }
}

// PATCH: Update session progress
export async function PATCH(request: Request) {
    try {
        const body = await request.json();
        const validated = SessionSchema.parse(body);
        const { sessionId, questionsAnswered, correctAnswers, endSession } = validated;

        if (!sessionId) {
            return NextResponse.json({ error: 'sessionId required' }, { status: 400 });
        }

        const session = await prisma.learningSession.update({
            where: { id: sessionId },
            data: {
                questionsAnswered: questionsAnswered ?? undefined,
                correctAnswers: correctAnswers ?? undefined,
                ...(endSession && { endTime: new Date() }),
            },
        });

        return NextResponse.json(session);
    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Validation failed' }, { status: 400 });
    }
}
