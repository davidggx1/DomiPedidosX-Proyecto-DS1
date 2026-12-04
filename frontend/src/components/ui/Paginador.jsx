import Boton from './Boton.jsx'

export default function Paginador({ pagina, paginas, alCambiar, cargando, etiqueta }) {
  if (paginas <= 1) return null

  return (
    <nav aria-label={etiqueta} className="mt-4 flex items-center justify-between gap-3">
      <Boton variante="secundario" disabled={pagina <= 1 || cargando} onClick={() => alCambiar(pagina - 1)}>
        ← Anterior
      </Boton>
      <p className="text-sm text-texto-suave" aria-live="polite">
        Página {pagina} de {paginas}
      </p>
      <Boton variante="secundario" disabled={pagina >= paginas || cargando} onClick={() => alCambiar(pagina + 1)}>
        Siguiente →
      </Boton>
    </nav>
  )
}
