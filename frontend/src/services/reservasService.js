import { validarReserva } from '../utils/validarReserva'
import { solicitarAPI } from './api'

export async function crearReserva(datos) {
  const errores = validarReserva(datos)
  if (Object.keys(errores).length) throw new Error(Object.values(errores).join(' '))
  return solicitarAPI('reservas', {
    method: 'POST',
    body: JSON.stringify(datos)
  })
}
