import {
  listarReservas,
  crearReserva,
  cambiarEstado,
  eliminarReserva as eliminarReservaServicio
} from '../services/reservas.service.js'

import {
  notificarCambioReserva
} from '../services/whatsapp.service.js'

// GET - Consultar reservas.
export async function obtenerReservas(req, res, next) {
  try {
    const reservas = await listarReservas()
    res.json(reservas)
  } catch (error) {
    next(error)
  }
}

// POST - Registrar una reserva.
export async function registrarReserva(req, res, next) {
  try {
    const reserva = await crearReserva(req.body)
    res.status(201).json(reserva)
  } catch (error) {
    next(error)
  }
}

// PATCH - Confirmar o rechazar una reserva.
export async function actualizarReserva(req, res, next) {
  try {
    const { id } = req.params
    const { estado, motivo_rechazo: motivoRechazo } = req.body ?? {}

    const reserva = await cambiarEstado(id, estado, motivoRechazo, req.usuarioId)

    // La notificación no debe revertir una actualización ya guardada en PostgreSQL.
    try {
      notificarCambioReserva(reserva)
    } catch (error) {
      console.error('Error en notificación WhatsApp:', error.message)
    }

    res.json(reserva)
  } catch (error) {
    next(error)
  }
}

// DELETE - Eliminar una reserva pendiente (solo administrador).
export async function eliminarReserva(req, res, next) {
  try {
    const { id } = req.params
    await eliminarReservaServicio(id)
    res.status(204).end()
  } catch (error) {
    next(error)
  }
}
