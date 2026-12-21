import { prisma } from '../lib/prisma.js'
import { ErrorHTTP } from '../utils/errorHTTP.js'
import { validarReserva, calcularAdelanto } from '../utils/validarReserva.js'

const include = { usuarios: { select: { usuario: true } } }
const estados = new Map([
  ['Pendiente', 'PENDIENTE'],
  ['Confirmada', 'CONFIRMADA'],
  ['Cancelada', 'RECHAZADA']
])

function idEntero(valor, admin = false) {
  if (!['string', 'number'].includes(typeof valor) ||
      !/^[1-9]\d{0,9}$/.test(String(valor)) || Number(valor) > 2147483647) {
    throw new ErrorHTTP(admin ? 401 : 400, 'Identificador inválido')
  }
  return Number(valor)
}

function presentar(r) {
  return {
    id_reserva: String(r.id_reserva),
    nombre_cliente: r.nombre_contacto,
    telefono: r.telefono,
    fecha: r.fecha.toISOString().slice(0, 10),
    hora: r.hora.toISOString().slice(11, 16),
    cantidad_personas: r.cantidadPersonas,
    estado: estados.get(r.estado) ?? r.estado,
    fecha_registro: r.fechaRegistro.toISOString(),
    procesado_por: r.usuarios?.usuario ?? null
  }
}

export async function listarReservas() {
  const filas = await prisma.reserva.findMany({
    include, orderBy: { fechaRegistro: 'desc' }
  })
  return filas.map(presentar)
}

export async function crearReserva(datos) {
  const d = validarReserva(datos)
  const fila = await prisma.reserva.create({
    data: {
      nombre_contacto: d.nombre_cliente,
      telefono: d.telefono,
      fecha: new Date(d.fecha + 'T00:00:00Z'),
      hora: new Date('1970-01-01T' + d.hora + ':00Z'),
      cantidadPersonas: d.cantidad_personas,
      estado: 'Pendiente'
    }
  })
  return {
    ...presentar(fila),
    tipo_reserva: d.tipo_reserva ?? null,
    consumo_estimado: d.consumo_estimado ?? null,
    adelanto: calcularAdelanto(fila.cantidadPersonas)
  }
}

async function falloOperacion(id_reserva) {
  const fila = await prisma.reserva.findUnique({
    where: { id_reserva }, select: { id_reserva: true }
  })
  if (!fila) throw new ErrorHTTP(404, 'Reserva no encontrada')
  throw new ErrorHTTP(409, 'Esta reserva ya fue procesada')
}

export async function cambiarEstado(id, estado, motivoRechazo, administrador) {
  const id_reserva = idEntero(id)
  const id_usuario = idEntero(administrador, true)
  if (!['CONFIRMADA', 'RECHAZADA'].includes(estado)) {
    throw new ErrorHTTP(400, 'Estado incorrecto')
  }
  const motivo = typeof motivoRechazo === 'string' ? motivoRechazo.trim() : ''
  if (estado === 'RECHAZADA' && (!motivo || motivo.length > 300)) {
    throw new ErrorHTTP(400, 'Ingresa un motivo de hasta 300 caracteres')
  }
  // La condición se evalúa en la misma escritura que cambia el estado.
  try {
    const fila = await prisma.reserva.update({
      where: { id_reserva, estado: 'Pendiente' },
      data: { id_usuario, estado: estado === 'CONFIRMADA' ? 'Confirmada' : 'Cancelada' },
      include
    })
    // Datos para la notificación inmediata. No existen columnas para almacenarlos.
    return {
      ...presentar(fila),
      motivo_rechazo: estado === 'RECHAZADA' ? motivo : null,
      adelanto: calcularAdelanto(fila.cantidadPersonas)
    }
  } catch (error) {
    if (error.code === 'P2025') return falloOperacion(id_reserva)
    throw error
  }
}

export async function eliminarReserva(id) {
  const id_reserva = idEntero(id)
  const resultado = await prisma.reserva.deleteMany({
    where: { id_reserva, estado: 'Pendiente' }
  })
  if (!resultado.count) return falloOperacion(id_reserva)
  return { id_reserva: String(id_reserva) }
}
