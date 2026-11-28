# 0002 · Puntaje RIASEC determinista, sin IA

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

El DECE necesita poder explicar cada resultado al estudiante. Un puntaje generado por IA no es reproducible ni auditable.

## Decisión

El puntaje se calcula con una función pura y reglas publicadas en `docs/spec.md` (F2). La IA nunca calcula ni modifica puntajes.

## Consecuencias

- El resultado es reproducible y se prueba con TDD.
- El cuestionario funciona aunque n8n o la IA no estén disponibles.
