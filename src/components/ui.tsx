import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function Boton({ variante = 'primario', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'primario' | 'secundario' | 'fantasma' }) {
  const estilos = {
    primario: 'bg-acento text-white hover:bg-acento-oscuro disabled:bg-tinta-3',
    secundario: 'bg-superficie text-tinta ring-1 ring-linea hover:bg-fondo',
    fantasma: 'text-tinta-2 hover:text-tinta hover:bg-fondo',
  }[variante]
  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento disabled:cursor-not-allowed ${estilos} ${className}`}
      {...props}
    />
  )
}

export function Tarjeta({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-superficie p-6 ring-1 ring-linea ${className}`}>{children}</section>
}

export function Titulo({ children, nivel = 2 }: { children: ReactNode; nivel?: 1 | 2 | 3 }) {
  if (nivel === 1) return <h1 className="text-3xl font-semibold tracking-tight text-tinta text-balance">{children}</h1>
  if (nivel === 3) return <h3 className="text-sm font-semibold text-tinta">{children}</h3>
  return <h2 className="text-lg font-semibold tracking-tight text-tinta">{children}</h2>
}

const TONOS = {
  neutro: 'bg-fondo text-tinta-2 ring-linea',
  acento: 'bg-acento-suave text-acento-oscuro ring-acento/20',
  alerta: 'bg-alerta-suave text-alerta ring-alerta/20',
  aviso: 'bg-aviso-suave text-aviso ring-aviso/20',
  exito: 'bg-exito-suave text-exito ring-exito/20',
}

export function Etiqueta({ children, tono = 'neutro' }: { children: ReactNode; tono?: keyof typeof TONOS }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${TONOS[tono]}`}>{children}</span>
}

export function Barra({ valor, etiqueta, destacada = false }: { valor: number; etiqueta: string; destacada?: boolean }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-sm">
      <span className={destacada ? 'font-medium text-tinta' : 'text-tinta-2'}>{etiqueta}</span>
      <div className="h-2 overflow-hidden rounded-full bg-fondo" role="meter" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={100} aria-label={etiqueta}>
        <div className={`h-full rounded-full ${destacada ? 'bg-acento' : 'bg-tinta-3'}`} style={{ width: `${valor}%` }} />
      </div>
      <span className="text-right tabular-nums text-tinta-2">{valor}</span>
    </div>
  )
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return <p className="py-12 text-center text-sm text-tinta-2" role="status">{texto}</p>
}
