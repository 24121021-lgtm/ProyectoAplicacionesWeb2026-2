import { prisma } from '../lib/prisma.js'
import { ErrorHTTP } from '../utils/errorHTTP.js'
import {
  validarReserva,
  calcularAdelanto
} from '../utils/validarReserva.js'

const UUID_REGEX = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

// Convierte el modelo de Prisma al formato que ya consume React.
// Así no es necesario modificar el frontend ni el panel administrativo.
function formatearReserva(reserva) {
  return {
    id_reserva: reserva.id,
    nombre_cliente: reserva.cliente.nombre,
    telefono: reserva.cliente.telefono,
    tipo_reserva: reserva.tipoReserva,
    fecha: reserva.fecha.toISOString().slice(0, 10),
    hora: reserva.hora,
    cantidad_personas: reserva.cantidadPersonas,
    consumo_estimado: Number(reserva.consumoEstimado),
    adelanto: Number(reserva.adelanto),
    estado: reserva.estado,
    fecha_registro: reserva.fechaRegistro.toISOString(),
    fecha_respuesta: reserva.fechaRespuesta?.toISOString() ?? null,
    motivo_rechazo: reserva.motivoRechazo,
    procesado_por: reserva.procesadoPor?.usuario ?? null
  }
}

function validarId(id) {
  if (typeof id !== 'string' || !UUID_REGEX.test(id)) {
    throw new ErrorHTTP(400, 'El identificador de la reserva no es válido')
  }
}

// READ: obtener las reservas más recientes primero.
export async function listarReservas() {
  const reservas = await prisma.reserva.findMany({
    include: {
      cliente: true,
      procesadoPor: { select: { usuario: true } }
    },
    orderBy: { fechaRegistro: 'desc' }
  })

  return reservas.map(formatearReserva)
}

// CREATE: registrar al cliente y su reserva dentro de una transacción.
export async function crearReserva(datos) {
  const datosValidados = validarReserva(datos)

  const nuevaReserva = await prisma.$transaction(async (tx) => {
    // Si el teléfono ya existe, se reutiliza el cliente y se actualiza su nombre.
    const cliente = await tx.cliente.upsert({
      where: { telefono: datosValidados.telefono },
      create: {
        nombre: datosValidados.nombre_cliente,
        telefono: datosValidados.telefono
      },
      update: {
        nombre: datosValidados.nombre_cliente
      }
    })

    return tx.reserva.create({
      data: {
        clienteId: cliente.id,
        tipoReserva: datosValidados.tipo_reserva,
        fecha: new Date(`${datosValidados.fecha}T00:00:00.000Z`),
        hora: datosValidados.hora,
        cantidadPersonas: datosValidados.cantidad_personas,
        consumoEstimado: datosValidados.consumo_estimado,
        adelanto: calcularAdelanto(datosValidados.cantidad_personas),
        estado: 'PENDIENTE'
      },
      include: { cliente: true }
    })
  })

  return formatearReserva(nuevaReserva)
}

// UPDATE: confirmar o rechazar una reserva pendiente.
export async function cambiarEstado(id, estado, motivoRechazo, procesadoPorId) {
  validarId(id)

  if (typeof procesadoPorId !== 'string' || !UUID_REGEX.test(procesadoPorId)) {
    throw new ErrorHTTP(401, 'No se pudo identificar al administrador que procesa la reserva')
  }

  if (!['CONFIRMADA', 'RECHAZADA'].includes(estado)) {
    throw new ErrorHTTP(400, 'Estado incorrecto')
  }

  const motivo = typeof motivoRechazo === 'string'
    ? motivoRechazo.trim()
    : ''

  if (estado === 'RECHAZADA' && (motivo.length === 0 || motivo.length > 300)) {
    throw new ErrorHTTP(
      400,
      'Ingresa un motivo de hasta 300 caracteres'
    )
  }

  const reservaActualizada = await prisma.$transaction(async (tx) => {
    const existente = await tx.reserva.findUnique({
      where: { id },
      include: { cliente: true }
    })

    if (!existente) {
      throw new ErrorHTTP(404, 'Reserva no encontrada')
    }

    if (existente.estado !== 'PENDIENTE') {
      throw new ErrorHTTP(409, 'Esta reserva ya fue procesada')
    }

    // La condición evita que dos administradores procesen la misma reserva.
    const resultado = await tx.reserva.updateMany({
      where: {
        id,
        estado: 'PENDIENTE'
      },
      data: {
        estado,
        procesadoPorId,
        fechaRespuesta: new Date(),
        motivoRechazo: estado === 'RECHAZADA' ? motivo : null
      }
    })

    if (resultado.count === 0) {
      throw new ErrorHTTP(409, 'Esta reserva ya fue procesada')
    }

    return tx.reserva.findUnique({
      where: { id },
      include: {
        cliente: true,
        procesadoPor: { select: { usuario: true } }
      }
    })
  })

  return formatearReserva(reservaActualizada)
}

// DELETE: solo permite eliminar reservas pendientes para conservar el historial
// de las reservas que ya fueron confirmadas o rechazadas.
export async function eliminarReserva(id) {
  validarId(id)

  const resultado = await prisma.reserva.deleteMany({
    where: {
      id,
      estado: 'PENDIENTE'
    }
  })

  if (resultado.count === 0) {
    const existente = await prisma.reserva.findUnique({
      where: { id },
      select: { id: true }
    })

    if (!existente) {
      throw new ErrorHTTP(404, 'Reserva no encontrada')
    }

    throw new ErrorHTTP(
      409,
      'Solo se pueden eliminar reservas pendientes'
    )
  }

  return { id_reserva: id }
}
