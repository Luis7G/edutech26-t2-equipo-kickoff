# 0003 · IA solo para el borrador de informe, con evidencia y sin diagnóstico

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

Redactar el informe individual es la tarea que más tiempo consume al DECE. Se evaluó usar IA para detectar trastornos o enfermedades y se descartó: son datos sensibles de menores (LOPDP), no hay validez clínica y el diagnóstico es competencia profesional.

## Decisión

- Un workflow de n8n prepara un borrador en JSON: fortalezas, áreas para explorar, FODA, preguntas para la sesión individual y señales para conversar.
- Cada señal debe citar evidencia que exista en el perfil (puntaje, nota, asistencia u observación).
- A la IA solo se envían códigos y datos agregados, nunca nombres.
- La necesidad educativa registrada en el dataset se usa como contexto para ajustar la sesión; la IA no infiere condiciones nuevas.
- El JSON se valida; con dos fallas el informe pasa a `redaccion_manual`.
- Todo informe requiere aprobación del DECE.
- Proveedor de IA: OpenAI `gpt-4o-mini` mediante los créditos incluidos en n8n Cloud. Se eligió por costo cero para la demo y salida JSON estable; `gpt-4.1-mini` fue rechazado por el gateway. El nodo es intercambiable.
- La validación también rechaza lenguaje clínico (diagnóstico, trastorno, enfermedad, etc.) en fortalezas, áreas y señales.

## Consecuencias

- La IA resuelve la parte más costosa del proceso, con límites claros y explicables.
- El sistema sigue siendo útil si la IA falla.
