// The topics Can explains before the biology experiments. Drawn here, so they work offline.
import { HOURS, ORDER, PHASES } from './cells.js'
import { REGIONS, SPECIES } from './survey.js'

const svg = body => `<svg viewBox="0 0 360 230" aria-hidden="true">${body}</svg>`
/** Two sister chromatids side by side. */
const pair = (x, y, color = '#c084fc') => `<path d="M${x - 8} ${y - 11}L${x - 2} ${y}L${x - 8} ${y + 11}M${x + 8} ${y - 11}L${x + 2} ${y}L${x + 8} ${y + 11}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
const half = (x, y, side) => `<path d="M${x - side * 9} ${y - 8}L${x} ${y}L${x - side * 9} ${y + 8}" fill="none" stroke="#c084fc" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
const cell = (x, y, w, body, name, late = '') => `<g class="${late && 'fade late'}"><rect x="${x}" y="${y}" width="${w}" height="80" rx="10" fill="#ffffff12" stroke="#cfe3f8" stroke-width="2.5"/>${body}<text x="${x + w / 2}" y="${y + 100}" text-anchor="middle" class="small">${name}</text></g>`
const ring = ORDER.map(id => {
  const length = 2 * Math.PI * 70, { from, to, color } = PHASES[id]
  return `<circle cx="180" cy="112" r="70" fill="none" stroke="${color}" stroke-width="22" stroke-dasharray="${(to - from) / HOURS * length} ${length}" transform="rotate(${from / HOURS * 360 - 90} 180 112)"/>`
}).join('')

export const DIVISION_LESSON = [
  {
    title: 'Kök neden uzar?',
    text: 'Kök ucundaki hücreler durmadan bölünür. Bölünmeden önce her kromozom kopyalanır ve iki kopya yan yana durur. Bu kopyalara kardeş kromatit denir.',
    art: svg(`${cell(40, 60, 110, `<path d="M70 84q12 14 0 28M105 84q-12 14 0 28" fill="none" stroke="#c084fc" stroke-width="4" stroke-linecap="round"/>`, 'önce')}
      <path d="M165 100h24m-8 -8l8 8l-8 8" fill="none" stroke="#ffd24d" stroke-width="4" stroke-linecap="round" class="pulse"/>
      ${cell(205, 60, 110, pair(240, 100) + pair(282, 100), 'kopyalanınca', 'late')}`)
  },
  {
    title: 'Dört evre',
    text: 'Profazda kromozomlar kalınlaşır. Metafazda ortada dizilirler. Anafazda iplikler kardeş kromatitleri iki yana çeker. Telofazda iki yeni çekirdek oluşur. Evreyi kromozomların yeri söyler.',
    art: svg(`${cell(8, 62, 80, pair(34, 88) + pair(60, 112) + pair(62, 84), 'profaz')}
      ${cell(96, 62, 80, pair(136, 80) + pair(136, 102) + pair(136, 124), 'metafaz')}
      ${cell(184, 62, 80, [82, 102, 122].map(y => half(204, y, -1) + half(244, y, 1)).join(''), 'anafaz', 'late')}
      ${cell(272, 62, 80, '<circle cx="292" cy="102" r="13" fill="#c084fc"/><circle cx="332" cy="102" r="13" fill="#c084fc"/><path d="M312 64v76" stroke="#cfe3f8" stroke-width="3"/>', 'telofaz', 'late')}`)
  },
  {
    title: 'Fotoğraf tek bir andır',
    text: 'Hücre bir turunu saatlerce sürdürür, ama mikroskoptaki görüntü tek bir anı gösterir. Bu yüzden ne gördüğünle birlikte ne kadar sürdüğünü de sor.',
    art: svg(`${ring}<g class="spin" style="transform-origin:180px 112px"><circle cx="180" cy="42" r="9" fill="#fff"/></g><text x="180" y="108" text-anchor="middle">24 saat</text><text x="180" y="128" text-anchor="middle" class="small">bir hücrenin turu</text>`)
  },
  {
    title: 'Mitoz ve mayoz',
    text: 'Mitoz, büyümek ve onarmak için birbirinin aynısı iki hücre yapar. Mayoz ise üreme hücreleri için iki kez bölünür ve dört farklı hücre verir. Yumurta ile sperm birleşince takım tamamlanır.',
    art: svg(`<text x="90" y="28" text-anchor="middle">mitoz</text><text x="270" y="28" text-anchor="middle">mayoz</text>
      <path d="M90 70L55 140M90 70L125 140M270 70L235 115M270 70L305 115M235 120L215 170M235 120L255 170M305 120L285 170M305 120L325 170" stroke="#cfe3f8" stroke-width="2.5" class="draw"/>
      <circle cx="90" cy="64" r="22" fill="#c084fc"/><circle cx="270" cy="64" r="22" fill="#c084fc"/>
      <g class="fade late"><circle cx="55" cy="150" r="20" fill="#c084fc"/><circle cx="125" cy="150" r="20" fill="#c084fc"/>
      ${[[215, '#ff9fc0'], [255, '#9ad7ff'], [285, '#ffd24d'], [325, '#7cffb2']].map(([x, color]) => `<circle cx="${x}" cy="178" r="13" fill="${color}"/>`).join('')}</g>`)
  }
]

