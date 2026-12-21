const BACKEND_URL = (
  import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001/api'
).replace(/\/+$/, '')

export const API_URL = BACKEND_URL

export async function solicitarAPI(endpoint, opciones = {}) {
  const ruta = String(endpoint).replace(/^\/+/, '')

  let respuesta

  try {
    respuesta = await fetch(`${API_URL}/${ruta}`, {
      ...opciones,
      headers: {
        Accept: 'application/json',
        ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
        ...opciones.headers
      }
    })
  } catch {
    throw new Error(
      'No se pudo conectar con el backend. Comprueba que el servidor esté iniciado en http://localhost:3001.'
    )
  }

  if (respuesta.status === 204) {
    return null
  }

  const contenidoTipo = respuesta.headers.get('content-type') || ''
  const resultado = contenidoTipo.includes('application/json')
    ? await respuesta.json().catch(() => null)
    : null

  if (!respuesta.ok) {
    throw new Error(
      resultado?.mensaje || `La API respondió con el estado ${respuesta.status}.`
    )
  }

  if (!contenidoTipo.includes('application/json')) {
    throw new Error('El backend devolvió una respuesta que no es JSON.')
  }

  return resultado
}
