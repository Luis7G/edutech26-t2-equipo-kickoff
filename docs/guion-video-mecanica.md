# Mecánica automotriz · Guion para Brújula

Duración de 53 segundos. Público de 12 a 17 años en Ecuador. Toda la información se lee en pantalla. El video es mudo.

| Tiempo | Texto en pantalla | Imagen y movimiento |
| --- | --- | --- |
| 00–05 s | ¿Se encendió una luz en el tablero? **Mecánica automotriz.** Descubre qué pasa debajo del capó. | Una luz aparece en el tablero. Un auto entra en cuadro. La vista sigue el cable de diagnóstico. |
| 05–11 s | **Busca la causa.** Conecta un escáner, lee las señales y haz pruebas para encontrar la falla. | El escáner enciende la pantalla. La señal viaja desde el auto y se convierte en un trazado. |
| 11–18 s | **Pon todo a punto.** Revisa el motor y los frenos para que el vehículo funcione con seguridad. | Los pistones suben y bajan. Un disco de freno gira y desacelera al entrar la pinza. |
| 18–24 s | **Sigue la energía.** Revisa la electrónica y los sensores. En híbridos y eléctricos también hay baterías de alto voltaje. | Una señal atraviesa un circuito y enciende las celdas de una batería. |
| 24–31 s | **Dos intereses se juntan.** Realista · Usas herramientas y trabajas con tus manos. Investigador · Haces pruebas para entender qué falló. | Una llave y una lupa se acercan hasta compartir el centro. Sus trayectorias forman tres ramales. |
| 31–41 s | **Tres caminos para estudiar en Ecuador.** Bachillerato Técnico en Electromecánica Automotriz · En el colegio. Tecnología Superior en Mecánica Automotriz · En institutos. Ingeniería Automotriz · En universidades. | Los ramales encienden tres rutas por turnos. Las tres opciones quedan visibles juntas. |
| 41–46 s | **¿Dónde podrías trabajar?** Talleres y concesionarios · Flotas de buses o camiones · Tu propio taller. | El auto cruza frente a un taller, un bus y un elevador de servicio. |
| 46–53 s | **Pruébalo y conversa con tu DECE.** Visita un taller con un adulto, pregunta cómo encuentran una falla y cuéntale qué te llamó la atención a tu equipo de consejería estudiantil (DECE). | La rueda se alinea con la aguja de Brújula. Queda en pantalla la invitación a probar y conversar. |

La referencia alterna texto de alto contraste, ilustraciones grandes y entradas breves. La versión de Brújula usa ilustraciones propias, márgenes para lectura en móvil y una línea que enlaza el cable, el circuito, las rutas y el cierre. Las rutas formativas se verificaron en fichas y documentos oficiales. [Currículo del Bachillerato Técnico](https://educacion.gob.ec/wp-content/uploads/downloads/2022/09/EGC_-ELECTROMECANICA-AUTOMOTRIZ.pdf) · [Ficha de Tecnología Superior](https://web.ist17dejulio.edu.ec/mecanica_automotriz.html) · [Ficha de Ingeniería Automotriz](https://automotriz.utn.edu.ec/?page_id=1053)

## Regenerar el video

Desde la raíz del proyecto, ejecuta `bun install` y `bun run scripts/video-carrera/render.mjs`. El generador usa Chromium de Playwright y FFmpeg con `libx264`. Si falta Chromium, se instala con `bunx playwright install chromium`. La composición, las ilustraciones y la tipografía se cargan desde archivos locales. El generador guarda el video y el póster en `public/videos/`.

Para revisar un instante durante la edición, abre `/scripts/video-carrera/index.html` en el servidor de Vite y llama a `dibujarTiempo(segundos)` desde la consola.
