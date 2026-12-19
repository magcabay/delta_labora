import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { hud } from '../core/hud.js'
import { calm } from '../core/motion.js'
import { sfx } from '../core/sfx.js'
import { createSign } from '../core/sign.js'
import { decimal } from './fall.js'
import { faradayResult } from './result.js'
import './panel.css'
import './faraday.css'

/** Experiment id; Akın's teacher already knows it (TOPICS.faraday). */
export const FARADAY = 'faraday'

const SIZE = 1.8, HIGH = 2.3 // cage: width and depth, height in metres
const LIFT = .34 // the tyres hold the cage this high
const SPHERE = { y: 4.35, radius: .45 } // the high-voltage sphere hangs above the middle of the cage
const FIELD = 480 // kV/m inside the plastic cabin: about 1 MV across 2 m of air
const DOOR = .3 // half the width of the opening in the front of the cage
const ARM = SPHERE.y + SPHERE.radius + .18 // height of the arm that holds the sphere

/** The rounds, in order. field: what the sensor inside reads, in kV/m. */
export const ROUNDS = [
  { id: 'plastic', name: 'Plastik kabin', field: FIELD, metal: false },
  { id: 'tyres', name: 'Lastikli metal kafes', field: 0, metal: true, tyres: true },
  { id: 'cage', name: 'Lastiksiz metal kafes', field: 0, metal: true },
  { id: 'final', name: 'Final: kafesin içinde sen', field: 0, metal: true, student: true }
]

/** What Can says in the lesson. Written here, not in lines.json, so it stays in src/physics. */
export const CAN_LINES = {
  claim: 'Yıldırımda araba seni lastikleri sayesinde korur! Lastik elektriği geçirmez, bitti gitti.',
  plastic: 'Hadi deneyelim. Önce plastik kabin: içine öğrenci yerine elektrik alanını ölçen bir sensör koyduk. Kolu çek!',
  plasticDone: 'Sensör kırmızı yandı. Plastik kabin korumadı. Ama arabanın lastikleri var, asıl koruyan onlar!',
  tyres: 'Şimdi lastikli metal kafes. Kolu çek, lastiklerin gücünü gör!',
  tyresDone: 'Gördün mü, sensör yeşil! Lastikler!',
  cage: 'Peki lastikleri söküp kafesi doğrudan yere koyarsak? Kolu bir daha çek.',
  cageDone: 'Yine mi yeşil? Lastik yokken de içerisi güvende kaldı…',
  final: 'Son tur: bu sefer kafese sen gir. Kolu çek, ben dışarıdan izliyorum!',
  finalDone: 'Yıldırım çevrende çaktı ama sana hiçbir şey olmadı!',
  explain: 'Demek ki koruyan lastik değil mi? Peki yük nereye gitti? Bunu bana sen anlatacaksın.'
}

// One strike, in seconds from pulling the lever.
const CHARGE = .9 // the sphere charges, the room goes dark
const GAPS = [0, .4, .8] // flashes after the charge: at most 3 a second, for light-sensitive students
const FLASH = .12 // how long one bolt stays visible
const AFTER = 1.9 // from the last flash to the end: the result stands in big type
const DARK = .3 // exposure of the darkened room, as a share of the normal one

/** Straight pieces through the given points; a lightning bolt is never smooth. */
class Polyline extends T.Curve {
  constructor(points) {
    super()
    this.points = points
  }
  getPoint(t, out = new T.Vector3()) {
    const n = this.points.length - 1, at = Math.min(n - 1e-6, Math.max(0, t) * n), i = Math.floor(at)
    return out.copy(this.points[i]).lerp(this.points[i + 1], at - i)
  }
}

const random = (low, high) => low + Math.random() * (high - low)

