# 0005 · Datos sintéticos y sin modo offline en la demo

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

La hackathon prohíbe datos reales. El dataset oficial solo cubre el año 2025-2026, y la trayectoria necesita varios años. El modo offline (PWA con cola de sincronización) aporta al track T2, pero agrega riesgo a la demo.

## Decisión

- Usar el dataset ficticio oficial (CC0) y generar el historial OVP de años anteriores y las observaciones docentes con un script con semilla fija.
- Dejar el modo offline como siguiente paso documentado.

## Consecuencias

- La demo muestra una trayectoria creíble y reproducible.
- El modo offline se explica en el pitch como evolución, no como función presente.
