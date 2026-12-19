// The topics Can explains before each experiment. The pictures are drawn here, so they work offline.
const svg = body => `<svg viewBox="0 0 360 230" aria-hidden="true">${body}</svg>`
const stars = Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 71) % 360}" cy="${(i * 37) % 230}" r="${i % 3 ? .8 : 1.4}" fill="#fff" class="${i % 4 ? '' : 'pulse'}" opacity=".8"/>`).join('')
const earth = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#2f7fd8"/><path d="M${cx - r * .6} ${cy - r * .2}q${r * .3} -${r * .4} ${r * .6} -${r * .1}t${r * .5} ${r * .2}q-${r * .2} ${r * .4} -${r * .6} ${r * .3}z" fill="#3fae6a"/><circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="none" stroke="#8cc8ff" stroke-opacity=".4" stroke-width="6"/>`
const arrow = (x1, y1, x2, y2, color, extra = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="4" stroke-linecap="round" marker-end="url(#tip-${color.slice(1)})" ${extra}/>`
const tips = (...colors) => `<defs>${colors.map(color => `<marker id="tip-${color.slice(1)}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${color}"/></marker>`).join('')}</defs>`

export const ORBIT_LESSON = [
  {
    title: 'Uzayda da yerçekimi var',
    text: 'Dünya her şeyi kendine çeker. Uyduların uçtuğu 400 km yükseklikte bu çekim hâlâ yerdekinin yüzde 89’u kadar güçlüdür.',
    art: svg(`${tips('#ffd24d')}${stars}${earth(180, 330, 190)}
      <g class="pulse">${arrow(180, 40, 180, 110, '#ffd24d')}</g>
      <rect x="166" y="18" width="28" height="16" rx="3" fill="#dfe7ef"/><rect x="140" y="22" width="22" height="8" fill="#4d8fd8"/><rect x="198" y="22" width="22" height="8" fill="#4d8fd8"/>
      <text x="215" y="80">Yerçekimi: %89</text><text x="215" y="100" class="small">400 km yukarıda</text>`)
  },
  {
    title: 'Newton’un topu',
    text: 'Dağın tepesinden bir top at. Yavaş atarsan yakına düşer. Daha hızlı atarsan daha uzağa düşer. Çok hızlı atarsan yer, altından kıvrılıp kaçar: top hiç yere varamaz.',
    art: svg(`${stars}${earth(180, 135, 70)}
      <path d="M180 58l-10 10h20z" fill="#8a6b4a"/>
      <path d="M180 58q22 4 30 30" fill="none" stroke="#ff9f43" stroke-width="3" class="draw"/>
      <path d="M180 58q55 0 68 60" fill="none" stroke="#ffd24d" stroke-width="3" class="draw late"/>
      <circle cx="180" cy="135" r="78" fill="none" stroke="#7CFFB2" stroke-width="3" class="draw later"/>
      <text x="20" y="30" class="small">yavaş</text><text x="285" y="120" class="small">daha hızlı</text><text x="265" y="215">tam daire: 7,7 km/s</text>`)
  },
  {
    title: 'Hep düşer, hep ıskalar',
    text: 'Yörüngedeki uydu aslında sürekli düşüyor. Ama yana o kadar hızlı gidiyor ki, düştüğü kadar yer de kıvrılıyor. Çekim kaybolursa uydu dümdüz uzaklaşır.',
    art: svg(`${tips('#ffd24d', '#7CFFB2')}${stars}${earth(180, 120, 62)}
      <circle cx="180" cy="120" r="92" fill="none" stroke="#ffffff33" stroke-dasharray="4 6"/>
      <g class="spin" style="transform-origin:180px 120px"><rect x="172" y="20" width="16" height="16" rx="3" fill="#dfe7ef"/>${arrow(195, 28, 245, 28, '#7CFFB2')}${arrow(180, 42, 180, 70, '#ffd24d')}</g>
      <text x="20" y="215" class="small">yeşil: hız</text><text x="290" y="215" class="small">sarı: çekim</text>`)
  }
]

export const WORLD_LESSON = [
  {
    title: 'Işık uzaklaştıkça yayılır',
    text: 'Gezegeni ısıtan, yıldızın ışığıdır. Uzaklık iki katına çıkınca aynı ışık dört kat geniş bir alana yayılır. Bu yüzden uzak gezegen soğuktur.',
    art: svg(`${stars}<circle cx="40" cy="115" r="28" fill="#ffb020" class="pulse"/><circle cx="40" cy="115" r="44" fill="#ffb02033"/>
      <path d="M62 105L330 30M62 125L330 200" stroke="#ffd24d88" stroke-width="2" class="draw"/>
      <rect x="140" y="93" width="22" height="44" fill="#ffd24d" opacity=".8" class="fade"/><rect x="250" y="70" width="44" height="90" fill="#ffd24d" opacity=".35" class="fade late"/>
      <text x="128" y="165" class="small">yakın: güçlü</text><text x="240" y="185" class="small">uzak: zayıf</text>`)
  },
  {
    title: 'Sera etkisi',
    text: 'Işık havadan geçip yeri ısıtır. Isınan yer ısıyı geri yayar. Kalın bir hava, örneğin çok karbondioksit, bu ısıyı tutar. Bu yüzden havası kalın bir gezegen, daha yakındaki bir gezegenden bile sıcak olabilir.',
    art: svg(`${tips('#ffd24d', '#ff6b6b')}${stars}<path d="M0 230Q180 130 360 230z" fill="#c2703d"/><path d="M0 200Q180 70 360 200" fill="none" stroke="#9ad7ff55" stroke-width="34"/>
      ${arrow(90, 10, 140, 150, '#ffd24d', 'class="draw"')}${arrow(250, 10, 210, 150, '#ffd24d', 'class="draw"')}
      <path d="M170 150q10 -20 0 -40t0 -40" fill="none" stroke="#ff6b6b" stroke-width="4" class="draw late"/><path d="M170 70q30 0 40 40" fill="none" stroke="#ff6b6b" stroke-width="4" marker-end="url(#tip-ff6b6b)" class="draw later"/>
      <text x="20" y="30" class="small">ışık girer</text><text x="230" y="60" class="small">ısı geri döner</text>`)
  },
  {
    title: 'Okyanus sıvı kalmalı',
    text: 'Su 0 °C’de donar, 100 °C’de kaynar. Yaşanabilir gezegenin sıcaklığı bu aralıkta olmalı. Uzaklık, yansıtma ve sera etkisi birlikte bunu belirler.',
    art: svg(`${stars}<rect x="160" y="20" width="40" height="180" rx="20" fill="#e8f2fc"/><rect x="168" y="70" width="24" height="80" fill="#2f9cf4" class="pulse"/><circle cx="180" cy="200" r="22" fill="#ff6b6b"/>
      <text x="210" y="74">100 °C kaynar</text><text x="210" y="154">0 °C donar</text><text x="40" y="114">sıvı su</text>
      <circle cx="120" cy="60" r="6" fill="#fff" class="rise"/><circle cx="110" cy="80" r="4" fill="#fff" class="rise" style="animation-delay:-1s"/>`)
  }
]

export const FREE_LESSON = [
  {
    title: 'Asit mi, baz mı?',
    text: 'Sirke ve limon suyu asittir, H⁺ verir. Sabun ve karbonat bazdır, OH⁻ verir. Saf su ikisinin ortasındadır: nötrdür.',
    art: svg(`<defs><linearGradient id="ph"><stop offset="0" stop-color="#e53935"/><stop offset=".5" stop-color="#43a047"/><stop offset="1" stop-color="#3949ab"/></linearGradient></defs>
      <rect x="30" y="90" width="300" height="34" rx="17" fill="url(#ph)"/>
      <text x="40" y="80">asit</text><text x="160" y="80">nötr</text><text x="290" y="80">baz</text>
      <g class="fade"><path d="M75 130v22" stroke="#fff" stroke-width="3"/><text x="50" y="172" class="small">sirke</text></g>
      <g class="fade late"><path d="M180 130v22" stroke="#fff" stroke-width="3"/><text x="168" y="172" class="small">su</text></g>
      <g class="fade late"><path d="M285 130v22" stroke="#fff" stroke-width="3"/><text x="262" y="172" class="small">sabun</text></g>`)
  },
  {
    title: 'Yeni madde oluştu mu?',
    text: 'Gaz çıkması, renk değişmesi ya da ısınma yeni bir madde oluştuğunu gösterir. Buna kimyasal değişim denir. Tuzun suda çözünmesi ise fizikseldir.',
    art: svg(`<path d="M130 60h100l-14 150h-72z" fill="#9ad7ff33" stroke="#cfe3f8" stroke-width="3"/><path d="M137 120h86l-8 88h-70z" fill="#c084fc" class="pulse"/>
      ${[150, 170, 190, 210, 160, 200].map((x, i) => `<circle cx="${x}" cy="${190 - i * 8}" r="${4 + i % 3}" fill="#fff" class="rise" style="animation-delay:-${i * .4}s"/>`).join('')}
      <text x="250" y="110">gaz</text><text x="250" y="160">renk</text>`)
  },
  {
    title: 'Bazı karışımlar tehlikelidir',
    text: 'Çamaşır suyu bir asitle karışınca zehirli klor gazı çıkar. Evde temizlik malzemelerini asla karıştırma. Burada denemek güvenli: tehlikeliyse seni durdururum.',
    art: svg(`<path d="M180 30L300 200H60z" fill="#ffb020" stroke="#fff" stroke-width="4" class="pulse"/><text x="166" y="175" style="font-size:80px;fill:#0b1e3a">!</text>`)
  }
]

export const ALKALI_LESSON = [
  {
    title: 'Alkali metaller',
    text: 'Lityum, sodyum ve potasyum periyodik tablonun ilk sütunundadır. Aşağı indikçe atom büyür ve metal suyla daha hızlı tepkimeye girer.',
    art: svg(`${['Li', 'Na', 'K'].map((name, i) => `<g class="fade${i ? ' late' : ''}"><rect x="150" y="${20 + i * 66}" width="60" height="56" rx="8" fill="${['#9ad7ff', '#7cb8ff', '#c084fc'][i]}"/><text x="${name.length > 1 ? 166 : 172}" y="${56 + i * 66}" style="font-size:24px;fill:#0b1e3a">${name}</text></g>`).join('')}
      <text x="230" y="110">aşağı indikçe</text><text x="230" y="132">daha hızlı</text>`)
  },
  {
    title: 'Dıştaki tek elektron',
    text: 'Çekirdek artı, elektron eksi yüklüdür. Uzaklık artınca çekim zayıflar. Büyük atomun dıştaki tek elektronu kolay kopar; tepkime de bu yüzden hızlıdır.',
    art: svg(`<circle cx="180" cy="115" r="18" fill="#ff6b6b"/><circle cx="180" cy="115" r="48" fill="none" stroke="#ffffff55"/><circle cx="180" cy="115" r="88" fill="none" stroke="#ffffff55"/>
      <g class="spin" style="transform-origin:180px 115px"><circle cx="180" cy="27" r="8" fill="#ffd24d"/></g><text x="190" y="215" class="small">uzaktaki elektron: zayıf çekim</text>`)
  },
  {
    title: 'Metal ve su',
    text: 'Metal sudan hidrojeni koparır, hidrojen gazı çıkar. Geriye OH⁻ kalır, su bazik olur ve fenolftalein pembeye döner. Gaz da yalnız tepkimeye giren maddelerden gelebilir.',
    art: svg(`<path d="M120 50h120l-14 160h-92z" fill="#ff8fc833" stroke="#cfe3f8" stroke-width="3"/><path d="M126 110h108l-9 98h-90z" fill="#ff6fb5" class="pulse"/>
      <rect x="170" y="112" width="20" height="10" rx="3" fill="#dfe7ef"/>
      ${[160, 175, 190, 205].map((x, i) => `<circle cx="${x}" cy="110" r="4" fill="#fff" class="rise" style="animation-delay:-${i * .5}s"/>`).join('')}
      <text x="250" y="70">H₂ gazı</text><text x="250" y="170">OH⁻: pembe</text>`)
  }
]
