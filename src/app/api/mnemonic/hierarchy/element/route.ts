import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';

export async function POST(request: Request) {
    try {
        const { moduleId, name } = await request.json();

        if (!moduleId || !name) {
            return NextResponse.json({ error: 'Module ID and name are required' }, { status: 400 });
        }

        // Check if module exists
        const module = await prisma.module.findUnique({
            where: { id: moduleId }
        });

        if (!module) {
            return NextResponse.json({ error: 'Module not found' }, { status: 404 });
        }

        // Create the element
        const element = await prisma.element.create({
            data: {
                name,
                moduleId
            }
        });

        return NextResponse.json(element);
    } catch (error: any) {
        console.error('Failed to create element:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
Riverside: 60
