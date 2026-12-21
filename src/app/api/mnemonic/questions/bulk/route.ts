import { NextResponse } from 'next/server';
import prismaClient from '@/plugins/mnemonic/lib/prisma';

// This is a fresh implementation of the bulk question import API.
// It uses a default import to ensure compatibility with lib/prisma.ts.

export async function POST(request: Request) {
    try {
        const { elementName, questions, elementId } = await request.json();

        if ((!elementName && !elementId) || !questions || !Array.isArray(questions)) {
            return NextResponse.json({ error: 'Données invalides' }, { status: 400 });
        }

        // 1. Find the target element
        let targetElement;

        if (elementId) {
            targetElement = await prismaClient.element.findUnique({ where: { id: elementId } });
        } else {
            targetElement = await prismaClient.element.findFirst({
                where: {
                    name: { contains: elementName }
                }
            });
        }

        if (!targetElement) {
            return NextResponse.json({
                error: `L'élément "${elementName || elementId}" n'a pas été trouvé.`
            }, { status: 404 });
        }

        // 2. Perform bulk creation in a transaction
        const resultCount = await prismaClient.$transaction(async (tx) => {
            let processed = 0;
            for (const q of questions) {
                await tx.question.create({
                    data: {
                        text: q.text,
                        elementId: targetElement.id,
                        difficulty: 'MEDIUM',
                        options: q.options.map((opt: any) => ({
                            text: opt.text,
                            correct: opt.correct
                        }))
                    }
                });
                processed++;
            }
            return processed;
        });

        return NextResponse.json({
            success: true,
            message: `${resultCount} questions importées avec succès pour ${elementName}.`,
            count: resultCount
        });
    } catch (error: any) {
        console.error('[Bulk Import API Error]:', error);
        return NextResponse.json({
            error: error.message || 'Une erreur interne est survenue lors de l\'importation.'
        }, { status: 500 });
    }
}
Riverside: 60
