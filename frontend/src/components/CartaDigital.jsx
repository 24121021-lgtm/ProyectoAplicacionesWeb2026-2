import { useEffect, useState } from 'react'
import FiltrosCarta from './FiltrosCarta'
import ProductoCard from './ProductoCard'
import { obtenerCategorias } from '../services/categoriasService'
import { obtenerProductos } from '../services/productosService'
import { filtrarCarta } from '../utils/filtrarCarta'

export default function CartaDigital() {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('')

  useEffect(() => {
    let activo = true
    async function cargar() {
      try {
        const [categorias, productos] = await Promise.all([
          obtenerCategorias(), obtenerProductos()
        ])
        if (!Array.isArray(categorias) || !Array.isArray(productos)) {
          throw new Error('Formato de carta incorrecto')
        }
        if (activo) setDatos({ categorias, productos })
      } catch (e) {
        if (activo) setError(e.message || 'Error de conexión')
      }
    }
    cargar()
    return () => { activo = false }
  }, [intento])

  function limpiarFiltros() {
    setBusqueda('')
    setCategoriaSeleccionada('')
  }

  function reintentar() {
    setDatos(null)
    setError('')
    setIntento(n => n + 1)
  }

  const { categorias = [], productos = [] } = datos ?? {}
  const visibles = filtrarCarta(categorias, productos, busqueda, categoriaSeleccionada)
  const grupos = categorias.map(c => ({
    ...c,
    items: visibles.filter(p => p.id_categoria === c.id_categoria)
  })).filter(c => c.items.length)
  const primeraBebida = grupos.find(c => c.tipo === 'BEBIDA')

  return (
    <section id="menu" className="bg-salvaje-oscuro py-10 text-salvaje-crema">
      {!primeraBebida && <span id="cocteles" />}
      {datos && productos.length > 0 && (
        <FiltrosCarta
          categorias={categorias} busqueda={busqueda} setBusqueda={setBusqueda}
          categoriaSeleccionada={categoriaSeleccionada}
          setCategoriaSeleccionada={setCategoriaSeleccionada}
          cantidadResultados={visibles.length} cantidadTotal={productos.length}
          limpiarFiltros={limpiarFiltros}
        />
      )}
      <div className="mx-auto max-w-6xl px-5">
        {error && <p role="alert">No se pudo cargar la carta. {error}</p>}
        {!datos && !error && <p role="status">Cargando la carta…</p>}
        {datos && !productos.length && <p role="status">Aún no hay productos en la carta.</p>}
        {(error || (datos && !productos.length)) && (
          <button type="button" onClick={reintentar} className="mt-4 underline">Actualizar carta</button>
        )}
        {productos.length > 0 && !grupos.length && (
          <p role="status">No hay coincidencias. Prueba con otro nombre o limpia los filtros.</p>
        )}
        {grupos.map(c => (
          <section key={c.id_categoria} id={c === primeraBebida ? 'cocteles' : undefined} className="mb-10">
            <h3 className="mb-4 border-b border-salvaje-dorado pb-2 text-2xl font-bold text-salvaje-dorado">
              {c.nombre}
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {c.items.map(p => <ProductoCard key={p.id_producto} producto={p} />)}
            </div>
          </section>
        ))}
      </div>
    </section>
  )
}
