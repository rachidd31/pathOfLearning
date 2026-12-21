import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
    const qCount = await prisma.question.count();
    const eCount = await prisma.element.count();
    console.log(`Questions: ${qCount}, Elements: ${eCount}`);
}
main();
