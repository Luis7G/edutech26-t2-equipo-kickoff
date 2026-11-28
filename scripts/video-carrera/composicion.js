// Composición determinista. Todas las posiciones y transparencias dependen del fotograma pedido.
const W = 1280
const H = 720
const DURACION = 53
const tinta = '#0b2130'
const noche = '#0a2630'
const papel = '#f1f4ea'
const verde = '#007b69'
const lima = '#c8f16c'
const aqua = '#6ce0ce'
const blanco = '#f8faf0'
const oro = '#f8ba62'

const limitar = (x) => Math.max(0, Math.min(1, x))
const ease = (x) => 1 - (1 - limitar(x)) ** 3
const curva = (x) => limitar(x) ** 2 * (3 - 2 * limitar(x))
const entra = (t, inicio, duracion = 0.68) => ease((t - inicio) / duracion)
const pulso = (t, frecuencia = 1) => Math.sin(t * Math.PI * 2 * frecuencia)
const svgTexto = (texto) => texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const trazo = (d, color, ancho = 3, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`

function texto(x, y, lineas, clase, color, paso, extra = '') {
  return `<text x="${x}" y="${y}" class="${clase}" fill="${color}" ${extra}>${lineas.map((linea, i) =>
    `<tspan x="${x}" dy="${i ? paso : 0}">${svgTexto(linea)}</tspan>`).join('')}</text>`
}

function aparece(t, inicio, contenido, distancia = 24) {
  const p = entra(t, inicio)
  return `<g opacity="${p}" transform="translate(0 ${(1 - p) * distancia})">${contenido}</g>`
}

function rueda(x, y, escala, giro) {
  return `<g transform="translate(${x} ${y}) scale(${escala})">
    <circle r="59" fill="#07151f" stroke="#37545a" stroke-width="3"/>
    <circle r="48" fill="#243b41" stroke="#557177" stroke-width="2"/>
    <g transform="rotate(${giro})">
      ${Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45})" d="M-10 -11L-20 -39L-6 -44L8 -15Z" fill="#a6c2bb"/>`).join('')}
    </g>
    <circle r="20" fill="#18353b" stroke="#aecac2" stroke-width="3"/><circle r="6" fill="${aqua}"/>
  </g>`
}

function auto(x, y, escala, giro = 0, modo = 'normal') {
  const contorno = 'M26 226L34 201Q45 168 108 153L159 142L223 83Q248 61 308 62L402 65Q444 67 470 91L529 144L580 157Q608 165 624 199L638 220L633 245L591 257H79L31 244Z'
  return `<g transform="translate(${x} ${y}) scale(${escala})">
    <ellipse cx="334" cy="268" rx="317" ry="26" fill="#03131e" opacity=".23"/>
    ${rueda(150, 227, 1.02, giro)}${rueda(515, 227, 1.02, giro)}
    <path d="${contorno}" fill="url(#carroceria)" stroke="${tinta}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M175 141L240 89Q258 75 312 76L340 77L328 141ZM348 141L360 78L398 79Q430 80 454 100L499 143Z" fill="url(#vidrio)" stroke="#315f61" stroke-width="3"/>
    <path d="M71 170Q135 153 198 154L520 157L581 171M185 176L513 178M226 237H443M340 151L343 205M375 165h24" fill="none" stroke="#164b50" stroke-width="3" stroke-linecap="round" opacity=".63"/>
    <path d="M36 204L87 199L75 222L31 226M551 173Q608 175 619 198L560 193Z" fill="${modo === 'alerta' ? oro : '#efffe3'}" stroke="#21545a" stroke-width="3"/>
    <path d="M616 219H633M613 230h19M42 238h36" stroke="#b9ecce" stroke-width="4"/>
    <path d="M89 236a61 61 0 0 1 122 0M454 236a61 61 0 0 1 122 0" stroke="#142d36" stroke-width="8" fill="none"/>
    ${rueda(150, 233, 0.94, giro)}${rueda(515, 233, 0.94, giro)}
    <path d="M237 103l49 -15 27 -1M376 88l32 1 25 12M404 187h36" stroke="#e1fff5" stroke-opacity=".62" fill="none" stroke-width="3"/>
  </g>`
}

function engranaje(x, y, radio, dientes, giro, color) {
  const puntos = Array.from({ length: dientes * 4 }, (_, i) => {
    const a = i * Math.PI * 2 / (dientes * 4)
    const r = [radio * 0.78, radio, radio, radio * 0.78][i % 4]
    return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`
  }).join(' ')
  return `<g transform="translate(${x} ${y}) rotate(${giro})">
    <path d="M${puntos.replaceAll(' ', 'L')}Z M${radio * 0.35} 0a${radio * 0.35} ${radio * 0.35} 0 1 0 -${radio * 0.7} 0a${radio * 0.35} ${radio * 0.35} 0 1 0 ${radio * 0.7} 0" fill="${color}" fill-rule="evenodd"/>
    <circle r="${radio * 0.59}" fill="none" stroke="${tinta}" stroke-opacity=".26" stroke-width="2"/>
  </g>`
}

