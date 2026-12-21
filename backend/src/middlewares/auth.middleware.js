
import { validarSesion } from '../services/auth.service.js'
import { ErrorHTTP } from '../utils/errorHTTP.js'

export async function autenticar(req, res, next) {

  try {

    const autorizacion = req.headers.authorization || ''

    if (!autorizacion.startsWith('Bearer ')) {
      throw new ErrorHTTP(401, 'No autorizado')
    }

    const token = autorizacion.slice(7).trim()

    if (!token) {
      throw new ErrorHTTP(401, 'Token no proporcionado')
    }

    const sesion = await validarSesion(token)

    req.token = token
    req.usuario = sesion.usuario
    req.usuarioId = sesion.id

    next()

  } catch (error) {

    next(error)

  }

}
