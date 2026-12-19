// Small experiment on the first page: light crosses a flat surface. The physics is the one of the optics laboratory.
import { critical, cross } from '../physics/optics.js'
import { icon, number } from './dom.js'

const MEDIA = [['Hava', 1], ['Su', 1.33], ['Zeytinyağı', 1.47], ['Cam', 1.52], ['Elmas', 2.42]]
const W = 720, H = 440, X = W / 2, Y = H / 2, R = 190, RAD = Math.PI / 180
const START = { angle: 45, n: 1.33, up: false }
const deg = value => number(value.toFixed(1)) + '°'

export const miniLab = `
  <div class="lb-mini">
    <div class="lb-mini-stage">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="mini-title"><title id="mini-title">Işık ışını iki ortamın sınırında kırılıyor</title>
        <rect class="m-air" width="${W}" height="${H}"/><rect class="m-medium" y="${Y}" width="${W}" height="${Y}"/>
        <g class="m-dial">${Array.from({ length: 36 }, (_, i) => { const a = i * 10 * RAD, long = i % 9 ? 8 : 16; return `<line x1="${X + Math.sin(a) * R}" y1="${Y - Math.cos(a) * R}" x2="${X + Math.sin(a) * (R - long)}" y2="${Y - Math.cos(a) * (R - long)}"/>` }).join('')}<circle cx="${X}" cy="${Y}" r="${R}"/></g>
        <line class="m-normal" x1="${X}" y1="14" x2="${X}" y2="${H - 14}"/><line class="m-surface" x1="0" y1="${Y}" x2="${W}" y2="${Y}"/>
        <path class="m-arc in"/><path class="m-arc out"/>
        <line class="m-ray mirror"/><line class="m-ray out"/><line class="m-ray in"/><circle class="m-hit" cx="${X}" cy="${Y}" r="5"/>
        <text class="m-text in"/><text class="m-text out"/><text class="m-name" x="20" y="34">Hava</text><text class="m-name medium" x="20" y="${H - 20}"></text>
        <g class="m-laser"><rect x="-34" y="-11" width="68" height="22" rx="7"/><rect class="tip" x="28" y="-6" width="12" height="12" rx="2"/><circle r="30" class="grab"/></g>
      </svg>
    </div>
    <div class="lb-mini-side">
      <label class="lb-range"><span>Geliş açısı <output data-out="angle"></output></span><input type="range" name="angle" min="0" max="85" step="1"></label>
      <label class="lb-range"><span>Alttaki ortamın kırılma indisi <output data-out="n"></output></span><input type="range" name="n" min="1" max="2.42" step="0.01"></label>
      <div class="lb-chips" role="group" aria-label="Hazır ortamlar">${MEDIA.slice(1).map(([name, n]) => `<button type="button" data-n="${n}">${name}</button>`).join('')}</div>
      <button type="button" class="lb-switch" role="switch" name="up" aria-checked="false"><i></i>Lazer alttan gelsin</button>
      <dl class="lb-mini-data"><div><dt>Geliş</dt><dd data-out="in"></dd></div><div><dt>Kırılma</dt><dd data-out="out"></dd></div><div><dt>Yansıyan ışık</dt><dd data-out="back"></dd></div></dl>
      <p class="lb-mini-law" data-out="law"></p>
      <p class="lb-mini-can" role="status"><b>Can</b><span></span></p>
      <div class="lb-row"><button type="button" class="lb-btn ghost small" data-reset>${icon('reset', 18)}Sıfırla</button><a class="lb-link" data-full>Tam deneye geç ${icon('right', 18)}</a></div>
    </div>
  </div>`

/** What Can says. It asks more than it tells. */
function comment({ angle, n, up }, out) {
  const name = MEDIA.find(([, value]) => value === n)?.[0].toLocaleLowerCase('tr') ?? 'bu ortam'
  if (n === 1) return 'İki ortam da aynı. Işık neden kırılsın ki?'
  if (angle === 0) return 'Dik gelen ışık yön değiştirmedi. Açıyı biraz artır, ne olacak?'
  if (out === null) return `Işık dışarı çıkamadı, hepsi geri yansıdı! Sınır açı ${deg(critical(n, 1))}. Fiber optik kablolar böyle çalışır.`
  if (up) return `Işık havaya çıkarken normalden uzaklaştı. Açıyı ${deg(critical(n, 1))} üstüne çıkarırsan ne olur?`
  if (n >= 2) return 'Elmasta ışık 2,42 kat yavaşlar ve çok kırılır. Parlaklığı buradan gelir.'
  if (angle > 70) return `Açı büyüdükçe yansıyan ışık da artıyor. Göle yandan bakınca ayna gibi görünmesi bundan.`
  return `Işık ${name} içinde ${number(n.toFixed(2))} kat yavaşladı ve normale yaklaştı. İndisi artırırsan daha mı çok, daha mı az kırılır?`
}

