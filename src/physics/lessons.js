// The topics Can explains before each physics experiment, for teach() in src/chem/lesson.js.
// Pictures are inline SVG, so they work offline; the classes (pulse, draw, fade, spin, rise) come from lesson.css.
const svg = body => `<svg viewBox="0 0 360 230" aria-hidden="true">${body}</svg>`
const tips = (...colors) => `<defs>${colors.map(color => `<marker id="ph-${color.slice(1)}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${color}"/></marker>`).join('')}</defs>`
const arrow = (x1, y1, x2, y2, color, extra = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="4" stroke-linecap="round" marker-end="url(#ph-${color.slice(1)})" ${extra}/>`
/** A simple loop: cell at the bottom, lamp at the top. */
const loop = (lit = true) => `<rect x="70" y="50" width="220" height="130" rx="6" fill="none" stroke="#7fc4ee" stroke-width="5"/>
  <rect x="160" y="172" width="40" height="16" fill="#1b2f5c"/><line x1="168" y1="162" x2="168" y2="198" stroke="#fff" stroke-width="5"/><line x1="190" y1="170" x2="190" y2="190" stroke="#fff" stroke-width="5"/>
  <circle cx="180" cy="50" r="16" fill="${lit ? '#ffd24d' : '#1b2f5c'}" stroke="#fff" stroke-width="3" ${lit ? 'class="pulse"' : ''}/>`
/** Charges running round the loop. */
const charges = `${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle r="5" fill="#7CFFB2"><animateMotion dur="4s" begin="-${i / 2}s" repeatCount="indefinite" path="M180 180H70V50H290V180Z"/></circle>`).join('')}`
/** Zigzag spring from (x, top) to (x, bottom). */
const spring = (x, top, bottom, turns = 9) => {
  const step = (bottom - top - 20) / turns
  return `<polyline fill="none" stroke="#cfe3f8" stroke-width="3" points="${x},${top} ${x},${top + 10} ${Array.from({ length: turns }, (_, i) => `${x + (i % 2 ? -12 : 12)},${top + 10 + step * (i + .5)}`).join(' ')} ${x},${bottom - 10} ${x},${bottom}"/>`
}
const bolt = (x, y, extra = '') => `<polyline points="${x},${y} ${x - 14},${y + 34} ${x + 6},${y + 40} ${x - 10},${y + 80}" fill="none" stroke="#d9ccff" stroke-width="5" stroke-linejoin="round" ${extra}/>`

export const CIRCUIT_LESSON = [
  {
    title: 'Kapalı devre',
    text: 'Pil, kablolar ve ampul kesintisiz bir halka kurarsa devre kapalıdır. Yol bir yerden koparsa devre açılır ve ampul söner.',
    art: svg(`${loop()}<text x="14" y="22">kesintisiz yol = kapalı devre</text><text x="200" y="215" class="small">pil</text><text x="210" y="45" class="small">ampul</text>`)
  },
  {
    title: 'Akım: yüklerin akışı',
    text: 'Pil yükleri iter, yükler halka boyunca döner. Ampermetre bir noktadan saniyede geçen yükü, yani akımı ölçer. Akım her yerde aynı yöne, aynı halkada dolaşır.',
    art: svg(`${loop()}${charges}<circle cx="290" cy="115" r="16" fill="#0b1e3a" stroke="#ffb347" stroke-width="3"/><text x="284" y="121" style="fill:#ffb347">A</text><text x="14" y="22">ampermetre akımı ölçer</text>`)
  },
  {
    title: 'Enerji dönüşür',
    text: 'Pil yüklere enerji verir. Ampul bu enerjiyi ışığa ve ısıya dönüştürür. Pil zamanla biter, çünkü enerjisi harcanır.',
    art: svg(`${tips('#ffd24d', '#ff6b6b')}${loop()}<g class="pulse">${arrow(180, 22, 180, 2, '#ffd24d')}${arrow(206, 40, 226, 22, '#ff6b6b')}</g><text x="236" y="22" class="small">ısı</text><text x="190" y="14" class="small">ışık</text><text x="20" y="215">pil: enerji → ampul: ışık + ısı</text>`)
  },
  {
    title: 'Ohm yasası ve sigorta',
    text: 'I = V / R. Gerilim artarsa akım artar, direnç artarsa akım azalır. Direnç çok küçülürse akım tehlikeli ölçüde büyür; sigorta devreyi keser.',
    art: svg(`<text x="110" y="95" style="font-size:42px">I = V / R</text><text x="40" y="150">gerilim ↑ → akım ↑</text><text x="40" y="180">direnç ↓↓ → akım çok büyük</text><rect x="250" y="150" width="70" height="26" rx="6" fill="none" stroke="#ffb347" stroke-width="3"/><line x1="258" y1="163" x2="312" y2="163" stroke="#fff" stroke-width="2" class="pulse"/><text x="252" y="200" class="small">sigorta</text>`)
  }
]

export const SPRING_LESSON = [
  {
    title: 'Yay kuvveti',
    text: 'Yay uzatıldıkça daha güçlü geri çeker: F = k·x. Kütle asınca ağırlığı yayı uzatır; uzama x = m·g / k olur. Bu yayın sertliği k = 20 N/m.',
    art: svg(`${tips('#ffd24d', '#7CFFB2')}<line x1="120" y1="20" x2="240" y2="20" stroke="#cfe3f8" stroke-width="5"/>${spring(180, 20, 140)}<rect x="160" y="140" width="40" height="40" rx="4" fill="#d6a64a"/><text x="172" y="166" style="fill:#0b1e3a">m</text>
      ${arrow(220, 160, 220, 210, '#ffd24d')}${arrow(140, 175, 140, 125, '#7CFFB2')}<text x="230" y="205" class="small">ağırlık m·g</text><text x="30" y="110" class="small">yay kuvveti k·x</text><text x="240" y="60">x = m·g / k</text>`)
  },
  {
    title: 'Salınım ve periyot',
    text: 'Kütleyi çekip bırakınca aşağı yukarı gidip gelir. Bir gidip gelme bir salınımdır, süresine periyot denir. Tek salınım çok kısa olduğu için 10 salınımın süresini ölçüp 10’a böleriz.',
    art: svg(`<line x1="50" y1="20" x2="170" y2="20" stroke="#cfe3f8" stroke-width="5"/><g><animateTransform attributeName="transform" type="translate" values="0 0;0 34;0 0" dur="1.6s" repeatCount="indefinite"/>${spring(110, 20, 120)}<rect x="90" y="120" width="40" height="36" rx="4" fill="#d6a64a"/></g>
      <text x="185" y="90">1 salınım = 1 periyot</text><text x="185" y="120" class="small">10 salınımı say,</text><text x="185" y="140" class="small">süreyi 10’a böl</text>`)
  },
  {
    title: 'Kütle ve eylemsizlik',
    text: 'Kütle, hareketin değişmesine direnir: F = m·a. Aynı kuvvet ağır kütleyi daha yavaş hızlandırır. Yayın periyodu T = 2π·√(m / k) ile bulunur.',
    art: svg(`${tips('#ffd24d')}<rect x="60" y="120" width="40" height="40" rx="4" fill="#d6a64a"/><rect x="220" y="100" width="70" height="60" rx="4" fill="#d6a64a"/>${arrow(20, 140, 55, 140, '#ffd24d')}${arrow(170, 130, 215, 130, '#ffd24d')}
      <text x="40" y="190" class="small">aynı kuvvet</text><text x="200" y="190" class="small">aynı kuvvet, ağır kütle</text><text x="80" y="60" style="font-size:26px">T = 2π·√(m / k)</text>`)
  },
  {
    title: 'Ağırlık ve kütle',
    text: 'Kütle her yerde aynıdır; ağırlık ise yerçekimine bağlıdır: m·g. Ay’da g = 1,62 m/s², Dünya’da 9,8 m/s². Ay’da aynı kütle yayı daha az uzatır.',
    art: svg(`<circle cx="95" cy="150" r="55" fill="#2f7fd8"/><circle cx="270" cy="160" r="38" fill="#b9bfc8"/><text x="62" y="70">Dünya</text><text x="250" y="100">Ay</text><text x="60" y="225" class="small">g = 9,8 m/s²</text><text x="235" y="225" class="small">g = 1,62 m/s²</text><text x="150" y="40">kütle aynı, ağırlık farklı</text>`)
  }
]

export const FARADAY_LESSON = [
  {
    title: 'Yıldırım',
    text: 'Fırtınada bulutta biriken yük ile yer arasında milyonlarca volt oluşur. Gerilim havayı delince yük bir anda yere akar: bu yıldırımdır.',
    art: svg(`<ellipse cx="180" cy="40" rx="120" ry="30" fill="#4a5a78"/><text x="140" y="46">− − − − −</text>${bolt(180, 70, 'class="pulse"')}<rect x="0" y="200" width="360" height="30" fill="#2b3f2b"/><text x="150" y="222">+ + + + +</text><text x="240" y="130">milyonlarca volt</text>`)
  },
  {
    title: 'İletken ve yalıtkan',
    text: 'Metal iletkendir: yük metalin içinde kolayca hareket eder. Plastik, cam ve lastik yalıtkandır: yükü taşıyamaz. Ama yeterince yüksek gerilim yalıtkanı da delip geçer.',
    art: svg(`<rect x="40" y="70" width="120" height="40" rx="6" fill="#b8c4d2"/><rect x="200" y="70" width="120" height="40" rx="6" fill="#e8f2ff55" stroke="#cfe3f8"/>
      ${[0, 1, 2, 3].map(i => `<circle r="5" fill="#7CFFB2"><animateMotion dur="2s" begin="-${i / 2}s" repeatCount="indefinite" path="M50 90H150"/></circle>`).join('')}
      <circle cx="260" cy="90" r="5" fill="#ff6b6b"/><text x="62" y="140">metal: iletken</text><text x="212" y="140">plastik: yalıtkan</text>`)
  },
  {
    title: 'Yük metalin dışında kalır',
    text: 'İletken bir kabuğa yük gelince yükler birbirini iter ve dış yüzeye dağılır. Kabuğun içinde elektrik alanı sıfır olur. Buna Faraday kafesi denir.',
    art: svg(`<rect x="110" y="50" width="140" height="140" fill="none" stroke="#b8c4d2" stroke-width="6"/>${[[110, 70], [110, 120], [110, 170], [250, 70], [250, 120], [250, 170], [150, 50], [210, 50], [150, 190], [210, 190]].map(([x, y]) => `<text x="${x - 8}" y="${y + 9}" style="fill:#ffd24d;font-size:30px" class="pulse">−</text>`).join('')}
      <circle cx="180" cy="120" r="12" fill="#7CFFB2"/><text x="150" y="155" class="small">içeride E = 0</text>`)
  },
  {
    title: 'Topraklama',
    text: 'Toprak çok büyük bir iletkendir; yükü kolayca alır. Metal bir yapı toprağa bağlıysa yıldırımın yükü metalin üstünden toprağa akar ve dağılır.',
    art: svg(`${tips('#7CFFB2')}<rect x="0" y="190" width="360" height="40" fill="#2b3f2b"/><rect x="140" y="60" width="80" height="130" fill="none" stroke="#b8c4d2" stroke-width="5"/>${bolt(180, -20)}
      <path d="M220 185 Q260 185 270 210" fill="none" stroke="#4aa04a" stroke-width="6"/><g class="pulse">${arrow(230, 120, 230, 175, '#7CFFB2')}</g><text x="250" y="150" class="small">yük toprağa</text><text x="275" y="222">toprak</text>`)
  }
]
