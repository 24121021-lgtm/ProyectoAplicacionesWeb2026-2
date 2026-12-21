import express from 'express'
import cors from 'cors'

import apiRoutes from './routes/api.routes.js'


import {
  rutaNoEncontrada,
  manejarErrores
} from './middlewares/error.middleware.js'

export const app = express()
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  next()
})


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