function encabezado(t, datos) {
  const fuerte = datos.claro ? tinta : blanco
  const acento = datos.claro ? verde : lima
  return `${aparece(t, 0.12, texto(80, 139, [datos.ceja], 'serie', acento, 24), 12)}
    ${datos.titulo.map((linea, i) => aparece(t, 0.26 + i * 0.18, texto(76, 225 + i * 72, [linea], 'titulo', i === 1 && datos.resaltar ? acento : fuerte, 70))).join('')}
    ${aparece(t, 0.91, texto(80, datos.titulo.length > 1 ? 359 : 300, datos.cuerpo, 'cuerpo', datos.claro ? '#314d4c' : '#d2e5dd', 43))}`
}

function ficha(x, y, ancho, rotulo, tono = lima) {
  return `<g transform="translate(${x} ${y})"><rect width="${ancho}" height="39" rx="7" fill="${tono}"/>
    ${texto(13, 26, [rotulo], 'tecnica', tinta, 18)}</g>`
}

function fondo(t, claro) {
  return `<rect width="${W}" height="${H}" fill="${claro ? papel : noche}"/>
    <rect width="${W}" height="${H}" fill="url(#puntos)" opacity="${claro ? .26 : .17}"/>
    <path d="M${880 + pulso(t, .16) * 14} -100L1400 602M1238 22L806 610" stroke="${claro ? '#b8cabc' : '#2c5758'}" stroke-width="1" opacity=".67"/>
    <path d="M0 621H1280" stroke="${claro ? '#b7c8bd' : '#365b5d'}" stroke-width="1"/>`
}

function cable(t, camino, longitud, color = aqua) {
  return `${trazo(camino, color, 3, 'opacity=".24"')}
    ${trazo(camino, color, 4, `pathLength="${longitud}" stroke-dasharray="38 ${longitud - 38}" stroke-dashoffset="${(-t * 115) % longitud}"`)}`
}

function apertura(t) {
  const p = entra(t, .18, 1.8)
  const brillo = .55 + .35 * pulso(t, 1.2)
  return `${fondo(t, true)}
    <circle cx="934" cy="355" r="252" fill="#deede0"/>
    <circle cx="934" cy="355" r="225" fill="none" stroke="#aacabc" stroke-width="1" stroke-dasharray="4 9"/>
    ${cable(t, 'M1280 555H1080Q1035 555 1035 510V442H805Q772 442 772 395V352', 820, verde)}
    ${encabezado(t, { claro: true, ceja: '¿SE ENCENDIÓ UNA LUZ EN EL TABLERO?', titulo: ['Mecánica', 'automotriz'], cuerpo: ['Descubre qué pasa', 'debajo del capó.'], resaltar: true })}
    <g opacity="${p}">
      ${auto(610 + (1 - p) * 410, 185 + 3 * pulso(t, .25), .99, t * 70, 'alerta')}
      <circle cx="1070" cy="235" r="${45 + 4 * pulso(t, 1)}" fill="${oro}" opacity="${brillo}"/>
      ${trazo('M1044 236h9l7-11h22l7 8h12v21h-52v-9h-5zM1070 225v-8h18', tinta, 3)}
      ${ficha(789, 498, 254, 'UNA PISTA, NO LA CAUSA')}
    </g>`
}

