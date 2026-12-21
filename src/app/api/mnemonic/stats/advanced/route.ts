import { folderScope } from '@/plugins/mnemonic/lib/workspace';
import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';
import { subDays } from 'date-fns';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const facultyId = searchParams.get('facultyId');
        const yearId = searchParams.get('yearId');
        const semesterId = searchParams.get('semesterId');
        const moduleId = searchParams.get('moduleId');
        const elementId = searchParams.get('elementId');

        // Granular Filter building
        const whereClause: any = { question: {} };
        const qp = whereClause.question;

        if (elementId) {
            qp.elementId = { in: await folderScope(elementId) };
        } else if (moduleId) {
            qp.element = { moduleId: moduleId };
        } else if (semesterId) {
            qp.element = { module: { semesterId: semesterId } };
        } else if (yearId) {
            qp.element = { module: { semester: { yearId: yearId } } };
        } else if (facultyId) {
            qp.element = { module: { semester: { year: { facultyId: facultyId } } } };
        } else {
            // No filters
            delete whereClause.question;
        }

        // 1. Mastery Distribution & Due Today
        const allStats = await prisma.learningStat.findMany({
            where: whereClause,
            select: {
                mastery: true,
                nextReview: true,
            },
        });

        const mastery: { [key: number]: number } = { 0: 0, 1: 0, 2: 0, 3: 0 };
        let dueToday = 0;
        const now = new Date();

        allStats.forEach((stat: any) => {
            const m = stat.mastery ?? 0;
            mastery[m] = (mastery[m] || 0) + 1;

            if (stat.nextReview && stat.nextReview <= now) {
                dueToday++;
            }
        });

        // 2. Recent Sessions - last 7 days
        const sevenDaysAgo = subDays(new Date(), 7);
        const sessionFilter: any = { startTime: { gte: sevenDaysAgo } };

        if (Object.keys(whereClause).length > 0) {
            sessionFilter.stats = { some: whereClause };
        }

        const recentSessions = await prisma.learningSession.findMany({
            where: sessionFilter,
            select: {
                startTime: true,
                questionsAnswered: true,
                correctAnswers: true,
            },
            orderBy: {
                startTime: 'desc',
            },
        });

        // 3. Overall Counts (Filtered)
        // AidMemoire uses Faculty/Module/Element differently, usually linked to Question
        const countFilter: any = {};
        if (elementId) {
            countFilter.question = { elementId: { in: await folderScope(elementId) } };
        } else if (moduleId) {
            countFilter.question = { element: { moduleId } };
        } else if (semesterId) {
            countFilter.question = { element: { module: { semesterId } } };
        } else if (yearId) {
            countFilter.question = { element: { module: { semester: { yearId } } } };
        } else if (facultyId) {
            countFilter.question = { element: { module: { semester: { year: { facultyId } } } } };
        }

        const mnemonicsCount = await prisma.aidMemoire.count({
            where: countFilter
        });

        const commentsCount = await prisma.comment.count({
            where: countFilter
        });

        return NextResponse.json({
            mastery,
            dueToday,
            recentSessions,
            counts: {
                mnemonics: mnemonicsCount,
                comments: commentsCount,
            },
        });
    } catch (error: any) {
        console.error('Advanced stats error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
