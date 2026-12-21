import {
  listarCategorias,
  listarProductos
} from '../services/catalogo.service.js'

export async function obtenerCategorias(req, res, next) {
  try {
    const categorias = await listarCategorias({
      tipo: typeof req.query.tipo === 'string'
        ? req.query.tipo.toUpperCase()
        : undefined
    })

    res.json(categorias)
  } catch (error) {
    next(error)
  }
}

export async function obtenerProductos(req, res, next) {
  try {
    const productos = await listarProductos({
      categoriaId: typeof req.query.categoriaId === 'string'
        ? req.query.categoriaId
        : undefined,
      tipo: typeof req.query.tipo === 'string'
        ? req.query.tipo.toUpperCase()
        : undefined,
      destacados: typeof req.query.destacados === 'string'
        ? req.query.destacados
        : undefined
    })

    res.json(productos)
  } catch (error) {
    next(error)
  }
}
