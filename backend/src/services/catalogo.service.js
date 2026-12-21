import { prisma } from '../lib/prisma.js'

// La categoría se guarda como texto en productos.categoria.
const comidas = [
  'Pastas', 'Carnes', 'Cerdo', 'Pechugas', 'Brochetas', 'Sopas',
  'Ensaladas', 'Piqueos', 'Alitas', 'Tacu-tacu', 'Platos amazónicos Salvaje',
  'Nuestra cocina', 'Parrillas', 'Guarniciones', 'Recomendación de la casa',
  'Postres'
]
const bebidas = ['Café', 'Jugos', 'Infusiones']
const carta = [...comidas, ...bebidas]
const categorias = carta.map((nombre, indice) => ({
  id_categoria: nombre,
  nombre,
  tipo: comidas.includes(nombre) ? 'COMIDA' : 'BEBIDA',
  activo: true,
  id_categoria_padre: null,
  orden_visualizacion: indice + 1
}))

export async function listarCategorias({ tipo } = {}) {
  const grupos = await prisma.producto.findMany({
    where: { categoria: { in: carta } },
    select: { categoria: true },
    distinct: ['categoria']
  })
  const presentes = new Set(grupos.map(g => g.categoria))
  return categorias.filter(c => presentes.has(c.nombre) && (!tipo || c.tipo === tipo))
}

export async function listarProductos({ categoriaId, tipo, destacados } = {}) {
  // El esquema simplificado no marca productos destacados.
  if (destacados === 'true') return []
  const permitidas = categorias
    .filter(c => (!tipo || c.tipo === tipo) && (!categoriaId || c.nombre === categoriaId))
    .map(c => c.nombre)
  if (!permitidas.length) return []

  const filas = await prisma.producto.findMany({
    where: { categoria: { in: permitidas } },
    orderBy: [{ nombre: 'asc' }, { id_producto: 'asc' }]
  })
  return filas.map((p, i) => ({
    id_producto: p.id_producto,
    id_categoria: p.categoria,
    categoria: p.categoria,
    nombre: p.nombre,
    descripcion: p.descripcion,
    imagen_url: p.imagenUrl,
    precio: Number(p.precio),
    disponible: p.disponible,
    activo: true,
    destacado: false,
    orden_visualizacion: i + 1
  }))
}
