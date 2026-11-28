import { defineConfig } from '@playwright/test'

// E2E contra Supabase y n8n reales con usuarios demo y datos sintéticos.
// Requiere .env.local (la limpieza usa la clave de servicio solo en este proceso local).
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  workers: 1,
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173', trace: 'retain-on-failure' },
  webServer: process.env.E2E_BASE_URL ? undefined : { command: 'bun run dev --port 5173 --strictPort', url: 'http://localhost:5173', reuseExistingServer: true },
})
