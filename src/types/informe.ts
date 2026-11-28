import { z } from 'zod'

const conEvidencias = { evidencias: z.array(z.string()).default([]) }

export const ContenidoInforme = z.object({
  resumen: z.string().default(''),
  fortalezas: z.array(z.object({ texto: z.string(), ...conEvidencias })).default([]),
  areas_para_explorar: z.array(z.object({ area: z.string(), por_que: z.string(), ...conEvidencias })).default([]),
  foda: z.object({
    fortalezas: z.array(z.string()).default([]),
    oportunidades: z.array(z.string()).default([]),
    debilidades: z.array(z.string()).default([]),
    amenazas: z.array(z.string()).default([]),
  }).default({ fortalezas: [], oportunidades: [], debilidades: [], amenazas: [] }),
  preguntas_sesion: z.array(z.string()).default([]),
  senales: z.array(z.object({ texto: z.string(), prioridad: z.enum(['alta', 'media']).catch('media'), ...conEvidencias })).default([]),
  ajustes_sesion: z.string().default(''),
})
export type ContenidoInforme = z.infer<typeof ContenidoInforme>

export const INFORME_VACIO: ContenidoInforme = ContenidoInforme.parse({})

export function leerContenido(valor: unknown): ContenidoInforme {
  const r = ContenidoInforme.safeParse(valor ?? {})
  return r.success ? r.data : INFORME_VACIO
}

const limpiar = (lista: string[]) => lista.map((x) => x.trim()).filter(Boolean)

/** Quita espacios y elementos vacíos antes de aprobar el informe. */
export function limpiarParaAprobar(c: ContenidoInforme): ContenidoInforme {
  return {
    ...c,
    resumen: c.resumen.trim(),
    ajustes_sesion: c.ajustes_sesion.trim(),
    preguntas_sesion: limpiar(c.preguntas_sesion),
    fortalezas: c.fortalezas.map((f) => ({ ...f, texto: f.texto.trim() })).filter((f) => f.texto),
    areas_para_explorar: c.areas_para_explorar
      .map((a) => ({ ...a, area: a.area.trim(), por_que: a.por_que.trim() }))
      .filter((a) => a.area),
    foda: {
      fortalezas: limpiar(c.foda.fortalezas),
      oportunidades: limpiar(c.foda.oportunidades),
      debilidades: limpiar(c.foda.debilidades),
      amenazas: limpiar(c.foda.amenazas),
    },
  }
}
