import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const directorio = dirname(fileURLToPath(import.meta.url))
const raiz = resolve(directorio, '../..')
const destino = join(raiz, 'public/videos')
const fps = 30
const viewport = { width: 1280, height: 720 }
const limiteBytes = 8_000_000
const tipografia = 'plus-jakarta-sans-latin-wght-normal.woff2'
const rutaFuente = '/node_modules/@fontsource-variable/plus-jakarta-sans/files/' + tipografia
const recursos = new Map([
  ['/', [join(directorio, 'index.html'), 'text/html; charset=utf-8']],
  ['/composicion.css', [join(directorio, 'composicion.css'), 'text/css; charset=utf-8']],
  ['/composicion.js', [join(directorio, 'composicion.js'), 'text/javascript; charset=utf-8']],
  [rutaFuente, [join(raiz, rutaFuente.slice(1)), 'font/woff2']],
])

async function ffmpeg(argumentos) {
  const proceso = Bun.spawn(['ffmpeg', '-v', 'error', '-y', ...argumentos], { stderr: 'inherit' })
  const codigo = await proceso.exited
  if (codigo !== 0) throw new Error(`FFmpeg terminó con el código ${codigo}`)
}

const temporal = await mkdtemp(join(tmpdir(), 'brujula-video-'))
const servidor = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  fetch(req) {
    const recurso = recursos.get(new URL(req.url).pathname)
    if (!recurso) return new Response('Recurso no encontrado', { status: 404 })
    const [archivo, tipo] = recurso
    return new Response(Bun.file(archivo), { headers: { 'Content-Type': tipo } })
  },
})
let navegador

try {
  navegador = await chromium.launch()
  const contexto = await navegador.newContext({ viewport, deviceScaleFactor: 1 })

  async function abrirLienzo() {
    const pagina = await contexto.newPage()
    await pagina.goto(servidor.url.href)
    await pagina.evaluate(async () => {
      const fuentes = await document.fonts.load('800 48px Jakarta')
      if (!fuentes.length || typeof window.dibujarTiempo !== 'function') {
        throw new Error('No se pudo cargar la composición completa')
      }
    })
    return pagina
  }

  async function capturar(pagina, tiempo, path) {
    await pagina.evaluate((segundos) => window.dibujarTiempo(segundos), tiempo)
    await pagina.screenshot({ path, type: 'jpeg', quality: 95 })
  }

  const primero = await abrirLienzo()
  if (process.argv[2] === '--muestra') {
    const muestras = resolve(process.argv[3] ?? 'muestras-video')
    await mkdir(muestras, { recursive: true })
    for (const tiempo of [2.8, 7.8, 13.9, 21.1, 27.2, 37.5, 43.4, 50.4]) {
      await capturar(primero, tiempo, join(muestras, `${tiempo}.jpg`))
    }
    console.log(`Muestras guardadas en ${muestras}`)
  } else {
    const duracion = await primero.evaluate(() => window.duracionVideo)
    const total = Math.round(duracion * fps)
    const poster = join(temporal, 'poster.jpg')
    const video = join(temporal, 'video.mp4')
    await capturar(primero, 2.8, poster)

    const paginas = [primero, ...await Promise.all([abrirLienzo(), abrirLienzo()])]
    console.log(`Render de ${total} fotogramas a ${fps} fps`)
    await Promise.all(paginas.map(async (pagina, resto) => {
      for (let cuadro = resto; cuadro < total; cuadro += paginas.length) {
        await capturar(pagina, cuadro / fps, join(temporal, `frame-${String(cuadro).padStart(4, '0')}.jpg`))
      }
    }))

    await ffmpeg([
      '-framerate', String(fps), '-i', join(temporal, 'frame-%04d.jpg'),
      '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20',
      '-vf', 'scale=out_color_matrix=bt709,format=yuv420p',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-movflags', '+faststart', video,
    ])
    const peso = Bun.file(video).size + Bun.file(poster).size
    if (peso > limiteBytes) throw new Error(`El video y el póster superan los 8 MB (${peso} bytes)`)
    await mkdir(destino, { recursive: true })
    await cp(video, join(destino, 'mecanica-automotriz.mp4'))
    await cp(poster, join(destino, 'mecanica-automotriz.jpg'))
    console.log(`Video y póster guardados en ${destino} (${peso} bytes)`)
  }
} finally {
  await navegador?.close()
  await servidor.stop(true)
  await rm(temporal, { recursive: true, force: true })
}
