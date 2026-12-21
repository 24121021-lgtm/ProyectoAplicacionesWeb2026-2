import { prisma } from '../lib/prisma.js'
import { ErrorHTTP } from '../utils/errorHTTP.js'

// Convierte los modelos de Prisma al contrato que utiliza la carta de React.
// Los identificadores se conservan como UUID (string), nunca como Number.
function formatearCategoria(categoria) {
  return {
    id_categoria: categoria.id,
    nombre: categoria.nombre,
    slug: categoria.slug,
    descripcion: categoria.descripcion,
    tipo: categoria.tipo,
    id_categoria_padre: categoria.categoriaPadreId,
    orden_visualizacion: categoria.ordenVisualizacion,
    activo: categoria.activo
  }
}

function formatearProducto(producto) {
  return {
    id_producto: producto.id,
    id_categoria: producto.categoriaId,
    nombre: producto.nombre,
    descripcion: producto.descripcion,
    precio: producto.precio === null ? null : Number(producto.precio),
    imagen_url: producto.imagenUrl,
    informacion_adicional: producto.informacionAdicional,
    disponible: producto.disponible,
    destacado: producto.destacado,
    activo: producto.activo,
    orden_visualizacion: producto.ordenVisualizacion
  }
}

// GET /api/categorias
export async function listarCategorias({ tipo } = {}) {
  const where = { activo: true }

  if (tipo && ['COMIDA', 'BEBIDA'].includes(tipo)) {
    where.tipo = tipo
  }

  const categorias = await prisma.categoria.findMany({
    where,
    orderBy: [
      { tipo: 'asc' },
      { ordenVisualizacion: 'asc' },
      { nombre: 'asc' }
    ]
  })

  return categorias.map(formatearCategoria)
}

// GET /api/productos
// Se incluyen productos no disponibles para que la carta pueda mostrarlos
// con su distintivo "No disponible"; los inactivos no se publican.
export async function listarProductos({ categoriaId, tipo, destacados } = {}) {
  const where = {
    activo: true,
    categoria: { activo: true }
  }

  if (categoriaId) {
    const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
    if (!uuid.test(categoriaId)) {
      throw new ErrorHTTP(400, 'El identificador de categoría no es válido')
    }
    where.categoriaId = categoriaId
  }

  if (tipo && ['COMIDA', 'BEBIDA'].includes(tipo)) {
    where.categoria = { ...where.categoria, tipo }
  }

  if (destacados === 'true') {
    where.destacado = true
  }

  const productos = await prisma.producto.findMany({
    where,
    orderBy: [
      { ordenVisualizacion: 'asc' },
      { nombre: 'asc' }
    ]
  })

  return productos.map(formatearProducto)
}
