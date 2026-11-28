import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, Ref, TextareaHTMLAttributes } from 'react'

type VarianteBoton = 'primario' | 'secundario' | 'fantasma' | 'claro'

export function Boton({ variante = 'primario', tamano = 'md', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: VarianteBoton; tamano?: 'md' | 'lg'; ref?: Ref<HTMLButtonElement> }) {
  const estilos = {
    primario: 'bg-marca text-white shadow-[0_8px_20px_-8px_var(--color-marca)] hover:bg-marca-oscuro disabled:bg-tinta-3 disabled:shadow-none',
    secundario: 'bg-superficie text-tinta ring-1 ring-linea hover:ring-tinta-3 hover:bg-hundido/60',
    fantasma: 'text-tinta-2 hover:text-tinta hover:bg-hundido',
    claro: 'bg-white text-tinta hover:bg-white/90',
  }[variante]
  const medida = tamano === 'lg' ? 'min-h-12 px-6 text-base' : 'min-h-10 px-4.5 text-sm'
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[background-color,box-shadow,transform] duration-200 ease-(--ease-salida) active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100 ${medida} ${estilos} ${className}`}
      {...props}
    />
  )
}

export function Tarjeta({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-(--radius-tarjeta) bg-superficie p-6 shadow-(--shadow-suave) ring-1 ring-linea/70 ${className}`}>{children}</section>
}

export function Titulo({ children, nivel = 2, className = '' }: { children: ReactNode; nivel?: 1 | 2 | 3; className?: string }) {
  if (nivel === 1) return <h1 className={`text-3xl font-extrabold tracking-[-0.015em] text-tinta text-balance lg:text-4xl ${className}`}>{children}</h1>
  if (nivel === 3) return <h3 className={`text-sm font-bold text-tinta ${className}`}>{children}</h3>
  return <h2 className={`text-lg font-bold tracking-[-0.015em] text-tinta ${className}`}>{children}</h2>
}

const TONOS = {
  neutro: 'bg-hundido text-tinta-2 ring-linea',
  acento: 'bg-marca-suave text-marca-oscuro ring-marca/20',
  alerta: 'bg-alerta-suave text-alerta ring-alerta/20',
  aviso: 'bg-aviso-suave text-aviso ring-aviso/20',
  exito: 'bg-exito-suave text-exito ring-exito/20',
}

export function Etiqueta({ children, tono = 'neutro', tamano = 'sm' }: { children: ReactNode; tono?: keyof typeof TONOS; tamano?: 'sm' | 'md' }) {
  const medida = tamano === 'md' ? 'px-3 py-1.5 text-sm font-bold' : 'px-2.5 py-1 text-xs font-semibold'
  return <span className={`inline-flex items-center gap-1.5 rounded-full ring-1 ${medida} ${TONOS[tono]}`}>{children}</span>
}

export function Barra({ valor, etiqueta, destacada = false, color }: { valor: number; etiqueta: string; destacada?: boolean; color?: string }) {
  return (
    <div className="grid grid-cols-[8rem_1fr_2.5rem] items-center gap-3 text-sm">
      <span className={destacada ? 'font-semibold text-tinta' : 'text-tinta-2'}>{etiqueta}</span>
      <div className="h-2.5 overflow-hidden rounded-full bg-hundido" role="meter" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={100} aria-label={etiqueta}>
        <div className="h-full rounded-full transition-[width] duration-700 ease-(--ease-salida)" style={{ width: `${valor}%`, background: color ?? (destacada ? 'var(--color-marca)' : 'var(--color-tinta-3)') }} />
      </div>
      <span className="text-right font-semibold tabular-nums text-tinta-2">{valor}</span>
    </div>
  )
}

const CAMPO = 'w-full rounded-xl bg-superficie px-3.5 py-2.5 text-[0.95rem] text-tinta ring-1 ring-linea placeholder:text-tinta-3 outline-none transition-shadow hover:ring-tinta-3/60 focus:ring-2 focus:ring-marca disabled:bg-hundido/50 disabled:text-tinta-2'

export function Campo({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${CAMPO} ${className}`} {...props} />
}

export function AreaTexto({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  return <textarea className={`${CAMPO} resize-y leading-relaxed ${className}`} {...props} />
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-tinta-2" role="status">
      <span className="size-4 animate-spin rounded-full border-2 border-marca/25 border-t-marca" aria-hidden />
      {texto}
    </div>
  )
}