function diagnostico(t) {
  const s = entra(t, .1, 1.2)
  const x = 853 + (1 - s) * 230
  const señal = Array.from({ length: 35 }, (_, i) => {
    const y = 362 + Math.sin(i * 1.3 + t * 6) * (8 + 18 * Math.sin(i / 34 * Math.PI) ** 4)
    return `${i * 5.5 + 23},${y.toFixed(1)}`
  }).join(' ')
  return `${fondo(t, false)}
    ${encabezado(t, { ceja: 'DIAGNÓSTICO', titulo: ['Busca', 'la causa.'], cuerpo: ['Conecta un escáner, lee las señales', 'y haz pruebas para encontrar la falla.'], resaltar: true })}
    ${auto(650 - s * 154, 389, .68, -t * 21)}
    ${cable(t, `M800 506Q823 542 893 530L${x + 128} 530Q${x + 165} 521 ${x + 165} 487V440`, 700)}
    <g transform="translate(${x} 0)" opacity="${s}">
      <rect x="0" y="180" width="258" height="298" rx="30" fill="#153b41" stroke="#6ebdaf" stroke-width="3"/>
      <rect x="16" y="199" width="226" height="212" rx="17" fill="#092831" stroke="#36676b" stroke-width="2"/>
      <path d="M29 246H229M29 287H229M29 328H229M29 369H229M48 248V390M90 248V390M132 248V390M174 248V390M216 248V390" stroke="#1a4c55" stroke-width="1"/>
      ${texto(31, 239, ['LECTURA DE SENSORES'], 'tecnica', aqua, 21)}
      <polyline points="${señal}" fill="none" stroke="${lima}" stroke-width="3" stroke-linejoin="round"/>
      <rect x="99" y="431" width="61" height="20" rx="10" fill="${aqua}" opacity=".7"/>
      <circle cx="181" cy="441" r="8" fill="${lima}" opacity="${.6 + pulso(t, 1.5) * .32}"/>
    </g>`
}

function motor(t) {
  const pistones = [0, 1, 2].map((n) => {
    const altura = Math.sin(t * 5 + n * Math.PI * .67) * 22
    const x = 712 + n * 107
    return `<g transform="translate(${x} 283)">
      <rect x="-40" y="-42" width="83" height="155" rx="12" fill="#d7e8db" stroke="#709a91" stroke-width="2"/>
      <g transform="translate(0 ${altura})">
        <path d="M-25 -9H25V22H-25z" fill="#a8d3bd" stroke="${tinta}" stroke-width="2"/>
        <path d="M-24 0H24M-24 9H24" stroke="#3d776f" stroke-width="2"/>
        <path d="M0 20L${altura * 0.32} ${73 - altura * .45}" stroke="${verde}" stroke-width="14" stroke-linecap="round"/>
        <circle cx="${altura * .32}" cy="${73 - altura * .45}" r="12" fill="${papel}" stroke="${verde}" stroke-width="4"/>
      </g>
    </g>`
  }).join('')
  const disco = 544 * (1 - Math.exp(-t * .43))
  const a = entra(t, .21, .95)
  const b = entra(t, .65, 1.05)
  return `${fondo(t, true)}
    ${encabezado(t, { claro: true, ceja: 'MANTENIMIENTO Y REPARACIÓN', titulo: ['Pon todo', 'a punto.'], cuerpo: ['Revisa el motor y los frenos', 'para que el vehículo funcione', 'con seguridad.'] })}
    <g opacity="${a}" transform="translate(${(1 - a) * 185} 0)">
      <path d="M644 227H988L1053 287V412H984L945 453H674L636 420V266Z" fill="#89b9aa" stroke="${tinta}" stroke-width="4"/>
      <path d="M674 214H977L1006 238H649Z" fill="#426f70" stroke="${tinta}" stroke-width="4"/>
      <path d="M674 420H966L945 445H687Z" fill="#e7f2df"/>
      ${pistones}
      ${engranaje(687, 470, 53, 11, t * 88, '#467e79')}${engranaje(766, 500, 42, 9, -t * 106, '#9cc2b2')}
      ${ficha(655, 164, 164, 'MOTOR', aqua)}
    </g>
    <g opacity="${b}" transform="translate(${(1 - b) * 170} 0)">
      <circle cx="1046" cy="427" r="109" fill="#c9dbd1" stroke="${tinta}" stroke-width="4"/>
      <g transform="translate(1046 427) rotate(${disco})">
        <circle r="85" fill="none" stroke="#9eb8ad" stroke-width="5"/>
        ${Array.from({ length: 12 }, (_, i) => `<circle transform="rotate(${i * 30})" cy="-70" r="5" fill="#547370"/>`).join('')}
        <circle r="41" fill="#667f82" stroke="#edf7eb" stroke-width="4"/><circle r="9" fill="${tinta}"/>
      </g>
      <path d="M1106 359h39q24 69 0 135h-38l-13-23 17-27v-38l-17-24Z" fill="${oro}" stroke="${tinta}" stroke-width="4" transform="translate(${14 * (1 - entra(t, 2.2))} 0)"/>
      ${ficha(975, 555, 155, 'FRENOS')}
    </g>`
}

