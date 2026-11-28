# Uso de IA

## Para construir

| Herramienta | Uso | Revisión humana |
|---|---|---|
| Meta AI | Investigación exploratoria inicial sobre OVP | El equipo contrastó con el Manual de OVP |
| Codex | Revisión del informe de investigación, planificación inicial y primera documentación del repositorio | Revisado por el equipo |
| Claude Code (Claude Opus) | Revisión de la documentación frente a las reglas y la rúbrica, especificación, ADR, y apoyo en el código y el workflow n8n | Cada integrante revisa y hace commit de su parte |
| OpenAI Codex (en worktree aparte, coordinado con herdr) | Rediseño de la experiencia del estudiante (actividad paso a paso, hexágono RIASEC, portal e informe) y preparación del material del pitch | Claude Code revisó, integró y probó la rama; el equipo revisa la demo |
| Grok Bot (asistente de Fernando) | Exportación documentada del workflow `ovp-borrador-informe`, su lógica en `n8n/lib/` y pruebas | Revisado por Fernando |

No se entregaron datos personales reales a ninguna herramienta. Las planificaciones de OVP con nombres reales se leyeron localmente solo para resumir su estructura.

## Dentro del producto

- **Dónde:** workflow n8n `ovp-borrador-informe`.
- **Para qué:** redactar el borrador del informe OVP a partir del perfil del estudiante.
- **Qué recibe:** códigos `EST-###`, puntajes, promedios, asistencia y observaciones. Nunca nombres.
- **Qué no hace:** calcular puntajes, diagnosticar, inferir condiciones de salud ni decidir una carrera.
- **Control:** validación del JSON, reintento, estado `redaccion_manual` si falla, y aprobación obligatoria del DECE.
- **Proveedor y modelo:** OpenAI `gpt-4o-mini`, mediante los créditos incluidos en n8n Cloud (nodo OpenAI, operación Responses con salida JSON). `gpt-4.1-mini` se descartó porque el gateway de n8n lo rechazaba.
- **Qué se valida:** que la respuesta sea JSON con todos los campos, que cada fortaleza, área y señal cite evidencias que existen en el perfil y que no use lenguaje clínico. Si falla, un reintento con los errores; si vuelve a fallar, el informe queda en `redaccion_manual`.
- **Pruebas:** el flujo con IA se probó de punta a punta con `scripts/prueba-flujo.ts` y con Playwright (`tests/e2e`). Los borradores revisados citaron evidencia real del perfil y, en estudiantes con necesidad educativa registrada, la IA solo la usó para sugerir ajustes de la sesión.

## Herramientas de IA usadas por Claude Code

- MCP de n8n (crear, probar y publicar el workflow), Supabase (migraciones y consultas), Vercel (despliegue), draw.io y Excalidraw (diagrama).
- Revisión automática de código (`/code-review`) y de seguridad (`/security-review`); los hallazgos se corrigieron en commits `fix:`.
