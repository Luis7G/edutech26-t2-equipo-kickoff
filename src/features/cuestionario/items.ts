// Ítems originales del equipo Kickoff, basados en las seis dimensiones del modelo RIASEC de Holland.
// No provienen de ningún test publicado. Ver docs/adr/0004-instrumento-original.md.

export type Dimension = 'R' | 'I' | 'A' | 'S' | 'E' | 'C'

export const ORDEN_DIMENSIONES: readonly Dimension[] = ['R', 'I', 'A', 'S', 'E', 'C']

export const DIMENSIONES: Record<Dimension, { nombre: string; descripcion: string }> = {
  R: { nombre: 'Realista', descripcion: 'Trabajar con las manos, herramientas, máquinas, plantas o animales.' },
  I: { nombre: 'Investigador', descripcion: 'Observar, analizar, resolver problemas y entender cómo funcionan las cosas.' },
  A: { nombre: 'Artístico', descripcion: 'Crear, imaginar y expresarse con música, arte, escritura o diseño.' },
  S: { nombre: 'Social', descripcion: 'Ayudar, enseñar, cuidar y trabajar con otras personas.' },
  E: { nombre: 'Emprendedor', descripcion: 'Liderar, convencer, organizar proyectos y tomar decisiones.' },
  C: { nombre: 'Convencional', descripcion: 'Ordenar información, seguir procesos y trabajar con datos y detalle.' },
}

export type Item = { id: string; dimension: Dimension; texto: string }

const textos: Record<Dimension, string[]> = {
  R: [
    'Arreglar una bicicleta, un mueble o un aparato que se dañó en casa.',
    'Sembrar y cuidar plantas en un huerto escolar.',
    'Armar una maqueta o un prototipo con madera, cartón o metal.',
    'Aprender a usar herramientas como un taladro o una sierra.',
    'Hacer actividades al aire libre, como una excursión o un campamento.',
    'Cuidar animales en una granja o una veterinaria.',
  ],
  I: [
    'Hacer un experimento para comprobar si una idea es cierta.',
    'Resolver acertijos o problemas de lógica y matemática.',
    'Investigar por qué ocurre un fenómeno de la naturaleza.',
    'Ver documentales sobre ciencia, el cuerpo humano o el espacio.',
    'Analizar datos para encontrar un patrón.',
    'Entender cómo funciona por dentro una aplicación o una máquina.',
  ],
  A: [
    'Dibujar, pintar o diseñar algo propio.',
    'Tocar un instrumento, cantar o componer una canción.',
    'Escribir cuentos, poemas o guiones.',
    'Actuar en una obra de teatro o grabar un video creativo.',
    'Decorar un espacio o elegir los colores de un proyecto.',
    'Inventar una forma nueva de hacer algo cotidiano.',
  ],
  S: [
    'Explicar a un compañero un tema que no entiende.',
    'Escuchar a un amigo que tiene un problema y apoyarlo.',
    'Participar en un voluntariado o una campaña comunitaria.',
    'Cuidar a niños pequeños o a personas mayores.',
    'Mediar cuando dos compañeros están en conflicto.',
    'Trabajar en equipo para lograr algo que beneficie a otros.',
  ],
  E: [
    'Dirigir un grupo para organizar un evento del colegio.',
    'Vender un producto o una idea y convencer a otros.',
    'Representar a mi curso en el consejo estudiantil.',
    'Crear un pequeño negocio o emprendimiento.',
    'Tomar decisiones rápidas cuando el grupo no se pone de acuerdo.',
    'Presentar un proyecto frente a un público.',
  ],
  C: [
    'Ordenar archivos, apuntes o materiales para que todo esté en su lugar.',
    'Llevar las cuentas de los gastos de un paseo o de una actividad.',
    'Revisar un trabajo para encontrar y corregir errores.',
    'Seguir paso a paso las instrucciones de un procedimiento.',
    'Organizar información en tablas u hojas de cálculo.',
    'Planificar mi semana con horarios y listas de tareas.',
  ],
}

export const ITEMS: readonly Item[] = ORDEN_DIMENSIONES.flatMap((d) =>
  textos[d].map((texto, i) => ({ id: `${d}${i + 1}`, dimension: d, texto })),
)

export const ESCALA = [
  { valor: 1, etiqueta: 'No me gusta' },
  { valor: 2, etiqueta: 'Me gusta poco' },
  { valor: 3, etiqueta: 'Me gusta' },
  { valor: 4, etiqueta: 'Me encanta' },
] as const
