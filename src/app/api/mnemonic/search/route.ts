import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const query = searchParams.get('q');
        const facultyId = searchParams.get('facultyId');

        if (!query || query.length < 2) {
            return NextResponse.json([]);
        }

        const p = prisma as any;

        // Search in Questions
        const questions = await p.question.findMany({
            where: {
                text: { contains: query },
                ...(facultyId && {
                    element: {
                        module: {
                            semester: {
                                year: { facultyId }
                            }
                        }
                    }
                })
            },
            take: 5,
            select: { id: true, text: true, elementId: true }
        });

        // Search in Mnemonics
        const mnemonics = await p.aidMemoire.findMany({
            where: {
                OR: [
                    { mnemonic: { contains: query } },
                    { explanation: { contains: query } }
                ]
            },
            take: 5,
            select: { id: true, mnemonic: true, questionId: true }
        });

        return NextResponse.json({
            questions: questions.map((q: any) => ({ ...q, type: 'question' })),
            mnemonics: mnemonics.map((m: any) => ({ ...m, type: 'mnemonic' }))
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