function energia(t) {
  const linea = 'M620 569H780L831 512V438H982L1030 390V318H1188V168H1280'
  return `${fondo(t, false)}
    ${encabezado(t, { ceja: 'ELECTRÓNICA Y SENSORES', titulo: ['Sigue', 'la energía.'], cuerpo: ['En híbridos y eléctricos también', 'hay baterías de alto voltaje.'], resaltar: true })}
    ${cable(t, linea, 1070)}
    ${aparece(t, .15, `<path d="M661 225H1117L1170 174H1269M660 547h120l42-43h373" stroke="#397674" stroke-width="2" fill="none"/>
      <path d="M710 263L1111 257L1190 414L786 431Z" fill="#18504f" stroke="${aqua}" stroke-width="4"/>
      <path d="M786 431L1190 414V446L786 469L710 300V263Z" fill="#0d3b3c" stroke="#4caf98" stroke-width="3"/>
      <path d="M747 285L1093 278L1153 398L803 410Z" fill="#0b2d37" stroke="#367977" stroke-width="3"/>
      ${Array.from({ length: 9 }, (_, i) => {
        const x = 770 + i * 36
        const carga = entra(t, .5 + i * .2)
        const latido = .78 + pulso(t - i * .1, .55) * .2
        return `<path d="M${x} 295l27-.7 43 99-28 1.2Z" fill="${lima}" opacity="${.14 + carga * latido * .76}"/>`
      }).join('')}
      ${trazo('M830 450h-40l-42 43h-52M942 440v72l41 36h111M1124 359h62l39-43', aqua, 3)}
      <circle cx="696" cy="493" r="8" fill="${lima}"/><circle cx="1094" cy="548" r="8" fill="${lima}"/>
      ${ficha(792, 193, 259, 'BATERÍA DE ALTO VOLTAJE')}
      ${ficha(984, 494, 238, 'HÍBRIDO / ELÉCTRICO', aqua)}`, 38)}`
}

function intereses(t) {
  const izquierda = entra(t, .17, 1.05)
  const derecha = entra(t, .39, 1.05)
  const giro = pulso(t, .34) * 7
  return `${fondo(t, true)}
    ${aparece(t, .12, texto(80, 139, ['TUS INTERESES'], 'serie', verde, 24))}
    ${aparece(t, .29, texto(76, 222, ['Dos intereses se juntan.'], 'titulo', tinta, 72))}
    <path d="M85 359H444Q539 359 640 380Q735 400 831 359H1191" stroke="#90baab" stroke-width="3" fill="none" stroke-dasharray="5 8"/>
    <g transform="translate(${329 - 135 * (1 - izquierda)} 367) rotate(${-34 + giro})" opacity="${izquierda}">
      <circle r="112" fill="#d3eadb"/><circle r="96" fill="none" stroke="#9bc2ac" stroke-dasharray="5 12"/>
      <path d="M-22 -101a49 49 0 0 0-30 63q6 17 29 27v103a20 20 0 0 0 40 0V-11q20-10 28-27a48 48 0 0 0-24-62v40h-43z" fill="#087969" stroke="${tinta}" stroke-width="4"/>
      <circle cy="90" r="7" fill="${papel}"/>
    </g>
    <g transform="translate(${943 + 135 * (1 - derecha)} 366) rotate(${32 - giro})" opacity="${derecha}">
      <circle r="112" fill="#f0e6d0"/><circle r="96" fill="none" stroke="#d8b880" stroke-dasharray="5 12"/>
      <circle cy="-32" r="53" fill="#ddf2db" fill-opacity=".75" stroke="${tinta}" stroke-width="17"/>
      <path d="M-25-51Q-18-69 9-69" stroke="white" stroke-width="6" fill="none" stroke-linecap="round"/>
      <rect x="-13" y="19" width="26" height="96" rx="12" fill="#b85d32" stroke="${tinta}" stroke-width="4"/>
    </g>
    ${aparece(t, .72, texto(640, 405, ['+'], 'titulo', verde, 72, 'text-anchor="middle"'))}
    ${aparece(t, 1.0, `${texto(329, 523, ['Realista'], 'cuerpo', tinta, 45, 'text-anchor="middle" style="font-weight:800"')}
      ${texto(329, 561, ['Usas herramientas y trabajas con tus manos.'], 'etiqueta', '#31564d', 24, 'text-anchor="middle"')}`)}
    ${aparece(t, 1.27, `${texto(943, 523, ['Investigador'], 'cuerpo', tinta, 45, 'text-anchor="middle" style="font-weight:800"')}
      ${texto(943, 561, ['Haces pruebas para entender qué falló.'], 'etiqueta', '#31564d', 24, 'text-anchor="middle"')}`)}`
}

