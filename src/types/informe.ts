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
