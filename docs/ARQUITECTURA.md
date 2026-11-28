# Arquitectura

Arquitectura de tres capas sobre un backend como servicio (Supabase), con n8n como orquestador del borrador de informe. El frontend se organiza por funcionalidades. Decisiones en [adr/](adr/).

## Contenedores (C4, nivel 2)

```text
┌──────────────┐   ┌──────────────┐
│  Estudiante  │   │     DECE     │
└──────┬───────┘   └──────┬───────┘
       │ HTTPS            │ HTTPS
       ▼                  ▼
┌─────────────────────────────────────┐
│ App web · React + TypeScript + Vite │  Vercel o Netlify
│ cuestionario, puntaje, perfil, panel│
└──────────────────┬──────────────────┘
                   │ supabase-js (clave anónima + sesión)
                   ▼
┌─────────────────────────────────────┐
│ Supabase                            │
│ Auth · PostgreSQL con RLS           │
└──────────────────┬──────────────────┘
                   │ Database Webhook al insertar en `evaluaciones`
                   ▼
┌─────────────────────────────────────┐      ┌─────────────────┐
│ n8n Cloud · ovp-borrador-informe    │─────►│ Proveedor de IA │
│ perfil → prompt → validación → guardar│◄────│ (JSON)          │
└──────────────────┬──────────────────┘      └─────────────────┘
                   │ clave de servicio (solo en n8n)
                   ▼
            tabla `informes` (estado `borrador`)
```

El diagrama final se exporta como `docs/arquitectura.png`.

## Flujo principal

1. El estudiante inicia sesión y responde el cuestionario.
2. La app calcula el puntaje RIASEC con una función pura y guarda la evaluación.
3. Supabase llama al webhook de n8n con `evaluacion_id` y `estudiante_codigo`.
4. n8n lee el perfil, pide el borrador a la IA, valida el JSON y guarda el informe.
5. El DECE ve la cola de casos, revisa el perfil, edita el borrador y lo aprueba.

## Modelo de datos

| Tabla | Contenido | Acceso (RLS) |
|---|---|---|
| `perfiles` | `user_id`, `rol` (`estudiante`, `dece`), `estudiante_codigo` | Cada usuario lee su fila |
| `estudiantes` | Datos del dataset ficticio | Estudiante: solo el suyo. DECE: todos |
| `notas`, `asistencia` | Datos del dataset ficticio | Igual que `estudiantes` |
| `observaciones` | `estudiante_codigo`, `docente_codigo`, fecha, texto | DECE: lectura. Estudiante: sin acceso |
| `evaluaciones` | `estudiante_codigo`, año, respuestas y puntajes (JSONB) | Estudiante: inserta y lee las suyas. DECE: lee todas |
| `informes` | `evaluacion_id` (único), contenido JSON, estado, `aprobado_por`, fecha | DECE: lee y actualiza. Estudiante: lee el suyo solo si está aprobado |

Estados de `informes`: `pendiente` → `borrador` o `redaccion_manual` → `aprobado`.

## Estructura del código

```text
src/
├── features/
│   ├── auth/            inicio de sesión y rol
│   ├── cuestionario/    ítems, formulario y puntaje RIASEC
│   ├── perfil/          perfil y trayectoria del estudiante
│   └── dece/            cola de casos y revisión de informes
├── components/          componentes de interfaz compartidos
├── lib/                 cliente Supabase y utilidades
└── types/               tipos y esquemas Zod
supabase/migrations/     esquema y políticas RLS
data/                    seed y generador del historial sintético
n8n/                     workflows exportados
tests/                   unit, e2e
```

## Requisitos de calidad

- El puntaje funciona sin IA y sin n8n.
- Las claves privilegiadas de Supabase solo existen en n8n, nunca en el frontend.
- A la IA no se envían nombres.
- Si n8n o la IA fallan, el informe queda en `pendiente` o `redaccion_manual` y el panel lo muestra.
- Cada señal del informe enlaza con su evidencia del perfil.
