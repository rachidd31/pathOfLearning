import { folderScope } from '@/plugins/mnemonic/lib/workspace';
import { NextResponse } from "next/server";
import prisma from "@/plugins/mnemonic/lib/prisma";
import { z } from "zod";

// CORS Headers
const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
    return NextResponse.json({}, { headers: corsHeaders });
}

// Validation Schema
const QuestionSchema = z.object({
    text: z.string().min(1),
    options: z.array(z.object({
        text: z.string(),
        correct: z.boolean()
    })),
    elementId: z.string(),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM")
});

const BulkQuestionSchema = z.object({
    elementId: z.string(),
    questions: z.array(z.object({
        text: z.string(),
        options: z.array(z.object({
            text: z.string(),
            correct: z.boolean()
        }))
    }))
});

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const elementId = searchParams.get("elementId");
    const moduleId = searchParams.get("moduleId");
    const themeId = searchParams.get("themeId");
    const difficulty = searchParams.get("difficulty");
    const limit = Math.min(50, parseInt(searchParams.get("limit") || "10"));

    let where: any = {};
    if (elementId) where.elementId = { in: await folderScope(elementId) };
    else if (moduleId) {
        where.element = { moduleId: moduleId };
    }

    if (themeId) {
        where.themes = {
            some: { id: themeId }
        };
    }

    if (difficulty && difficulty !== "ALL") {
        where.difficulty = difficulty;
    }

    const questions = await prisma.question.findMany({
        where,
        take: limit,
        orderBy: { id: "asc" },
        include: {
            tags: true,
            mnemonics: true,
            comments: true,
        }
    });

    return NextResponse.json(questions, { headers: corsHeaders });
}

export async function POST(request: Request) {
    try {
        const body = await request.json();

        // 1. Check for Bulk Import
        if (body.questions && Array.isArray(body.questions)) {
            const validation = BulkQuestionSchema.safeParse(body);
            if (!validation.success) {
                return NextResponse.json({ error: "Invalid bulk data format", details: validation.error.format() }, { status: 400, headers: corsHeaders });
            }

            const { elementId, questions } = validation.data;

            const result = await prisma.$transaction(async (tx) => {
                let count = 0;
                for (const q of questions) {
                    await tx.question.create({
                        data: {
                            text: q.text,
                            options: q.options,
                            elementId,
                            difficulty: "MEDIUM"
                        }
                    });
                    count++;
                }
                return count;
            });

            return NextResponse.json({ success: true, count: result }, { headers: corsHeaders });
        }

        // 2. Handle Single Creation
        const validation = QuestionSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({ error: "Validation failed", details: validation.error.format() }, { status: 400, headers: corsHeaders });
        }

        const question = await prisma.question.create({
            data: validation.data
        });

        return NextResponse.json(question, { headers: corsHeaders });
    } catch (error: any) {
        console.error("[Questions API Error]:", error);
        return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500, headers: corsHeaders });   
    }
}
