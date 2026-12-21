import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const elementId = searchParams.get('elementId');

        if (!elementId) {
            return NextResponse.json({ error: 'Element ID required' }, { status: 400 });
        }

        // Fetch questions for the specific element
        const questions = await prisma.question.findMany({
            where: { elementId },
            include: {
                tags: true,
                mnemonics: true,
                comments: true,
                learningStats: true,
            },
        });

        const dataBundle = {
            version: '1.0',
            exportedAt: new Date().toISOString(),
            elementId,
            questions,
        };

        return NextResponse.json(dataBundle);
    } catch (error) {
        console.error('Export error:', error);
        return NextResponse.json({ error: 'Failed to export data' }, { status: 500 });
    }
}
