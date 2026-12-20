// Bonus mission of the orbit lab: the student raises the orbit until a satellite turns with the Earth, the way
// Türksat does. The drawing is not to scale; the numbers are.
import './geo.css'

const GM = 398600, R = 6371, DAY = 23.93 // km³/s², km, hours of one turn of the Earth
const LOW = 400, HIGH = 42000, AIM = 35786
const speed = height => Math.sqrt(GM / (R + height))
const hours = height => 2 * Math.PI * (R + height) / speed(height) / 3600
const near = height => Math.abs(hours(height) - DAY) < .4
const number = (value, digits = 0) => value.toLocaleString('tr', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const turn = value => value < 1.5 ? `${number(value * 60)} dakika` : `${number(value, 1)} saat`

/**
 * Shows the sheet and resolves once the satellite stays above Türkiye.
 * @param {{ sheet(html: string, buttons: [string, () => void][]): void, closeSheet(): void, root: HTMLElement }} pad
 * @param {(text: string, mood?: string) => void} say
 */
export function geoMission(pad, say) {
  let frame = 0, height = LOW, clock = 0, last = performance.now(), cancel = () => {}
  const done = new Promise((resolve, reject) => {
    cancel = reject
    pad.sheet(`<h2>Bonus görev: Türksat</h2>
      <p>Türkiye’deki çanak antenler hep aynı noktaya bakar. Bunun için Türksat, Dünya ile aynı sürede dönmeli: <b>yaklaşık 24 saat</b>. Yüksekliği kaydır, uyduyu Türkiye’nin hep üstünde tut.</p>
      <svg class="geo-map" viewBox="-160 -160 320 320" aria-hidden="true">
        <circle class="geo-path" r="60"></circle>
        <g class="geo-earth"><circle r="34" class="geo-ground"></circle><path class="geo-land" d="M-14-30c10-6 24-2 30 8 4 9-6 12-14 8-6-3-12 4-18 0-6-4-4-12 2-16zM-28 2c6-4 14 2 12 10-2 7-12 6-15 1zM6 14c8-2 16 6 10 12-6 4-14 0-10-12z"></path><circle class="geo-home" cx="0" cy="-34" r="5"></circle></g>
        <line class="geo-beam" x1="0" y1="-34" x2="0" y2="-60"></line>
        <g class="geo-sat"><rect x="-5" y="-4" width="10" height="8" rx="2"></rect><rect x="-15" y="-2" width="8" height="4"></rect><rect x="7" y="-2" width="8" height="4"></rect></g>
      </svg>
      <p class="geo-note">Çizim ölçekli değil. Kırmızı nokta Türkiye.</p>
      <label class="geo-slide">Yükseklik <output></output><input type="range" min="${LOW}" max="${HIGH}" step="50" value="${LOW}" aria-label="Yükseklik"></label>
      <dl class="geo-read"><div><dt>Hız</dt><dd data-speed></dd></div><div><dt>Bir tur</dt><dd data-turn></dd></div></dl>
      <p class="geo-state" role="status"></p>`, [['Türksat’ı buraya yerleştir', () => {
      if (near(height)) return resolve(height)
      state.textContent = hours(height) < DAY ? 'Uydu Türkiye’den hızlı dönüyor, anten onu kaybeder. Daha yükseğe çık.' : 'Uydu Türkiye’den yavaş dönüyor, geride kalır. Biraz alçal.'
      state.className = 'geo-state wrong'
    }]])
  })
  const sheet = pad.root.querySelector('.pd-sheet')
  const slide = sheet.querySelector('input'), out = sheet.querySelector('output'), state = sheet.querySelector('.geo-state')
  const path = sheet.querySelector('.geo-path'), earth = sheet.querySelector('.geo-earth'), sat = sheet.querySelector('.geo-sat'), beam = sheet.querySelector('.geo-beam')
  const radius = () => 48 + (height - LOW) / (HIGH - LOW) * 98
  function show() {
    height = Number(slide.value)
    out.textContent = `${number(height)} km`
    sheet.querySelector('[data-speed]').textContent = `${number(speed(height), 2)} km/s`
    sheet.querySelector('[data-turn]').textContent = turn(hours(height))
    path.setAttribute('r', radius())
    state.className = 'geo-state'
    state.textContent = near(height) ? 'Uydu Türkiye ile birlikte dönüyor!' : ''
    if (near(height)) state.classList.add('right')
  }
  // One hour of the sky passes in half a second; the Earth and the satellite start above Türkiye.
  function draw(now) {
    clock += Math.min(now - last, 100) / 500
    last = now
    const ground = clock / DAY * 360, up = clock / hours(height) * 360, r = radius()
    earth.setAttribute('transform', `rotate(${ground})`)
    const x = Math.sin(up * Math.PI / 180) * r, y = -Math.cos(up * Math.PI / 180) * r
    sat.setAttribute('transform', `translate(${x} ${y}) rotate(${up})`)
    const hx = Math.sin(ground * Math.PI / 180) * 34, hy = -Math.cos(ground * Math.PI / 180) * 34
    const seen = Math.abs(((up - ground) % 360 + 540) % 360 - 180) < 25
    beam.setAttribute('x1', hx); beam.setAttribute('y1', hy); beam.setAttribute('x2', x); beam.setAttribute('y2', y)
    beam.classList.toggle('lost', !seen)
    frame = requestAnimationFrame(draw)
  }
  slide.oninput = () => { show(); clock = 0 }
  show()
  frame = requestAnimationFrame(draw)
  say('Bir sorum daha var! Türksat da bir uydu. Ama evdeki çanak anten ona hep aynı yönden bakıyor. Nasıl yani?', 'thinking')
  return {
    done: done.then(found => {
      say(`Buldun! ${number(AIM)} km yukarıda uydu saniyede ${number(speed(AIM), 2)} km gider ve bir turu tam bir günde bitirir.`, 'happy')
      return found
    }).finally(() => { cancelAnimationFrame(frame); pad.closeSheet() }),
    stop: error => { cancelAnimationFrame(frame); cancel(error) }
  }
}

export const GEO = { speed, hours, AIM, DAY }
