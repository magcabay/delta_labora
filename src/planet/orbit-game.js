import * as T from 'three'
import { createCan } from '../core/can.js'
import { confetti } from '../core/confetti.js'
import { EXPERIMENTS } from '../core/contracts.js'
import { hud } from '../core/hud.js'
import { createSign } from '../core/sign.js'
import { sfx } from '../core/sfx.js'
import { hush, narrate } from '../core/speech.js'
import { GUIDES } from '../teacher/concepts.js'
import { createEarth } from './earth.js'
import { ALTITUDE, CIRCLE, EARTH, ESCAPE, GRAVITY_LEFT, advance, groundOf, heightOf, launch, outcome, speedOf } from './orbits.js'
import '../physics/target.css'
import './orbit-game.css'

const UNIT = 10 / EARTH // Scene units per km: the Earth is a ball of radius 10.
const CLOSE = .1 // km/s from the perfect speed that still counts as a circle
const ROUND_TRIP = 9 // s on screen for one full orbit
const DOTS = 420, KEEP = 6
const COLORS = [0xff6b4a, 0xffb13d, 0xb07bff, 0xff7fc4, 0x62d6ff, 0xd8e6f5]
const PLANE = 250 // m/s, an airliner
const { damp, clamp } = T.MathUtils
const tr = (value, digits = 1) => value.toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const round100 = value => tr(Math.round(value / 100) * 100, 0)

const GUESSES = ['Aynen dönmeye devam eder', 'Dümdüz uzaklaşır', "Dünya'ya düşer"]
const GREEN = new T.Color(0x35f09a).multiplyScalar(1.4)
function halo() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), pen = canvas.getContext('2d'), fill = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
  fill.addColorStop(0, 'rgba(255,255,255,1)')
  fill.addColorStop(.12, 'rgba(255,240,200,.85)')
  fill.addColorStop(.4, 'rgba(255,190,110,.18)')
  fill.addColorStop(1, 'rgba(255,160,80,0)')
  pen.fillStyle = fill
  pen.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}

/** A small canvas texture, drawn here so it works offline. */
function drawn(width, height, paint) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  paint(canvas.getContext('2d'), width, height)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}
/** Crinkled gold foil, as on real satellites. */
const foil = () => drawn(256, 256, (g, w, h) => {
  g.fillStyle = '#c8902e'
  g.fillRect(0, 0, w, h)
  let seed = 3
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 260; i++) {
    g.fillStyle = ['#f3c867', '#8a5a14', '#e0a940', '#ffe39a'][i % 4]
    g.globalAlpha = .35
    g.beginPath()
    const x = random() * w, y = random() * h
    g.moveTo(x, y)
    for (let k = 0; k < 4; k++) g.lineTo(x + (random() - .5) * 60, y + (random() - .5) * 60)
    g.fill()
  }
})
/** Solar cells: dark blue squares in a thin silver grid. */
const solar = () => drawn(256, 128, (g, w, h) => {
  g.fillStyle = '#9aa6b4'
  g.fillRect(0, 0, w, h)
  for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) {
    const shade = g.createLinearGradient(0, y * 32, 0, y * 32 + 30)
    shade.addColorStop(0, '#1c3f86')
    shade.addColorStop(1, '#0b1f4a')
    g.fillStyle = shade
    g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28)
  }
})