function estudio(t) {
  const rutas = [
    { x: 82, color: lima, nivel: 'EN EL COLEGIO', nombre: ['Bachillerato Técnico'], detalle: ['Electromecánica', 'Automotriz'] },
    { x: 475, color: aqua, nivel: 'EN INSTITUTOS', nombre: ['Tecnología Superior'], detalle: ['Mecánica Automotriz'] },
    { x: 863, color: oro, nivel: 'EN UNIVERSIDADES', nombre: ['Ingeniería', 'Automotriz'], detalle: [] },
  ]
  return `${fondo(t, false)}
    ${aparece(t, .08, texto(80, 136, ['FORMACIÓN · ECUADOR'], 'serie', lima, 24))}
    ${aparece(t, .25, texto(76, 220, ['Tres caminos para estudiar'], 'titulo', blanco, 72))}
    ${trazo('M0 343H1210', '#547977', 3)}
    ${trazo('M0 343H1210', aqua, 4, `pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - curva((t - .4) / 3.2))}"`)}
    ${rutas.map(({ x, color, nivel, nombre, detalle }, i) => aparece(t, .7 + i * 1.24, `
      <g transform="translate(${x} 0)">
        <path d="M0 343h34l38 69h253" stroke="${color}" stroke-width="2" fill="none"/>
        <circle r="15" cy="343" fill="${noche}" stroke="${color}" stroke-width="4"/>
        <circle r="5" cy="343" fill="${color}"/>
        ${texto(0, 307, [nivel], 'tecnica', color, 22)}
        ${texto(4, 453, nombre, 'cuerpo', blanco, 39, 'style="font-weight:800"')}
        ${texto(4, nombre.length > 1 ? 536 : 506, detalle, 'etiqueta', '#d4e6dc', 29)}
      </g>`)).join('')}`
}

function trabajo(t) {
  const p = curva(t / 4.8)
  const hitos = [
    { x: 93, nombre: 'Talleres y concesionarios', d: 'M0 91V11L113-36 229 11V91ZM35 91V23H185V91M35 44h150M35 65h150' },
    { x: 493, nombre: 'Flotas de buses o camiones', d: 'M3 77V13Q3-3 25-3H174Q203-3 218 20L234 65V80H204M3 77H44M80 77H168M18 16H211M20 43H222M138 15V42M61 15V43M45 77a18 18 0 1 0 36 0a18 18 0 1 0-36 0M168 77a18 18 0 1 0 36 0a18 18 0 1 0-36 0' },
    { x: 912, nombre: 'Tu propio taller', d: 'M0 93H240M12 93V-16H228V93M32-16v109M208-16v109M51 64H190M70 64v-34h99v34M95 30l19-29h34l21 29' },
  ]
  return `${fondo(t, true)}
    ${aparece(t, .12, texto(80, 138, ['TRABAJO'], 'serie', verde, 24))}
    ${aparece(t, .2, texto(76, 221, ['¿Dónde podrías trabajar?'], 'titulo', tinta, 72))}
    ${trazo('M0 477H1280', '#9eaea5', 3)}
    ${hitos.map(({ x, nombre, d }, i) => aparece(t, .35 + .22 * i, `
      <g transform="translate(${x} 377)">
        <path d="${d}" fill="#dbeade" stroke="#187c6b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="9" cy="154" r="5" fill="${verde}"/>
        ${texto(25, 160, [nombre], 'etiqueta', tinta, 24)}
      </g>`)).join('')}
    ${auto(-250 + p * 1530, 388, .43, t * 270)}`
}

function cierre(t) {
  const p = entra(t, .16, 1.9)
  return `${fondo(t, false)}
    ${encabezado(t, { ceja: 'TU SIGUIENTE PASO', titulo: ['Pruébalo y conversa', 'con tu DECE.'], cuerpo: ['Visita un taller con un adulto y pregunta', 'cómo encuentran una falla. Cuéntale qué te', 'llamó la atención a tu equipo de consejería', 'estudiantil (DECE).'], resaltar: true })}
    <g transform="translate(${986 + (1 - p) * 236} 359)" opacity="${p}">
      <circle r="204" fill="#133b42" stroke="#5bb79f" stroke-width="2"/>
      <circle r="190" fill="none" stroke="#79cfb8" stroke-width="3" stroke-dasharray="2 12"/>
      ${rueda(0, 0, 2.42, t * 26)}
      <g transform="rotate(${-36 + p * 18 + pulso(t, .2) * 2})">
        <path d="M0-146L41 17L0 0L-41-17Z" fill="${lima}" stroke="${tinta}" stroke-width="4"/>
        <path d="M0 146L-41-17L0 0L41 17Z" fill="${aqua}" stroke="${tinta}" stroke-width="4"/>
        <circle r="11" fill="${blanco}" stroke="${tinta}" stroke-width="4"/>
      </g>
    </g>`
}

const capitulos = [
  { inicio: 0, claro: true, dibujar: apertura },
  { inicio: 5, claro: false, dibujar: diagnostico },
  { inicio: 11, claro: true, desdeIzquierda: true, dibujar: motor },
  { inicio: 18, claro: false, dibujar: energia },
  { inicio: 24, claro: true, dibujar: intereses },
  { inicio: 31, claro: false, desdeIzquierda: true, dibujar: estudio },
  { inicio: 41, claro: true, dibujar: trabajo },
  { inicio: 46, claro: false, dibujar: cierre },
]

const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
svg.innerHTML = `<defs>
  <pattern id="puntos" width="25" height="25" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#73a695"/></pattern>
  <linearGradient id="carroceria" x2=".25" y2="1">
    <stop offset="0" stop-color="#e0f8d9"/><stop offset=".44" stop-color="#77d5be"/><stop offset="1" stop-color="#208b86"/>
  </linearGradient>
  <linearGradient id="vidrio" x2="1" y2="1"><stop stop-color="#0c303e"/><stop offset="1" stop-color="#426c68"/></linearGradient>
  <clipPath id="cortina"><path id="borde"/></clipPath>
