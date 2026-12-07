import 'dotenv/config'
import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '../generated/prisma/client.ts'

const adapter = new PrismaMariaDb({
    host: process.env.DB_HOST || 'your-db-host',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'db-user-name',
    password: process.env.DB_PASSWORD || 'db-password',
    database: process.env.DB_NAME || 'db-name',
    connectionLimit: 5,
})
export const prisma = new PrismaClient({ adapter })