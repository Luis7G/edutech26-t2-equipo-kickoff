import { COLUMNAS_OBSERVACIONES, validarFilasObservaciones, validarObservacionesCsv, type RevisionObservaciones } from './observacionesCsv'

export async function leerObservaciones(archivo: File, codigos: ReadonlySet<string>, hoy: string): Promise<RevisionObservaciones> {
  if (/\.csv$/i.test(archivo.name)) return validarObservacionesCsv(await archivo.text(), codigos, hoy)

  if (/\.xlsx$/i.test(archivo.name)) {
    const { readSheet } = await import('read-excel-file/universal')
    const hoja = await readSheet(archivo)
    const filas = hoja.map((celdas, i) => {
      // El lector rellena con null las columnas vacías hasta el ancho de la hoja.
      const ancho = celdas.findLastIndex((celda) => celda !== null) + 1
      const longitud = i === 0 || ancho === 0 ? ancho : Math.max(ancho, COLUMNAS_OBSERVACIONES.length)
      return {
        numero: i + 1,
        celdas: Array.from({ length: longitud }, (_, j) => {
          const valor = celdas[j]
          if (typeof valor === 'string') return valor
          if (i > 0 && j === 1 && valor instanceof Date && Number.isFinite(valor.getTime())) return valor.toISOString().slice(0, 10)
          return ''
        }),
      }
    })
    return validarFilasObservaciones(filas, codigos, hoy)
  }

  throw new Error('Formato de archivo no admitido.')
}
