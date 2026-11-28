import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import { expect, test, type Page } from '@playwright/test'

// Escenarios de docs/spec.md: F1, F2, F4 y F5 de punta a punta.
const CODIGO = 'EST-014'
const admin = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
const limpiar = async () => { await admin.from('evaluaciones').delete().eq('estudiante_codigo', CODIGO).eq('sintetica', false) }

test.beforeAll(limpiar)
test.afterAll(limpiar)

const CUENTAS = {
  estudiante: ['est014@demo.ovp', 'demo-est-2026'],
  dece: ['dece@demo.ovp', 'demo-dece-2026'],
  docente: ['docente@demo.ovp', 'demo-doc-2026'],
} as const

async function entrarComo(page: Page, rol: keyof typeof CUENTAS) {
  const [email, clave] = CUENTAS[rol]
  await page.goto('/')
  await page.getByPlaceholder('nombre@colegio.edu.ec').fill(email)
  await page.locator('input[type="password"]').fill(clave)
  await page.getByRole('button', { name: 'Ingresar' }).click()
}

test('F2 y F4: el estudiante responde, ve su resultado y n8n prepara el borrador para el DECE', async ({ page, browser }) => {
  await entrarComo(page, 'estudiante')
  await expect(page.getByRole('heading', { name: /^¡Hola, / })).toBeVisible()
  await page.getByRole('button', { name: 'Empezar' }).click()
  await expect(page.getByRole('heading', { name: /Arreglar una bicicleta/ })).toBeVisible()

  // F2: no se puede avanzar ni enviar una actividad sin responder.
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  await expect(page.getByRole('heading', { name: /Arreglar una bicicleta/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ver mis resultados' })).toHaveCount(0)
  await page.keyboard.press('4')
  await expect(page.getByRole('heading', { name: /Hacer un experimento/ })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: /Hacer un experimento/ })).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  // Las flechas funcionan aunque el foco esté fuera de la tarjeta.
  await page.getByRole('button', { name: 'Inicio', exact: true }).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('button', { name: 'Me encanta' })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', { name: /Hacer un experimento/ })).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  await page.getByRole('button', { name: 'Reiniciar actividad' }).click()
  const confirmacion = page.getByRole('dialog', { name: '¿Reiniciar la actividad?' })
  await expect(confirmacion.getByRole('button', { name: 'Cancelar' })).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await confirmacion.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('heading', { name: /Hacer un experimento/ })).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  await page.getByRole('button', { name: 'Reiniciar actividad' }).click()
  await confirmacion.getByRole('button', { name: 'Sí, reiniciar' }).click()
  await expect(page.getByRole('heading', { name: /Arreglar una bicicleta/ })).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  await page.reload()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  await page.getByRole('button', { name: 'Autocompletar' }).click()
  await expect(page.getByRole('heading', { name: '¡Listo!' })).toBeVisible()
  await page.getByRole('button', { name: 'Ver mis resultados' }).click()
  await expect(page.getByRole('heading', { name: 'Tu perfil vocacional' })).toBeVisible()
  const caminos = page.getByRole('region', { name: 'Caminos que podrías explorar' })
  await expect(caminos.getByText('Estos son tus 3 intereses principales.', { exact: false })).toBeVisible()
  await expect(caminos.getByRole('heading', { level: 3 })).toHaveText(['Realista', 'Investigador', 'Social'])
  await expect(page.getByText(/Algunos intereses tienen el mismo puntaje/)).toHaveCount(0)
  await expect(page.getByText('Realista, Investigador, Social', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('img', { name: 'Hexágono de tus seis intereses' })).toBeVisible()
  await caminos.getByRole('button', { name: 'Reproducir video: Agroecología' }).click()
  const video = page.getByRole('dialog', { name: 'Video: Agroecología' })
  await expect(video.getByText('Estamos preparando el video de esta carrera.', { exact: false })).toBeVisible()
  await video.getByRole('button', { name: 'Ver Mecánica automotriz' }).click()
  const mecanica = page.getByRole('dialog', { name: 'Video: Mecánica automotriz' })
  const reproductor = mecanica.locator('video[controls][autoplay][playsinline]')
  await expect(reproductor).toBeVisible()
  await expect(reproductor).toHaveAttribute('poster', '/videos/mecanica-automotriz.jpg')
  await expect.poll(() => reproductor.evaluate((elemento: HTMLVideoElement) => elemento.videoWidth)).toBe(1280)
  await expect.poll(() => reproductor.evaluate((elemento: HTMLVideoElement) => elemento.currentTime)).toBeGreaterThan(0)
  await mecanica.getByRole('button', { name: 'Cerrar video' }).click()
  await expect(mecanica).toBeHidden()
  await caminos.getByRole('button', { name: 'Reproducir video: Mecánica automotriz' }).click()
  await expect(mecanica).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(mecanica).toBeHidden()
  await page.getByRole('button', { name: 'Mensaje de tu consejería' }).click()
  await expect(page.getByRole('heading', { name: 'Tu mensaje aún no está disponible' })).toBeVisible()
  await page.getByRole('button', { name: 'Mi perfil' }).click()

  // F5: el DECE ve el caso y, cuando n8n termina, el borrador de IA con evidencia.
  const dece = await browser.newPage()
  await entrarComo(dece, 'dece')
  await expect(dece.getByRole('heading', { name: /equipo DECE/ })).toBeVisible()
  await expect(dece.getByRole('link', { name: 'Revisar casos' })).toHaveCount(0)
  const realista = dece.getByRole('button', { name: 'Realista' })
  await realista.click()
  await expect(realista).toHaveAttribute('aria-pressed', 'true')
  await expect(dece.getByRole('list', { name: 'Distribución por curso' }).getByText(/de \d+ actividades \(\d+ %\)/).first()).toBeVisible()
  await realista.click()
  await expect(dece.getByRole('button', { name: 'Ver todas' })).toHaveAttribute('aria-pressed', 'true')
  await dece.getByRole('link', { name: 'Ver todos' }).click()
  await expect(dece.getByRole('heading', { name: 'Casos para acompañar' })).toBeVisible()
  await expect(dece.getByText(/La inteligencia artificial .* ya preparó la propuesta/)).toBeVisible()
  await expect(dece.getByText(/Conviene priorizar la sesión/)).toBeVisible()
  await dece.getByRole('link', { name: new RegExp(CODIGO) }).click()
  await expect(dece.getByText(/Propuesta generada con IA/)).toBeVisible({ timeout: 90_000 })
  await expect(dece.getByRole('button', { name: 'Descartar' })).toHaveCount(0)
  for (const [tarjeta, ruta, titulo, detalle] of [
    ['Asistencia', 'asistencia', 'Asistencia', 'Totales del mes'],
    ['Promedio general', 'notas', 'Notas por materia', 'Primer quimestre'],
    ['Intereses actuales', 'intereses', 'Intereses actuales', 'Trayectoria por año lectivo'],
    ['Observaciones docentes', 'observaciones', 'Observaciones docentes', 'Docente de'],
  ]) {
    await dece.getByRole('link', { name: new RegExp(`^${tarjeta}`) }).click()
    await expect(dece).toHaveURL(`/dece/${CODIGO}/${ruta}`)
    await expect(dece.getByRole('heading', { name: titulo, exact: true })).toBeVisible()
    if (ruta !== 'observaciones') await expect(dece.getByText(detalle, { exact: false }).first()).toBeVisible()
    if (ruta === 'asistencia') {
      const mes = dece.getByLabel('Mes de asistencia')
      await expect(mes).toHaveValue('2025-12')
      await mes.selectOption('2025-09')
      await expect(dece.getByRole('table', { name: /septiembre de 2025/ })).toBeVisible()
    }
    if (ruta === 'observaciones') {
      await dece.getByLabel('Año lectivo').selectOption('2025-2026')
      await expect(dece.getByRole('heading', { name: /Docente de/ }).first()).toBeVisible()
      await expect(dece.getByLabel('Docente').getByRole('option').first()).toHaveText('Todos los docentes')
    }
    await dece.getByRole('link', { name: 'Volver al perfil' }).click()
  }

  const resumen = 'El estudiante mostró interés en resolver problemas y trabajar en grupo.'
  await dece.getByRole('textbox', { name: 'Resumen', exact: true }).fill(resumen)
  await dece.getByRole('tab', { name: 'Fortalezas y áreas' }).click()
  await expect(dece.getByRole('heading', { name: 'Áreas para explorar' })).toBeVisible()
  await dece.getByText('En qué se basa', { exact: true }).first().click()
  await expect(dece.locator('details[open]').first()).toBeVisible()
  const totalEvidencias = await dece.getByText('En qué se basa', { exact: true }).count()
  await dece.getByRole('button', { name: 'Agregar fortaleza' }).click()
  await dece.getByRole('button', { name: 'Agregar área' }).click()
  await expect(dece.getByText('En qué se basa', { exact: true })).toHaveCount(totalEvidencias)
  await dece.getByRole('tab', { name: 'FODA' }).click()
  await expect(dece.getByRole('textbox', { name: 'Oportunidades' })).toBeVisible()
  await expect(dece.getByRole('tab', { name: 'Guía para la conversación' })).toHaveCount(0)
  await dece.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(dece.getByRole('status').filter({ hasText: 'Cambios guardados' })).toBeVisible()
  await dece.reload()
  await expect(dece.getByRole('textbox', { name: 'Resumen', exact: true })).toHaveValue(resumen)
  await expect(dece.getByText('Propuesta generada con IA', { exact: true })).toBeVisible()

  // F5: aprobar y que el estudiante lo vea.
  await dece.getByRole('button', { name: 'Aprobar informe' }).click()
  await expect(dece.getByText('Aprobado', { exact: true })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Mensaje de tu consejería (nuevo)' }).click()
  await expect(page.getByRole('heading', { name: 'Mensaje de tu consejería' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Resumen' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Áreas para explorar' })).toBeVisible()
  await expect(page.getByText('Tu consejera conversará contigo en una sesión individual.')).toBeVisible()
  await expect(page.getByRole('heading', { name: /Señales|FODA|Preguntas para pensar/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Mi perfil' }).click()
  await expect(page.getByRole('button', { name: 'Mensaje de tu consejería', exact: true })).toBeVisible()

  await dece.getByRole('button', { name: 'Pedir nueva propuesta a la IA' }).click()
  await expect(dece.getByText(/El estudiante dejará de ver el informe/)).toBeVisible()
  await dece.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await expect(dece.getByText('Aprobado', { exact: true })).toBeVisible()
  await dece.getByRole('button', { name: 'Pedir nueva propuesta a la IA' }).click()
  const indicacion = 'Aclara el resumen en lenguaje sencillo y conserva las referencias a la evidencia.'
  const campoIndicacion = dece.getByRole('textbox', { name: '¿Qué debe corregir o considerar la IA?' })
  const enviar = dece.getByRole('button', { name: 'Enviar a la IA' })
  await expect(campoIndicacion).toBeFocused()
  await expect(campoIndicacion).toHaveAttribute('maxlength', '800')
  await expect(enviar).toBeDisabled()
  await campoIndicacion.fill('   ')
  await expect(enviar).toBeDisabled()
  await campoIndicacion.fill(`  ${indicacion}  `)
  await enviar.click()
  await expect(dece.getByText('Aprobado', { exact: true })).toHaveCount(0)
  await expect(dece.getByText('Propuesta generada con IA', { exact: true })).toBeVisible({ timeout: 90_000 })
  await expect(dece.getByText(`Última indicación: ${indicacion}`, { exact: true })).toBeVisible()
  const guardado = await admin.from('informes').select('indicaciones').eq('estudiante_codigo', CODIGO).single()
  expect(guardado.error).toBeNull()
  expect(guardado.data?.indicaciones).toBe(indicacion)

  await page.getByRole('button', { name: 'Reiniciar actividad' }).click()
  await expect(confirmacion.getByText(/Se borrarán tus respuestas, resultados y el mensaje/)).toBeVisible()
  await confirmacion.getByRole('button', { name: 'Sí, reiniciar' }).click()
  await expect(page.getByRole('heading', { name: /Arreglar una bicicleta/ })).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  await page.reload()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  await page.getByRole('button', { name: 'Mensaje de tu consejería' }).click()
  await expect(page.getByRole('heading', { name: 'Tu mensaje aún no está disponible' })).toBeVisible()
})

test('F3: un código inexistente muestra un mensaje claro', async ({ page }) => {
  await entrarComo(page, 'dece')
  await expect(page.getByRole('heading', { name: /equipo DECE/ })).toBeVisible()
  await page.goto('/dece/EST-999')
  await expect(page.getByText('No existe un estudiante con el código EST-999.')).toBeVisible()
})

test('F6: el docente registra una observación que llega al perfil del DECE', async ({ page }) => {
  const texto = `Destacó en la resolución de problemas en grupo (${Date.now()})`
  await entrarComo(page, 'docente')
  await expect(page.getByRole('heading', { name: /Hola, Paula/ })).toBeVisible()
  await page.getByRole('link', { name: /^Registrar una observación/ }).click()
  await expect(page).toHaveURL('/docente/registrar')
  try {
    await page.getByLabel('Curso').selectOption('8vo EGB')
    await page.getByLabel('Paralelo').selectOption('A')
    await page.getByRole('searchbox', { name: 'Buscar estudiante' }).fill('EST-014')
    await page.getByRole('button', { name: /Luciana Vásconez Guerrero/ }).click()
    await page.getByPlaceholder('Describe una conducta concreta que viste en clase.').fill(texto)
    await page.getByRole('button', { name: 'Registrar observación' }).click()
    await expect(page.getByText(/Observación registrada/)).toBeVisible()
    const { data } = await admin.from('observaciones').select('id').eq('texto', texto).single()
    expect(data?.id).toBeTruthy()
  } finally {
    const { error } = await admin.from('observaciones').delete().eq('texto', texto)
    expect(error).toBeNull()
  }
})


test('F6: el docente revisa Excel e importa y exporta observaciones CSV', async ({ page }) => {
  const id = Date.now()
  const texto = `Observación desde CSV, prueba ${id}`
  const segundo = `Segunda observación CSV ${id}`
  const cabecera = 'codigo_estudiante,fecha,observacion\n'
  const cargar = (contenido: string) => page.getByLabel('Archivo de observaciones').setInputFiles({
    name: 'observaciones.csv', mimeType: 'text/csv', buffer: Buffer.from(contenido),
  })

  try {
    await entrarComo(page, 'docente')
    await expect(page.getByRole('heading', { name: /Hola, Paula/ })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Observaciones', exact: true })).toHaveCount(0)
    await page.getByRole('link', { name: /^Importar observaciones/ }).click()
    await expect(page).toHaveURL('/docente/importar')
    await page.getByRole('button', { name: 'Sincronizar con Google Drive' }).click()
    await expect(page.getByText('Disponible cuando tu institución conecte Google Workspace')).toBeVisible()

    const selector = page.getByLabel('Archivo de observaciones')
    const archivoExcel = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    const abrirArchivo = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Seleccionar archivo' }).click()
    await (await abrirArchivo).setFiles({
      name: 'observaciones.xlsx', mimeType: archivoExcel,
      buffer: await readFile(new URL('../../src/features/docente/__fixtures__/observaciones.xlsx', import.meta.url)),
    })
    await expect(selector).toHaveAttribute('accept', /\.xlsx/)
    await expect(page.getByText('2 observaciones válidas')).toBeVisible()
    await expect(page.getByRole('list', { name: 'Vista previa de observaciones' }).getByText('Explicó el ejercicio al grupo.')).toBeVisible()

    const plantilla = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Descargar plantilla CSV' }).click()
    expect(await readFile((await (await plantilla).path())!, 'utf8')).toBe(`\uFEFF${cabecera.replaceAll('\n', '\r\n')}`)

    await cargar(cabecera + 'EST-999,2099-01-01,no')
    await expect(page.getByRole('alert')).toContainText('Fila 2')
    await expect(page.getByRole('alert')).toContainText('El código de estudiante no existe')
    await expect(page.getByRole('button', { name: 'Guardar observaciones' })).toHaveCount(0)

    await cargar(cabecera + `EST-014,2025-10-01,"${texto}"\nEST-014,2025-10-02,${segundo}`)
    await expect(page.getByRole('list', { name: 'Vista previa de observaciones' }).getByText(texto)).toBeVisible()
    await page.getByRole('button', { name: 'Guardar observaciones' }).click()
    await expect(page.getByText('Se guardaron 2 observaciones.')).toBeVisible()

    await page.getByRole('link', { name: 'Volver', exact: true }).click()
    await page.getByRole('link', { name: /^Ver observaciones/ }).click()
    await expect(page).toHaveURL('/docente/ver')
    await page.getByLabel('Curso').selectOption('8vo EGB')
    await page.getByLabel('Paralelo').selectOption('A')
    await page.getByRole('combobox', { name: 'Estudiante', exact: true }).selectOption('EST-014')
    await page.getByLabel('Desde').fill('2025-10-02')
    await page.getByLabel('Hasta').fill('2025-10-02')
    await expect(page.getByRole('table').getByText(segundo)).toBeVisible()
    await expect(page.getByRole('table').getByText(texto)).toHaveCount(0)

    const exportacion = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Exportar (CSV)' }).click()
    const csv = await readFile((await (await exportacion).path())!, 'utf8')
    expect(csv).not.toContain(texto)
    expect(csv).toContain(`"EST-014","2025-10-02","${segundo}"`)

    const { data, error } = await admin.from('observaciones').select('docente_codigo').in('texto', [texto, segundo])
    expect(error).toBeNull()
    expect(data).toEqual([{ docente_codigo: 'DOC-02' }, { docente_codigo: 'DOC-02' }])
  } finally {
    const { error } = await admin.from('observaciones').delete().in('texto', [texto, segundo])
    expect(error).toBeNull()
  }
})
