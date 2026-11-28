import type { EstadoInforme } from './ordenCola'

export const ESTADO_UI: Record<EstadoInforme, { texto: string; tono: 'neutro' | 'acento' | 'aviso' | 'exito' }> = {
  pendiente: { texto: 'Procesando', tono: 'neutro' },
  borrador: { texto: 'Por revisar', tono: 'acento' },
  redaccion_manual: { texto: 'Redactar a mano', tono: 'aviso' },
  aprobado: { texto: 'Aprobado', tono: 'exito' },
}
