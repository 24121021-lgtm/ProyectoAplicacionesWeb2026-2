import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { prisma } from '../src/lib/prisma.js'

const usuario = process.env.ADMIN_USER?.trim()
const password = process.env.ADMIN_PASSWORD

async function main() {
  if (!usuario || usuario.length > 80) {
    throw new Error('ADMIN_USER debe contener entre 1 y 80 caracteres.')
  }

  if (!password || password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('ADMIN_PASSWORD debe tener al menos 12 caracteres y como máximo 72 bytes.')
  }

  if (password === 'REEMPLAZAR_CON_PASSWORD') {
    throw new Error('Configura una contraseña real en backend/.env antes de crear el administrador.')
  }

  const passwordHash = await bcrypt.hash(password, 12)

  const administrador = await prisma.usuario.upsert({
    where: { usuario },
    create: {
      usuario,
      passwordHash,
      nombre: 'Administrador',
      activo: true
    },
    update: {
      passwordHash,
      activo: true
    },
    select: { id: true, usuario: true, activo: true }
  })

  console.log(`Administrador \"${administrador.usuario}\" preparado correctamente.`)
  console.log('La contraseña se guardó mediante hash bcrypt; no se muestra en pantalla.')
}

main()
  .catch(error => {
    console.error('No se pudo preparar el administrador:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
