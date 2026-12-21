import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { prisma } from '../src/lib/prisma.js'

async function crearAdmin() {

    const usuario = process.env.ADMIN_USER
    const password = process.env.ADMIN_PASSWORD

    if (!usuario || !password) {
        throw new Error(
            'Faltan las credenciales del administrador en .env'
        )
    }

    if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
        throw new Error('La contraseña no cumple los requisitos de longitud')
    }

    const existente = await prisma.usuario.findUnique({
        where: { usuario }
    })

    if (existente) {
        if (!process.argv.includes('--actualizar')) {
            console.log('El administrador ya existe.')
            return
        }

        const passwordHash = await bcrypt.hash(password, 12)

        await prisma.usuario.update({
            where: { usuario },
            data: { passwordHash }
        })

        console.log('Contraseña del administrador actualizada correctamente.')
        return
    }

    const passwordHash = await bcrypt.hash(password, 12)

    const admin = await prisma.usuario.create({
        data: {
            usuario,
            passwordHash,
            nombre: 'Administrador Salvaje',
            activo: true
        },
        select: {
            id: true,
            usuario: true,
            nombre: true,
            activo: true
        }
    })

    console.log('Administrador creado correctamente:')
    console.log(admin)

}

crearAdmin()
    .catch((error) => {
        console.error('Error:', error.message)
        process.exitCode = 1
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
