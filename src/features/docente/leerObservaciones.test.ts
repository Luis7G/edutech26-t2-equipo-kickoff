import muestra from './__fixtures__/observaciones.xlsx?url&inline'
import { describe, expect, it } from 'vitest'
import { leerObservaciones } from './leerObservaciones'

async function ejemplo() {
  const archivo = await (await fetch(muestra)).blob()
  return new File([archivo], 'observaciones.xlsx')
}

describe('lectura de observaciones Excel', () => {
  it('lee la primera hoja y normaliza fechas de celda y de texto', async () => {
    const resultado = await leerObservaciones(await ejemplo(), new Set(['EST-014', 'EST-015']), '2025-10-03')
    expect(resultado).toEqual({
      errores: [],
      filas: [
        { estudiante_codigo: 'EST-014', fecha: '2025-10-01', texto: 'Explicó el ejercicio al grupo.' },
        { estudiante_codigo: 'EST-015', fecha: '2025-10-02', texto: 'Anotó preguntas para la próxima clase.' },
      ],
    })
  })

  it('usa las mismas validaciones y conserva la numeración de Excel tras una fila vacía', async () => {
    const resultado = await leerObservaciones(await ejemplo(), new Set(['EST-014']), '2025-10-01')
    expect(resultado.filas).toHaveLength(1)
    expect(resultado.errores).toEqual([{
      fila: 4,
      mensaje: 'El código de estudiante no existe. La fecha debe ser de hoy o de un día anterior.',
    }])
  })

  it('rechaza archivos de Excel dañados', async () => {
    const archivo = new File(['contenido ilegible'], 'observaciones.xlsx')
    await expect(leerObservaciones(archivo, new Set(), '2025-10-03')).rejects.toThrow()
  })
})