/** Midpoint displacement: each halving shifts the middle sideways, less and less. */
function jagged(from, to, rough = .14, depth = 5) {
  let points = [from.clone(), to.clone()]
  let reach = from.distanceTo(to) * rough
  for (let level = 0; level < depth; level++) {
    const next = [points[0]]
    for (let i = 1; i < points.length; i++) {
      const middle = points[i - 1].clone().lerp(points[i], .5)
      middle.x += random(-reach, reach)
      middle.y += random(-reach, reach) * .4
      middle.z += random(-reach, reach)
      next.push(middle, points[i])
    }
    points = next
    reach /= 2
  }
  return points
}

/** Axis-aligned bar between two corners, for the cage. */
function bar(x1, y1, z1, x2, y2, z2, thick = .035) {
  return new T.BoxGeometry(Math.abs(x2 - x1) + thick, Math.abs(y2 - y1) + thick, Math.abs(z2 - z1) + thick)
    .translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2)
}

/** The metal cage, standing on its own floor point; the door opening faces -Z. */
function cageGeometry() {
  const half = SIZE / 2, step = SIZE / 6, parts = []
  const along = Array.from({ length: 7 }, (_, i) => -half + i * step)
  const rings = [.05, .45, .85, 1.25, 1.65, 2.05, HIGH]
  for (const a of along) {
    parts.push(bar(a, 0, half, a, HIGH, half), bar(-half, 0, a, -half, HIGH, a), bar(half, 0, a, half, HIGH, a))
    if (Math.abs(a) > DOOR + .01 || Math.abs(Math.abs(a) - DOOR) < .01) parts.push(bar(a, 0, -half, a, HIGH, -half))
    parts.push(bar(a, HIGH, -half, a, HIGH, half), bar(-half, HIGH, a, half, HIGH, a)) // roof grid
  }
  for (const y of rings) {
    parts.push(bar(-half, y, half, half, y, half), bar(-half, y, -half, -half, y, half), bar(half, y, -half, half, y, half))
    if (y > 2) parts.push(bar(-half, y, -half, half, y, -half))
    else parts.push(bar(-half, y, -half, -DOOR, y, -half), bar(DOOR, y, -half, half, y, -half))
  }
  // A heavier frame along the bottom edge.
  parts.push(bar(-half, .02, -half, -DOOR, .02, -half, .07), bar(DOOR, .02, -half, half, .02, -half, .07),
    bar(-half, .02, half, half, .02, half, .07), bar(-half, .02, -half, -half, .02, half, .07), bar(half, .02, -half, half, .02, half, .07))
  const merged = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return merged
}

/** Small screen with the sensor's reading. */
function createReadout() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const pen = canvas.getContext('2d'), map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return {
    map,
    show(text, color) {
      pen.fillStyle = '#071722'
      pen.fillRect(0, 0, 256, 128)
      pen.font = '600 30px Inter, sans-serif'
      pen.textAlign = 'center'
      pen.fillStyle = '#7fa6c0'
      pen.fillText('E (kV/m)', 128, 40)
      pen.font = '700 52px ui-monospace, Consolas, monospace'
      pen.fillStyle = color
      pen.fillText(text, 128, 102)
      map.needsUpdate = true
    }
  }
}

/**
 * Faraday's cage, the lightning show of Issue #7. A sphere at about 1 million volts
 * hangs above a cabin; the lever sends an artificial bolt into it. Rounds: a plastic
 * cabin, a metal cage on tyres, a metal cage on the ground and, last, the student
 * inside the cage. A sensor inside reads the electric field: red in the plastic
 * cabin, green in the metal cage with or without tyres.
 * @param {object} options
 * @param {{x:number, z:number}} options.at Middle of the cage, on the floor (world)
 * @param {ReturnType<typeof import('./stage.js').createStage>} options.stage
 * @param {import('three').WebGLRenderer} options.renderer Its exposure darkens the room during a strike
 * @param {{done: Function, explain: Function}} options.report Called with the experiment result
 */
