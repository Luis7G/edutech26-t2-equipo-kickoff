import { createClient } from '@supabase/supabase-js'
import { expect, test, type Page } from '@playwright/test'

// Escenarios de docs/spec.md: F1, F2, F4 y F5 de punta a punta.
const CODIGO = 'EST-014'
const admin = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
const limpiar = async () => { await admin.from('evaluaciones').delete().eq('estudiante_codigo', CODIGO).eq('sintetica', false) }

test.beforeAll(limpiar)
test.afterAll(limpiar)

async function entrarComo(page: Page, boton: RegExp) {
  await page.goto('/')
  await page.getByRole('button', { name: boton }).click()
}

test('F2 y F4: el estudiante responde, ve su resultado y n8n prepara el borrador para el DECE', async ({ page, browser }) => {
  await entrarComo(page, /Estudiante EST-014/)
  await expect(page.getByRole('heading', { name: '¿Qué te gusta hacer?' })).toBeVisible()

  // F2: no se puede enviar incompleto.
  await page.getByRole('button', { name: 'Ver mis resultados' }).click()
  await expect(page.getByText('Faltan 36 actividades por responder.')).toBeVisible()

  await page.getByRole('button', { name: 'Autocompletar (solo demo)' }).click()
  await page.getByRole('button', { name: 'Ver mis resultados' }).click()
  await expect(page.getByRole('heading', { name: 'Tu perfil vocacional' })).toBeVisible()
  await expect(page.getByText('Código RIS')).toBeVisible()

  // F5: el DECE ve el caso y, cuando n8n termina, el borrador de IA con evidencia.
  const dece = await browser.newPage()
  await entrarComo(dece, /Profesional del DECE/)
  await expect(dece.getByRole('heading', { name: 'Casos para acompañar' })).toBeVisible()
  await dece.getByRole('link', { name: new RegExp(CODIGO) }).click()
  await expect(dece.getByText(/Borrador de IA · gpt-4o-mini/)).toBeVisible({ timeout: 90_000 })
  await expect(dece.getByRole('heading', { name: 'Áreas para explorar' })).toBeVisible()

  // F5: aprobar y que el estudiante lo vea.
  await dece.getByRole('button', { name: 'Aprobar informe' }).click()
  await expect(dece.getByText('Aprobado por el DECE')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Tu informe de orientación' })).toBeVisible()
  await expect(page.getByText('Tu consejero o consejera del DECE revisará')).toHaveCount(0)
})

test('F3: un código inexistente muestra un mensaje claro', async ({ page }) => {
  await entrarComo(page, /Profesional del DECE/)
  await expect(page.getByRole('heading', { name: 'Casos para acompañar' })).toBeVisible()
  await page.goto('/dece/EST-999')
  await expect(page.getByText('No existe un estudiante con el código EST-999.')).toBeVisible()
})
