# 0001 · Stack: React + Vite y Supabase como backend

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

Hay menos de 12 horas para tener una demo desplegada. Se necesita autenticación, control de acceso por rol y una base relacional para cruzar notas, asistencia y evaluaciones.

## Decisión

- Frontend: React, TypeScript y Vite, con Tailwind CSS. Despliegue en Vercel o Netlify.
- Backend: Supabase (Auth, PostgreSQL y Row Level Security). Sin servidor propio ni Edge Functions.
- Validación de datos con Zod. Pruebas con Vitest y Playwright.
- Gestor de paquetes: bun.

## Consecuencias

- Auth y RLS listos sin escribir un backend.
- La lógica de negocio crítica (puntaje) vive en funciones puras del frontend, fáciles de probar.
- Dependemos del plan gratuito de Supabase; suficiente para la demo.
