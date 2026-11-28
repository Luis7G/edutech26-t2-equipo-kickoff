import type { ReactNode } from 'react'

export function SelectorDocente({ etiqueta, value, cambiar, children }: {
  etiqueta: string
  value: string
  cambiar: (valor: string) => void
  children: ReactNode
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
      {etiqueta}
      <select value={value} onChange={(e) => cambiar(e.target.value)} className="min-h-11 min-w-0 rounded-xl border border-linea bg-superficie px-3 font-normal">
        {children}
      </select>
    </label>
  )
}