function createSatellite() {
  const root = new T.Group()
  const gold = new T.MeshPhysicalMaterial({ map: foil(), metalness: .9, roughness: .38, clearcoat: .4, emissive: 0x3a2405, emissiveIntensity: .35 })
  const white = new T.MeshPhysicalMaterial({ color: 0xe6edf5, roughness: .35, clearcoat: .6 })
  const cells = new T.MeshPhysicalMaterial({ map: solar(), metalness: .55, roughness: .18, clearcoat: 1, emissive: 0x0a2a6a, emissiveIntensity: .25 })
  const add = (geometry, material, x, y, z) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    root.add(mesh)
    return mesh
  }
  add(new T.BoxGeometry(.5, .34, .34), gold, 0, 0, 0)
  add(new T.CylinderGeometry(.1, .14, .16, 24).rotateZ(Math.PI / 2), white, -.32, 0, 0)
  add(new T.SphereGeometry(.19, 28, 12, 0, Math.PI * 2, 0, 1.1), white, .1, -.28, 0).rotation.x = Math.PI
  // A second dish and the thruster nozzles.
  add(new T.SphereGeometry(.12, 24, 10, 0, Math.PI * 2, 0, 1.1), white, -.12, .26, 0)
  for (const z of [-.1, .1]) add(new T.ConeGeometry(.035, .08, 16, 1, true).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .9, roughness: .3, side: T.DoubleSide }), -.29, -.12, z)
  for (const side of [-1, 1]) {
    add(new T.BoxGeometry(.04, .04, .24), white, 0, 0, side * .28)
    for (let i = 0; i < 3; i++) add(new T.BoxGeometry(.42, .02, .28), cells, 0, 0, side * (.54 + i * .3))
  }
  // White radiator, star camera, feed horns of the dishes and a whip antenna.
  const dark = new T.MeshStandardMaterial({ color: 0x1b2129, metalness: .4, roughness: .6 }), steel = new T.MeshStandardMaterial({ color: 0xc3cad2, metalness: .9, roughness: .3 })
  add(new T.BoxGeometry(.3, .24, .012), white, .02, 0, .176)
  add(new T.BoxGeometry(.3, .24, .012), white, .02, 0, -.176)
  add(new T.CylinderGeometry(.045, .055, .12, 24).rotateZ(Math.PI / 2 - .5), dark, .22, .2, .08)
  add(new T.CylinderGeometry(.006, .006, .2, 8), steel, .1, -.33, 0)
  add(new T.CylinderGeometry(.022, .014, .04, 16), dark, .1, -.43, 0)
  add(new T.CylinderGeometry(.005, .005, .13, 8), steel, -.12, .41, 0)
  add(new T.CylinderGeometry(.004, .008, .46, 8).rotateZ(-.9), steel, .4, -.16, .1)
  // Frame around every solar panel, and the hinges between them.
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const z = side * (.54 + i * .3)
    for (const x of [-.213, .213]) add(new T.BoxGeometry(.012, .028, .29), steel, x, 0, z)
    for (const x of [-.12, .12]) add(new T.BoxGeometry(.03, .03, .03), steel, x, 0, z - side * .15)
  }
  const lamp = add(new T.SphereGeometry(.04, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(0x5dffa6).multiplyScalar(2) }), .27, .12, 0)
  return { root, lamp }
}

/**
 * "Can'a karşı": launch a satellite sideways, find the speed that keeps it up, then switch
 * gravity off to see what held it. Each game owns the camera and the keyboard.
 * @param {import('../core/contracts.js').SceneContext} ctx
 * @param {object} player
 * @param {object} options
 * @param {() => void} options.leave Called when the game ends
 * @param {object} [options.host] A lab scene that shows the cards and asks why: { card(card), after(shot): Promise, done(right) }
 */
