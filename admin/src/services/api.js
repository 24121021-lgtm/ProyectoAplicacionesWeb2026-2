const API_URL = import.meta.env.VITE_BACKEND_URL
  ?.replace(/\/+$/, '')

async function solicitarAPI(
  endpoint,
  opciones = {},
  token = null
) {
  if (!API_URL) {
    throw new Error('URL del backend no configurada. Revisa admin/.env.')
  }

  const respuesta = await fetch(`${API_URL}/${endpoint}`, {
    ...opciones,
    headers: {
      ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  })

  const texto = await respuesta.text()
  let datos = null

  if (texto) {
    try {
      datos = JSON.parse(texto)
    } catch {
      datos = { mensaje: texto }
    }
  }

  if (!respuesta.ok) {
    const error = new Error(datos?.mensaje || `Error HTTP ${respuesta.status}`)
    error.status = respuesta.status
    throw error
  }

  return datos
}

export function iniciarSesion(usuario, password) {
  return solicitarAPI('auth/login', {
    method: 'POST',
    body: JSON.stringify({ usuario, password })
  })
}

export function cerrarSesion(token) {
  return solicitarAPI('auth/logout', { method: 'POST' }, token)
}

export function obtenerReservas(token) {
  return solicitarAPI('reservas', { method: 'GET' }, token)
}

export function actualizarEstado(id, estado, motivo, token) {
  return solicitarAPI(
    `reservas/${encodeURIComponent(id)}/estado`,
    {
      method: 'PATCH',
      body: JSON.stringify({ estado, motivo_rechazo: motivo })
    },
    token
  )
}

export function eliminarReserva(id, token) {
  return solicitarAPI(
    `reservas/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token
  )
}
