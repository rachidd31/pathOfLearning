import { NextResponse } from "next/server";
import prisma from "@/plugins/mnemonic/lib/prisma";

// CORS Headers
const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
    return NextResponse.json({}, { headers: corsHeaders });
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const facultyId = searchParams.get("facultyId");
        const yearId = searchParams.get("yearId");
        const semesterId = searchParams.get("semesterId");
        const moduleId = searchParams.get("moduleId");
        const type = searchParams.get("type");

        const p = prisma;

        let data;

        // 0. Fetch Themes (Categories)
        if (type === "themes") {
            data = await p.theme.findMany({
                orderBy: { name: "asc" }
            });
        }
        // 1. Fetch Years for a Faculty
        else if (facultyId) {
            data = await p.year.findMany({
                where: { facultyId },
                orderBy: { name: "asc" }
            });
        }
        // 2. Fetch Semesters for a Year
        else if (yearId) {
            data = await p.semester.findMany({
                where: { yearId },
                orderBy: { name: "asc" }
            });
        }
        // 3. Fetch Modules for a Semester
        else if (semesterId) {
            data = await p.module.findMany({
                where: { semesterId },
                orderBy: { name: "asc" }
            });
        }
        // 4. Fetch Elements for a Module
        else if (moduleId) {
            data = await p.element.findMany({
                where: { moduleId },
                orderBy: { name: "asc" }
            });
        }
        // 5. Full Recursive Fetch (for Hierarchy Manager)
        else if (searchParams.get("full") === "true") {
            data = await p.faculty.findMany({
                include: {
                    years: {
                        include: {
                            semesters: {
                                include: {
                                    modules: {
                                        include: {
                                            elements: {
                                                include: {
                                                    _count: {
                                                        select: { questions: true }
                                                    }
                                                },
                                                orderBy: { name: "asc" }
                                            }
                                        },
                                        orderBy: { name: "asc" }
                                    }
                                },
                                orderBy: { name: "asc" }
                            }
                        },
                        orderBy: { name: "asc" }
                    }
                },
                orderBy: { name: "asc" }
            });
        }
        // 6. Default: Fetch all Faculties (Root)
        else {
            data = await p.faculty.findMany({
                orderBy: { name: "asc" }
            });
        }

        return NextResponse.json(data, { headers: corsHeaders });
    } catch (error: any) {
        console.error("Failed to fetch hierarchy:", error);
        return NextResponse.json({ error: error.message }, { status: 500, headers: corsHeaders });
    }
}
