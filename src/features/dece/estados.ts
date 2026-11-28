import type { EstadoInforme } from './ordenCola'

export const ESTADO_UI: Record<EstadoInforme, { texto: string; tono: 'neutro' | 'acento' | 'aviso' | 'exito' }> = {
  pendiente: { texto: 'Generando borrador', tono: 'neutro' },
  borrador: { texto: 'Borrador por revisar', tono: 'acento' },
  redaccion_manual: { texto: 'Redacción manual', tono: 'aviso' },
  aprobado: { texto: 'Aprobado', tono: 'exito' },
}