export function createOrbitGame({ camera, bus }, player, { leave, host }) {
  const dialog = document.createElement('dialog')
  dialog.className = host ? 'target orbit hosted' : 'target orbit'
  dialog.setAttribute('aria-label', "Can'a karşı: uyduyu yörüngeye oturt")
  dialog.innerHTML = `
    <div class="tg-score panel"><span>Sen <b>0</b></span><i></i><span><b>0</b> Can</span></div>
    <form class="tg-aim og-aim panel">
      <label><span>Fırlatma hızı</span><strong></strong><small></small>
        <input type="range" min="2" max="13" step="0.1" value="3"></label>
      <button class="btn tg-drop">Fırlat <kbd>Boşluk</kbd></button>
    </form>
    <p class="og-live panel" hidden><strong></strong><span></span></p>
    <div class="og-off panel" hidden><button type="button" class="btn tg-drop">Yerçekimini kapat <kbd>Boşluk</kbd></button></div>
    <section class="tg-card panel" hidden>
      <p class="tg-stars" hidden></p><h2></h2><p class="tg-text"></p><p class="tg-sum"></p>
      <div class="og-guess" hidden></div>
      <div><button type="button" class="btn tg-go"></button><button type="button" class="btn ghost tg-quit">Çık</button></div>
    </section>`
  const $ = selector => dialog.querySelector(selector)
  const card = $('.tg-card'), aim = $('.og-aim'), live = $('.og-live'), off = $('.og-off'), slider = $('input'), guesses = $('.og-guess')
  const [mine, his] = dialog.querySelectorAll('.tg-score b')

  const group = new T.Group()
  const globe = createEarth(10, new T.Vector3(-.62, .5, .6))
  const metal = new T.MeshStandardMaterial({ color: 0xaebccd, metalness: .8, roughness: .3 })
  const glow = new T.MeshBasicMaterial({ color: new T.Color(0xffa63d).multiplyScalar(1.8) })
  // The launch tower on the pole. Its rail points along the horizon.
  const top = ALTITUDE * UNIT, tower = new T.Group()
  tower.position.set(0, 10, 0)
  for (const x of [-.75, -.25]) {
    const leg = new T.Mesh(new T.CylinderGeometry(.05, .07, top + .1, 12), metal)
    leg.position.set(x, top / 2, 0)
    tower.add(leg)
  }
  // Lattice between the legs, a service deck under the rail and the concrete pad.
  const beam = (x1, y1, z1, x2, y2, z2, size = .016) => {
    const from = new T.Vector3(x1, y1, z1), to = new T.Vector3(x2, y2, z2), mesh = new T.Mesh(new T.CylinderGeometry(size, size, from.distanceTo(to), 8), metal)
    mesh.position.lerpVectors(from, to, .5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
    tower.add(mesh)
  }
  for (const z of [-.3, .3]) for (const x of [-.75, -.25]) beam(x, 0, z, x, top - .3, z, .03)
  const floors = Math.max(2, Math.round(top / .5)), step = (top - .3) / floors
  for (let i = 0; i < floors; i++) {
    const low = i * step, high = low + step, [a, b] = i % 2 ? [-.75, -.25] : [-.25, -.75]
    for (const z of [-.3, .3]) { beam(a, low, z, b, high, z); beam(-.75, high, z, -.25, high, z) }
    for (const x of [-.75, -.25]) { beam(x, low, i % 2 ? -.3 : .3, x, high, i % 2 ? .3 : -.3); beam(x, high, -.3, x, high, .3) }
  }
  const deck = new T.Mesh(new T.BoxGeometry(1.1, .05, .8), metal), base = new T.Mesh(new T.CylinderGeometry(1, 1.15, .16, 40), new T.MeshStandardMaterial({ color: 0x8b929a, roughness: .95 }))
  deck.position.set(-.5, top - .3, 0)
  base.position.set(-.5, -.04, 0)
  tower.add(deck, base)
  const rail = new T.Mesh(new T.CylinderGeometry(.24, .24, 1.3, 32, 1, true).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ color: 0x2a3b55, metalness: .7, roughness: .35, side: T.DoubleSide }))
  rail.position.set(-.5, top, 0)
  tower.add(rail)
  for (const x of [-1.1, -.5, .1]) {
    const ring = new T.Mesh(new T.TorusGeometry(.27, .035, 10, 40).rotateY(Math.PI / 2), glow)
    ring.position.set(x, top, 0)
    tower.add(ring)
  }
  const can = createCan()
  can.root.position.set(-2.3, 10.75, 1.5)
  const goal = new T.Mesh(new T.TorusGeometry((EARTH + ALTITUDE) * UNIT, .035, 10, 260), new T.MeshBasicMaterial({ color: new T.Color(0x35f09a).multiplyScalar(1.4), transparent: true }))
  const goalSign = createSign('Hedef: 400 km', { height: .62 })
  goalSign.position.set(-9.6, 8.2, 0)
  goal.add(goalSign)
  const satellite = createSatellite()
  const sun = new T.DirectionalLight(0xfff1dc, 2.6)
  sun.position.set(-14, 16, 22)
  // Trails stay on the screen, so that the shots can be compared.
  const dot = new T.SphereGeometry(.11, 10, 8), node = new T.Object3D()
  const trails = COLORS.map(color => {
    const mesh = new T.InstancedMesh(dot, new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(1.5), transparent: true }), DOTS)
    mesh.frustumCulled = false
    const trail = { mesh, count: 0, sign: null }
    group.add(mesh)
    return trail
  })
  const flash = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: new T.Color(0xffc27a).multiplyScalar(1.6), transparent: true, depthWrite: false }))
  // The Sun rises over the rim of the Earth: a large soft glare far behind the globe.
  const glare = new T.Sprite(new T.SpriteMaterial({ map: halo(), color: 0xffe2a8, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  glare.position.set(-.62, .5, -.6).normalize().multiplyScalar(70)
  glare.scale.setScalar(46)
  group.add(globe.group, tower, can.root, goal, satellite.root, sun, new T.HemisphereLight(0xa8ccff, 0x1c2438, 1.1), flash, glare)
  group.visible = false

  const eye = new T.Vector3(), target = new T.Vector3(), eyeGoal = new T.Vector3(), targetGoal = new T.Vector3()
  const spot = new T.Vector3(), forward = new T.Vector3(), up = new T.Vector3(), upGoal = new T.Vector3()
  /** idle | card | aim | flight | ride | off */
  let phase = 'idle', round = 0, score = [0, 0], misses = 0, shots = 0, run = 0, time = 0
  let body = null, plan = null, speed = 3, pace = 600, flown = 0, spacing = 0, wide = 0, gravity = true, held = 0, boom = 1, fov = 62
  let onGo = null, guess = -1, ring = null, best = null, cheer = 0
  const last = new T.Vector3()

  function setPhase(next) {
    phase = next
    aim.hidden = next !== 'aim'
    card.hidden = next !== 'card'
    off.hidden = next !== 'ride'
    dialog.classList.toggle('riding', next === 'ride')
    goalSign.visible = next !== 'ride'
    live.hidden = next !== 'flight' && next !== 'ride' && next !== 'off'
  }
  function showScore() {
    mine.textContent = score[0]
    his.textContent = score[1]
    $('.tg-score i').textContent = `Tur ${round + 1}/3 · ` + ['Yörünge', 'Tam daire', 'Yerçekimi'][round]
  }
  function showSpeed() {
    speed = Number(slider.value)
    aim.querySelector('strong').textContent = tr(speed) + ' km/s'
    aim.querySelector('small').textContent = `Yolcu uçağının ${Math.round(speed * 1000 / PLANE)} katı`
  }
  function showCard({ title, text, sum = '', stars = 0, go = '', next = null, ask = false }) {
    card.querySelector('h2').textContent = title
    $('.tg-text').textContent = text
    $('.tg-sum').textContent = sum
    $('.tg-sum').hidden = !sum
    $('.tg-stars').hidden = !stars
    $('.tg-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars)
    $('.tg-stars').setAttribute('aria-label', `${stars} yıldız`)
    guesses.hidden = !ask
    if (host) {
      onGo = next
      setPhase('card')
      return host.card({ title, text: sum ? `${text} ${sum}` : text, go, next, ask })
    }
    $('.tg-go').hidden = !go
    $('.tg-go').innerHTML = go + ' <kbd>Boşluk</kbd>'
    onGo = next
    setPhase('card')
  }
  const say = (text, mood) => narrate(can, [{ text, mood }])

  function place() {
    satellite.root.position.set(body.x * UNIT, body.y * UNIT, 0)
    satellite.root.rotation.z = Math.atan2(body.vy, body.vx)
  }
  function reload() {
    body = launch(0)
    plan = null
    gravity = true
    place()
    satellite.root.rotation.z = 0
    satellite.root.visible = true
  }
  function aimAgain() {
    reload()
    wide = 0
    goal.visible = round === 1
    setPhase('aim')
  }

  function fire() {
    if (phase !== 'aim') return
    hush()
    slider.blur()
    plan = outcome(speed)
    body = launch(speed)
    pace = Math.min(plan.period / ROUND_TRIP, plan.kind === 'escape' ? 1100 : 2600)
    if (plan.kind === 'fall') pace = 420
    flown = held = 0
    ring = trails[shots % KEEP]
    ring.mesh.material.color.set(COLORS[shots % KEEP]).multiplyScalar(1.5)
    ring.count = 0
    ring.mesh.count = 0
    ring.mesh.material.opacity = 1
    ring.sign?.removeFromParent()
    ring.sign = null
    for (const trail of trails) if (trail !== ring) trail.mesh.material.opacity = .32
    spacing = 0
    last.set(0, (EARTH + ALTITUDE) * UNIT, 0)
    shots++
    sfx('release')
    sfx('fall', 1.3)
    setPhase('flight')
  }
  function mark() {
    const here = satellite.root.position, gap = here.distanceTo(last)
    if (gap < .34 || ring.count >= DOTS) return
    node.position.copy(here)
    node.updateMatrix()
    ring.mesh.setMatrixAt(ring.count++, node.matrix)
    ring.mesh.count = ring.count
    ring.mesh.instanceMatrix.needsUpdate = true
    last.copy(here)
  }
  /** Speed label where the trail is farthest from the Earth or where it ends. */
  function tag(x, y) {
    ring.sign = createSign(tr(speed) + ' km/s', { height: .6 })
    const far = Math.hypot(x, y) || 1
    ring.sign.position.set(x + x / far * 1.5, y + y / far * .9, .3)
    group.add(ring.sign)
  }

  function finish() {
    const { kind, near, far } = plan, good = kind === 'orbit' && (round === 0 || Math.abs(speed - CIRCLE) <= CLOSE)
    const where = satellite.root.position
    if (kind === 'fall') {
      tag(where.x, where.y)
      boom = 0
      flash.position.copy(where)
      satellite.root.visible = false
      sfx('impact')
    }
    if (!good) {
      misses++
      score[1]++
      can.setMood('happy')
      can.wave(3)
    } else {
      score[0]++
      sfx('win')
      can.setMood('surprised')
      best = { speed, near, far }
    }
    const perfect = good && Math.abs(speed - CIRCLE) <= CLOSE
    if (perfect) {
      // A perfect circle: the target ring lights up gold and the trail glows.
      cheer = 2.6
      goal.visible = true
      ring.mesh.material.color.set(0xffd34d).multiplyScalar(2)
      confetti()
    }
    if (perfect && round === 0) score[0]++ // The second round is won with the same shot.
    showScore()
    hud.headline(kind === 'fall' ? 'DÜŞTÜ!' : kind === 'escape' ? 'UZAYA KAÇTI!' : perfect ? 'TAM DAİRE!' : good ? 'YÖRÜNGEDE!' : 'OVAL OLDU!',
      kind === 'fall' ? `${round100(groundOf(body))} km öteye` : kind === 'escape' ? "Dünya onu tutamadı" : perfect ? 'Uzay İstasyonu da bu hızla dönüyor' : `En uzakta ${round100(far)} km`)
    held = 2.3
    onGo = null
    judge = async () => {
      hud.headline('')
      if (host) {
        phase = 'card'
        try { await host.after({ kind, good, perfect, round, speed }) } catch { return }
      }
      if (good && (perfect || round === 1)) return prepareRide()
      if (good) {
        round = 1
        showScore()
        showCard({
          title: 'Artık düşmüyor!', go: 'Hazırım', next: aimAgain,
          text: `Ama yolu oval: ${round100(near)} km ile ${round100(far)} km arasında gidip geliyor. Şimdi yeşil halkaya oturt, hep 400 km yukarıda kalsın.`
        })
        return say('Bir kere tuttu diye sevinme. Tam daire yapamazsın!', 'stubborn')
      }
      const slow = kind === 'fall' || (kind === 'orbit' && speed < CIRCLE)
      showCard({
        title: kind === 'fall' ? 'Yere düştü' : kind === 'escape' ? 'Uzaya kaçtı' : 'Daire değil, oval',
        text: kind === 'fall' ? `${tr(speed)} km/s ile ${round100(groundOf(body))} km gidebildi. Dünya yuvarlak: yeterince hızlı olursa yer onun altından kıvrılıp kaçar.`
          : kind === 'escape' ? `${tr(speed)} km/s çok fazla. ${tr(ESCAPE)} km/s'yi geçen geri dönmez.`
            : slow ? `Alçalıp ${round100(near)} km'ye indi.` : `En uzakta ${round100(far)} km'ye çıktı.`,
        sum: slow ? 'Daha hızlı dene ↑' : 'Daha yavaş dene ↓',
        go: 'Yeniden dene', next: aimAgain
      })
      say(kind === 'fall' ? 'Düştü işte! Daha hızlı atsan ne değişecek ki?' : kind === 'escape' ? 'Güle güle uydu! Bir daha göremeyiz onu.' : 'Bu ne biçim daire? Yumurtaya benzedi!', 'happy')
    }
  }
  let judge = null

  /** Third round: predict, ride along, switch gravity off. */
  function prepareRide() {
    round = 2
    showScore()
    speed = CIRCLE
    showCard({
      title: 'Yerçekimini kapatırsak?', ask: true,
      text: "Can: “Uydular düşmüyor, çünkü orada yerçekimi yok. Kapatsan da bir şey değişmez!” Sence uydu ne yapar?"
    })
    say('Uydular düşmüyor, çünkü orada yerçekimi yok! Kapatsan da bir şey değişmez.', 'stubborn')
  }
  function ride(choice) {
    guess = choice
    hush()
    sfx('click')
    plan = outcome(CIRCLE)
    body = advance(launch(CIRCLE), plan.period * .74) // Over the sunlit side.
    pace = plan.period / 15
    flown = held = 0
    goal.visible = true
    for (const trail of trails) {
      trail.mesh.visible = false
      if (trail.sign) trail.sign.visible = false
    }
    satellite.root.visible = true
    setPhase('ride')
  }
  function switchOff() {
    if (phase !== 'ride') return
    gravity = false
    flown = 0
    ring = trails[4]
    ring.count = ring.mesh.count = 0
    ring.mesh.visible = true
    ring.mesh.material.opacity = 1
    last.copy(satellite.root.position)
    pace = 620
    sfx('freeze')
    hud.headline('Yerçekimi kapandı', 'g = 0')
    setPhase('off')
  }
  function reveal() {
    hud.headline('')
    const right = guess === 1
    score[right ? 0 : 1]++
    if (!right) misses++
    showScore()
    confetti()
    sfx('win')
    // Two shots to explore cost nothing.
    const stars = 3 - clamp(misses - 2, 0, 2), teacher = Object.hasOwn(GUIDES, EXPERIMENTS.orbit)
    bus.emit('experiment:done', result())
    if (host) {
      phase = 'card'
      return host.done(right)
    }
    showCard({
      stars, title: right ? `Bildin! ${score[0]} – ${score[1]}` : `Dümdüz gitti! ${score[0]} – ${score[1]}`,
      text: `Uyduyu Dünya'nın çevresinde tutan, yerçekimiymiş. 400 km yukarıda yerçekimi hâlâ yerdekinin %${Math.round(GRAVITY_LEFT * 100)}'u. Uydu sürekli düşüyor, ama o kadar hızlı ki yere hiç varamıyor.`,
      go: teacher ? "Can'ı ikna et →" : 'Tamam', next() {
        const data = result()
        end()
        if (teacher) bus.emit('teacher:open', { experimentId: EXPERIMENTS.orbit, result: data })
      }
    })
    say('Demek yerçekimi oradaymış! Uydu hep düşüyormuş da yere yetişemiyormuş.', 'surprised')
  }
  /** Height over time of the student's own orbit. */
  function result() {
    const shot = best ?? { speed: CIRCLE, near: ALTITUDE, far: ALTITUDE }, { period } = outcome(shot.speed), path = launch(shot.speed)
    const graphData = Array.from({ length: 25 }, (_, i) => {
      if (i) advance(path, period / 24)
      return { x: Math.round(period / 24 * i / 60), y: Math.round(heightOf(path)), label: 'Uydu' }
    })
    return {
      experimentId: EXPERIMENTS.orbit, planet: 'earth', g: Math.round(9.82 * GRAVITY_LEFT * 100) / 100,
      measurements: { height: ALTITUDE, speed: shot.speed, circleSpeed: Math.round(CIRCLE * 100) / 100, escapeSpeed: Math.round(ESCAPE * 100) / 100, period: Math.round(period / 60) },
      graphData
    }
  }

  function frame() {
    satellite.root.getWorldPosition(spot)
    upGoal.set(0, 1, 0)
    if (phase === 'ride') {
      // Right behind the satellite, with the curve of the Earth below.
      forward.set(body.vx, body.vy, 0).normalize()
      upGoal.set(body.x, body.y, 0).normalize()
      eyeGoal.copy(spot).addScaledVector(forward, -3.4).addScaledVector(upGoal, 1.25)
      eyeGoal.z += 1.5
      targetGoal.copy(spot).addScaledVector(forward, 2.4).addScaledVector(upGoal, -.2)
      return
    }
    const reach = Math.max(16, wide * 1.25), away = reach / Math.tan(camera.fov * Math.PI / 360)
    const aside = phase === 'card' && camera.aspect > 1.2 ? reach * .42 : 0
    eyeGoal.set(aside, 2.2 + reach * .2, away)
    targetGoal.set(aside, reach * .22, 0)
  }

  function start() {
    if (phase !== 'idle') return
    hud.flying(false)
    hud.toast('', 0)
    if (!dialog.isConnected) document.body.append(dialog)
    run++
    round = misses = shots = 0
    score = [0, 0]
    best = null
    group.visible = true
    for (const trail of trails) {
      trail.mesh.count = trail.count = 0
      trail.mesh.visible = true
      trail.sign?.removeFromParent()
      trail.sign = null
    }
    goal.visible = false
    flash.visible = false
    fov = camera.fov
    camera.fov = 48
    camera.updateProjectionMatrix()
    slider.value = 3
    showSpeed()
    reload()
    wide = 0
    dialog.show()
    showScore()
    const { character } = player
    player.position.set(-3.9, 9.05, 1.6)
    character.root.position.copy(player.position)
    character.root.rotation.set(0, Math.PI * .85, .34)
    character.root.visible = true
    showCard({
      title: 'Uyduyu yörüngeye oturt!', go: 'Hazırım', next: aimAgain,
      text: "Kule 400 km yukarıda, uydu yana doğru fırlıyor. Hangi hızda Dünya'ya düşmeden çevresinde döner? Dene ve bul."
    })
    frame()
    eye.copy(eyeGoal).add({ x: 0, y: 8, z: 26 })
    target.copy(targetGoal)
    up.set(0, 1, 0)
    say('Uzayda yerçekimi yok ki! Nasıl atarsan at, uydu orada öylece durur.', 'stubborn')
    document.activeElement?.blur()
  }
  function end() {
    if (phase === 'idle') return
    run++
    hush()
    setPhase('idle')
    hud.headline('')
    group.visible = false
    camera.up.set(0, 1, 0)
    camera.fov = fov
    camera.updateProjectionMatrix()
    player.character.root.rotation.set(0, 0, 0)
    dialog.close()
    leave()
  }

  function act() {
    if (phase === 'aim') fire()
    else if (phase === 'ride') switchOff()
    else if (phase === 'card' && onGo) {
      sfx('click')
      onGo()
    }
  }
  function keydown(event) {
    if (phase === 'idle' || document.querySelector('dialog:modal')) return
    // In a lab the tablet owns Space, Enter, Escape and the digits; act() comes from there.
    if (host && /^(Space|Enter|Escape|Digit\d)$/.test(event.code)) return
    const step = { ArrowRight: .1, ArrowUp: .1, KeyD: .1, KeyW: .1, ArrowLeft: -.1, ArrowDown: -.1, KeyA: -.1, KeyS: -.1 }[event.code]
    if (event.code === 'Space' || event.code === 'Enter') {
      if (event.target.closest?.('.og-guess')) return // A focused answer is pressed by itself.
      event.preventDefault()
      if (!event.repeat) act()
    } else if (event.code === 'Escape') {
      event.preventDefault()
      end()
    } else if (phase === 'aim' && step) {
      event.preventDefault()
      slider.value = Number(slider.value) + step * (event.shiftKey ? 10 : 1)
      showSpeed()
    } else if (phase === 'card' && !guesses.hidden && /^Digit[123]$/.test(event.code)) ride(Number(event.code.at(-1)) - 1)
  }
  GUESSES.forEach((text, i) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'choice', textContent: text })
    button.prepend(Object.assign(document.createElement('kbd'), { textContent: i + 1 }))
    button.onclick = () => ride(i)
    guesses.append(button)
  })
  slider.oninput = showSpeed
  aim.onsubmit = event => { event.preventDefault(); fire() }
  off.querySelector('button').onclick = switchOff
  $('.tg-go').onclick = () => onGo?.()
  $('.tg-quit').onclick = end
  dialog.addEventListener('cancel', event => event.preventDefault())
  window.addEventListener('keydown', keydown)

  return {
    group,
    get active() { return phase !== 'idle' },
    start, end, act, ride,
    update(dt) {
      if (phase === 'idle') return
      time += dt
      globe.update(dt)
      const flying = phase === 'flight' && !held
      if (flying || phase === 'ride' || phase === 'off' || (phase === 'flight' && plan.kind === 'orbit')) {
        advance(body, dt * pace, gravity)
        flown += dt * pace
        place()
        if (phase !== 'ride') mark()
        const far = Math.hypot(body.x, body.y) * UNIT
        wide = Math.max(wide, Math.min(far, 46))
        live.firstElementChild.textContent = tr(speedOf(body)) + ' km/s'
        live.lastElementChild.textContent = `Yükseklik ${tr(Math.max(0, heightOf(body)), 0)} km`
      }
      if (flying) {
        if (plan.kind === 'fall' && heightOf(body) <= 0) finish()
        else if (plan.kind === 'orbit' && flown >= plan.period) {
          if (plan.far > 700) tag(0, -(plan.far + EARTH) * UNIT)
          finish()
        } else if (plan.kind === 'escape' && Math.hypot(body.x, body.y) * UNIT > 45) finish()
      } else if (phase === 'flight') {
        held -= dt
        if (held <= 0) judge()
      } else if (phase === 'off' && flown > pace * 4.2) reveal()
      boom = Math.min(1, boom + dt / .9)
      flash.visible = boom < 1
      flash.scale.setScalar(.2 + boom * 1.7)
      flash.material.opacity = (1 - boom) ** 2
      goal.material.opacity = .55 + Math.sin(time * 3) * .3
      if (cheer > 0) {
        cheer -= dt
        goal.material.color.setRGB(2.2, 1.7, .4)
        goal.material.opacity = 1
        goal.scale.setScalar(1 + Math.sin(cheer * 12) * .006)
      } else goal.material.color.copy(GREEN)
      glare.material.opacity = .55 + Math.sin(time * .7) * .08
      satellite.lamp.visible = time % 1 < .5
      can.update(dt, camera.position)
      player.character.update(dt, 0, false)
      player.fade(dt)
      frame()
      const k = phase === 'ride' ? 3.4 : 2.4
      eye.lerp(eyeGoal, 1 - Math.exp(-k * dt))
      target.lerp(targetGoal, 1 - Math.exp(-k * dt))
      // The satellite and the labels keep a readable size when the view is wide.
      satellite.root.getWorldPosition(spot)
      const away = eye.distanceTo(spot)
      satellite.root.scale.setScalar(clamp(away / 14, 1, 4.5))
      for (const { sign } of trails) sign?.scale.setScalar(clamp(away / 30, 1, 3))
      goalSign.scale.setScalar(clamp(away / 30, 1, 3))
      for (const axis of ['x', 'y', 'z']) up[axis] = damp(up[axis], upGoal[axis], 3, dt)
      camera.position.copy(eye)
      camera.up.copy(up).normalize()
      camera.lookAt(target)
    },
    dispose() {
      window.removeEventListener('keydown', keydown)
      dialog.remove()
    }
  }
}
