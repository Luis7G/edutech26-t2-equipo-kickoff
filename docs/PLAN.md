# Plan de producto y trabajo

## Track

**T2 · Infraestructura y mejora de sistemas educativos estudiantiles.** OVP Digital es un sistema que el estudiante usa durante toda su trayectoria escolar: un portafolio vocacional digital que integra actividades OVP, datos académicos y observaciones docentes, con analítica para el DECE.

## Hipótesis de producto

Si el DECE recibe el perfil de cada estudiante ya integrado y un borrador de informe con su evidencia, puede atender OVP en todos los niveles y dedicar su tiempo a la conversación individual. Es una hipótesis por validar; no se presenta como resultado medido.

## Alcance de la demo

**Debe tener (checkpoint 2, sábado 12:30):**
1. Inicio de sesión con dos roles: estudiante y DECE.
2. Cuestionario de intereses RIASEC con ítems originales y puntaje automático.
3. Perfil del estudiante con resultados, notas, asistencia y observaciones docentes del dataset.
4. Workflow n8n que genera el borrador de informe con IA y lo valida.
5. Panel DECE: cola de casos, perfil, edición y aprobación del informe.

**Si alcanza el tiempo:**
- Trayectoria 8.º → 10.º con historial OVP sintético (gráfico por año).
- Registro de observaciones docentes desde la interfaz.
- Resumen para la familia.

**Fuera del alcance:**
- Funcionamiento sin conexión (PWA). Queda como siguiente paso.
- Diagnóstico clínico, decisiones automáticas de carrera, integración real con Runachay.

## Cronograma del sábado 28

| Hora | Trabajo | Salida |
|---|---|---|
| 02:30 – 04:00 | Documentación, especificación y ADR | Docs corregidos y commits por integrante |
| 04:00 – 07:30 | Base de la app, esquema Supabase, cuestionario y puntaje con pruebas | Estudiante responde y ve resultados |
| 07:30 – 10:00 | Workflow n8n con IA y panel DECE | Borrador generado y aprobable |
| 10:00 – 12:00 | Despliegue, prueba E2E, diagrama, mentoría 2 | Demo en URL pública |
| 12:30 | **Checkpoint 2** | Demo ejecutable de punta a punta |
| 12:30 – 13:45 | README de ejecución, pitch.pdf, video de respaldo, ensayo | Entrega lista |
| antes de 14:00 | Tag `entrega` y formulario (lo hace una persona del equipo) | Entrega |

## Roles

| Rol | Responsable |
|---|---|
| Producto y planificación | Catalina |
| Investigación y evidencia | Mau |
| Construcción (app, datos, despliegue) | Joel |
| Automatización, IA y pitch | Fernando |

## Orden de prioridades

1. El flujo principal funciona en vivo de punta a punta.
2. Problema y usuario sustentados con evidencia real.
3. n8n e IA resuelven el informe, con límites y manejo de fallas explicados.
4. Repositorio legible, con instrucciones de ejecución y commits de todos.
5. Pulido visual y funciones secundarias.

## Riesgos

- **Tiempo:** si a las 10:00 el workflow n8n no funciona, la demo muestra el perfil y el puntaje, y el borrador se declara como parte pendiente.
- **IA:** respuesta inválida o caída del proveedor. Mitigación: validación del JSON, reintento y estado "redacción manual" (implementado y probado). Modelo final: `gpt-4o-mini` con créditos de n8n.
- **Datos sensibles:** el dataset incluye necesidades educativas ficticias. La IA no infiere condiciones nuevas; solo usa la registrada para sugerir ajustes en la sesión.
- **Instrumento:** usar solo ítems originales; no copiar tests propietarios.
- **Evidencia:** el relato DECE-01 es indirecto hasta confirmarlo.
