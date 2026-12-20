import express from 'express'
import cors from 'cors'

import apiRoutes from './routes/api.routes.js'
import { prisma } from './lib/prisma.js'

import {
  rutaNoEncontrada,
  manejarErrores
} from './middlewares/error.middleware.js'

const app = express()
const PORT = Number(process.env.PORT || 3001)

app.disable('x-powered-by')

app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174'
  ],
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}))

app.use(express.json({ limit: '16kb' }))

app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  next()
})

app.get('/', (req, res) => {
  res.json({
    nombre: 'API Salvaje Restobar',
    estado: 'Funcionando',
    health: '/api/health'
  })
})

app.use('/api', apiRoutes)
app.use(rutaNoEncontrada)
app.use(manejarErrores)

async function iniciarServidor() {
  // El servidor solo comienza a aceptar reservas cuando PostgreSQL está disponible.
  await prisma.$connect()

  app.listen(PORT, '127.0.0.1', () => {
    console.log('===================================')
    console.log('Backend Salvaje Restobar')
    console.log(`Servidor: http://localhost:${PORT}`)
    console.log(`Estado: http://localhost:${PORT}/api/health`)
    console.log('Almacenamiento: PostgreSQL + Prisma ORM')
    console.log('===================================')
  })
}

iniciarServidor().catch(async (error) => {
  console.error('No se pudo iniciar el backend o conectar con PostgreSQL.')
  console.error(error.message)
  await prisma.$disconnect().catch(() => {})
  process.exit(1)
})

async function cerrarServidor(signal) {
  console.log(`\n${signal}: cerrando conexión con PostgreSQL...`)
  await prisma.$disconnect()
  process.exit(0)
}

process.once('SIGINT', () => cerrarServidor('SIGINT'))
process.once('SIGTERM', () => cerrarServidor('SIGTERM'))
