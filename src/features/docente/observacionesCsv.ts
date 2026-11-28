export const COLUMNAS_OBSERVACIONES = ['codigo_estudiante', 'fecha', 'observacion'] as const

export type FilaObservacion = { estudiante_codigo: string; fecha: string; texto: string }
export type RevisionObservaciones = { filas: FilaObservacion[]; errores: { fila: number; mensaje: string }[] }

export function fechaEscolar() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
}

type FilaArchivo = { numero: number; celdas: string[] }

function leerCsv(texto: string) {
  const filas: FilaArchivo[] = []
  let celdas: string[] = []
  let celda = ''
  let estado: 'abierta' | 'citada' | 'cerrada' = 'abierta'
  let linea = 1
  let inicio = linea

  function cerrarFila() {
    filas.push({ numero: inicio, celdas: [...celdas, celda] })
    inicio = linea + 1
    celdas = []
    celda = ''
    estado = 'abierta'
  }

  const contenido = texto.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  for (let i = 0; i < contenido.length; i++) {
    const caracter = contenido[i]
    if (estado === 'citada') {
      if (caracter === '"' && contenido[i + 1] === '"') {
        celda += '"'
        i++
      } else if (caracter === '"') {
        estado = 'cerrada'
      } else {
        celda += caracter
      }
    } else if (caracter === ',') {
      celdas.push(celda)
      celda = ''
      estado = 'abierta'
    } else if (caracter === '\n') {
      cerrarFila()
    } else if (estado === 'abierta' && caracter === '"' && celda === '') {
      estado = 'citada'
    } else if (estado === 'cerrada' || caracter === '"') {
      return { filas, error: { fila: inicio, mensaje: 'Revisa las comillas de esta fila.' } }
    } else {
      celda += caracter
    }
    if (caracter === '\n') linea++
  }
  if (estado === 'citada') return { filas, error: { fila: inicio, mensaje: 'Faltan las comillas de cierre.' } }
  if (celdas.length || celda || estado === 'cerrada') cerrarFila()
  return { filas }
}

function fechaValida(fecha: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha.startsWith('0000')) return false
  const valor = new Date(`${fecha}T00:00:00Z`)
  return !Number.isNaN(valor.getTime()) && valor.toISOString().slice(0, 10) === fecha
}

export function validarObservacionesCsv(texto: string, codigos: ReadonlySet<string>, hoy: string): RevisionObservaciones {
  const { filas, error } = leerCsv(texto)
  return error ? { filas: [], errores: [error] } : validarFilasObservaciones(filas, codigos, hoy, ' Usa comillas para el texto que contiene comas.')
}

export function validarFilasObservaciones(filas: FilaArchivo[], codigos: ReadonlySet<string>, hoy: string, ayudaColumnas = ''): RevisionObservaciones {
  const revision: RevisionObservaciones = { filas: [], errores: [] }
  const [cabecera, ...datos] = filas
  if (cabecera?.celdas.length !== COLUMNAS_OBSERVACIONES.length || !COLUMNAS_OBSERVACIONES.every((columna, i) => cabecera.celdas[i].trim() === columna)) {
    return { ...revision, errores: [{ fila: 1, mensaje: `La cabecera debe ser ${COLUMNAS_OBSERVACIONES.join(',')}.` }] }
  }

  for (const { numero, celdas } of datos) {
    if (celdas.length <= 1 && !celdas[0]?.trim()) continue
    const problemas: string[] = []
    if (celdas.length !== COLUMNAS_OBSERVACIONES.length) {
      revision.errores.push({ fila: numero, mensaje: `Esta fila debe tener tres columnas.${ayudaColumnas}` })
      continue
    }
    const [codigo, fecha, observacion] = celdas.map((c) => c.trim())
    if (!codigos.has(codigo)) problemas.push('El código de estudiante no existe.')
    if (!fechaValida(fecha)) problemas.push('Escribe una fecha válida en formato AAAA-MM-DD.')
    else if (fecha > hoy) problemas.push('La fecha debe ser de hoy o de un día anterior.')
    if (observacion.length < 5 || observacion.length > 600) problemas.push('La observación debe tener entre 5 y 600 caracteres.')

    if (problemas.length) revision.errores.push({ fila: numero, mensaje: problemas.join(' ') })
    else revision.filas.push({ estudiante_codigo: codigo, fecha, texto: observacion })
  }

  if (!revision.filas.length && !revision.errores.length) {
    revision.errores.push({ fila: 2, mensaje: 'Agrega al menos una observación debajo de la cabecera.' })
  }
  return revision
}

function citar(valor: string) {
  // Las hojas de cálculo podrían ejecutar una observación que empieza con una fórmula.
  const protegido = /^\s*[=+\-@]/.test(valor) ? `'${valor}` : valor
  return `"${protegido.replaceAll('"', '""')}"`
}

export function crearObservacionesCsv(filas: FilaObservacion[]) {
  const datos = filas.map((fila) => [fila.estudiante_codigo, fila.fecha, fila.texto].map(citar).join(','))
  return `\uFEFF${[COLUMNAS_OBSERVACIONES.join(','), ...datos].join('\r\n')}\r\n`
}

export function descargarObservacionesCsv(nombre: string, filas: FilaObservacion[]) {
  const url = URL.createObjectURL(new Blob([crearObservacionesCsv(filas)], { type: 'text/csv;charset=utf-8' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
