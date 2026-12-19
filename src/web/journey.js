// The first page in one shot: scrolling goes from the daylight Earth down to Istanbul at night, where a light experiment waits.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { cross } from '../physics/optics.js'
import { EASE, icon, number, still } from './dom.js'
import { href } from './router.js'
import { canScene } from './scenes.js'
import { createStage } from './stage.js'
import { mountTank } from './tank.js'

gsap.registerPlugin(ScrollTrigger)

const RAD = Math.PI / 180, NEEDED = 3, START = 58
const deg = value => number(value.toFixed(1)) + '°'
const ratio = (a, b) => number((Math.sin(a * RAD) / Math.sin(b * RAD)).toFixed(2))

const WHY = [
  ['Suda yavaşladığı için', true, 'İkna oldum! Işık suda 1,33 kat yavaş. Suya önce giren kenarı yavaşlayınca ışın normale doğru döndü.'],
  ['Su onu aşağı çektiği için', false, 'Su çekseydi dik gelen ışın da hızlanırdı. Işık suda hızlanmaz, yavaşlar. Hadi tekrar dene!'],
  ['Su onu emdiği için', false, 'Emilen ışık sönükleşir ama yön değiştirmez. Yönü değiştiren, hızın değişmesi. Hadi tekrar dene!']
]

export const labHtml = `
  <div class="lab" id="deneme" inert>
    <div class="lab-copy">
      <p class="lab-step"><b></b><span></span></p>
      <h2 tabindex="-1"></h2>
      <div class="lab-can"><div class="lab-can-head" aria-hidden="true"></div><p role="status"></p></div>
      <div class="lab-do"></div>
    </div>
    <div class="tank">
      <div class="tank-stage" role="img" aria-label="Su dolu cam tank. Bir ışık ışını havadan suya eğik giriyor."></div>
      <span class="tank-label normal" aria-hidden="true">normal</span><span class="tank-label in" aria-hidden="true"></span><span class="tank-label out" aria-hidden="true"></span>
    </div>
  </div>`

