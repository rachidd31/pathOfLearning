import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';
import { z } from 'zod';

// Validation Schemas
const HierarchyType = z.enum(['faculty', 'year', 'semester', 'module', 'element']);

const CreateSchema = z.object({
    type: HierarchyType,
    name: z.string().min(1),
    parentId: z.string().optional(),
    filiere: z.string().optional(),
    cycle: z.string().optional()
});

const UpdateSchema = z.object({
    type: HierarchyType,
    id: z.string().min(1),
    name: z.string().min(1),
    filiere: z.string().optional(),
    cycle: z.string().optional()
});

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const validation = CreateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid data', details: validation.error.format() }, { status: 400 });
        }

        const { type, name, parentId, filiere, cycle } = validation.data;
        let result;

        switch (type) {
            case 'faculty':
                result = await prisma.faculty.create({
                    data: {
                        name,
                        filiere: filiere || 'Général',
                        cycle: cycle || 'Standard'
                    }
                });
                break;
            case 'year':
                if (!parentId) return NextResponse.json({ error: 'Parent ID (Faculty) required for Year' }, { status: 400 });
                result = await prisma.year.create({ data: { name, facultyId: parentId } });
                break;
            case 'semester':
                if (!parentId) return NextResponse.json({ error: 'Parent ID (Year) required for Semester' }, { status: 400 });
                result = await prisma.semester.create({ data: { name, yearId: parentId } });
                break;
            case 'module':
                if (!parentId) return NextResponse.json({ error: 'Parent ID (Semester) required for Module' }, { status: 400 });
                result = await prisma.module.create({ data: { name, semesterId: parentId } });
                break;
            case 'element':
                if (!parentId) return NextResponse.json({ error: 'Parent ID (Module) required for Element' }, { status: 400 });
                result = await prisma.element.create({ data: { name, moduleId: parentId } });
                break;
        }

        return NextResponse.json(result);
    } catch (error: any) {
        console.error('Hierarchy creation error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const body = await request.json();
        const validation = UpdateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid data', details: validation.error.format() }, { status: 400 });
        }

        const { type, id, name, filiere, cycle } = validation.data;
        let result;

        switch (type) {
            case 'faculty':
                result = await prisma.faculty.update({
                    where: { id },
                    data: { name, filiere, cycle }
                });
                break;
            case 'year':
                result = await prisma.year.update({ where: { id }, data: { name } });
                break;
            case 'semester':
                result = await prisma.semester.update({ where: { id }, data: { name } });
                break;
            case 'module':
                result = await prisma.module.update({ where: { id }, data: { name } });
                break;
            case 'element':
                result = await prisma.element.update({ where: { id }, data: { name } });
                break;
        }

        return NextResponse.json(result);
    } catch (error: any) {
        console.error('Hierarchy update error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const type = searchParams.get('type');
        const id = searchParams.get('id');

        if (!type || !id) {
            return NextResponse.json({ error: 'Type and ID are required' }, { status: 400 });
        }

        let result;

        switch (type) {
            case 'faculty':
                result = await prisma.faculty.delete({ where: { id } });
                break;
            case 'year':
                result = await prisma.year.delete({ where: { id } });
                break;
            case 'semester':
                result = await prisma.semester.delete({ where: { id } });
                break;
            case 'module':
                result = await prisma.module.delete({ where: { id } });
                break;
            case 'element':
                result = await prisma.element.delete({ where: { id } });
                break;
            default:
                return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
        }

        return NextResponse.json({ success: true, deleted: result });

    } catch (error: any) {
        console.error('Hierarchy deletion error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