export function mountMiniLab(root, app) {
  const $ = selector => root.querySelector(selector), svg = $('svg'), state = { ...START }
  const out = name => $(`[data-out="${name}"]`), angleInput = $('[name=angle]'), nInput = $('[name=n]'), toggle = $('[name=up]')
  let spoken = 0
  const line = (selector, a, length = R, from = 0) => {
    const node = $(selector)
    node.setAttribute('x1', X + Math.sin(a) * from); node.setAttribute('y1', Y - Math.cos(a) * from)
    node.setAttribute('x2', X + Math.sin(a) * length); node.setAttribute('y2', Y - Math.cos(a) * length)
  }
  const arc = (selector, from, to, r) => {
    const p = a => `${(X + Math.sin(a) * r).toFixed(1)} ${(Y - Math.cos(a) * r).toFixed(1)}`
    $(selector).setAttribute('d', Math.abs(to - from) < .01 ? '' : `M${p(from)}A${r} ${r} 0 0 ${to > from ? 1 : 0} ${p(to)}`)
  }
  const label = (selector, a, text, r = 92) => {
    const node = $(selector)
    node.setAttribute('x', X + Math.sin(a) * r); node.setAttribute('y', Y - Math.cos(a) * r + 6)
    node.textContent = text
  }
  function draw() {
    const { angle, n, up } = state, { angle: refracted, reflect } = cross(angle, up ? n : 1, up ? 1 : n)
    // Screen angle, clockwise from straight up. The laser is always on the left.
    const side = up ? Math.PI : 0, i = up ? side + angle * RAD : -angle * RAD, mirror = up ? side - angle * RAD : angle * RAD
    const o = refracted === null ? null : up ? refracted * RAD : Math.PI - refracted * RAD
    line('.m-ray.in', i, 320)
    line('.m-ray.mirror', mirror, 340)
    $('.m-ray.mirror').style.opacity = angle || refracted === null ? .12 + .88 * reflect : 0
    $('.m-ray.out').style.opacity = o === null ? 0 : .35 + .65 * (1 - reflect)
    if (o !== null) line('.m-ray.out', o, 340)
    arc('.m-arc.in', side, i, 62)
    arc('.m-arc.out', up ? 0 : Math.PI, o ?? (up ? 0 : Math.PI), 62)
    label('.m-text.in', side + (i - side) / 2 + (angle < 12 ? (up ? .5 : -.5) : 0), deg(angle))
    if (o !== null) label('.m-text.out', (up ? 0 : Math.PI) + (o - (up ? 0 : Math.PI)) / 2 + (refracted < 12 ? (up ? .5 : -.5) : 0), deg(refracted))
    $('.m-text.out').style.opacity = o === null ? 0 : 1
    $('.m-laser').setAttribute('transform', `translate(${X + Math.sin(i) * 215} ${Y - Math.cos(i) * 215}) rotate(${i / RAD + 90})`)
    $('.m-medium').style.fillOpacity = .1 + (n - 1) / 1.42 * .42
    const name = MEDIA.find(([, value]) => value === n)?.[0] ?? 'Ortam'
    $('.m-name.medium').textContent = `${name} · n = ${number(n.toFixed(2))}`
    angleInput.value = angle
    nInput.value = n
    for (const input of [angleInput, nInput]) input.style.setProperty('--fill', (input.value - input.min) / (input.max - input.min) * 100 + '%')
    out('angle').textContent = angle + '°'
    out('n').textContent = number(n.toFixed(2))
    out('in').textContent = deg(angle)
    out('out').textContent = refracted === null ? 'Tam yansıma' : deg(refracted)
    out('back').textContent = '%' + number((reflect * 100).toFixed(1))
    const [a, b] = up ? [n, 1] : [1, n]
    out('law').textContent = `${number(a.toFixed(2))} × sin ${angle}° ${refracted === null ? `= ${number((a * Math.sin(angle * RAD)).toFixed(2))} > 1` : `= ${number(b.toFixed(2))} × sin ${deg(refracted)}`}`
    toggle.setAttribute('aria-checked', up)
    for (const chip of root.querySelectorAll('[data-n]')) chip.setAttribute('aria-pressed', +chip.dataset.n === n)
    // Can waits until the student has stopped moving.
    clearTimeout(spoken)
    const text = comment(state, refracted)
    spoken = setTimeout(() => { $('.lb-mini-can span').textContent = text }, $('.lb-mini-can span').textContent ? 350 : 0)
  }
  const set = patch => { Object.assign(state, patch); draw() }
  angleInput.oninput = () => set({ angle: +angleInput.value })
  nInput.oninput = () => set({ n: +nInput.value })
  toggle.onclick = () => set({ up: !state.up })
  for (const chip of root.querySelectorAll('[data-n]')) chip.onclick = () => set({ n: +chip.dataset.n })
  $('[data-reset]').onclick = () => set(START)
  const full = $('[data-full]')
  full.href = app.href('/deney/refraction')
  // The laser itself can be dragged around the dial.
  const laser = $('.m-laser')
  let holding = false
  laser.addEventListener('pointerdown', event => { holding = true; laser.setPointerCapture(event.pointerId); event.preventDefault() })
  laser.addEventListener('pointermove', event => {
    if (!holding) return
    const box = svg.getBoundingClientRect(), x = (event.clientX - box.left) / box.width * W - X, y = (event.clientY - box.top) / box.height * H - Y
    set({ angle: Math.round(Math.min(85, Math.max(0, Math.atan2(Math.max(0, -x), Math.max(.01, state.up ? y : -y)) / RAD))) })
  })
  for (const end of ['pointerup', 'pointercancel']) laser.addEventListener(end, () => { holding = false })
  draw()
  return () => clearTimeout(spoken)
}
