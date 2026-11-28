import type { ContenidoInforme } from '../../types/informe'

const oraciones = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('es', { granularity: 'sentence' })
  : null

export function prepararMensajeConsejeria(informe: ContenidoInforme) {
  const texto = informe.resumen.replace(/\s+/g, ' ').trim()
  const primera = oraciones
    ? oraciones.segment(texto)[Symbol.iterator]().next().value?.segment.trim()
    : texto.split(/(?<=[.!?…])\s+(?=[¿¡\p{Lu}])/u)[0]

  return {
    resumen: primera || 'Tu consejera revisó tus resultados y quiere conversar contigo sobre tus intereses.',
    fortalezas: [...new Set(informe.fortalezas.map(({ texto }) => texto.trim()).filter(Boolean))].slice(0, 3),
    areas: informe.areas_para_explorar
      .map(({ area, por_que }) => ({ area: area.trim(), motivo: por_que.trim() }))
      .filter(({ area }) => area),
  }
}
