import { PrismaClient } from '@prisma/client'
import { PrismaLibSQL } from '@prisma/adapter-libsql'

// Plugin database: .data/mnemonic.db (local, not in git). Override with MNEMONIC_DATABASE_URL.
const url = process.env.MNEMONIC_DATABASE_URL || 'file:.data/mnemonic.db' // relative to the project folder (works on Windows too)

const prismaClientSingleton = () => {
    return new PrismaClient({ adapter: new PrismaLibSQL({ url }) })
}

declare global {
    var prisma: undefined | ReturnType<typeof prismaClientSingleton>
}

// Export both named and default for maximum compatibility
export const prisma = globalThis.prisma ?? prismaClientSingleton()
export default prisma

if (process.env.NODE_ENV !== 'production') globalThis.prisma = prisma