/** The experiment in four steps: guess, try, observe, prove. */
function mountLab(root) {
  const $ = selector => root.querySelector(selector), step = $('.lab-step'), title = $('h2'), speech = $('.lab-can p'), box = $('.lab-do'), stageHost = $('.tank-stage')
  const labels = { in: $('.tank-label.in'), out: $('.tank-label.out'), normal: $('.tank-label.normal') }
  let angle = START, at = 0, rows = [], timer = 0, can = null, canStage = null
  const tank = mountTank(stageHost, {
    onLabels(points) {
      for (const [name, node] of Object.entries(labels)) {
        node.style.transform = `translate(${points[name][0]}px, ${points[name][1]}px) translate(-50%, -50%)`
        node.style.opacity = name === 'normal' ? .55 + .3 * points.show : points.show
      }
    }
  })
  const feel = (mood, talk = true) => {
    can?.mood(mood)
    can?.talk(talk)
    canStage?.poke()
    clearTimeout(timer)
    timer = setTimeout(() => { can?.talk(false); canStage?.poke() }, 2400)
  }
  const refracted = () => cross(angle, 1, 1.33).angle

  function say(text, mood) {
    speech.textContent = text
    feel(mood)
  }
  function go(to, heading, text, mood, controls) {
    const held = box.contains(document.activeElement)
    at = to
    step.firstChild.textContent = `0${to + 1} / 04`
    step.lastChild.textContent = ['Tahmin et', 'Dene', 'Gözlemle', 'Kanıtla'][to]
    title.textContent = heading
    box.innerHTML = controls
    say(text, mood)
    root.dataset.step = to
    if (held) title.focus({ preventScroll: true })
    if (!still()) for (const [i, node] of [title, speech, box].entries()) node.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: i * 70, easing: EASE, fill: 'backwards' })
  }
  const buttons = list => `<div class="lab-options">${list.map((text, i) => `<button type="button" class="lb-btn ghost" data-i="${i}">${text}</button>`).join('')}</div>`
  const onPick = action => box.querySelectorAll('[data-i]').forEach(button => { button.onclick = () => action(+button.dataset.i, button) })

  function guess() {
    angle = START
    rows = []
    tank.set({ angle, fire: false, measure: false })
    go(0, 'Işık suya girince hangi yöne döner?', 'Can’ın sorusu', 'thinking', buttons(['Normale yaklaşır', 'Normalden uzaklaşır']))
    onPick(choice => { tank.set({ fire: true, measure: true }); attempt(choice) })
  }
  function attempt(choice) {
    go(1, 'Normale yaklaştı.', choice ? 'Ben de öyle sanıyordum! Başka açılarda da böyle mi? Üç ölçüm al.' : 'Bildin. Peki her açıda böyle mi? Üç ölçüm al.', choice ? 'surprised' : 'happy', `
      <label class="lab-range"><span>Geliş açısı</span><input type="range" min="10" max="80" step="1" value="${angle}"></label>
      <dl class="lab-data"><div><dt>Havada</dt><dd data-in></dd></div><div><dt>Suda</dt><dd data-out></dd></div></dl>
      <div class="lb-row"><button type="button" class="lb-btn" data-save></button></div>`)
    const save = box.querySelector('[data-save]')
    box.querySelector('input').oninput = event => turn(+event.target.value)
    save.onclick = () => {
      rows.push([angle, refracted()])
      if (rows.length >= NEEDED) return observe()
      say(`${rows.length}. ölçüm deftere yazıldı. Şimdi açıyı değiştir.`, 'happy')
      draw()
    }
    draw()
  }
  function turn(value) {
    angle = value
    tank.set({ angle })
    draw()
  }
  function draw() {
    labels.in.textContent = angle + '°'
    labels.out.textContent = deg(refracted())
    if (at !== 1) return
    const input = box.querySelector('input'), save = box.querySelector('[data-save]'), known = rows.some(([a]) => a === angle)
    input.value = angle
    input.style.setProperty('--fill', (angle - 10) / 70 * 100 + '%')
    input.setAttribute('aria-valuetext', `Havada ${angle} derece, suda ${deg(refracted())}`)
    box.querySelector('[data-in]').textContent = angle + '°'
    box.querySelector('[data-out]').textContent = deg(refracted())
    save.disabled = known
    save.textContent = known ? 'Açıyı değiştir' : `Ölçümü kaydet (${rows.length}/${NEEDED})`
  }
  function observe() {
    go(2, 'Açı değişti, oran değişmedi.', 'Sinüslerin oranı hep 1,33 çıktı. Bu sayı suyun kırılma indisi.', 'surprised', `
      <table class="lab-table"><thead><tr><th>Havada</th><th>Suda</th><th>sin / sin</th></tr></thead><tbody>${rows.map(([a, b]) => `<tr><td>${a}°</td><td>${deg(b)}</td><td>${ratio(a, b)}</td></tr>`).join('')}</tbody></table>
      <div class="lb-row"><button type="button" class="lb-btn" data-next>Nedenini kanıtla ${icon('right', 18)}</button></div>`)
    box.querySelector('[data-next]').onclick = prove
  }
  function prove() {
    go(3, 'Peki ışık suda neden döner?', 'Beni ikna et.', 'stubborn', buttons(WHY.map(([text]) => text)))
    onPick((i, button) => {
      const [, right, text] = WHY[i]
      if (!right) {
        button.disabled = true
        return say(text, 'thinking')
      }
      go(3, 'Can’ı ikna ettin.', text, 'convinced', `<div class="lb-row"><a class="lb-btn" href="${href('/deney/refraction')}">Deneyin tamamını yap ${icon('right', 18)}</a><button type="button" class="lb-btn ghost" data-again>Baştan başla</button></div>`)
      box.querySelector('[data-again]').onclick = guess
    })
  }

  // In the second step the beam itself can be dragged.
  let held = null
  stageHost.onpointerdown = event => {
    if (at !== 1 || event.button) return
    held = { x: event.clientX, angle }
    stageHost.setPointerCapture(event.pointerId)
  }
  stageHost.onpointermove = event => { if (held) turn(Math.round(Math.min(80, Math.max(10, held.angle - (event.clientX - held.x) / 5)))) }
  stageHost.onlostpointercapture = () => { held = null }

  guess()
  draw()
  return {
    /** Can's own small picture is made when the laboratory comes near. */
    wake() {
      canStage ??= createStage($('.lab-can-head'), canScene({ close: true, onCan: made => { can = made; made.mood('thinking') } }), { fov: 26 })
    },
    poke: () => tank.stage?.poke(),
    dispose() {
      clearTimeout(timer)
      tank.dispose()
      canStage?.dispose()
    }
  }
}

/**
 * @param {HTMLElement} root .journey
 * @param {{ travel(share: number): void }} globe
 */
export function mountJourney(root, globe) {
  const $ = selector => root.querySelector(selector), lab = $('.lab'), intro = $('.intro'), made = mountLab(lab)
  const film = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: sync })
  film.to('.discovery-copy', { y: -70, autoAlpha: 0, duration: .22, ease: 'power1.in' }, 0)
    .to('.studies, .globe-actions', { autoAlpha: 0, duration: .16 }, 0)
    .fromTo('.veil', { opacity: 0 }, { opacity: 1, duration: .34 }, .34)
    .fromTo('.city', { autoAlpha: 0 }, { autoAlpha: 1, duration: .1 }, .62)
    .fromTo('.tank', { autoAlpha: 0, y: 90, scale: .94 }, { autoAlpha: 1, y: 0, scale: 1, duration: .32, ease: 'power2.out' }, .52)
    .fromTo('.lab-copy', { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: .24, ease: 'power2.out' }, .64)
    .to({}, { duration: .1 }, .9)
  function sync() {
    const share = film.progress()
    globe.travel(Math.min(1, share / .8))
    intro.inert = share > .2
    lab.inert = share < .62
    if (share > .3) made.wake()
    made.poke()
  }
  const trigger = ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    onUpdate: ({ progress }) => {
      // Without motion there are two pictures, not a journey.
      if (still()) { gsap.killTweensOf(film); film.progress(progress > .5 ? 1 : 0) }
      else gsap.to(film, { progress, duration: .8, ease: 'power3.out', overwrite: true })
    }
  })
  film.progress(still() ? Math.round(trigger.progress) : trigger.progress)
  sync()
  return () => {
    gsap.killTweensOf(film)
    trigger.kill()
    film.kill()
    made.dispose()
  }
}
