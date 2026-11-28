# Plan de producto y trabajo

## Hipótesis de producto

Si el DECE dispone de resultados y observaciones organizados en una trayectoria clara, puede reducir trabajo repetitivo y dedicar más tiempo a conversar con cada estudiante. Esta es una hipótesis por validar con usuarios; no se presenta como resultado medido.

## Fases

| Fase | Trabajo | Criterio de salida |
|---|---|---|
| 1. Validación | Entrevistar al menos a una persona usuaria; mapear pasos, fricciones y datos disponibles. | Hallazgos anonimizados, problema concreto y track confirmado. |
| 2. Diseño | Dibujar el flujo estudiante → evidencias → perfil → revisión DECE. Definir roles y datos mínimos. | Prototipo de flujo y alcance acordado. |
| 3. Demo mínima | Registrar datos ficticios, completar una actividad OVP y mostrar resultados explicables. | Recorrido ejecutable de punta a punta con instrucciones reproducibles. |
| 4. Automatización | Añadir un workflow n8n acotado para generar o distribuir un borrador con datos de prueba. | JSON exportado en `n8n/`, entradas/salidas documentadas y revisión humana. |
| 5. Preparación | Verificar demo, documentación, privacidad, pitch y entrega. | README actualizado, demo ensayada y declaraciones completas. |

## Orden de prioridades para el hackathon

1. Evidencia real del problema y usuario específico, sin incluir nombres ni datos sensibles.
2. Una función central que opere en vivo, aunque el alcance sea pequeño.
3. Resultado transparente y editable por el DECE.
4. Persistencia local o comportamiento comprensible ante pérdida de conexión.
5. Automatización n8n demostrable y exportada.
6. Pulido visual, exportación de informes y funciones secundarias.

## Riesgos y decisiones pendientes

- **Usuario y proceso:** validar si el primer usuario de demo será DECE, estudiante o ambos.
- **Track:** T1 es la propuesta inicial porque el foco es el acompañamiento del estudiante; confirmar que coincide con la inscripción.
- **Instrumentos:** usar solo preguntas originales o instrumentos cuya licencia esté verificada. No copiar pruebas propietarias.
- **Alcance:** escoger una actividad mínima antes de construir. No prometer perfil longitudinal completo si la demo no lo soporta.
- **Offline:** decidir qué se guarda en el dispositivo y cómo se resuelven conflictos de sincronización; evitar almacenar datos identificables en equipos compartidos.
- **IA:** especificar proveedor y flujo únicamente si se implementa; no bloquear el uso básico si no hay conexión.

## Plantilla para registrar entrevistas

- Código de participante (sin nombre):
- Rol general:
- Fecha:
- Pasos actuales del proceso:
- Fricción observada o relatada:
- Evidencia textual breve, anonimizada:
- Necesidad prioritaria:
- Qué queda fuera:
- Consentimiento para usar hallazgos anonimizados:

No rellenar con datos supuestos. Guardar solo información mínima y anonimizada.
