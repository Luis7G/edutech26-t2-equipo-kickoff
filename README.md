# OVP Digital · Equipo Kickoff

**Track T2 · Infraestructura y mejora de sistemas educativos estudiantiles**

## Problema y usuario

Cuando la Orientación Vocacional y Profesional (OVP) se gestiona en papel, calificar cuestionarios y redactar informes individuales reduce el tiempo que los Departamentos de Consejería Estudiantil (DECE) pueden dedicar a conversar con cada estudiante. Archivar los resultados por separado también dificulta dar seguimiento desde 8.º de Educación General Básica hasta Bachillerato.

El usuario principal es el profesional del DECE que revisa resultados y acompaña decisiones vocacionales. Los estudiantes responden el cuestionario y los docentes aportan observaciones al perfil.

## Evidencia del problema

El informe de investigación *Digitalización de la Orientación Vocacional y Profesional*, secciones 4 y 5, describe el flujo en papel y sus dificultades de seguimiento. El informe se apoya en el Manual de OVP y en los Lineamientos para el Periodo Pedagógico de OVP del Ministerio de Educación de Ecuador. La evidencia disponible para este checkpoint es documental. La evidencia de entrevista está pendiente.

## Planificación del producto

1. Validar el problema y el flujo actual con una persona usuaria. Registrar hallazgos anonimizados; no presentar entrevistas como realizadas hasta hacerlas.
2. Acordar un alcance de demo pequeño: registro sintético, cuestionario exploratorio, resultados explicables y revisión/validación por DECE.
3. Construir un perfil con evidencias y marcas de tiempo para representar una trayectoria y no un resultado único.
4. Diseñar un recorrido mínimo que pueda demostrarse de punta a punta; priorizar captura local y cola de sincronización para conectividad intermitente.
5. Añadir n8n para una tarea demostrable, como preparar un borrador de informe con datos sintéticos, con revisión humana explícita.
6. Preparar una demo repetible, documentar cómo ejecutarla y ensayar el Show and Tell con respaldo local.

### Alcance propuesto para la primera demo

- **Debe tener:** datos ficticios, cuestionario original o con licencia verificada, resultados transparentes, perfil con evidencias y revisión del DECE.
- **Si alcanza el tiempo:** observación docente, exportación de resumen para familia y sincronización diferida.
- **Fuera del alcance inicial:** integración real con Runachay, recomendaciones clínicas, diagnóstico, decisiones automáticas de carrera, datos reales de menores y cuestionarios propietarios sin licencia.

## Arquitectura propuesta

1. Una aplicación web progresiva captura cuestionarios y observaciones docentes sin conexión, aplica reglas locales de calificación y sincroniza los registros al recuperar internet.
2. El perfil reúne resultados, observaciones y datos académicos autorizados. La integración con el sistema académico se plantea mediante API o archivos exportados, según disponibilidad.
3. Con conexión, la IA ayuda a preparar un borrador de informe a partir del perfil. El profesional del DECE lo revisa, corrige y valida.

La demo se plantea con datos sintéticos. La arquitectura conceptual está en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md), el plan en [docs/PLAN.md](docs/PLAN.md) y el borrador de pitch en [docs/PITCH.md](docs/PITCH.md).

## Principios y límites

- La IA puede ordenar información y redactar borradores; el DECE revisa y decide.
- Los resultados son áreas para explorar, no etiquetas ni destinos.
- Cada conclusión debe poder rastrearse a evidencia y ponderaciones visibles.
- No guardar información personal ni secretos en Git.
- La propuesta acompaña el proceso institucional de OVP; no sustituye al DECE, no diagnostica ni prescribe.

## Estructura del repositorio

- `docs/`: planificación, alcance, arquitectura y pitch.
- `n8n/`: exportaciones JSON de workflows.
- `data/`: especificación y datos ficticios de demostración.
- `src/`: aplicación y lógica de producto.
- `PRIOR_WORK.md` y `AI_USAGE.md`: declaraciones requeridas por la hackathon.

## Ejecución

Pendiente de implementar. Al existir una demo, añadir requisitos, configuración con `.env.example`, comandos exactos de instalación/ejecución y datos de acceso de prueba no sensibles.

## Privacidad

Esta versión de planificación no contiene datos de estudiantes ni credenciales. Antes de cualquier piloto real se deben definir y verificar las medidas institucionales de protección de datos, consentimiento y acceso por roles.
