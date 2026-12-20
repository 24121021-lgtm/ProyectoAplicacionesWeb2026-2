import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { prisma } from '../src/lib/prisma.js'

const archivoReservas = fileURLToPath(
  new URL('../data/reservas.json', import.meta.url)
)

function convertirFecha(fecha) {
  return new Date(`${fecha}T00:00:00.000Z`)
}

async function importarReservas() {
  if (!existsSync(archivoReservas)) {
    console.log('No se encontró reservas.json. No hay registros antiguos para importar.')
    return
  }

  const contenido = JSON.parse(readFileSync(archivoReservas, 'utf8'))

  if (!Array.isArray(contenido)) {
    throw new Error('reservas.json no contiene una lista válida de reservas.')
  }

  let importadas = 0
  let omitidas = 0

  for (const registro of contenido) {
    if (
      !registro.id_reserva ||
      !registro.nombre_cliente ||
      !registro.telefono ||
      !registro.fecha
    ) {
      omitidas += 1
      console.warn('Se omitió un registro antiguo por falta de datos obligatorios.')
      continue
    }

    await prisma.$transaction(async (tx) => {
      const cliente = await tx.cliente.upsert({
        where: { telefono: registro.telefono },
        create: {
          nombre: registro.nombre_cliente,
          telefono: registro.telefono
        },
        update: {
          nombre: registro.nombre_cliente
        }
      })

      await tx.reserva.upsert({
        where: { id: registro.id_reserva },
        create: {
          id: registro.id_reserva,
          clienteId: cliente.id,
          tipoReserva: registro.tipo_reserva,
          fecha: convertirFecha(registro.fecha),
          hora: registro.hora,
          cantidadPersonas: Number(registro.cantidad_personas),
          consumoEstimado: String(registro.consumo_estimado),
          adelanto: String(registro.adelanto),
          estado: registro.estado || 'PENDIENTE',
          fechaRegistro: registro.fecha_registro
            ? new Date(registro.fecha_registro)
            : new Date(),
          fechaRespuesta: registro.fecha_respuesta
            ? new Date(registro.fecha_respuesta)
            : null,
          motivoRechazo: registro.motivo_rechazo || null
        },
        // Permite ejecutar el proceso otra vez sin duplicar ni sobrescribir reservas.
        update: {}
      })
    })

    importadas += 1
  }

  console.log(`Importación terminada. Procesadas: ${importadas}. Omitidas: ${omitidas}.`)
  console.log('El archivo reservas.json se conservó como respaldo.')
}

try {
  await importarReservas()
} catch (error) {
  console.error('No se pudieron importar las reservas:', error.message)
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
