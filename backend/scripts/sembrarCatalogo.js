import 'dotenv/config'
import { categorias } from '../../frontend/src/data/categorias.js'
import { productos } from '../../frontend/src/data/productos.js'
import { prisma } from '../src/lib/prisma.js'

/**
 * Carga en PostgreSQL el catálogo inicial que ya utilizaba la carta React.
 * Puede ejecutarse más de una vez: actualiza por slug y por (categoría, nombre)
 * en lugar de duplicar registros.
 */
async function sembrarCatalogo() {
  const idsCategoria = new Map()

  await prisma.$transaction(async (tx) => {
    // Los padres se procesan antes que sus subcategorías.
    const categoriasOrdenadas = [...categorias].sort(
      (a, b) => Number(a.id_categoria_padre != null) - Number(b.id_categoria_padre != null)
    )

    for (const categoria of categoriasOrdenadas) {
      const categoriaPadreId = categoria.id_categoria_padre == null
        ? null
        : idsCategoria.get(String(categoria.id_categoria_padre))

      if (categoria.id_categoria_padre != null && !categoriaPadreId) {
        throw new Error(`No se encontró la categoría padre de ${categoria.nombre}`)
      }

      const datos = {
        nombre: categoria.nombre,
        descripcion: categoria.descripcion ?? null,
        tipo: categoria.tipo,
        categoriaPadreId: categoriaPadreId ?? null,
        ordenVisualizacion: Number(categoria.orden_visualizacion ?? 0),
        activo: Boolean(categoria.activo)
      }

      const guardada = await tx.categoria.upsert({
        where: { slug: categoria.slug },
        create: { ...datos, slug: categoria.slug },
        update: datos
      })

      idsCategoria.set(String(categoria.id_categoria), guardada.id)
    }

    for (const producto of productos) {
      const categoriaId = idsCategoria.get(String(producto.id_categoria))

      if (!categoriaId) {
        throw new Error(`No se encontró la categoría del producto ${producto.nombre}`)
      }

      const datos = {
        categoriaId,
        nombre: producto.nombre,
        descripcion: producto.descripcion ?? null,
        precio: producto.precio == null ? null : Number(producto.precio),
        imagenUrl: producto.imagen_url ?? null,
        informacionAdicional: producto.informacion_adicional ?? null,
        disponible: Boolean(producto.disponible),
        destacado: Boolean(producto.destacado),
        activo: Boolean(producto.activo),
        ordenVisualizacion: Number(producto.orden_visualizacion ?? 0)
      }

      const existente = await tx.producto.findFirst({
        where: { categoriaId, nombre: producto.nombre },
        select: { id: true }
      })

      if (existente) {
        await tx.producto.update({ where: { id: existente.id }, data: datos })
      } else {
        await tx.producto.create({ data: datos })
      }
    }
  }, { timeout: 30000 })

  console.log(`Catálogo cargado: ${categorias.length} categorías y ${productos.length} productos.`)
}

sembrarCatalogo()
  .catch((error) => {
    console.error('No se pudo cargar el catálogo inicial:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
