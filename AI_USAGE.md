# Uso de IA

## Para construir

| Herramienta | Uso | Revisión humana |
|---|---|---|
| Meta AI | Investigación exploratoria inicial sobre OVP | El equipo contrastó con el Manual de OVP |
| Codex | Revisión del informe de investigación, planificación inicial y primera documentación del repositorio | Revisado por el equipo |
| Grok Bot (asistente de Fernando) | Construcción del workflow `ovp-borrador-informe`, su lógica en `n8n/lib/` y pruebas | Revisado por Fernando antes de la demo |
| Claude Code (Claude Opus) | Revisión de la documentación frente a las reglas y la rúbrica, especificación, ADR, y apoyo en el código y el workflow n8n | Cada integrante revisa y hace commit de su parte |

No se entregaron datos personales reales a ninguna herramienta. Las planificaciones de OVP con nombres reales se leyeron localmente solo para resumir su estructura.

## Dentro del producto

- **Dónde:** workflow n8n `ovp-borrador-informe`.
- **Para qué:** redactar el borrador del informe OVP a partir del perfil del estudiante.
- **Qué recibe:** códigos `EST-###`, puntajes, promedios, asistencia y observaciones. Nunca nombres.
- **Qué no hace:** calcular puntajes, diagnosticar, inferir condiciones de salud ni decidir una carrera.
- **Control:** validación del JSON, reintento, estado `redaccion_manual` si falla, y aprobación obligatoria del DECE.
- **Proveedor y modelo:** nodo de chat model intercambiable en n8n; el JSON exportado trae OpenAI `gpt-4o-mini` (temperatura 0.3, salida JSON). Confirmar aquí el proveedor realmente configurado en la demo.
- **Validación:** `n8n/lib/validar-informe.js` comprueba campos, evidencias citadas y ausencia de lenguaje de diagnóstico; tiene pruebas en `n8n/tests/`.

Completar esta declaración durante el desarrollo con lo realmente usado.
