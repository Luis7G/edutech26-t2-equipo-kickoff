# Arquitectura propuesta

Documento inicial para orientar la discusión; describe una dirección posible, no componentes ya implementados.

## Flujo conceptual

```text
Estudiante / Docente
        │ actividad OVP y evidencias
        ▼
Aplicación web (meta: PWA con cola local)
        │ datos mínimos + sincronización cuando haya conexión
        ▼
Servicio de aplicación ──► almacenamiento con control de acceso
        │                                  │
        │ evento con datos sintéticos      └──► historial y trazabilidad
        ▼
Workflow n8n ──► borrador explicable ──► revisión y validación DECE
```

## Decisiones por validar

- Framework de interfaz, backend y almacenamiento según el tiempo del equipo.
- Estrategia offline y protección del dispositivo local.
- Contrato JSON de las evidencias, con identificadores ficticios en la demo.
- Autenticación y permisos diferenciados antes de cualquier uso con datos reales.
- Si el flujo n8n recibe únicamente datos sintéticos y qué ocurre cuando falla.

## Requisitos de calidad

- Función básica usable sin IA; IA y conectividad no deben ser dependencias silenciosas.
- Cada recomendación debe mostrar su evidencia y límites.
- El DECE puede corregir y rechazar borradores.
- No incluir secretos, identificadores personales ni datos reales en fixtures o capturas.
- Registrar quién valida un informe en una implementación real.

Al implementar, sustituir esta propuesta por un diagrama fiel al código y añadirlo como `docs/arquitectura.png` si se genera para la entrega.
