
import { Router } from 'express'

import {
  obtenerReservas,
  registrarReserva,
  actualizarReserva,
  eliminarReserva
} from '../controllers/reservas.controller.js'

import {
  iniciarSesion,
  cerrarSesion
} from '../services/auth.service.js'

import { autenticar } from '../middlewares/auth.middleware.js'

import { obtenerCategorias, obtenerProductos } from '../controllers/catalogo.controller.js'

const router = Router()
router.get('/categorias', obtenerCategorias)
router.get('/productos', obtenerProductos)

// Comprobar el funcionamiento del backend.
router.get('/health', (req, res) => {
  res.json({ mensaje: 'Backend de Salvaje funcionando' })
})

// Iniciar sesión mediante JWT.
router.post('/auth/login', async (req, res, next) => {
  try {
    const { usuario, password } = req.body ?? {}

    const sesion = await iniciarSesion(
      usuario,
      password,
      req.ip
    )

    res.json(sesion)

  } catch (error) {
    next(error)
  }
})

// Cerrar sesión y revocar el token.

router.post('/auth/logout', autenticar, async (req, res, next) => {
  try {
    await cerrarSesion(req.token)

    res.json({
      mensaje: 'Sesión cerrada correctamente'
    })

  } catch (error) {
    next(error)
  }
})


// CREATE: registrar reserva - público.
router.post('/reservas', registrarReserva)

// READ: consultar reservas - administrador.
router.get('/reservas', autenticar, obtenerReservas)

// UPDATE: confirmar o rechazar - administrador.
router.patch('/reservas/:id/estado', autenticar, actualizarReserva)

// DELETE: eliminar una reserva pendiente - administrador.
router.delete('/reservas/:id', autenticar, eliminarReserva)

export default router
