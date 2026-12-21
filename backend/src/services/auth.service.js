import 'dotenv/config'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'

import { prisma } from '../lib/prisma.js'
import { ErrorHTTP } from '../utils/errorHTTP.js'

const JWT_SECRET = process.env.JWT_SECRET
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h'

if (!JWT_SECRET || JWT_SECRET.length < 64) {
  throw new Error('JWT_SECRET no configurado correctamente')
}

const intentos = new Map()

const DURACION_BLOQUEO = 60 * 1000
const MAX_INTENTOS = 5

// Iniciar sesión
export async function iniciarSesion(usuario, password, ip) {

  const ahora = Date.now()

  for (const [clave, registro] of intentos) {
    if (registro.expira <= ahora) {
      intentos.delete(clave)
    }
  }

  const registro = intentos.get(ip) ?? {
    cantidad: 0,
    expira: ahora + DURACION_BLOQUEO
  }

  if (registro.cantidad >= MAX_INTENTOS) {
    throw new ErrorHTTP(
      429,
      'Demasiados intentos. Intenta nuevamente en un minuto.'
    )
  }

  if (
    typeof usuario !== 'string' ||
    typeof password !== 'string' ||
    usuario.length > 80 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    throw new ErrorHTTP(400, 'Credenciales inválidas')
  }

  const administrador = await prisma.usuario.findUnique({
    where: { usuario }
  })

  if (
    !administrador ||
    !administrador.activo ||
    !(await bcrypt.compare(password, administrador.passwordHash))
  ) {
    registro.cantidad += 1
    intentos.set(ip, registro)

    throw new ErrorHTTP(
      401,
      'Usuario o contraseña incorrectos'
    )
  }

  intentos.delete(ip)

  const token = jwt.sign(
    {
      sub: administrador.id,
      usuario: administrador.usuario
    },
    JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: JWT_EXPIRES_IN,
      jwtid: randomUUID()
    }
  )

  return {
    token,
    usuario: administrador.usuario
  }
}

// Validar token JWT
export async function validarSesion(token) {

  let payload

  try {
    payload = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256']
    })
  } catch {
    throw new ErrorHTTP(401, 'Sesión inválida o expirada')
  }

  const tokenRevocado = await prisma.tokenRevocado.findUnique({
  where: { jti: payload.jti }
})

if (tokenRevocado) {
  throw new ErrorHTTP(401, 'Sesión cerrada')
}

  const administrador = await prisma.usuario.findUnique({
    where: { id: payload.sub }
  })

  if (!administrador || !administrador.activo) {
    throw new ErrorHTTP(401, 'Usuario no autorizado')
  }

  return {
    id: administrador.id,
    usuario: administrador.usuario
  }
}

// Cerrar sesión

// Cerrar sesión
export async function cerrarSesion(token) {
  let payload

  try {
    payload = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256']
    })
  } catch {
    throw new ErrorHTTP(401, 'Sesión inválida o expirada')
  }

  await prisma.tokenRevocado.upsert({
    where: { jti: payload.jti },
    update: {},
    create: {
      jti: payload.jti,
      expiraEn: new Date(payload.exp * 1000)
    }
  })
}