const dots = (counts, x0, y0) => Object.entries(counts).flatMap(([id, count]) => Array(count).fill(SPECIES[id].color)).map((color, i) => `<circle cx="${x0 + i % 5 * 22}" cy="${y0 + Math.floor(i / 5) * 22}" r="8" fill="${color}"/>`).join('')
export const SURVEY_LESSON = [
  {
    title: 'Kaç farklı tür?',
    text: 'Bir yerde kaç farklı tür yaşadığına tür zenginliği denir. Canlıların toplamı ayrı bir sayıdır: yüz karınca, yine tek türdür.',
    art: svg(`<g>${dots({ tombik: 15 }, 40, 70)}<text x="84" y="170" text-anchor="middle" class="small">15 canlı, 1 tür</text></g>
      <g class="fade late">${dots({ tombik: 1, pulkanat: 1, uzunbacak: 1 }, 248, 92)}<text x="270" y="170" text-anchor="middle" class="small">3 canlı, 3 tür</text></g>`)
  },
  {
    title: 'Denge de önemli',
    text: 'Çeşitliliğin ikinci parçası dengedir: canlılar türlere nasıl dağılmış? Bunu ölçmek için gözümüzü kapatıp iki canlı seçeriz ve farklı türden çıkma olasılığına bakarız.',
    art: svg(`${dots(REGIONS.orman.counts, 136, 34)}<g class="pulse"><circle cx="150" cy="165" r="20" fill="${SPECIES.tombik.color}"/><circle cx="210" cy="165" r="20" fill="${SPECIES.pulkanat.color}"/></g><text x="180" y="212" text-anchor="middle" class="small">iki canlı seç: aynı mı, farklı mı?</text>`)
  },
  {
    title: 'Fotokapan her şeyi görmez',
    text: 'Gece çıkan canlıları fotokapan sayar. Kapan yalnız önünden geçeni görür, o da çalıştığı sürece. Karşılaştırma adil olsun diye her yere aynı kapandan aynı sayıda koyarız.',
    art: svg(`<path d="M70 115L300 45V185z" fill="#ffd24d22" class="pulse"/><rect x="38" y="95" width="36" height="40" rx="6" fill="#4a5563"/><circle cx="66" cy="115" r="8" fill="#ff6b6b"/><path d="M56 135v60" stroke="#4a5563" stroke-width="6"/>
      <circle cx="215" cy="115" r="14" fill="${SPECIES.tombik.color}"/><g class="fade late"><circle cx="215" cy="22" r="14" fill="${SPECIES.uzunbacak.color}"/><text x="238" y="27" class="small">kapan bunu görmez</text></g>`)
  }
]

const leaf = (x, y) => `<path d="M${x} ${y}q34 -46 88 -30q-8 52 -88 30z" fill="#3fa648"/><path d="M${x} ${y}q40 -14 78 -26" stroke="#bfe8b4" stroke-width="2.5" fill="none"/>`
const pile = (x, height, color, name, late = '') => `<g class="${late && 'fade late'}"><rect x="${x}" y="${170 - height}" width="46" height="${height}" rx="6" fill="${color}"/><text x="${x + 23}" y="192" text-anchor="middle" class="small">${name}</text></g>`
export const LEAF_LESSON = [
  {
    title: 'Yaprak bir mutfaktır',
    text: 'Yeşil bitki karbondioksit ile suyu alır, ışığın enerjisiyle besin yapar ve oksijen çıkarır. Buna fotosentez denir. Suyun içindeki bitkide çıkan gazı kabarcık olarak görürüz.',
    art: svg(`${leaf(136, 136)}<circle cx="60" cy="42" r="20" fill="#ffd24d" class="pulse"/><path d="M82 54L138 92" stroke="#ffd24d" stroke-width="4" stroke-dasharray="8 7"/>
      <text x="60" y="84" text-anchor="middle" class="small">ışık</text><path d="M46 146h76m-9 -8l9 8l-9 8" stroke="#cfe3f8" stroke-width="3.5" fill="none"/><text x="84" y="174" text-anchor="middle" class="small">karbondioksit + su</text>
      <path d="M236 122h66m-9 -8l9 8l-9 8" stroke="#9ad7ff" stroke-width="3.5" fill="none"/><text x="276" y="150" text-anchor="middle" class="small">oksijen + besin</text>
      ${[250, 272, 294].map((x, i) => `<circle cx="${x}" cy="${100 - i * 6}" r="${6 + i}" fill="#9ad7ff" class="rise" style="animation-delay:${i * .6}s"/>`).join('')}`)
  },
  {
    title: 'En az olan belirler',
    text: 'Bir işi en eksik malzeme sınırlar. Yirmi ekmeğin ve üç peynirin varsa yalnız üç sandviç yaparsın; daha çok ekmek bunu değiştirmez. Bitkide de ışık, karbondioksit ve sıcaklık böyle çalışır.',
    art: svg(`${pile(70, 130, '#e0a45a', '20 ekmek')}${pile(157, 34, '#ffd24d', '3 peynir')}${pile(244, 34, '#7cffb2', '3 sandviç', 'late')}<path d="M60 136H300" stroke="#ff9fc0" stroke-width="3" stroke-dasharray="7 6" class="pulse"/>`)
  },
  {
    title: 'Gece ve gündüz',
    text: 'Fotosentez ışık ister. Solunum ise hiç durmaz: bitki gece de gündüz de oksijen kullanır ve karbondioksit verir. Gündüz fotosentez daha hızlı olduğu için bitki dışarıya oksijen bırakır.',
    art: svg(`<rect width="180" height="230" fill="#2f6fb0"/><circle cx="46" cy="42" r="18" fill="#ffd24d"/><path d="M322 26a20 20 0 1 0 14 34a24 24 0 0 1 -14 -34z" fill="#e8eef8"/>${leaf(46, 130)}${leaf(226, 130)}
      <text x="90" y="166" text-anchor="middle" class="small">fotosentez: var</text><text x="90" y="190" text-anchor="middle" class="small">solunum: var</text><text x="270" y="166" text-anchor="middle" class="small">fotosentez: yok</text><text x="270" y="190" text-anchor="middle" class="small">solunum: var</text>`)
  }
]
