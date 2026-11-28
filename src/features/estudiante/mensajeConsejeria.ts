import type { ContenidoInforme } from '../../types/informe'

const oraciones = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('es', { granularity: 'sentence' })
  : null

const APERTURAS: Record<string, string> = {
  'presenta un perfil con altas puntuaciones en las dimensiones': 'Obtuviste puntajes altos en',
  'ha demostrado': 'Has demostrado',
  'ha mostrado': 'Has mostrado',
  'se destaca': 'Te destacas',
  presenta: 'Muestras',
  demuestra: 'Demuestras',
  muestra: 'Muestras',
  disfruta: 'Disfrutas',
  tiene: 'Tienes',
  obtuvo: 'Obtuviste',
  destaca: 'Destacas',
}

function dirigirAlEstudiante(frase: string) {
  const sinCodigo = frase.replace(/\s+EST-\d+\b/gi, '')
  const sinSujeto = sinCodigo.replace(/^(?:el|la) estudiante\s+/i, '')
  if (sinSujeto === sinCodigo) return sinCodigo

  const apertura = Object.keys(APERTURAS).find((inicio) => sinSujeto.toLowerCase().startsWith(`${inicio} `))
  return apertura ? APERTURAS[apertura] + sinSujeto.slice(apertura.length) : sinCodigo
}

export function prepararMensajeConsejeria(informe: ContenidoInforme) {
  const texto = informe.resumen.replace(/\s+/g, ' ').trim()
  const primera = oraciones
    ? oraciones.segment(texto)[Symbol.iterator]().next().value?.segment.trim()
    : texto.split(/(?<=[.!?…])\s+(?=[¿¡\p{Lu}])/u)[0]

  return {
    resumen: primera ? dirigirAlEstudiante(primera) : 'Tu consejera revisó tus resultados y quiere conversar contigo sobre tus intereses.',
    fortalezas: [...new Set(informe.fortalezas.map(({ texto }) => texto.trim()).filter(Boolean))].slice(0, 3),
    areas: [...new Set(informe.areas_para_explorar.map(({ area }) => area.trim()).filter(Boolean))],
  }
}
