import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error(
    'Falta DATABASE_URL. Configura la conexión a PostgreSQL en backend/.env.'
  )
}

// Una sola instancia para reutilizar el pool de conexiones de PostgreSQL.
const adapter = new PrismaPg({
  connectionString,
  max: 10,
  connectionTimeoutMillis: 5000
})

export const prisma = new PrismaClient({ adapter })
