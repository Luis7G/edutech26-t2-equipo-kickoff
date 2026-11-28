# OVP Digital · Equipo Kickoff

**Track T2 · Infraestructura y mejora de sistemas educativos estudiantiles**

## Problema

Cuando la Orientación Vocacional y Profesional (OVP) se gestiona en papel, calificar cuestionarios y redactar informes individuales reduce el tiempo que los Departamentos de Consejería Estudiantil (DECE) pueden dedicar a conversar con cada estudiante. Archivar los resultados por separado también dificulta dar seguimiento desde 8.º de Educación General Básica hasta Bachillerato.

## Usuario

El usuario principal es el profesional del DECE que revisa resultados y acompaña decisiones vocacionales. Los estudiantes responden el cuestionario y los docentes aportan observaciones al perfil.

## Evidencia del problema

El informe de investigación *Digitalización de la Orientación Vocacional y Profesional*, secciones 4 y 5, describe el flujo en papel y sus dificultades de seguimiento. El informe se apoya en el Manual de OVP y en los Lineamientos para el Periodo Pedagógico de OVP del Ministerio de Educación de Ecuador. La evidencia disponible para este checkpoint es documental. La evidencia de entrevista está pendiente.

## Arquitectura propuesta

1. Una aplicación web progresiva captura cuestionarios y observaciones docentes sin conexión, aplica reglas locales de calificación y sincroniza los registros al recuperar internet.
2. El perfil de cada estudiante reúne resultados, observaciones y datos académicos autorizados. La integración con el sistema académico se plantea mediante una API o archivos exportados, según la disponibilidad.
3. Con conexión, la IA ayuda a preparar un borrador de informe a partir del perfil. El profesional del DECE lo revisa, lo corrige y lo valida.

La demo se plantea con datos sintéticos. La declaración de IA está en [AI_USAGE.md](AI_USAGE.md).
