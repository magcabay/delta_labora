import * as T from 'three'
import { gaze } from '../core/motion.js'
import { createCan } from '../core/can.js'
import { confetti } from '../core/confetti.js'
import { disposeTree } from '../core/room.js'
import { sfx } from '../core/sfx.js'
import { hush, narrate } from '../core/speech.js'
import { fold } from '../teacher/concepts.js'
import { createAsk } from '../chem/ask.js'
import { createHand } from '../chem/hand.js'
import { STOP, createTimeline, loadKit } from '../chem/kit.js'
import { createLabPad } from '../chem/labpad.js'
import { TESTS, examSection } from '../chem/exam.js'
import { createLabRoom } from '../chem/lab-room.js'
import { DISH } from '../chem/water.js'
import { MEDIA, critical, cross, ratioOf, refract } from './optics.js'
import { save as write } from '../core/journal.js'
import './refraction.css'

const BENCH = DISH.y, SAFE = 8, RAD = Math.PI / 180
// Back far enough for the laser to stay in frame; looks a little left so the panel does not cover the tank.
const EYE = new T.Vector3(.3, 1.5, .74), LOOK = new T.Vector3(.17, 1.05, -.3), FOV = 50
/** Glass tank: centre, inner size, water surface. The laser meets the surface at P. */
const TANK = { x: .3, z: -.3, w: .6, h: .3, d: .18 }, FLOOR = BENCH + .015, SURFACE = BENCH + .21, P = new T.Vector3(.2, SURFACE, TANK.z)
const LEFT = TANK.x - TANK.w / 2 + .01, RIGHT = TANK.x + TANK.w / 2 - .01
/** Coin on the floor: hit with about 50° in water. */
const COIN = { x: P.x + (SURFACE - FLOOR) * Math.tan(cross(50, 1, MEDIA.water.n).angle * RAD), r: .018 }
const STAGES = ['Tahmin', 'Işığı tut', 'Ölç', 'Hapset', 'Kanıtla', 'Evde dene']
const THEORY = `<h3>Kırılma nedir?</h3><p>Işık bir ortamdan ötekine eğik geçerken yön değiştirir, çünkü hızı değişir. Açılar yüzeye dik çizgiden (normalden) ölçülür.</p>
  <h3>Snell yasası</h3><p class="pd-small">n₁ · sin θ₁ = n₂ · sin θ₂</p><ul><li>Hava 1,00 · su 1,33 · zeytinyağı 1,47</li><li>Yavaş ortama geçen ışık normale yaklaşır.</li></ul>
  <h3>Tam yansıma</h3><p>Hızlı ortama çıkan ışık normalden uzaklaşır. Sınır açıyı geçince (su için 48,8°) hiç çıkamaz, hepsi yansır.</p>`
const { damp, clamp } = T.MathUtils
const degrees = value => `${Math.round(value)}°`
const number = value => value.toFixed(2).replace('.', ',')

