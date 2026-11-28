import { Link } from 'react-router-dom'

export type Detalle = 'asistencia' | 'notas' | 'intereses' | 'observaciones'

export function IndicadoresPerfil({ codigo, indicadores }: {
  codigo: string
  indicadores: { destino: Detalle; titulo: string; valor: string; alerta?: boolean }[]
}) {
  return (
    <nav aria-label="Detalles del perfil" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {indicadores.map(({ destino, titulo, valor, alerta }) => (
        <Link key={destino} to={`/dece/${codigo}/${destino}`}
          className="min-w-0 rounded-2xl border border-linea bg-superficie p-3 transition-colors hover:border-marca hover:bg-marca-suave sm:p-4">
          <span className="flex items-start justify-between gap-2 text-sm font-bold text-tinta-2">
            {titulo}
            <svg aria-hidden width="20" height="20" className="shrink-0 text-marca" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M4 10h11m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className={`mt-2 block font-extrabold tabular-nums ${alerta ? 'text-alerta' : ''} ${destino === 'intereses' ? 'text-sm lg:text-base' : 'text-lg sm:text-2xl'}`}>{valor}</span>
        </Link>
      ))}
    </nav>
  )
}
