import 'dotenv/config'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'

import { prisma } from '../lib/prisma.js'
import { ErrorHTTP } from '../utils/errorHTTP.js'

const JWT_SECRET = process.env.JWT_SECRET
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h'

if (!JWT_SECRET || JWT_SECRET.trim().length < 64) {
  throw new Error('JWT_SECRET no configurado correctamente')
}

// Para una única instancia local. Reiniciar el proceso cierra todas las sesiones.
const sesiones = new Map()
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
    !usuario.trim() || !password || usuario.length > 50 ||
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
      sub: String(administrador.id_usuario),
      usuario: administrador.usuario
    },
    JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: JWT_EXPIRES_IN,
      jwtid: randomUUID()
    }
  )

  const { jti, exp } = jwt.decode(token)
  for (const [id, vence] of sesiones) {
    if (vence <= Date.now()) sesiones.delete(id)
  }
  sesiones.set(jti, exp * 1000)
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

  if (!sesiones.has(payload.jti)) {
    throw new ErrorHTTP(401, 'Sesión cerrada')
  }

  const administrador = await prisma.usuario.findUnique({
    where: { id_usuario: Number(payload.sub) }
  })
  if (!administrador?.activo) throw new ErrorHTTP(401, 'Usuario no autorizado')
  return { id: administrador.id_usuario, usuario: administrador.usuario }
}

export async function cerrarSesion(token) {
  let payload

  try {
    payload = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256']
    })
  } catch {
    throw new ErrorHTTP(401, 'Sesión inválida o expirada')
  }

  sesiones.delete(payload.jti)
}