/**
 * Light bends: a laser goes into a tank of water. Can claims that light always goes straight.
 * The student measures Snell's law, traps the light inside the water and hits a coin on the floor.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createRefractionScene() {
  const group = new T.Group(), timeline = createTimeline(), spot = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3()
  const light = { angle: 30, up: false, on: false, milk: 0, medium: 'water' }
  let ctx, can, hand, left, pad, chat, water, laser, coin, beams, dots, sliders = null, quiz = null, fov = FOV, drag = null, turn = { x: 0, y: 0 }, mouse = { x: 0 }
  let stops = [], watch = null, live = false, hit = false
  const stoppable = promise => Promise.race([promise, new Promise((_, reject) => stops.push(reject))])
  const say = (text, mood = 'happy') => narrate(can, [{ text, mood }])

  // ---- The bench ----------------------------------------------------------------------------
  function build(kit) {
    const room = createLabRoom(kit)
    const glass = new T.MeshPhysicalMaterial({ color: 0xe2f1fa, transparent: true, opacity: .16, roughness: .04, clearcoat: 1, envMapIntensity: 2, side: T.DoubleSide, depthWrite: false })
    const frame = new T.MeshStandardMaterial({ color: 0x2b343f, roughness: .45, metalness: .5 })
    const tank = new T.Group(), { w, h, d } = TANK
    const pane = (sx, sy, sz, x, y, z) => {
      const mesh = new T.Mesh(new T.BoxGeometry(sx, sy, sz), glass)
      mesh.position.set(x, y, z)
      mesh.renderOrder = 3
      tank.add(mesh)
    }
    pane(w, h, .006, 0, h / 2, d / 2)
    pane(w, h, .006, 0, h / 2, -d / 2)
    pane(.006, h, d, -w / 2, h / 2, 0)
    pane(.006, h, d, w / 2, h / 2, 0)
    pane(w, .01, d, 0, .005, 0)
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const post = new T.Mesh(new T.BoxGeometry(.012, h, .012), frame)
      post.position.set(x * w / 2, h / 2, z * d / 2)
      post.castShadow = true
      tank.add(post)
    }
    tank.position.set(TANK.x, BENCH, TANK.z)
    water = new T.Mesh(new T.BoxGeometry(w - .012, SURFACE - FLOOR, d - .012).translate(0, (SURFACE - FLOOR) / 2, 0), new T.MeshPhysicalMaterial({ color: 0x9fd3ea, transparent: true, opacity: .32, roughness: .1, depthWrite: false }))
    water.position.set(TANK.x, FLOOR, TANK.z)
    water.renderOrder = 2

    const board = new T.Mesh(new T.CircleGeometry(.17, 96), new T.MeshBasicMaterial({ map: protractor(), transparent: true, depthWrite: false }))
    board.position.set(P.x, P.y, TANK.z - TANK.d / 2 - .01)
    const stand = new T.Mesh(new T.BoxGeometry(.012, SURFACE - BENCH, .012), frame)
    stand.position.set(P.x, (SURFACE + BENCH) / 2, TANK.z - TANK.d / 2 - .02)

    laser = new T.Group()
    const body = new T.Mesh(new T.CylinderGeometry(.011, .011, .13, 24).translate(0, -.065, 0), new T.MeshStandardMaterial({ color: 0x1d242c, roughness: .35, metalness: .6 }))
    const ring = new T.Mesh(new T.CylinderGeometry(.0115, .0115, .012, 24).translate(0, -.03, 0), new T.MeshStandardMaterial({ color: 0xe8762c, roughness: .4 }))
    const tip = new T.Mesh(new T.SphereGeometry(.004, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(4, .3, .25), toneMapped: false }))
    body.castShadow = true
    laser.add(body, ring, tip)
    laser.tip = tip

    coin = new T.Mesh(new T.CylinderGeometry(COIN.r, COIN.r, .004, 32), new T.MeshStandardMaterial({ color: 0xe8b43a, roughness: .35, metalness: .4, emissive: 0x6a4a08 }))
    coin.position.set(COIN.x, FLOOR + .002, TANK.z)
    coin.visible = false

    // in: before the surface, out: after it, back: reflected.
    beams = Object.fromEntries(['in', 'out', 'back'].map(name => [name, beam()]))
    dots = [dot(), dot()]
    hand = createHand(kit.hand)
    left = createHand(kit.hand, -1)
    for (const side of [hand, left]) side.wear(true, true)
    can = createCan()
    can.root.scale.setScalar(.42)
    can.root.position.set(1.02, 1.42, -.95)
    group.add(room.group, tank, water, board, stand, laser, coin, ...Object.values(beams), ...dots, hand.group, left.group, can.root)
  }
  function beam() {
    const mesh = new T.Mesh(new T.CylinderGeometry(.0034, .0034, 1, 10, 1, true).translate(0, .5, 0), new T.MeshBasicMaterial({ color: new T.Color(4, .06, .04), transparent: true, depthWrite: false, toneMapped: false }))
    mesh.renderOrder = 4
    mesh.visible = false
    return mesh
  }
  function dot() {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: halo(), color: new T.Color(3, .3, .25), transparent: true, depthWrite: false, toneMapped: false }))
    sprite.scale.setScalar(.03)
    sprite.visible = false
    return sprite
  }
  function halo() {
    const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), pen = canvas.getContext('2d'), fill = pen.createRadialGradient(32, 32, 0, 32, 32, 32)
    fill.addColorStop(0, '#fff')
    fill.addColorStop(1, 'rgba(255,255,255,0)')
    pen.fillStyle = fill
    pen.fillRect(0, 0, 64, 64)
    return new T.CanvasTexture(canvas)
  }
  /** Printed protractor behind the tank: the dashed line is the normal, angles count from it. */
  function protractor() {
    const size = 1024, c = size / 2, r = c - 8, canvas = Object.assign(document.createElement('canvas'), { width: size, height: size }), pen = canvas.getContext('2d')
    pen.fillStyle = 'rgba(251,253,255,.88)'
    pen.beginPath()
    pen.arc(c, c, r, 0, Math.PI * 2)
    pen.fill()
    pen.strokeStyle = '#14202e'
    pen.fillStyle = '#14202e'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.font = '600 34px Inter, sans-serif'
    for (let a = 0; a < 360; a += 2) {
      const long = a % 10 === 0, s = Math.sin(a * RAD), k = -Math.cos(a * RAD)
      pen.lineWidth = long ? 4 : 2
      pen.beginPath()
      pen.moveTo(c + s * r, c + k * r)
      pen.lineTo(c + s * (r - (long ? 46 : 22)), c + k * (r - (long ? 46 : 22)))
      pen.stroke()
      // Angles from the normal, up and down: 0 at the top and bottom, 90 at the surface.
      if (a % 30 === 0) pen.fillText(String(a <= 90 ? a : a <= 270 ? Math.abs(180 - a) : 360 - a), c + s * (r - 82), c + k * (r - 82))
    }
    pen.lineWidth = 3
    pen.setLineDash([18, 14])
    pen.strokeStyle = '#2f7df6'
    pen.beginPath()
    pen.moveTo(c, 10)
    pen.lineTo(c, size - 10)
    pen.stroke()
    pen.setLineDash([])
    pen.strokeStyle = 'rgba(20,32,46,.5)'
    pen.beginPath()
    pen.moveTo(10, c)
    pen.lineTo(size - 10, c)
    pen.stroke()
    pen.fillStyle = '#2f7df6'
    pen.font = '700 30px Inter, sans-serif'
    pen.fillText('normal', c + 70, 140)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    return map
  }

  // ---- The light ----------------------------------------------------------------------------
  const n = () => MEDIA[light.medium].n
  /** What the student reads: the angle after the surface, or null when the light is trapped. */
  const outAngle = () => light.up ? cross(light.angle, n(), 1).angle : cross(light.angle, 1, n()).angle
  /** Distance from P along a direction in the water until the floor or a wall. */
  function inWater(dir) {
    let s = dir.y < 0 ? (P.y - FLOOR) / -dir.y : Infinity
    if (dir.x > 1e-6) s = Math.min(s, (RIGHT - P.x) / dir.x)
    if (dir.x < -1e-6) s = Math.min(s, (LEFT - P.x) / dir.x)
    return s
  }
  function place(mesh, from, dir, length, strength) {
    mesh.visible = light.on && length > 1e-4 && strength > .01
    if (!mesh.visible) return
    mesh.position.copy(from)
    mesh.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, spot.set(dir.x, dir.y, 0).normalize())
    mesh.scale.y = length
    mesh.material.opacity = clamp(strength, 0, 1)
  }
  /** Lays the beams. Returns where the light ends in the water, for the coin. */
  function draw() {
    const a = light.angle * RAD, seen = .1 + light.milk * .9
    hit = false
    if (!light.up) {
      // From the air down into the liquid.
      const d = { x: Math.sin(a), y: -Math.cos(a) }, { through, mirror, reflect } = refract(d, { x: 0, y: 1 }, 1 / n())
      laser.position.set(P.x - d.x * .25, P.y - d.y * .25, P.z)
      laser.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, spot.set(d.x, d.y, 0))
      place(beams.in, laser.position, d, .25, .9)
      place(beams.back, P, mirror, .16, reflect * 4)
      const s = inWater(through)
      place(beams.out, P, through, s, seen)
      const endX = P.x + through.x * s, endY = P.y + through.y * s
      dots[0].position.set(endX, endY, P.z)
      hit = coin.visible && Math.abs(endY - FLOOR) < .002 && Math.abs(endX - COIN.x) < COIN.r * .65
    } else {
      // From a waterproof lamp in the liquid up into the air.
      const d = { x: Math.sin(a), y: Math.cos(a) }, { through, mirror, reflect } = refract(d, { x: 0, y: -1 }, n())
      // The lamp stays inside the tank: its body is .13 long behind the tip.
      const back = Math.min((P.y - FLOOR - .135 * d.y - .004) / Math.max(d.y, 1e-6), d.x > 1e-6 ? (P.x - LEFT - .135 * d.x - .004) / d.x : Infinity)
      laser.position.set(P.x - d.x * back, P.y - d.y * back, P.z)
      laser.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, spot.set(d.x, d.y, 0))
      place(beams.in, laser.position, d, back, seen)
      place(beams.out, P, through ?? d, through ? .2 : 0, (1 - reflect) * .9)
      const s = inWater(mirror)
      place(beams.back, P, mirror, s, seen * Math.max(reflect, .08) * (reflect >= 1 ? 1 : 2.5))
      dots[0].position.set(P.x + mirror.x * s, P.y + mirror.y * s, P.z)
    }
    dots[1].position.copy(P)
    for (const item of dots) item.visible = light.on
    laser.tip.visible = light.on
    readout()
  }
  function readout() {
    if (!sliders) return
    const out = outAngle()
    sliders.querySelector('output').textContent = degrees(light.angle)
    sliders.querySelector('.rf-label').textContent = light.up ? `Sudaki açı (${MEDIA[light.medium].name.toLocaleLowerCase('tr')})` : 'Geliş açısı (havada)'
    const box = sliders.querySelector('.rf-read')
    box.innerHTML = out === null ? '<b>Çıkamıyor</b><span>Işığın hepsi suya geri yansıdı</span>' : `<b>${degrees(out)}</b><span>${light.up ? 'Havaya çıkış açısı' : `Kırılma açısı (${MEDIA[light.medium].name.toLocaleLowerCase('tr')})`}</span>`
    box.classList.toggle('trapped', out === null)
    box.classList.toggle('good', hit)
  }
  function controls(extra = '') {
    sliders = document.createElement('div')
    sliders.className = 'rf-controls'
    sliders.innerHTML = `<label><span class="rf-label"></span><input type="range" min="0" max="80" step="1" value="${light.angle}"><output></output></label><p class="rf-read"></p>${extra}`
    sliders.querySelector('input').oninput = event => {
      light.angle = Number(event.target.value)
      draw()
      watch?.()
    }
    pad.root.querySelector('[data-page="mission"] h2 + p').after(sliders)
    draw()
  }
  function turnTo(angle, seconds = 1) {
    const from = light.angle
    return timeline.tween(seconds, t => {
      light.angle = from + (angle - from) * t
      sliders?.querySelector('input') && (sliders.querySelector('input').value = light.angle)
      draw()
    })
  }
  function pourIn(medium) {
    const tint = new T.Color(medium === 'oil' ? 0xd9c24a : 0x9fd3ea), from = water.material.color.clone()
    light.medium = medium
    sfx('pour')
    return timeline.tween(1.6, t => {
      water.material.color.copy(from).lerp(tint, t)
      draw()
    })
  }
  async function reach(at, seconds = .6) {
    hand.goal.rest = false
    hand.pose('flat')
    hand.goal.at.copy(at)
    hand.goal.turn = [0, .1, -Math.PI / 2]
    await timeline.wait(seconds)
  }
  const retreat = () => {
    hand.pose('relaxed')
    hand.goal.rest = true
  }

  // ---- The student --------------------------------------------------------------------------
  async function ask(question) {
    quiz = question
    try {
      const order = question.open ? question.options.map((_, i) => i) : question.options.map((_, i) => i).sort(() => Math.random() - .5)
      const answer = await stoppable(pad.ask({
        ...question, options: order.map(i => question.options[i]), why: question.why && order.map(i => question.why[i]), correct: order.indexOf(0),
        onWrong: () => say(question.recap + ' Hadi tekrar dene!', 'thinking')
      }))
      return order[answer]
    } finally { quiz = null }
  }
  function step(index) {
    pad.stage(index)
    pad.progress(index / STAGES.length)
  }
  /** Resolves when test() holds after the slider moved. */
  const until = test => test() ? Promise.resolve() : stoppable(new Promise(resolve => { watch = () => { if (test()) { watch = null; resolve() } } }))
  /** A row of buttons under the slider; resolves with the pressed one's index, many times. */
  function buttons(labels, onPress) {
    const row = sliders.querySelector('.pd-row')
    row.replaceChildren(...labels.map((label, i) => Object.assign(document.createElement('button'), { type: 'button', className: i ? 'pd-quiet' : 'pd-main', textContent: label, onclick: () => onPress(i) })))
  }
  function save() {
    const out = outAngle(), name = light.up ? 'Su → hava' : `Hava → ${MEDIA[light.medium].name.toLocaleLowerCase('tr')}`
    const key = `${name} ${Math.round(light.angle)}`
    if (out === null) pad.record(key, name, degrees(light.angle), 'çıkamaz', 'tam yansıma')
    else pad.record(key, name, degrees(light.angle), degrees(out), light.angle < 1 ? '–' : number(light.up ? ratioOf(out, light.angle) : ratioOf(light.angle, out)))
  }

  /**
   * Brings back the saved page and the tank for a student who goes on from Defterim.
   * The table rows are ['Hava → su', '30°', '22°', '1,33']; after "Işığı tut" the water already has milk in it.
   */
  function restore(saved) {
    pad.resume({ ...saved, rows: [] })
    // The table goes back with the keys save() uses, so a new reading replaces its old row.
    for (const row of saved.rows ?? []) pad.record(`${row[0]} ${Number.parseInt(row[1], 10)}`, ...row)
    step(saved.stage)
    if (saved.stage < 2) return
    Object.assign(light, { on: true, milk: 1 })
    water.material.color.set(0x9fd3ea).lerp(tint.set(0xeef4f6), .35)
    draw()
  }

  async function run() {
    Object.assign(light, { angle: 30, up: false, on: false, milk: 0, medium: 'water' })
    water.material.color.set(0x9fd3ea)
    coin.visible = false
    draw()
    // Defterim keeps the step: the student may go on from there, with the points, the time and the table.
    const saved = pad.saved
    let from = 0, guess = saved?.guess ?? 1
    if (saved && !saved.done && saved.stage > 0 && saved.stage < STAGES.length) {
      step(0)
      pad.tasks([])
      pad.mission(`Tekrar hoş geldin, ${ctx.store.name || 'kaşif'}!`, `Geçen sefer “${STAGES[saved.stage]}” adımında kalmıştın. Ölçümlerin, puanın ve süren defterinde duruyor.`)
      if (await stoppable(pad.choose('Kaldığın yerden devam et', 'Baştan başla')) === 0) {
        from = saved.stage
        restore(saved)
      }
    }
    if (from < 1) {
      step(0)
      pad.tasks([])
      pad.mission('Görev: dipteki anahtar', 'Bir havuz kurtarma ekibi, dipteki anahtarı lazerle işaretlemek istiyor ama lazer hep ıskalıyor. Işığın suya girince ne yaptığını bulacak, nişanı sen ayarlayacaksın.')
      await stoppable(pad.choose('Göreve başla'))
      say(`${ctx.store.name || 'Arkadaşım'}, bence ekip boşuna uğraşıyor: ışık her zaman dümdüz gider! Lazeri neresi gösteriyorsa ışık oraya varır.`)
      guess = await ask({
        title: 'Önce tahmin et', stem: 'Can diyor ki: “Işık her zaman dümdüz gider!” Lazeri eğik tutup suya doğrultursan ışın suya girince ne yapar?',
        options: ['Bükülür, normale (dik çizgiye) yaklaşır', 'Dümdüz devam eder', 'Bükülür, normalden uzaklaşır', 'Suya hiç girmez, hep yansır'], open: true
      })
      write('optics-lab', { guess }) // Kept for the final sheet if the student goes on later
    }

    if (from < 2) {
      step(1)
      pad.mission('Işığı suya tut', 'Lazeri aç, ışının yolunu görünür yap, sonra açıyı değiştir.', 'Açıyı açıölçerdeki mavi kesikli çizgiden, yani normalden ölçüyoruz.')
      pad.tasks(['Lazeri aç', 'Suya bir damla süt kat', 'Lazerin açısını değiştir', 'Lazeri suya dik tut (0°)'])
      controls('<div class="pd-row"></div>')
      await stoppable(new Promise(resolve => buttons(['Lazeri aç'], resolve)))
      await reach(laser.position.clone().add(spot.set(0, .03, .03)))
      light.on = true
      sfx('click')
      draw()
      retreat()
      pad.tick()
      say('Havadaki ışın görünüyor, sudaki zor seçiliyor. Suya bir damla süt katalım: süt taneleri ışığı saçar ve yolunu gösterir.', 'thinking')
      await stoppable(new Promise(resolve => buttons(['Süt damlat'], resolve)))
      sliders.querySelector('.pd-row').replaceChildren()
      await reach(new T.Vector3(TANK.x + .1, SURFACE + .12, TANK.z + .03))
      sfx('bubble')
      await timeline.tween(1.2, t => {
        light.milk = t
        water.material.color.set(0x9fd3ea).lerp(tint.set(0xeef4f6), t * .35)
        draw()
      })
      retreat()
      pad.tick()
      const start = light.angle
      await until(() => Math.abs(light.angle - start) >= 15)
      pad.tick()
      sfx('take')
      say('Bak, ışın yüzeyde kırılıyor! Ama dur, belki yalnız eğik tutunca oluyordur. Lazeri dik tut.', 'thinking')
      await until(() => light.angle < .5)
      pad.tick()
      sfx('take')
      await timeline.wait(.8)
      sliders = null
      await ask({
        title: 'Neden?', stem: 'Eğik gelen ışık suya girince neden büküldü?',
        options: ['Işık suda havadakinden yavaş gider; ışının önce suya giren yanı yavaşlar ve ışın döner', 'Su ışığı aşağı doğru çeker', 'Işık bükülmedi, gözümüz yanıldı', 'Su ışığın bir kısmını yer, kalanı sapar'],
        why: ['Evet. Işık havada saniyede yaklaşık 300 000 km, suda 225 000 km gider. Hız değişince eğik gelen ışığın yönü de değişir.', 'Su ışığı çekmez; dik tuttuğunda ışın hiç sapmadı.', 'Işının izini açıölçerde gördün, gerçekten büküldü.', 'Biraz ışık soğrulur, ama yön değişiminin nedeni hızdır.'],
        recap: 'Işık havadan suya geçerken yavaşlar. Eğik gelen ışığın bir yanı önce yavaşladığı için ışın döner: buna kırılma denir.'
      })
      await ask({
        title: 'Neden?', stem: 'Lazeri suya dik tutunca ışın neden hiç bükülmedi?',
        options: ['Dik gelen ışığın iki yanı suya aynı anda girer, biri öne geçmez', 'Dik gelince ışık suda yavaşlamaz', 'Dik gelen ışık suya girmez, yansır', 'Lazer dik tutunca güçlenir'],
        why: ['Doğru. Işık yine yavaşlar ama iki yanı birlikte yavaşladığı için yönü değişmez.', 'Yavaşlar; ama iki yanı birlikte yavaşladığı için dönmez.', 'Işığın çoğu suya girdi, dibe kadar gitti.', 'Lazerin gücü yönünü değiştirmez.'],
        recap: 'Kırılma için ışığın eğik gelmesi gerekir. Dik gelen ışık yavaşlar ama yönü değişmez.'
      })
    }

    if (from < 3) {
      step(2)
      pad.mission('Açıları ölç', 'Üç farklı açıda kırılma açısını oku ve “Kaydet”e bas. Ölçümler “Veri” sekmesine yazılır.', 'Açılar arasında en az 10° fark olsun. 0° olmasın.')
      pad.tasks(['Suda 3 farklı açı ölç', 'Suyu zeytinyağıyla değiştir', 'Yağda bir açı ölç'])
      controls('<div class="pd-row"></div>')
      await turnTo(20, .6)
      const kept = []
      await stoppable(new Promise(resolve => buttons(['Kaydet'], () => {
        if (light.angle < 5 || kept.some(angle => Math.abs(angle - light.angle) < 10)) return say('Bu açıya çok yakın bir ölçüm var. Lazeri biraz daha çevir.', 'thinking')
        save()
        sfx('take')
        kept.push(light.angle)
        if (kept.length === 3) resolve()
      })))
      pad.tick()
      say('Tabloya bak: son sütundaki oran hep 1,33 civarında. Peki başka bir sıvıda ne olur?', 'thinking')
      await stoppable(new Promise(resolve => buttons(['Zeytinyağı koy'], resolve)))
      sliders.querySelector('.pd-row').replaceChildren()
      await pourIn('oil')
      pad.tick()
      await stoppable(new Promise(resolve => buttons(['Kaydet'], () => {
        if (light.angle < 5) return say('Eğik tut, yoksa ışın bükülmez.', 'thinking')
        save()
        sfx('take')
        resolve()
      })))
      pad.tick()
      const oilAngle = light.angle
      say(`${degrees(oilAngle)} ile yağda ${degrees(outAngle())}, suda ${degrees(cross(oilAngle, 1, MEDIA.water.n).angle)}. Yağ ışığı daha çok büktü!`, 'thinking')
      await timeline.wait(1.2)
      sliders = null
      await ask({
        title: 'Neden?', stem: 'Suda her açıda sin(geliş) / sin(kırılma) aynı sayıyı verdi: yaklaşık 1,33. Bu sayı neyi anlatır?',
        options: ['Işık havada sudakinden 1,33 kat hızlı gider: suyun kırılma indisi', 'Suyun yoğunluğu 1,33 g/cm³', 'Işık suda 1,33 kat hızlanır', 'Açıölçerin hatası'],
        why: ['Evet. Bu sayıya kırılma indisi denir, n = c / v. Snell yasası: n₁ · sin θ₁ = n₂ · sin θ₂.', 'Suyun yoğunluğu 1 g/cm³; bu sayı ışığın hızıyla ilgili.', 'Tersine: ışık suda yavaşlar.', 'Her açıda aynı sayının çıkması bunun bir yasa olduğunu gösterir.'],
        recap: 'Snell yasası: n₁ · sin θ₁ = n₂ · sin θ₂. Suyun kırılma indisi 1,33; ışık suda havadakinden 1,33 kat yavaştır.'
      })
      await ask({
        title: 'Neden?', stem: 'Aynı açıda ışın yağda sudakinden daha çok büküldü. Neden?',
        options: ['Işık yağda sudakinden de yavaş gider; yağın kırılma indisi daha büyük (1,47)', 'Yağ sudan ağır olduğu için', 'Yağ sarı olduğu için', 'Yağ ışığı yukarı iter'],
        why: ['Evet. İndis büyüdükçe ışık daha çok yavaşlar ve normale daha çok yaklaşır.', 'Yağ sudan hafiftir, suyun üstünde yüzer. Bükülmeyi ağırlık değil, ışığın hızı belirler.', 'Renk, ışığın ne kadar büküleceğini belirlemez.', 'Işık yine aşağı, normale daha yakın gitti.'],
        recap: 'Kırılma indisi büyüdükçe ışık o ortamda daha yavaş gider ve daha çok bükülür. Yağın indisi 1,47, suyunki 1,33.'
      })
    }

    if (from < 4) {
      step(3)
      pad.mission('Işığı suyun içine hapset', 'Su geçirmez bir lambayı tankın içine koydum. Işık şimdi sudan havaya çıkıyor. Açıyı büyüt ve ışığın dışarı çıkamadığı açıyı bul.', 'Su için sınır açı 45° ile 50° arasında.')
      pad.tasks(['Suyu geri koy, lambayı suya daldır', 'Açıyı büyüt, çıkan ışığa bak', 'Işığın dışarı çıkmadığı açıyı bul'])
      light.on = false
      draw()
      await pourIn('water')
      Object.assign(light, { up: true, on: true, angle: 15 })
      sfx('water')
      controls('<div class="pd-row"></div>')
      pad.tick()
      await until(() => light.angle >= 30)
      pad.tick()
      say('Bu sefer ışık normalden uzaklaşıyor! Biraz daha büyüt.', 'thinking')
      await until(() => outAngle() === null)
      save()
      pad.tick()
      sfx('win')
      say(`${degrees(light.angle)}: ışık suyun içinde kaldı! Yüzey ayna gibi oldu.`, 'thinking')
      await timeline.wait(1.4)
      sliders = null
      await ask({
        title: 'Neden?', stem: `Açı sınırı (yaklaşık ${degrees(critical(MEDIA.water.n, 1))}) geçince ışık neden sudan çıkamadı?`,
        options: ['Sudan havaya geçen ışık normalden uzaklaşır; açı büyüyünce kırılan ışın yüzeye yatar, sonra hepsi geri yansır', 'Su ışığı emdi', 'Lambanın ışığı yetmedi', 'Hava ışığı geri itti'],
        why: ['Evet, buna tam yansıma denir. Su için sınır açı 48,8°. Fiber optik kablolar ışığı bu yolla kilometrelerce taşır.', 'Işık kaybolmadı, yansıyıp suyun içinde yoluna devam etti.', 'Küçük açılarda aynı lamba ışığı dışarı çıkardı.', 'Hava ışığı itmez; ışık sınırda kırılamayınca yansır.'],
        recap: 'Işık sudan havaya çıkarken normalden uzaklaşır. Sınır açıyı (su için 48,8°) geçince kırılan ışık kalmaz, hepsi yansır: tam yansıma.'
      })
    }

    if (from < 5) {
      step(4)
      Object.assign(light, { up: false, angle: 15 })
      coin.visible = true
      pad.mission('Görev: dipteki parayı vur', 'Lazer yine havada. Işının tankın dibindeki parayı tam vurması için açıyı ayarla.', 'Lazer parayı gösterse de ışın yüzeyde kırılır. Daha eğik tut.')
      pad.tasks(['Parayı lazerle vur'])
      controls()
      say('Bak, dipte bir para var. Lazeri parayı gösterecek şekilde tut, ışık dümdüz gider, vurur!', 'happy')
      await until(() => hit)
      pad.tick()
      sfx('win')
      say(`Vurdu! Ama lazer parayı göstermiyordu… ${degrees(light.angle)} ile ışın yüzeyde kırılıp paraya indi.`, 'thinking')
      await timeline.wait(1.6)
      sliders = null
      await ask({
        title: 'Can’ı ikna et', stem: 'Can: “Peki havuzun dibindeki bir taşı uzun bir sopayla dürtecek olsan, taşı gördüğün yere mi nişan alırsın?”',
        options: ['Hayır, gördüğüm yerin biraz altına: taştan gelen ışık yüzeyde kırıldığı için taş olduğundan yukarıda görünür', 'Evet, ışık dümdüz gelir, gördüğüm yer gerçek yeridir', 'Gördüğüm yerin üstüne nişan alırım', 'Fark etmez, su sopayı da büker'],
        why: ['Evet! Gözümüz ışığın dümdüz geldiğini sanır. Bu yüzden havuz sığ, suya giren kalem kırık görünür.', 'Az önce gördün: ışın yüzeyde kırıldı, dümdüz gitmedi.', 'Taş olduğundan yukarıda görünür; daha yukarı nişan alırsan ıskalarsın.', 'Sopa bükülmez, yalnız ondan gelen ışık kırılır.'],
        recap: 'Taştan gelen ışık sudan havaya çıkarken kırılır. Gözümüz onu dümdüz gelmiş sanır, bu yüzden taş olduğundan daha yukarıda görünür.'
      })
      sfx('win')
      confetti()
      say('İkna oldum! Işık bir ortamdan ötekine eğik geçerken kırılır. Kurtarma ekibine söyle: lazeri daha eğik tutsunlar!')
    }

    await stoppable(examSection(pad, ask, TESTS.refraction, say))
    step(5)
    const tried = await stoppable(pad.home({
      title: 'Evde dene: kaybolan bozuk para', safe: 'Plastik ya da kalın bir kupa kullan. Lazerle deneme yapma; lazer gözlere zarar verir.',
      steps: ['Boş, ışık geçirmeyen bir kupanın dibine bir bozuk para koy.', 'Başını eğ: paranın kupanın kenarının arkasında kaybolduğu yerde dur.', 'Başını oynatmadan biri kupaya yavaşça su doldursun.', 'Para yeniden görünüyor mu? Sonra bir kalemi yarısına kadar suya daldırıp yandan bak.'],
      ask: 'Para ne zaman göründü? Sence neden?'
    }))
    step(6)
    pad.finish()
    pad.sheet(`<h2>Kanıtladın! Puanın %${pad.score}</h2><p>Işık dümdüz gitmez: suya eğik girerken kırılır, sınır açıyı geçince sudan hiç çıkamaz. Tahminin “${['normale yaklaşır', 'dümdüz gider', 'normalden uzaklaşır', 'hep yansır'][guess]}” idi${guess === 0 ? ', kanıtladın' : '; deney onu değiştirdi'}. ${tried ? 'Gözlemin kaydedildi.' : 'Evde denemeyi unutma.'} Süren ${pad.time}.</p>${pad.table}`, [
      ['Yeniden dene', () => { pad.closeSheet(); start() }], ['Deneylere dön', () => ctx.bus.emit('scene:goto', { to: 'hub' })]
    ])
  }
  function start() {
    stop()
    pad.open()
    chat.reset()
    pad.held(null)
    retreat()
    turn = { x: 0, y: 0 }
    live = true
    run().catch(error => { if (error !== STOP) throw error })
  }
  function stop() {
    live = false
    watch = sliders = null
    timeline.clear()
    for (const reject of stops) reject(STOP)
    stops = []
    hush()
  }
  /** Spoken words do what a click does: "ikinci", "kaydet", "devam". */
  function command(text) {
    const words = fold(text), options = pad.root.querySelectorAll('.pd-options button:not(:disabled), .rf-controls .pd-row button')
    if (text.includes('?') || / (neden|niye|nasil|nedir|mi|mu|ne olur) /.test(words)) return null
    const index = [/ (a|birinci|ilk) /, / (b|ikinci) /, / (c|ucuncu) /, / (d|dorduncu) /].findIndex(pattern => pattern.test(words))
    const option = [...options].find(item => words.includes(fold(item.lastChild.textContent).trim())) ?? (index < 0 ? null : options[index])
    if (option) {
      option.click()
      return 'Tamam.'
    }
    const button = pad.root.querySelector('.pd-row .pd-main, .pd-sheet:not([hidden]) .pd-main, .pd-options ~ .pd-main')
    if (button && / (devam|tamam|anladim) /.test(words)) {
      button.click()
      return 'Devam!'
    }
    return null
  }

  // ---- Mouse: drag to look around -----------------------------------------------------------
  const pointerdown = event => { drag = { x: event.clientX, y: event.clientY, far: 0 } }
  function pointermove(event) {
    mouse.x = event.clientX / innerWidth * 2 - 1
    if (!drag) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    Object.assign(drag, { x: event.clientX, y: event.clientY, far: drag.far + Math.hypot(dx, dy) })
    if (drag.far < SAFE || pad.paused) return
    turn.x = clamp(turn.x + dx * .0044, -2.8, 2.8)
    turn.y = clamp(turn.y + dy * .0036, -.6, .6)
  }
  const pointerup = () => { drag = null }
  function listen(on) {
    const canvas = ctx.renderer.domElement, change = on ? 'addEventListener' : 'removeEventListener'
    canvas[change]('pointerdown', pointerdown)
    window[change]('pointermove', pointermove)
    window[change]('pointerup', pointerup)
    canvas.style.cursor = on ? 'grab' : ''
  }

  return {
    id: 'optics-lab',
    async init(context) {
      ctx = context
      build(await loadKit())
      pad = createLabPad({
        stages: STAGES, theory: THEORY, columns: ['Geçiş', 'Geliş', 'Kırılma', 'sin oranı'], empty: 'Henüz ölçüm yok. “Ölç” adımında dolar.', journal: { id: 'optics-lab', title: 'Işığın kırılması' },
        onPause: value => { if (value) hush() }, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }), onSelect() {}, onStep() {}
      })
      chat = createAsk({
        root: pad.root, command, quiet: hush, say: text => say(text, 'thinking'),
        context: () => ({ step: `Işığın kırılması: ${light.up ? 'su → hava' : 'hava → ' + MEDIA[light.medium].name.toLocaleLowerCase('tr')}, açı ${degrees(light.angle)}, ${outAngle() === null ? 'tam yansıma' : 'çıkış ' + degrees(outAngle())}`, quiz })
      })
    },
    enter() {
      ctx.scene.add(group)
      ctx.scene.background = new T.Color(0xc9ced3)
      fov = ctx.camera.fov
      ctx.camera.fov = FOV
      ctx.camera.updateProjectionMatrix()
      aim.subVectors(LOOK, EYE).normalize()
      document.exitPointerLock?.()
      listen(true)
      start()
    },
    update(dt) {
      const { camera } = ctx, time = performance.now() / 1000
      if (!pad.paused) {
        timeline.update(dt)
        chat.update()
        pad.update(dt)
      }
      look.subVectors(LOOK, EYE).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP, turn.x)
      look.y += Math.tan(turn.y) * Math.hypot(look.x, look.z)
      aim.lerp(look.normalize(), 1 - Math.exp(-gaze(drag) * dt)).normalize()
      camera.position.set(EYE.x + clamp(mouse.x, -1, 1) * .02, EYE.y, EYE.z)
      camera.up.set(0, 1, 0)
      camera.lookAt(spot.copy(camera.position).add(aim))
      camera.updateMatrixWorld()
      if (hand.goal.rest) {
        hand.goal.turn = [0, .1, 0]
        hand.goal.at.set(.3, -.28 + Math.sin(time * 1.4) * .004, -.56).applyMatrix4(camera.matrixWorld)
      }
      left.goal.at.set(-.3, -.75, -.4).applyMatrix4(camera.matrixWorld)
      hand.update(dt, camera)
      left.update(dt, camera)
      const shine = .026 + Math.sin(time * 9) * .003
      dots[0].scale.setScalar(hit ? shine * 1.8 : shine)
      dots[1].scale.setScalar(shine)
      coin.rotation.y = hit ? coin.rotation.y + dt * 2 : 0
      can.root.position.y = 1.42 + Math.sin(time) * .01
      can.update(dt, camera.position)
      if (!live) return
      water.material.opacity = damp(water.material.opacity, .32 + light.milk * .08, 3, dt)
    },
    exit() {
      stop()
      listen(false)
      pad.close()
      ctx.camera.fov = fov
      ctx.camera.updateProjectionMatrix()
      group.removeFromParent()
    },
    dispose() {
      pad.dispose()
      disposeTree(group)
    }
  }
}
const tint = new T.Color()