</defs><g id="anterior"></g><g id="actual"></g><g id="hilo"></g>`
document.querySelector('#lienzo').append(svg)
const actual = svg.querySelector('#actual')
const anterior = svg.querySelector('#anterior')
const borde = svg.querySelector('#borde')
const hilo = svg.querySelector('#hilo')

// El borde del empalme cruza ambas composiciones; el hilo y el contador continúan sobre él.
window.dibujarTiempo = (segundos) => {
  const t = Math.max(0, Math.min(DURACION, segundos))
  const n = capitulos.findLastIndex((capitulo) => t >= capitulo.inicio)
  const capitulo = capitulos[n]
  const local = t - capitulo.inicio
  const empalme = n > 0 && local < .79
  const p = curva(local / .79)
  const direccion = capitulo.desdeIzquierda ? 1 : -1
  const x = direccion === 1 ? -310 + p * (W + 640) : W + 310 - p * (W + 640)
  const xInferior = x + direccion * 285

  actual.innerHTML = capitulo.dibujar(local)
  if (empalme) {
    const previo = capitulos[n - 1]
    anterior.innerHTML = previo.dibujar(t - previo.inicio)
    actual.setAttribute('clip-path', 'url(#cortina)')
    const lado = direccion === 1 ? 0 : W
    borde.setAttribute('d', `M${x} 0H${lado}V720H${xInferior}Z`)
  } else {
    anterior.replaceChildren()
    actual.removeAttribute('clip-path')
  }

  const claro = empalme && p < .5 ? capitulos[n - 1].claro : capitulo.claro
  const acento = claro ? verde : lima
  const avance = 1120 * t / DURACION
  hilo.innerHTML = `${empalme ? trazo(`M${x} 0L${xInferior} 720`, p < .58 ? aqua : lima, 5, 'opacity=".88"') : ''}
    <path d="M80 651H1200" stroke="${claro ? '#bdccc1' : '#466360'}" stroke-width="2"/>
    <path d="M80 651h${avance}" stroke="${acento}" stroke-width="3"/>
    <circle cx="${80 + avance}" cy="651" r="5" fill="${acento}"/>
    ${texto(80, 682, ['BRÚJULA · EXPLORA CARRERAS'], 'tecnica', claro ? tinta : blanco, 20)}
    ${texto(1200, 682, [String(n + 1).padStart(2, '0') + ' / 08'], 'tecnica', claro ? tinta : blanco, 20, 'text-anchor="end"')}`
}

window.duracionVideo = DURACION
window.dibujarTiempo(2.8)
