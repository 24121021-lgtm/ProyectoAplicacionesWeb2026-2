export function filtrarCarta(
  categorias,
  productos,
  busqueda = '',
  categoriaSeleccionada = ''
) {
  // Mostrar productos activos. Los no disponibles se conservan para que la
  // tarjeta pueda advertirlo, pero los productos inactivos no se publican.
  let resultado = productos.filter((producto) => {
    return producto.activo !== false && producto.publicado !== false
  })

  // Filtrar por nombre o descripción.
  if (busqueda.trim() !== '') {
    const texto = busqueda.toLowerCase().trim()

    resultado = resultado.filter((producto) => {
      const nombre = String(producto.nombre || '').toLowerCase()
      const descripcion = String(producto.descripcion || '').toLowerCase()

      return nombre.includes(texto) || descripcion.includes(texto)
    })
  }

  // Si se elige una categoría principal (por ejemplo, Pastas), incluir
  // también todos sus niveles descendientes (Spaghetti y Fetuccini).
  if (categoriaSeleccionada !== '') {
    const categoriasPorPadre = new Map()

    for (const categoria of categorias) {
      const padreId = categoria.id_categoria_padre
      if (padreId == null || padreId === '') continue

      const clavePadre = String(padreId)
      const hijas = categoriasPorPadre.get(clavePadre) || []
      hijas.push(String(categoria.id_categoria))
      categoriasPorPadre.set(clavePadre, hijas)
    }

    const idsIncluidos = new Set([String(categoriaSeleccionada)])
    const pendientes = [String(categoriaSeleccionada)]

    while (pendientes.length > 0) {
      const actual = pendientes.pop()
      const hijas = categoriasPorPadre.get(actual) || []

      for (const hija of hijas) {
        if (!idsIncluidos.has(hija)) {
          idsIncluidos.add(hija)
          pendientes.push(hija)
        }
      }
    }

    resultado = resultado.filter((producto) =>
      idsIncluidos.has(String(producto.id_categoria))
    )
  }

  return resultado
}