export function createFaradayExperiment({ at, stage, renderer, report }) {
  const group = new T.Group()
  group.position.set(at.x, 0, at.z)

  // Ground plate under the cage and a cable to an earth rod at the wall behind it.
  const steel = new T.MeshStandardMaterial({ color: 0x5d6b7c, metalness: .8, roughness: .45 })
  const plate = new T.Mesh(new T.BoxGeometry(SIZE + .5, .03, SIZE + .5), steel)
  plate.position.y = .015
  plate.receiveShadow = true
  const rod = new T.Mesh(new T.CylinderGeometry(.05, .05, .6, 16), new T.MeshStandardMaterial({ color: 0xc8813f, metalness: .9, roughness: .3 }))
  rod.position.set(1.15, .3, 2.25)
  const earthGlow = new T.Color(.4, 1, .35)
  const cable = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(SIZE / 2 + .2, .04, SIZE / 2 + .2), new T.Vector3(1.05, .03, 1.6), new T.Vector3(1.15, .05, 2.2), new T.Vector3(1.15, .45, 2.25)
  ]), 30, .028, 8), new T.MeshStandardMaterial({ color: 0x4aa04a, roughness: .5, emissive: earthGlow, emissiveIntensity: 0 }))
  const earthSign = createSign('TOPRAK', { height: .16 })
  earthSign.position.set(1.15, .85, 2.2)
  earthSign.rotation.y = Math.PI
  group.add(plate, rod, cable, earthSign)

  // The cage itself. It lifts onto tyres in round 2.
  const metal = new T.MeshStandardMaterial({ color: 0xb8c4d2, metalness: .9, roughness: .3, emissive: new T.Color(.55, .45, 1), emissiveIntensity: 0 })
  const cage = new T.Group()
  const bars = new T.Mesh(cageGeometry(), metal)
  bars.castShadow = true
  cage.add(bars)
  const rubber = new T.MeshStandardMaterial({ color: 0x1b1d22, roughness: .85 })
  const hub = new T.MeshStandardMaterial({ color: 0x9aa6b4, metalness: .8, roughness: .3 })
  const tyres = new T.Group()
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const tyre = new T.Mesh(new T.TorusGeometry(.13, .065, 12, 28).rotateY(Math.PI / 2), rubber)
      const rim = new T.Mesh(new T.CylinderGeometry(.08, .08, .07, 20).rotateZ(Math.PI / 2), hub)
      tyre.position.set(x * (SIZE / 2 - .25), .195, z * (SIZE / 2 - .25))
      rim.position.copy(tyre.position)
      tyre.castShadow = true
      tyres.add(tyre, rim)
    }
  }
  tyres.visible = false
  group.add(cage, tyres)

  // The plastic cabin of round 1: clear walls, nothing conducts.
  const plastic = new T.Mesh(new T.BoxGeometry(SIZE, HIGH, SIZE).translate(0, HIGH / 2, 0),
    new T.MeshPhysicalMaterial({ color: 0xd8ecff, roughness: .12, transparent: true, opacity: .26, depthWrite: false, side: T.DoubleSide }))
  const edges = new T.LineSegments(new T.EdgesGeometry(plastic.geometry), new T.LineBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: .8 }))
  plastic.add(edges)
  group.add(plastic)

  // The sensor in the middle of the cabin: a lamp and a reading, facing the student.
  const sensor = new T.Group()
  const lampOff = new T.Color(0x3a4b5c), lampRed = new T.Color(1, .12, .08).multiplyScalar(3), lampGreen = new T.Color(.15, 1, .45).multiplyScalar(2.4)
  const lamp = new T.Mesh(new T.SphereGeometry(.06, 20, 14), new T.MeshBasicMaterial({ color: lampOff }))
  const readout = createReadout()
  const box = new T.Mesh(new T.BoxGeometry(.3, .22, .12), new T.MeshStandardMaterial({ color: 0xe3e9f0, roughness: .4 }))
  const screen = new T.Mesh(new T.PlaneGeometry(.24, .12), new T.MeshBasicMaterial({ map: readout.map }))
  const stand = new T.Mesh(new T.CylinderGeometry(.025, .12, .95, 16).translate(0, .475, 0), steel)
  box.position.y = 1.06
  screen.position.set(0, 1.06, -.061)
  screen.rotation.y = Math.PI
  lamp.position.y = 1.23
  sensor.add(stand, box, screen, lamp)
  group.add(sensor)

  // The high-voltage tower: a column of insulators, an arm and the sphere over the cage.
  const tower = new T.Group()
  const porcelain = new T.MeshStandardMaterial({ color: 0xece6da, roughness: .35 })
  const foot = new T.Mesh(new T.BoxGeometry(.7, .3, .7), steel)
  foot.position.set(1.9, .15, .6)
  tower.add(foot)
  for (let y = .4; y < ARM - .25; y += .26) {
    const disc = new T.Mesh(new T.CylinderGeometry(.2, .23, .09, 28), porcelain)
    disc.position.set(1.9, y, .6)
    disc.castShadow = true
    tower.add(disc)
  }
  const core = new T.Mesh(new T.CylinderGeometry(.08, .08, ARM - .3, 16), porcelain)
  core.position.set(1.9, (ARM + .3) / 2, .6)
  const reach = Math.hypot(1.9, .6)
  const arm = new T.Mesh(new T.BoxGeometry(.09, .09, reach), hub)
  arm.position.set(.95, ARM, .3)
  arm.rotation.y = Math.atan2(1.9, .6)
  const hanger = new T.Mesh(new T.CylinderGeometry(.03, .03, ARM - SPHERE.y - SPHERE.radius + .05, 10), hub)
  hanger.position.set(0, (ARM + SPHERE.y + SPHERE.radius) / 2, 0)
  const chrome = new T.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 1, roughness: .12, emissive: new T.Color(.6, .5, 1), emissiveIntensity: 0 })
  const sphere = new T.Mesh(new T.SphereGeometry(SPHERE.radius, 40, 28), chrome)
  sphere.position.set(0, SPHERE.y, 0)
  sphere.castShadow = true
  tower.add(core, arm, hanger, sphere)
  const warning = createSign('YÜKSEK GERİLİM\n1.000.000 V', { height: .16, color: '#1d1600', background: '#ffc93cee', border: '#1d1600' })
  warning.position.set(1.9, 1.45, .6 - .27)
  warning.rotation.y = Math.PI
  tower.add(warning)
  group.add(tower)

  // The control desk with the lever, beside where the student waits.
  const desk = new T.Group()
  desk.position.set(-1.75, 0, -1.2)
  const body = new T.Mesh(new T.BoxGeometry(.8, .95, .5).translate(0, .475, 0), new T.MeshStandardMaterial({ color: 0x31465f, roughness: .5 }))
  body.castShadow = true
  const top = new T.Mesh(new T.BoxGeometry(.84, .04, .54), steel)
  top.position.y = .97
  const pivot = new T.Group()
  pivot.position.set(.18, .99, 0)
  pivot.rotation.x = .6 // at rest it leans away from the student
  const handle = new T.Mesh(new T.CylinderGeometry(.02, .02, .38, 10).translate(0, .19, 0), hub)
  const knob = new T.Mesh(new T.SphereGeometry(.05, 16, 12), new T.MeshStandardMaterial({ color: 0xe0352b, roughness: .35 }))
  knob.position.y = .4
  pivot.add(handle, knob)
  const ready = new T.Mesh(new T.BoxGeometry(.08, .02, .08), new T.MeshBasicMaterial({ color: new T.Color(.2, .8, 1).multiplyScalar(2) }))
  ready.position.set(-.2, .995, 0)
  desk.add(body, top, pivot, ready)
  group.add(desk)

  // The bolt: a bright core inside a violet glow. The bloom makes both shine.
  const boltCore = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: new T.Color(.9, .85, 1).multiplyScalar(6) }))
  const boltGlow = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({
    color: new T.Color(.5, .35, 1).multiplyScalar(2.2), transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false
  }))
  boltCore.visible = boltGlow.visible = false
  boltCore.frustumCulled = boltGlow.frustumCulled = false
  const flashLight = new T.PointLight(0xb9a8ff, 0, 0, 2) // Always in the scene, so a strike does not recompile shaders.
  flashLight.position.set(0, 3.3, -.4)
  group.add(boltCore, boltGlow, flashLight)

  const panel = document.createElement('dialog')
  panel.className = 'lab-panel faraday-panel'
  panel.setAttribute('aria-labelledby', 'faraday-title')
  panel.innerHTML = `
    <header>
      <h2 id="faraday-title">Yıldırım Kafesi</h2>
      <span class="pill lp-place">1 milyon volt</span>
    </header>
    <p class="lp-hint" role="status"></p>
    <p class="fd-claim">Can'ın iddiası: <b>“Yıldırımda araba seni lastikleri sayesinde korur!”</b></p>
    <dl class="lp-vars">
      <div><dt>Değişen</dt><dd>Kabin</dd></div>
      <div><dt>Sabit</dt><dd>1 MV yıldırım, aynı sensör</dd></div>
      <div><dt>Ölçülen</dt><dd>İçerideki alan E</dd></div>
    </dl>
    <ol class="fd-rounds">
      ${ROUNDS.map(round => `<li data-round="${round.id}"><span>${round.name}</span><b>–</b></li>`).join('')}
    </ol>
    <button type="button" class="btn lp-drop">Kolu Çek <kbd>Boşluk</kbd></button>
    <button type="button" class="btn ghost fd-next" hidden></button>
    <div class="lp-actions">
      <button type="button" class="btn lp-explain" hidden>Hocaya Anlat →</button>
      <button type="button" class="btn ghost lp-close">Deneyden Çık <kbd>Esc</kbd></button>
    </div>`
  const $ = selector => panel.querySelector(selector)
  const lever = $('.lp-drop'), nextButton = $('.fd-next'), explainButton = $('.lp-explain')

  // The camera looks from inside the room towards the front wall, past the student at the desk.
  const ANGLE = { eye: { x: -2.4, y: 2.8, z: -6 }, look: { x: -1.5, y: 2, z: 0 } }
  const CLOSE = { eye: { x: -1.7, y: 2.4, z: -4.8 }, look: { x: -1, y: 1.6, z: 0 } }
  const STAND = { x: at.x - 1.75, z: at.z - 1.75 }
  const INSIDE = { x: at.x, z: at.z + .25 } // facing the camera, in the middle of the cage

  /** Sensor readings, by round id. */
  const fields = {}
  const waiting = []
  let index = 0, active = false, reported = false
  let strike = null // { time, round, next, fired, shown } while the lightning runs
  let lift = 0, dark = 0, glow = 0, inside = false
  const base = { exposure: renderer.toneMappingExposure }

  const round = () => ROUNDS[index]
  const result = () => faradayResult(fields)

  function notify() {
    for (let i = waiting.length - 1; i >= 0; i--) {
      if (waiting[i].test()) waiting.splice(i, 1)[0].resolve()
    }
  }
  const until = test => new Promise(resolve => {
    if (test()) resolve()
    else waiting.push({ test, resolve })
  })

  const reading = value => decimal(value, 1)

  function hint() {
    const { id } = round(), done = Number.isFinite(fields[id])
    if (strike) return 'Yüksek gerilim yükleniyor…'
    if (!done) {
      if (id === 'plastic') return 'Plastik kabinin içinde öğrenci yerine elektrik alanını ölçen bir sensör var. Kolu çek ve sensörü izle.'
      if (id === 'tyres') return 'Şimdi metal kafes, dört lastiğin üstünde. Sensör yine içeride. Kolu çek.'
      if (id === 'cage') return 'Lastikler söküldü: metal kafes doğrudan toprak plakasının üstünde. Kolu çek.'
      return 'Bu sefer kafesin içinde sen varsın. Kolu çek ve izle.'
    }
    if (id === 'plastic') return `Sensör kırmızı: plastik kabinin içinde ${reading(fields.plastic)} kV/m. Plastik korumadı.`
    if (id === 'tyres') return 'Sensör yeşil: içeride alan yok. Can "lastikler" diyor. Lastikleri sökersek ne olur?'
    if (id === 'cage') return 'Lastik yokken de sensör yeşil kaldı. Peki koruyan ne? İstersen önce kafese sen gir.'
    return 'Yıldırım çevrende çaktı ama içeride hiçbir şey hissetmedin. Neden? Bunu Can\'a anlat.'
  }

  function render() {
    $('.lp-hint').textContent = hint()
    for (const [i, { id }] of ROUNDS.entries()) {
      const item = $(`li[data-round="${id}"]`), value = fields[id], done = Number.isFinite(value)
      item.classList.toggle('current', i === index)
      item.classList.toggle('danger', done && value > 0)
      item.classList.toggle('safe', done && value === 0)
      item.querySelector('b').textContent = !done ? '–' : id === 'final' ? 'güvende' : `${reading(value)} kV/m`
    }
    const done = Number.isFinite(fields[round().id])
    lever.disabled = strike !== null
    lever.firstChild.textContent = done ? 'Kolu Tekrar Çek ' : 'Kolu Çek '
    const following = ROUNDS[index + 1]
    nextButton.hidden = !done || !following
    nextButton.disabled = strike !== null
    if (following) nextButton.textContent = `Sonraki tur: ${following.name} →`
    nextButton.classList.toggle('next', done && Boolean(following))
    explainButton.hidden = !result()
    explainButton.disabled = strike !== null
    explainButton.classList.toggle('next', !explainButton.hidden && !following)
  }

  /** Puts up the cabin of a round: plastic, or the metal cage on or off its tyres. */
  function setup() {
    const { metal: isMetal, tyres: onTyres, student } = round()
    plastic.visible = !isMetal
    cage.visible = isMetal
    tyres.visible = Boolean(onTyres)
    sensor.visible = !student
    lamp.material.color.copy(lampOff)
    readout.show('–', '#7fa6c0')
    if (active) standStudent()
  }

  function standStudent() {
    inside = Boolean(round().student)
    stage.open(at, inside ? INSIDE : STAND, inside ? CLOSE : ANGLE)
  }

  /** The paths of one flash, in the group's own space. */
  function paths() {
    const { metal: isMetal, tyres: onTyres, student } = round()
    const roof = (isMetal ? HIGH + (onTyres ? LIFT : 0) : HIGH) + .02
    const from = new T.Vector3(random(-.08, .08), SPHERE.y - SPHERE.radius, random(-.08, .08))
    const hit = new T.Vector3(random(-.45, .45), roof, random(-.45, .45))
    const main = jagged(from, hit)
    const list = [main]
    if (!isMetal) {
      // Plastic does not carry the charge away: the bolt goes on through the cabin, past the sensor.
      const by = new T.Vector3(random(.12, .3), 1.15, random(-.2, .2))
      const floor = new T.Vector3(random(.25, .6), .03, random(-.5, .5))
      main.push(...jagged(hit, by, .12, 4).slice(1), ...jagged(by, floor, .12, 4).slice(1))
    }
    if (onTyres) {
      // From a bottom corner of the raised cage, a spark jumps past the tyre to the plate.
      const sx = Math.random() < .5 ? -1 : 1, sz = Math.random() < .5 ? -1 : 1
      list.push(jagged(new T.Vector3(sx * SIZE / 2, LIFT, sz * SIZE / 2), new T.Vector3(sx * (SIZE / 2 + .22), .03, sz * (SIZE / 2 + .22)), .2, 3))
    }
    if (student) {
      // In the final the bolts strike all around the student.
      for (let i = 0; i < 2; i++) {
        const corner = new T.Vector3((Math.random() < .5 ? -1 : 1) * SIZE / 2, HIGH * random(.55, 1), (Math.random() < .5 ? -1 : 1) * SIZE / 2)
        list.push(jagged(from, corner, .16))
      }
    }
    for (let i = 0; i < 2; i++) {
      const start = main[8 + Math.floor(Math.random() * 14)]
      const end = start.clone().add(new T.Vector3(random(-.7, .7), random(-.8, -.3), random(-.7, .7)))
      list.push(jagged(start, end, .25, 3))
    }
    return list
  }

  /** A new bolt for every flash; core and glow follow the same paths. */
  function shapeBolt() {
    const list = paths().map(points => new Polyline(points))
    const build = radius => {
      const tubes = list.map(curve => new T.TubeGeometry(curve, curve.points.length * 2, radius, 5, false))
      const merged = mergeGeometries(tubes)
      for (const tube of tubes) tube.dispose()
      return merged
    }
    boltCore.geometry.dispose()
    boltGlow.geometry.dispose()
    boltCore.geometry = build(.016)
    boltGlow.geometry = build(.06)
  }

  function fire(k) {
    shapeBolt()
    flashLight.intensity = 260
    sfx('release')
    if (k === 0) {
      sfx('impact')
      if (!calm()) stage.shake()
      const { field } = round()
      lamp.material.color.copy(field > 0 ? lampRed : lampGreen)
      readout.show(reading(field), field > 0 ? '#ff5a4a' : '#5ff0b0')
    }
    if (round().metal) glow = 1
  }

  /** The student pulls the lever. Only while the panel is open. */
  function pull() {
    if (!active || strike) return
    strike = { time: 0, round: round().id, next: 0, fired: -1, shown: false }
    lamp.material.color.copy(lampOff)
    readout.show('…', '#7fa6c0')
    hud.cinema(true)
    sfx('fall', CHARGE) // the hum of the charging sphere
    render()
  }

  const gaps = () => calm() ? [0] : GAPS
  const length = () => CHARGE + gaps().at(-1) + AFTER

  function finish() {
    const { round: id } = strike
    strike = null
    fields[id] = ROUNDS.find(entry => entry.id === id).field
    hud.headline('')
    hud.cinema(false)
    const done = result()
    if (done && !reported) {
      reported = true
      report.done(done)
    }
    render()
    notify()
  }

  /** Stops a strike half way, e.g. when the panel closes; nothing is measured. */
  function abort() {
    if (!strike) return
    strike = null
    hud.headline('')
    hud.cinema(false)
    boltCore.visible = boltGlow.visible = false
    flashLight.intensity = 0
  }

  function keydown(event) {
    if (!active || event.repeat) return
    if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault()
      pull()
    } else if (event.code === 'Escape') {
      event.preventDefault()
      close()
    }
  }

  /** Moves on to a later round; going back is not needed. */
  function go(id) {
    const to = ROUNDS.findIndex(entry => entry.id === id)
    if (to <= index || strike) return
    index = to
    setup()
    render()
  }

  function open() {
    if (active) return
    if (!panel.isConnected) document.body.append(panel)
    active = true
    base.exposure = renderer.toneMappingExposure
    standStudent()
    panel.show() // An open dialog pauses walking and releases the mouse.
    hud.steps(1)
    render()
    lever.focus()
  }

  function close() {
    if (!active) return
    abort()
    active = false
    // The student steps out of the cage before walking again.
    if (inside) stage.open(at, STAND, ANGLE)
    inside = false
    stage.close()
    panel.close()
    dark = 0
    renderer.toneMappingExposure = base.exposure
  }

  lever.onclick = pull
  nextButton.onclick = () => ROUNDS[index + 1] && go(ROUNDS[index + 1].id)
  $('.lp-close').onclick = close
  explainButton.onclick = () => {
    const done = result()
    if (!done || strike) return
    close()
    report.explain(done)
  }
  window.addEventListener('keydown', keydown)
  setup()

  return {
    group,
    get active() { return active },
    get striking() { return strike !== null },
    get round() { return round().id },
    /** True once the sensor has measured in that round. */
    has: id => Number.isFinite(fields[id]),
    /** Resolves when the round has been measured. */
    struck: id => until(() => Number.isFinite(fields[id])),
    open, close,
    /** Pulls the lever, as the button does. Only while the panel is open. */
    strike: pull,
    go,
    /** Back to round 1 with no readings, for a new lesson. A sent result stays sent. */
    reset() {
      close()
      for (const id of Object.keys(fields)) delete fields[id]
      waiting.length = 0
      index = 0
      setup()
      render()
    },
    /** World boxes the student cannot walk through: cage, tower foot and desk. */
    colliders() {
      const box = (x, z, w, d, height) => ({ minX: at.x + x - w / 2, maxX: at.x + x + w / 2, minZ: at.z + z - d / 2, maxZ: at.z + z + d / 2, height })
      return [box(0, 0, SIZE + .1, SIZE + .1, HIGH + LIFT + .05), box(1.9, .6, .7, .7, ARM + .1), box(-1.75, -1.2, .84, .54, 1)]
    },
    update(dt) {
      // The cage rides up onto the tyres or down onto the plate.
      const goal = round().tyres ? LIFT : 0
      lift = T.MathUtils.damp(lift, goal, 5, dt)
      if (Math.abs(lift - goal) < .001) lift = goal
      cage.position.y = lift
      sensor.position.y = round().metal ? lift : 0
      pivot.rotation.x = T.MathUtils.damp(pivot.rotation.x, strike ? -.75 : .6, 9, dt) // pulled towards the student
      ready.visible = !strike
      glow = Math.max(0, glow - dt / .7)
      metal.emissiveIntensity = glow * 3
      cable.material.emissiveIntensity = Math.max(cable.material.emissiveIntensity - dt / .9, 0)
      flashLight.intensity *= Math.exp(-dt * 14)
      let sphereGlow = Math.max(0, chrome.emissiveIntensity - dt * 2)
      let darkGoal = 0
      if (strike) {
        strike.time += dt
        const t = strike.time, list = gaps(), end = length()
        if (t < CHARGE) sphereGlow = 1.4 * t / CHARGE
        darkGoal = t < end - .6 ? 1 : 0
        while (strike.next < list.length && t >= CHARGE + list[strike.next]) {
          strike.fired = strike.next
          fire(strike.next++)
          cable.material.emissiveIntensity = 2.5
        }
        const sinceFlash = strike.fired < 0 ? Infinity : t - CHARGE - list[strike.fired]
        boltCore.visible = boltGlow.visible = sinceFlash < FLASH
        if (!strike.shown && t >= CHARGE + list.at(-1) + .3) {
          strike.shown = true
          const { field, student } = ROUNDS.find(entry => entry.id === strike.round)
          if (student) hud.headline('İçerisi güvenli!', 'Yıldırım kafesin dışında kaldı')
          else if (field > 0) hud.headline('Sensör kırmızı!', `İçeride ${reading(field)} kV/m · Plastik korumadı`)
          else hud.headline('Sensör yeşil!', 'İçeride 0 kV/m · Kafesin içi güvende')
        }
        if (t >= end) finish()
      } else boltCore.visible = boltGlow.visible = false
      chrome.emissiveIntensity = sphereGlow
      // The hall goes dark while the sphere charges and the bolts fall.
      if (darkGoal || dark > 0) {
        dark = T.MathUtils.damp(dark, darkGoal, darkGoal ? 6 : 3, dt)
        if (!darkGoal && dark < .005) dark = 0
        renderer.toneMappingExposure = base.exposure * (1 - (1 - DARK) * dark)
      }
    },
    dispose() {
      close()
      window.removeEventListener('keydown', keydown)
      panel.remove()
      boltCore.geometry.dispose()
      boltGlow.geometry.dispose()
      readout.map.dispose()
    }
  }
}
