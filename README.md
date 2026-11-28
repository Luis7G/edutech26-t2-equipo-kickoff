# OVP Digital

Plataforma para acompañar la Orientación Vocacional y Profesional (OVP) de forma continua, desde Básica Superior hasta Bachillerato. Organiza evidencias e información para que el estudiante explore opciones y el Departamento de Consejería Estudiantil (DECE) pueda dedicar más tiempo al acompañamiento.

## Problema y usuario

La aplicación de cuestionarios, su calificación y la elaboración de informes suelen hacerse en papel y pueden concentrarse en los últimos niveles. Esto dificulta conservar la trayectoria del estudiante e integrar observaciones docentes. La propuesta responde a esa carga operativa sin reemplazar al DECE ni convertir un perfil en una decisión de carrera.

**Usuario principal:** profesional del DECE que acompaña al estudiante y valida sus informes. También contempla estudiantes, docentes y familias con permisos y necesidades diferenciadas.

**Track por confirmar:** por su foco en el acompañamiento del estudiante, la propuesta parece encajar en T1 (problemáticas de la educación). Confirmar con el equipo y la inscripción antes de presentarla como definitiva.

## Planificación del producto

1. Validar el problema y el flujo actual con una persona usuaria (DECE, estudiante o docente). Registrar hallazgos anonimizados; no presentar entrevistas como realizadas hasta hacerlas.
2. Acordar un alcance de demo pequeño: registro sintético, cuestionario exploratorio, resultados explicables y revisión/validación por DECE.
3. Construir un perfil con evidencias y marcas de tiempo; permitir que la OVP se entienda como trayectoria y no como resultado único.
4. Diseñar primero el recorrido mínimo que pueda demostrarse de punta a punta. Priorizar captura local y cola de sincronización para conectividad intermitente.
5. Añadir n8n para una tarea demostrable (por ejemplo, preparar un borrador de informe con datos sintéticos), con revisión humana explícita.
6. Preparar una demo repetible, documentar cómo ejecutarla y ensayar el Show and Tell con respaldo local.

### Alcance propuesto para la primera demo

- **Debe tener:** datos de prueba ficticios, cuestionario breve original o con licencia verificada, resultados transparentes, perfil con evidencias y una pantalla/estado de revisión del DECE.
- **Si alcanza el tiempo:** observación docente, exportación de resumen para familia y sincronización diferida.
- **Fuera del alcance inicial:** integración real con Runachay, recomendaciones clínicas, diagnóstico, decisiones automáticas de carrera, uso de datos reales de menores y cuestionarios propietarios sin licencia.

## Principios y límites

- La IA puede ordenar información y redactar un borrador; el DECE revisa y decide.
- Los resultados son áreas para explorar, no etiquetas ni destinos.
- Cada conclusión debe poder rastrearse a evidencia y ponderaciones visibles.
- Usar únicamente datos sintéticos en desarrollo y demostraciones. No guardar información personal ni secretos en Git.
- Aplicar acceso por roles, consentimiento, registro de validaciones y minimización de datos antes de cualquier piloto real.
- La propuesta acompaña el proceso institucional de OVP; no sustituye al DECE, no diagnostica ni prescribe.

## Estructura del repositorio

- `docs/`: planificación, alcance, arquitectura y pitch.
- `n8n/`: exportaciones JSON de workflows.
- `data/`: especificación y datos ficticios de demostración.
- `src/`: aplicación y lógica de producto.
- `PRIOR_WORK.md` y `AI_USAGE.md`: declaraciones requeridas por la hackathon.

Consulta [docs/PLAN.md](docs/PLAN.md) para tareas y criterios de salida. Los documentos de arquitectura y pitch son espacios de trabajo por completar, no entregables terminados.

## Ejecución

Pendiente de implementar. Cuando exista una demo, añadir aquí los requisitos, configuración con `.env.example`, comandos exactos de instalación/ejecución y datos de acceso de prueba no sensibles.

## Privacidad

Esta versión de planificación no contiene datos de estudiantes ni credenciales. La política de protección para una implementación real debe definirse y verificarse con la institución antes de un piloto.
