import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

console.log('DATABASE_URL:', process.env.DATABASE_URL);

const prisma = new PrismaClient();

async function main() {
    const headersPath = path.join(process.cwd(), '_legacy_vite', 'scraper', 'headers.json');
    const questionsPath = path.join(process.cwd(), '_legacy_vite', 'scraper', 'scraped_questions.json');

    if (!fs.existsSync(headersPath) || !fs.existsSync(questionsPath)) {
        console.error('Data files not found in _legacy_vite/scraper/');
        return;
    }

    const headers = JSON.parse(fs.readFileSync(headersPath, 'utf8'));
    const questions = JSON.parse(fs.readFileSync(questionsPath, 'utf8'));

    console.log('Seeding structure...');

    const getYearName = (semName: string) => {
        if (semName.includes('7') || semName.includes('8')) return '4ème Année';
        if (semName.includes('9') || semName.includes('10')) return '5ème Année';
        if (semName.includes('11') || semName.includes('12')) return '6ème Année';
        if (semName.includes('1') || semName.includes('2')) return '1ère Année';
        if (semName.includes('3') || semName.includes('4')) return '2ème Année';
        if (semName.includes('5') || semName.includes('6')) return '3ème Année';
        return 'Autre';
    };

    // Allow re-run: cleaning up is harder without cascade delete, so assume empty or append?
    // For dev, let's just create. If re-run, might duplicate without unique constraints.
    // I added @unique to Year.name.
    // I didn't add @unique to others.
    // I'll assume empty DB for now or check existence properly.

    for (const semData of headers) {
        const semName = semData.name;
        const yearName = getYearName(semName);

        let year = await prisma.year.findUnique({ where: { name: yearName } });
        if (!year) {
            year = await prisma.year.create({ data: { name: yearName } });
        }

        // Check if semester exists?
        // Simplified: just create or findFirst
        let semester = await prisma.semester.findFirst({
            where: { name: semName, yearId: year.id }
        });

        if (!semester) {
            semester = await prisma.semester.create({
                data: {
                    name: semName,
                    yearId: year.id,
                }
            });
        }

        for (const modData of semData.modules) {
            let module = await prisma.module.findFirst({
                where: { name: modData.name, semesterId: semester.id }
            });

            if (!module) {
                module = await prisma.module.create({
                    data: {
                        name: modData.name,
                        semesterId: semester.id
                    }
                });
            }

            for (const elemData of modData.elements) {
                let element = await prisma.element.findFirst({
                    where: { sourceId: elemData.id }
                });

                if (!element) {
                    element = await prisma.element.create({
                        data: {
                            name: elemData.name,
                            sourceId: elemData.id,
                            moduleId: module.id
                        }
                    });
                }
            }
        }
    }

    console.log(`Seeding ${questions.length} questions...`);
    let qCount = 0;
    let missingElements = 0;

    for (const q of questions) {
        const element = await prisma.element.findFirst({
            where: { sourceId: q.element_id }
        });

        if (!element) {
            missingElements++;
            continue;
        }

        // Check duplicate?
        const existing = await prisma.question.findFirst({
            where: { text: q.question, elementId: element.id }
        });

        if (!existing) {
            await prisma.question.create({
                data: {
                    text: q.question,
                    options: q.options, // Json
                    elementId: element.id,
                    difficulty: 'MEDIUM',
                }
            });
            qCount++;
        }
    }
    console.log(`Seeded ${qCount} questions. (Missing elements for ${missingElements} questions)`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
