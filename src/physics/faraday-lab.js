import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createCan } from '../core/can.js'
import { confetti } from '../core/confetti.js'
import { calm, gaze } from '../core/motion.js'
import { disposeTree } from '../core/room.js'
import { sfx } from '../core/sfx.js'
import { createSign } from '../core/sign.js'
import { hush, narrate } from '../core/speech.js'
import { createAsk } from '../chem/ask.js'
import { createHand } from '../chem/hand.js'
import { STOP, createTimeline, loadKit, inView } from '../chem/kit.js'
import { createLabPad } from '../chem/labpad.js'
import { drawBriefing } from '../chem/briefing.js'
import { createLabRoom } from '../chem/lab-room.js'
import { remind, teach } from '../chem/lesson.js'
import { ROOM_SPOTS, createStations } from '../chem/stations.js'
import { GUIDES, fold } from '../teacher/concepts.js'
import { standard } from './circuit-parts.js'
import { faradayResult } from './result.js'
import { TESTS, examSection } from '../chem/exam.js'
import { save } from '../core/journal.js'
import { FARADAY_LESSON } from './lessons.js'

const ID = 'faraday' // Akın's questions use this id; Miraç adds it to EXPERIMENTS with the catalog line.
const BENCH = .928
/** The model is built at full size (PR 10) and shrunk onto the bench. */
const MODEL = new T.Vector3(.1, BENCH, -.36), SCALE = .15
const SIZE = 1.8, HIGH = 2.3, LIFT = .34, DOOR = .3 // Cage, in model metres
const SPHERE = { y: 4.35, radius: .45 }, ARM = SPHERE.y + SPHERE.radius + .18
const FIELD = 480 // kV/m inside the plastic cabin: about 1 MV across 2 m of air
const CAR = { length: 1.9, width: 1.15, floor: .32, roof: 1.42 }
const AWAY = new T.Vector3(-3.4, 1.8, .3) // Where cabins wait, left of the plate (model metres)
const CONTROL = new T.Vector3(.44, BENCH, -.04) // The control box with the lever and the sensor's screen (world)
// One strike, in seconds from pulling the lever (PR 10): at most 3 flashes a second.
const CHARGE = .9, GAPS = [0, .4, .8], FLASH = .12, AFTER = 1.2, DARK = .35
const VIEWS = {
  intro: { eye: [-.55, 1.6, 1.1], look: [-1.35, 1.72, -2.5], fov: 40 },
  bench: { eye: [.04, 1.42, 1.25], look: [.18, 1.27, -.36], fov: 50 },
  close: { eye: [.08, 1.4, .95], look: [.16, 1.28, -.36], fov: 46 }
}
const SAFE = 8
const STAGES = ['Tanıtım', 'Plastik', 'Lastikli kafes', 'Lastiksiz', 'Araba', 'Evde dene'], TASKS = 23
/** Tasks already ticked when each stage starts: a student who goes on from Defterim sees the right share. */
const DONE_AT = [0, 3, 5, 8, 11, 14]
/** The mission on the wall screen at the start. */
const MISSION = { from: 'Yolda kalan bir aile', title: 'Arabada güvende miyiz?', goal: 'Fırtınada yolda kalan bir aile arabada bekliyor. Biri “Lastikler korur” diyor. Yapay yıldırımla dene: aileye doğru cevabı verebilecek misin?', facts: ['Gerilim: 1.000.000 V', 'Sensör: içerideki alan', 'Kabin: plastik, metal, araba'] }
/** The cabins, in order. field: what the sensor inside reads, in kV/m. */
const ROUNDS = {
  plastic: { name: 'Plastik kabin', field: FIELD },
  tyres: { name: 'Lastikli metal kafes', field: 0 },
  cage: { name: 'Lastiksiz metal kafes', field: 0 },
  car: { name: 'Metal oyuncak araba', field: 0 }
}
const GUESSES = ['Kırmızı yanar, içerisi tehlikeli', 'Yeşil kalır, içerisi güvenli', 'Emin değilim']
const THEORY = `<h3>Faraday kafesi</h3><p>Yük, iletken bir cismin dış yüzeyinde toplanır. Metal kafese düşen yıldırım metalin üstünden toprağa akar; kafesin içindeki elektrik alanı sıfır kalır.</p>
  <h3>Plastik neden korumaz?</h3><p>Plastik yalıtkandır: yükü taşıyıp toprağa götüremez. Yıldırım kabinin içinden geçer.</p>
  <h3>Lastikler</h3><p>Birkaç santimetrelik lastik, milyonlarca voltu durduramaz; kıvılcım lastiğin yanından yere atlar. Arabada seni koruyan lastikler değil, metal gövdedir.</p>
  <h3>Güvenlik</h3><p>Fırtınada açık alanda, ağacın altında durma. Kapalı bir binaya ya da camları kapalı bir arabaya gir.</p>`
const { damp, clamp } = T.MathUtils
const random = (low, high) => low + Math.random() * (high - low)

/** The wall screen: the cage, the bolt and the rule. */
function poster() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1216, height: 640 }), pen = canvas.getContext('2d')
  pen.fillStyle = '#0d1d33'
  pen.fillRect(0, 0, 1216, 640)
  pen.fillStyle = '#ffffff'
  pen.font = '700 40px Inter, sans-serif'
  pen.fillText('Yıldırım kafesi', 60, 74)
  pen.fillStyle = '#ffb347'
  pen.font = '600 36px Inter, sans-serif'
  pen.fillText('1.000.000 V', 60, 122)
  pen.strokeStyle = '#7fc4ee'
  pen.lineWidth = 5
  for (let i = 0; i <= 6; i++) {
    pen.beginPath(); pen.moveTo(160 + i * 50, 300); pen.lineTo(160 + i * 50, 560); pen.stroke()
    pen.beginPath(); pen.moveTo(160, 300 + i * 43); pen.lineTo(460, 300 + i * 43); pen.stroke()
  }
  pen.strokeStyle = '#c9b8ff'
  pen.lineWidth = 7
  pen.beginPath()
  pen.moveTo(330, 150); pen.lineTo(300, 200); pen.lineTo(340, 230); pen.lineTo(310, 298)
  pen.moveTo(160, 560); pen.lineTo(160, 600); pen.lineTo(470, 600)
  pen.stroke()
  pen.fillStyle = '#5ff0b0'
  pen.beginPath(); pen.arc(310, 440, 22, 0, Math.PI * 2); pen.fill()
  pen.fillStyle = '#c9d8ea'
  pen.font = '500 32px Inter, sans-serif'
  pen.fillText('Yük metalin dışından', 600, 330)
  pen.fillText('toprağa akar.', 600, 375)
  pen.fillStyle = '#5ff0b0'
  pen.fillText('İçeride E = 0', 600, 450)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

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
/** Midpoint displacement: each halving shifts the middle sideways, less and less. */
function jagged(from, to, rough = .14, depth = 5) {
  let points = [from.clone(), to.clone()], reach = from.distanceTo(to) * rough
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
function bar(x1, y1, z1, x2, y2, z2, thick = .035) {
  return new T.BoxGeometry(Math.abs(x2 - x1) + thick, Math.abs(y2 - y1) + thick, Math.abs(z2 - z1) + thick)
    .translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2)
}
/** The metal cage on its own floor point; the door opening faces -Z, away from the student. */
function cageGeometry() {
  const half = SIZE / 2, step = SIZE / 6, parts = []
  const along = Array.from({ length: 7 }, (_, i) => -half + i * step)
  for (const a of along) {
    parts.push(bar(a, 0, half, a, HIGH, half), bar(-half, 0, a, -half, HIGH, a), bar(half, 0, a, half, HIGH, a))
    if (Math.abs(a) > DOOR + .01 || Math.abs(Math.abs(a) - DOOR) < .01) parts.push(bar(a, 0, -half, a, HIGH, -half))
    parts.push(bar(a, HIGH, -half, a, HIGH, half), bar(-half, HIGH, a, half, HIGH, a))
  }
  for (const y of [.05, .45, .85, 1.25, 1.65, 2.05, HIGH]) {
    parts.push(bar(-half, y, half, half, y, half), bar(-half, y, -half, -half, y, half), bar(half, y, -half, half, y, half))
    if (y > 2) parts.push(bar(-half, y, -half, half, y, -half))
    else parts.push(bar(-half, y, -half, -DOOR, y, -half), bar(DOOR, y, -half, half, y, -half))
  }
  const merged = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return merged
}
/** Small screen with the sensor's reading. */
function createReadout() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 128 }), pen = canvas.getContext('2d'), map = new T.CanvasTexture(canvas)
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
 * Faraday's cage on the bench: a model sphere at about 1 MV over a cabin, a lever that sends
 * an artificial bolt and a sensor that reads the field inside. Physics and bolt from PR 10.
 * Can's claim: "Yıldırımda araba seni lastikleri sayesinde korur!"
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createFaradayScene() {
  const group = new T.Group(), model = new T.Group(), timeline = createTimeline(), ray = new T.Raycaster(), mouse = new T.Vector2(9, 9), box = new T.Box3()
  const spot = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3(), eye = new T.Vector3(...VIEWS.intro.eye), items = new Map()
  let ctx, room, can, hand, left, pad, chat, screen, fov = 62, exposure = 1
  let picking = null, hover = null, focus = -1, drag = null, turn = { x: 0, y: 0 }, view = 'bench', close = false, quiz = null, live = false, done = 0, guess = 0
  let stops = []
  const fields = {}
  // Model parts, set in build().
  let cage, tyres, plastic, car, sensor, lamp, readout, sphere, chrome, metal, carPaint, cable, pivot, boltCore, boltGlow, flashLight
  let cabin = 'plastic', lift = 0, raise = 0, glow = 0, dark = 0, shake = 0, pulled = false, strike = null, moving = false

  const say = (text, mood = 'happy') => narrate(can, [{ text, mood }])
  const stations = createStations() // A click on the wall screen or the window glides the camera there
  let brief = null
  const stoppable = promise => Promise.race([promise, new Promise((_, reject) => stops.push(reject))])
  const step = (tick = true) => {
    pad.progress(Math.min(1, ++done / TASKS))
    if (tick) pad.tick()
  }
  const inModel = (x, y, z) => model.localToWorld(new T.Vector3(x, y, z))
  const cabins = () => ({ plastic, tyres: cage, cage, car })

  // ---- The model -----------------------------------------------------------------------------
  function build(kit) {
    room = createLabRoom(kit)
    brief = drawBriefing(MISSION)
    screen = poster()
    group.add(room.group)
    model.position.copy(MODEL)
    model.scale.setScalar(SCALE)
    group.add(model)

    // Earth plate, rod and cable.
    const steel = new T.MeshStandardMaterial({ color: 0x5d6b7c, metalness: .8, roughness: .45 })
    const plate = new T.Mesh(new T.BoxGeometry(SIZE + .5, .05, SIZE + .5), steel)
    plate.position.y = .025
    plate.receiveShadow = true
    const rod = new T.Mesh(new T.CylinderGeometry(.06, .06, .5, 16), new T.MeshStandardMaterial({ color: 0xc8813f, metalness: .9, roughness: .3 }))
    rod.position.set(1.2, .25, 1.7)
    cable = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(SIZE / 2 + .2, .06, SIZE / 2 + .2), new T.Vector3(1.1, .05, 1.45), new T.Vector3(1.2, .4, 1.7)
    ]), 24, .035, 8), new T.MeshStandardMaterial({ color: 0x4aa04a, roughness: .5, emissive: new T.Color(.4, 1, .35), emissiveIntensity: 0 }))
    const earth = createSign('TOPRAK', { height: .16 })
    earth.position.set(1.2, .8, 1.72)
    model.add(plate, rod, cable, earth)

    // Metal cage and its tyres.
    metal = new T.MeshStandardMaterial({ color: 0xb8c4d2, metalness: .9, roughness: .3, emissive: new T.Color(.55, .45, 1), emissiveIntensity: 0 })
    cage = new T.Group()
    const bars = new T.Mesh(cageGeometry(), metal)
    bars.castShadow = true
    cage.add(bars)
    const rubber = new T.MeshStandardMaterial({ color: 0x1b1d22, roughness: .85 }), hub = new T.MeshStandardMaterial({ color: 0x9aa6b4, metalness: .8, roughness: .3 })
    tyres = new T.Group()
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        const tyre = new T.Mesh(new T.TorusGeometry(.13, .065, 12, 28).rotateY(Math.PI / 2), rubber)
        const rim = new T.Mesh(new T.CylinderGeometry(.08, .08, .07, 20).rotateZ(Math.PI / 2), hub)
        tyre.position.set(x * (SIZE / 2 - .25), -LIFT + .195, z * (SIZE / 2 - .25))
        rim.position.copy(tyre.position)
        tyres.add(tyre, rim)
      }
    }
    cage.add(tyres)

    // Plastic cabin of round 1.
    plastic = new T.Mesh(new T.BoxGeometry(SIZE, HIGH, SIZE).translate(0, HIGH / 2, 0),
      new T.MeshPhysicalMaterial({ color: 0xd8ecff, roughness: .12, transparent: true, opacity: .26, depthWrite: false, side: T.DoubleSide }))
    plastic.add(new T.LineSegments(new T.EdgesGeometry(plastic.geometry), new T.LineBasicMaterial({ color: 0x9fc4e6 })))

    // Metal toy car of the last round: a body on four tyres, dark windows.
    car = new T.Group()
    carPaint = new T.MeshStandardMaterial({ color: 0xd2402f, metalness: .8, roughness: .3, emissive: new T.Color(.55, .45, 1), emissiveIntensity: 0 })
    const glass = new T.MeshStandardMaterial({ color: 0x1a2634, metalness: .2, roughness: .1, transparent: true, opacity: .55 })
    const lower = new T.Mesh(new T.BoxGeometry(CAR.length, .5, CAR.width).translate(0, CAR.floor + .25, 0), carPaint)
    const upper = new T.Mesh(new T.BoxGeometry(CAR.length * .6, CAR.roof - CAR.floor - .5, CAR.width * .94).translate(-.1, CAR.floor + .5 + (CAR.roof - CAR.floor - .5) / 2, 0), glass)
    const roof = new T.Mesh(new T.BoxGeometry(CAR.length * .6, .06, CAR.width * .94).translate(-.1, CAR.roof, 0), carPaint)
    const pillars = [-1, 1].flatMap(x => [-1, 1].map(z => {
      const pillar = new T.Mesh(new T.BoxGeometry(.08, CAR.roof - CAR.floor - .5, .08), carPaint)
      pillar.position.set(-.1 + x * CAR.length * .29, CAR.floor + .5 + (CAR.roof - CAR.floor - .5) / 2, z * CAR.width * .45)
      return pillar
    }))
    car.add(lower, upper, roof, ...pillars)
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        const wheel = new T.Mesh(new T.TorusGeometry(.17, .08, 12, 28), rubber)
        wheel.position.set(x * CAR.length * .32, .25, z * CAR.width / 2)
        car.add(wheel)
      }
    }
    car.traverse(mesh => { if (mesh.isMesh) mesh.castShadow = true })
    for (const one of [cage, plastic, car]) {
      one.position.copy(AWAY)
      one.visible = false
      model.add(one)
    }

    // Sensor in the middle of the plate; its reading shows on the control box.
    sensor = new T.Group()
    lamp = new T.Mesh(new T.SphereGeometry(.08, 20, 14), new T.MeshBasicMaterial({ color: 0x3a4b5c }))
    lamp.position.y = 1.12
    const stand = new T.Mesh(new T.CylinderGeometry(.03, .14, .85, 16).translate(0, .425, 0), steel)
    const head = new T.Mesh(new T.BoxGeometry(.32, .2, .2), new T.MeshStandardMaterial({ color: 0xe3e9f0, roughness: .4 }))
    head.position.y = .94
    sensor.add(stand, head, lamp)
    model.add(sensor)

    // High-voltage tower and sphere.
    const porcelain = new T.MeshStandardMaterial({ color: 0xece6da, roughness: .35 })
    const foot = new T.Mesh(new T.BoxGeometry(.7, .3, .7), steel)
    foot.position.set(1.9, .15, .6)
    model.add(foot)
    for (let y = .4; y < ARM - .25; y += .26) {
      const disc = new T.Mesh(new T.CylinderGeometry(.2, .23, .09, 28), porcelain)
      disc.position.set(1.9, y, .6)
      model.add(disc)
    }
    const core = new T.Mesh(new T.CylinderGeometry(.08, .08, ARM - .3, 16), porcelain)
    core.position.set(1.9, (ARM + .3) / 2, .6)
    const reach = Math.hypot(1.9, .6), arm = new T.Mesh(new T.BoxGeometry(.09, .09, reach), hub)
    arm.position.set(.95, ARM, .3)
    arm.rotation.y = Math.atan2(1.9, .6)
    const hanger = new T.Mesh(new T.CylinderGeometry(.03, .03, ARM - SPHERE.y - SPHERE.radius + .05, 10), hub)
    hanger.position.set(0, (ARM + SPHERE.y + SPHERE.radius) / 2, 0)
    chrome = new T.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 1, roughness: .12, emissive: new T.Color(.6, .5, 1), emissiveIntensity: 0 })
    sphere = new T.Mesh(new T.SphereGeometry(SPHERE.radius, 40, 28), chrome)
    sphere.position.y = SPHERE.y
    const warning = createSign('YÜKSEK GERİLİM\n1.000.000 V', { height: .2, color: '#1d1600', background: '#ffc93cee', border: '#1d1600' })
    warning.position.set(1.9, 1.6, .6 + .27)
    model.add(core, arm, hanger, sphere, warning)

    // Bolt: a bright core in a violet glow; bloom makes both shine.
    boltCore = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: new T.Color(.9, .85, 1).multiplyScalar(6) }))
    boltGlow = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: new T.Color(.5, .35, 1).multiplyScalar(2.2), transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false }))
    boltCore.visible = boltGlow.visible = false
    boltCore.frustumCulled = boltGlow.frustumCulled = false
    flashLight = new T.PointLight(0xb9a8ff, 0, 0, 2) // Always in the scene, so a strike does not recompile shaders.
    flashLight.position.set(0, 3.3, .6)
    model.add(boltCore, boltGlow, flashLight)

    // Control box on the bench: lever and the sensor's screen.
    const control = new T.Group()
    control.position.copy(CONTROL)
    const body = new T.Mesh(new T.BoxGeometry(.2, .06, .12).translate(0, .03, 0), standard(0x31465f, { roughness: .5 }))
    pivot = new T.Group()
    pivot.position.set(.055, .06, 0)
    pivot.rotation.x = .6
    const handle = new T.Mesh(new T.CylinderGeometry(.005, .005, .08, 10).translate(0, .04, 0), hub)
    const knob = new T.Mesh(new T.SphereGeometry(.013, 16, 12), standard(0xe0352b, { roughness: .35 }))
    knob.position.y = .085
    pivot.add(handle, knob)
    readout = createReadout()
    const panel = new T.Mesh(new T.BoxGeometry(.13, .075, .012), standard(0x1d2a3c, { roughness: .6 }))
    panel.position.set(-.04, .1, -.04)
    panel.rotation.x = -.3
    const display = new T.Mesh(new T.PlaneGeometry(.11, .055), new T.MeshBasicMaterial({ map: readout.map, toneMapped: false }))
    display.position.z = .0065
    panel.add(display)
    const wire = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.1, .02, 0), new T.Vector3(-.2, .005, -.12), MODEL.clone().sub(CONTROL).add(spot.set(0, .005, 0))]), 20, .003, 6), standard(0x222a33))
    control.add(body, pivot, panel, wire)
    group.add(control)
    item('lever', 'Kol', pivot)
    item('plastic', ROUNDS.plastic.name, plastic)
    item('cage', 'Metal kafes', cage)
    item('car', ROUNDS.car.name, car)

    hand = createHand(kit.hand)
    left = createHand(kit.hand, -1)
    for (const side of [hand, left]) side.wear(true, true)
    can = createCan()
    can.root.scale.setScalar(.42)
    can.root.position.set(1.2, 1.3, -1.05)
    group.add(hand.group, left.group, can.root)
  }
  function item(id, name, object) {
    items.set(id, { id, name, object })
  }

  // ---- Lightning ------------------------------------------------------------------------------
  /** The paths of one flash, in model space. */
  function paths() {
    const metalCabin = cabin !== 'plastic', roof = cabin === 'car' ? CAR.roof + .03 : HIGH + lift + .02
    const from = new T.Vector3(random(-.08, .08), SPHERE.y - SPHERE.radius, random(-.08, .08))
    const hit = new T.Vector3(random(-.4, .4), roof, random(-.35, .35))
    const main = jagged(from, hit), list = [main]
    if (!metalCabin) {
      // Plastic does not carry the charge away: the bolt goes on through the cabin, past the sensor.
      const by = new T.Vector3(random(.15, .3), 1.1, random(-.2, .2)), floor = new T.Vector3(random(.25, .6), .05, random(-.5, .5))
      main.push(...jagged(hit, by, .12, 4).slice(1), ...jagged(by, floor, .12, 4).slice(1))
    }
    if (cabin === 'tyres' || cabin === 'car') {
      // From the raised metal, a spark jumps past a tyre to the plate.
      const sx = Math.random() < .5 ? -1 : 1, sz = Math.random() < .5 ? -1 : 1
      const [x, y, z] = cabin === 'car' ? [sx * CAR.length * .5, CAR.floor, sz * CAR.width / 2] : [sx * SIZE / 2, LIFT, sz * SIZE / 2]
      list.push(jagged(new T.Vector3(x, y, z), new T.Vector3(x + sx * .2, .05, z + sz * .2), .2, 3))
    }
    for (let i = 0; i < 2; i++) {
      const start = main[8 + Math.floor(Math.random() * 14)]
      list.push(jagged(start, start.clone().add(new T.Vector3(random(-.7, .7), random(-.8, -.3), random(-.7, .7))), .25, 3))
    }
    return list
  }
  function shapeBolt() {
    const list = paths().map(points => new Polyline(points))
    const make = radius => {
      const tubes = list.map(curve => new T.TubeGeometry(curve, curve.points.length * 2, radius, 5, false)), merged = mergeGeometries(tubes)
      for (const tube of tubes) tube.dispose()
      return merged
    }
    boltCore.geometry.dispose()
    boltGlow.geometry.dispose()
    boltCore.geometry = make(.02)
    boltGlow.geometry = make(.07)
  }
  /** Pulls the lever: the sphere charges, the room darkens, 3 bolts (1 in calm mode), then the sensor reads. */
  function lightning() {
    return stoppable(new Promise(resolve => { strike = { time: 0, next: 0, fired: -1, resolve } }))
  }
  function fire(first) {
    shapeBolt()
    flashLight.intensity = 30
    sfx(first ? 'thunder' : 'release')
    if (!calm()) shake = first ? 1 : .5
    if (first) {
      const { field } = ROUNDS[cabin]
      lamp.material.color.copy(field > 0 ? new T.Color(1, .12, .08).multiplyScalar(3) : new T.Color(.15, 1, .45).multiplyScalar(2.4))
      readout.show(String(field), field > 0 ? '#ff5a4a' : '#5ff0b0')
    }
    if (cabin !== 'plastic') glow = 1
    cable.material.emissiveIntensity = 2.5
  }
  function strikeUpdate(dt) {
    const list = calm() ? [0] : GAPS, end = CHARGE + list.at(-1) + AFTER
    strike.time += dt
    const t = strike.time
    chrome.emissiveIntensity = t < CHARGE ? 1.4 * t / CHARGE : Math.max(0, chrome.emissiveIntensity - dt * 2)
    dark = damp(dark, t < end - .5 ? 1 : 0, 6, dt)
    while (strike.next < list.length && t >= CHARGE + list[strike.next]) {
      strike.fired = strike.next
      fire(strike.next++ === 0)
    }
    const since = strike.fired < 0 ? Infinity : t - CHARGE - list[strike.fired]
    boltCore.visible = boltGlow.visible = since < FLASH
    if (t >= end) {
      fields[cabin] = ROUNDS[cabin].field
      const { resolve } = strike
      strike = null
      resolve()
    }
  }

  // ---- The hand -------------------------------------------------------------------------------
  async function reach(at, seconds = .5) {
    hand.goal.rest = false
    hand.goal.at.copy(at)
    hand.goal.turn = [-.5, 0, 0]
    await timeline.wait(seconds)
  }
  const retreat = () => { hand.goal.rest = true }
  const top = one => one === car ? CAR.roof : HIGH // Above the cabin's own origin
  /** The hand lifts the cabin on the plate off to the side and brings the next one. */
  async function swap(next) {
    const old = cabins()[cabin], incoming = cabins()[next]
    moving = true
    if (old !== incoming) {
      await carryBetween(old, old.position.clone(), AWAY)
      old.visible = false
      incoming.position.copy(AWAY)
      incoming.visible = true
      await carryBetween(incoming, AWAY, new T.Vector3(0, incoming === cage ? lift : 0, 0))
    }
    cabin = next
    moving = false
    lamp.material.color.setHex(0x3a4b5c)
    readout.show('–', '#7fa6c0')
    retreat()
  }
  async function carryBetween(one, from, to) {
    const grip = () => inModel(one.position.x, one.position.y + top(one) + .1, one.position.z)
    hand.pose('flat')
    await reach(grip().add(spot.set(0, .05, .02)), .5)
    hand.pose('grasp')
    sfx('take')
    pad.held(items.get(one === cage ? 'cage' : one === car ? 'car' : 'plastic').name)
    const high = 1.6
    await timeline.tween(.5, t => { one.position.set(from.x, from.y + high * t, from.z); hand.goal.at.copy(grip()) })
    await timeline.tween(.8, t => { one.position.set(from.x + (to.x - from.x) * t, from.y + high, from.z + (to.z - from.z) * t); hand.goal.at.copy(grip()) })
    await timeline.tween(.5, t => { one.position.set(to.x, from.y + high + (to.y - from.y - high) * t, to.z); hand.goal.at.copy(grip()) })
    sfx('click')
    pad.held(null)
    hand.pose('relaxed')
  }
  /** Lifts the cage, takes the tyres off and sets it on the plate. */
  async function untyre() {
    const grip = () => inModel(0, HIGH + lift + raise + .1, 0)
    hand.pose('flat')
    await reach(grip().add(spot.set(0, .05, .02)), .5)
    hand.pose('grasp')
    sfx('take')
    await timeline.tween(.5, t => { raise = .5 * t; hand.goal.at.copy(grip()) })
    tyres.visible = false
    sfx('pop')
    await timeline.wait(.3)
    await timeline.tween(.6, t => { raise = .5 + (-LIFT - .5) * t; hand.goal.at.copy(grip()) })
    lift = 0
    raise = 0
    hand.pose('relaxed')
    cabin = 'cage'
    lamp.material.color.setHex(0x3a4b5c)
    readout.show('–', '#7fa6c0')
    retreat()
  }
  async function pullLever() {
    const at = items.get('lever').object.getWorldPosition(new T.Vector3())
    hand.pose('grasp')
    await reach(at.clone().add(spot.set(0, .1, .04)), .45)
    pulled = true
    sfx('gate')
    close = true
    await lightning()
    pulled = false
    await reach(at.clone().add(spot.set(0, .14, .1)), .25)
    hand.pose('relaxed')
    retreat()
  }

  // ---- The student ----------------------------------------------------------------------------
  function pick(ids, wrong) {
    return stoppable(new Promise((resolve, reject) => { picking = { ids, resolve, reject, wrong } }))
  }
  function choose(id) {
    if (!picking || !id || pad.paused) return false
    if (!picking.ids.includes(id)) {
      if (picking.wrong) say(picking.wrong, 'thinking')
      return false
    }
    const { resolve } = picking
    picking = null
    resolve(id)
    return true
  }
  async function ask(question) {
    quiz = question
    try {
      const order = question.options.map((_, i) => i)
      if (!question.open) order.sort(() => Math.random() - .5)
      const answer = await stoppable(pad.ask({
        ...question, options: order.map(i => question.options[i]), why: Array.isArray(question.why) ? order.map(i => question.why[i]) : question.why,
        correct: question.open ? undefined : order.indexOf(question.correct ?? 0),
        onWrong: () => question.recap && remind(FARADAY_LESSON, say)(question.recap)
      }))
      return order[answer]
    } finally { quiz = null }
  }
  const stage = (index, ...list) => {
    pad.stage(index)
    pad.tasks(list)
  }
  /** Lever round: the student clicks the lever, the bolt falls, the sensor reads. */
  async function strikeRound(text) {
    pad.mission('Kolu çek', text, 'Kol, kontrol kutusunun üstündeki kırmızı topuzlu çubuk.')
    await pick(['lever'], 'Kontrol kutusundaki kola tıkla.')
    await pullLever()
    const field = fields[cabin]
    pad.record(cabin, ROUNDS[cabin].name, field + ' kV/m', field > 0 ? 'Kırmızı' : 'Yeşil')
    await timeline.wait(.4)
    close = false
  }

  async function present() {
    view = 'intro'
    const slides = [
      ['Yıldırım kafesi', 'Fırtınada yolda kalan bir aile soruyor: arabada kalsak güvende miyiz? Biri lastiklerin koruduğunu söylüyor. Cevap için yıldırımda içeridekini neyin koruduğunu bilmemiz gerek. 1 milyon voltluk yapay yıldırımla dene. Aileye doğru cevabı verebilecek misin?'],
      ['Düzenek', 'Tezgâhta yüksek gerilim küresinin küçük bir modeli var. Altına koyduğumuz kabinin içinde elektrik alanını ölçen bir sensör duruyor. Ekran kontrol kutusunda.'],
      ['Güvenlik', 'Gerçek yıldırım öldürür. Fırtınada açık alanda, ağaç altında durma. Bu deneyi yalnız sanal laboratuvarda yapıyoruz.']
    ]
    for (const [i, [title, words]] of slides.entries()) {
      if (i === 1) room.show(screen) // After the mission, the experiment's own picture
      pad.mission(title, words)
      say(words)
      if (!i) {
        // Nothing lies over the mission on the wall screen while the camera arrives there.
        pad.root.classList.add('down')
        await stoppable(timeline.wait(4.5))
        pad.root.classList.remove('down')
      }
      if (await stoppable(pad.choose(i < slides.length - 1 ? 'Devam' : 'Anladım', ...i < slides.length - 1 ? ['Tanıtımı geç'] : []))) break
    }
    // Before the experiment Can teaches the topic like a short video; a wrong answer opens the matching slide again.
    pad.mission('Konuyu dinle', 'Can önce konuyu anlatıyor. İstersen “Geç” ile hemen başla.')
    await stoppable(teach({ slides: FARADAY_LESSON, say }))
    step()
    view = 'bench'
    say('Yıldırımda araba seni lastikleri sayesinde korur! Lastik elektriği geçirmez, bitti gitti.', 'stubborn')
    guess = await ask({ title: 'Önce tahmin et', stem: 'Metal bir kafesi lastiklerinden söküp doğrudan yere koyarsak, içine yıldırım düşünce sensör ne gösterir?', options: GUESSES, open: true })
    save(ID, { guess }) // Kept for the final sheet if the student goes on later
    step()
    await ask({ title: 'Neden böyle düşündün?', stem: 'Tahmininin gerekçesini seç. Ölçünce ona geri döneceğiz.', options: ['Lastik yoksa elektrik içeri girer', 'Metal elektriği dışından taşır', 'Emin değilim, deneyip göreceğim'], open: true })
    step()
  }

  async function plasticRound() {
    say('Önce plastik kabin. İçinde sensör var. Kolu çek!')
    await strikeRound('Kabinde plastik var. Kontrol kutusundaki kola tıkla. Elin kolu çeker.')
    step()
    say(`Sensör kırmızı: içeride ${FIELD} kV/m! Plastik korumadı. Ama arabanın lastikleri var, asıl koruyan onlar!`, 'stubborn')
    await ask({
      recap: 'Plastik yalıtkandır: yükü taşıyıp toprağa götüremez. Yıldırım kabinin içinden geçip yere iner.', title: 'Neden kırmızı?', stem: 'Plastik kabinin içinde neden güçlü bir elektrik alanı oldu?',
      options: ['Plastik yükü taşıyamaz, yıldırım içinden geçti', 'Plastik elektriği kendine çeker', 'Sensör bozuk'], correct: 0,
      why: ['Doğru. Yalıtkan kabin yükü yönlendiremez; alan içeriye kadar girer.', 'Plastik yükü çekmez; sadece taşıyamaz.', 'Metal kabinde aynı sensör 0 gösterecek; bakalım.']
    })
    step()
  }
  async function tyreRound() {
    pad.mission('Kabini değiştir', 'Plastik kabine tıkla. Elin onu kaldırır ve yerine lastikli metal kafesi koyar.')
    await pick(['plastic'], 'Plastik kabine tıkla.')
    lift = LIFT
    tyres.visible = true
    await swap('tyres')
    step()
    await strikeRound('Lastikli metal kafes yerinde. Kola tıkla.')
    step()
    say('Gördün mü, sensör yeşil! Lastikler!', 'stubborn')
    await ask({
      recap: 'Kafesin alt köşesinden plakaya bir kıvılcım atladı: yük lastiğin yanından toprağa gitti. Lastik milyonlarca voltu durduramaz.', title: 'Kıvılcım nereden geçti?', stem: 'Şimşek düşerken kafesin köşesinden plakaya küçük bir kıvılcım atladı. Bu ne gösteriyor?',
      options: ['Yük lastiğin yanından toprağa atladı', 'Lastikler yükü emdi', 'Kıvılcım içeri girdi'], correct: 0,
      why: ['Doğru. Birkaç santimetrelik lastik 1 milyon volta engel olamaz.', 'Lastik yükü emmez; yük bir yere gitmeli.', 'Sensör yeşil: içeride alan yok.']
    })
    step()
  }
  async function cageRound() {
    say('Peki lastikleri söküp kafesi doğrudan plakaya koyarsak? Kesin kırmızı yanar!', 'stubborn')
    pad.mission('Lastikleri sök', 'Metal kafese tıkla. Elin kafesi kaldırır, lastikleri söker ve plakaya koyar.')
    await pick(['cage'], 'Metal kafese tıkla.')
    await untyre()
    step()
    await strikeRound('Lastik yok. Kola tıkla.')
    step()
    say(guess === 1 ? 'Yine mi yeşil? Sen bunu bilmiştin!' : 'Yine mi yeşil? Lastik yokken de içerisi güvende kaldı…', 'surprised')
    await ask({
      recap: 'Yük metalin dış yüzeyinden toprağa akar; kafesin içindeki alan sıfır kalır. Buna Faraday kafesi denir.', title: 'Koruyan ne?', stem: 'Lastik yokken de sensör 0 gösterdi. İçerisini koruyan ne?',
      options: ['Metal kafes: yük dışından toprağa aktı', 'Lastikler, uzakta olsalar da', 'Kafesin içindeki hava'], correct: 0,
      why: ['Doğru. İletken kabuk yükü dışında taşır; içeride E = 0.', 'Lastikler söküldü; yine de içerisi güvende.', 'Plastik kabinde de hava vardı ama alan 480 kV/m idi.']
    })
    step()
  }
  async function carRound() {
    say('Tamam, kafes korur. Ama araba başka! Arabayı lastikleri korur.', 'stubborn')
    pad.mission('Arabayı koy', 'Metal kafese tıkla. Elin onu kaldırır, yerine içinde sensör olan metal oyuncak arabayı koyar.')
    await pick(['cage'], 'Metal kafese tıkla.')
    await swap('car')
    step()
    await strikeRound('Araba sensörün üstünde. Kola tıkla.')
    step()
    say('Kıvılcım yine lastiğin yanından yere atladı ve içerisi 0! Demek ki koruyan metal gövdeymiş…', 'surprised')
    await ask({
      recap: 'Arabanın metal gövdesi bir Faraday kafesi gibi çalışır: yük gövdenin dışından toprağa atlar. Lastikler korumaz.', title: 'Arabada neden güvendesin?', stem: 'Yıldırım arabaya düşünce içerideki insan neden güvende kalır?',
      options: ['Metal gövde yükü dışından toprağa iletir', 'Lastikler elektriği geçirmez', 'Camlar yıldırımı durdurur'], correct: 0,
      why: ['Doğru. Bu yüzden fırtınada camları kapalı araba güvenli bir yerdir.', 'Kıvılcım lastiğin yanından atladı; lastik durduramadı.', 'Cam yalıtkandır; koruyan metal kabuktur.']
    })
    step()
  }

  async function lesson() {
    pad.progress(0)
    await stoppable(inView())
    // Open on the window, then glide to the mission on the wall screen.
    eye.copy(ROOM_SPOTS[1].eye)
    aim.copy(ROOM_SPOTS[1].look).sub(eye).normalize()
    // Defterim keeps the step: the student may go on from there, with the points, the time and the table.
    const saved = pad.saved
    let from = 0
    if (saved && !saved.done && saved.stage > 0 && saved.stage < STAGES.length) {
      pad.tasks([])
      pad.mission(`Tekrar hoş geldin, ${ctx.store.name || 'kaşif'}!`, `Geçen sefer “${STAGES[saved.stage]}” adımında kalmıştın. Ölçümlerin, puanın ve süren defterinde duruyor; kabin o adımdaki gibi yerinde olur.`)
      if (await stoppable(pad.choose('Kaldığın yerden devam et', 'Baştan başla')) === 0) {
        from = saved.stage
        restore(saved)
      }
    }
    if (from < 1) {
      stage(0, 'Deneyi tanı', 'Tahmin et', 'Nedenini söyle')
      await present()
    }
    if (from < 2) {
      stage(1, 'Kolu çek', 'Nedenini söyle')
      await plasticRound()
    }
    if (from < 3) {
      stage(2, 'Kafesi koy', 'Kolu çek', 'Nedenini söyle')
      await tyreRound()
    }
    if (from < 4) {
      stage(3, 'Lastikleri sök', 'Kolu çek', 'Nedenini söyle')
      await cageRound()
    }
    if (from < 5) {
      stage(4, 'Arabayı koy', 'Kolu çek', 'Nedenini söyle')
      await carRound()
    }
    stage(5, 'Sınav', 'Evde dene')
    // Before the home sheet, as in the other labs: the sheet stays open after pad.home() and would cover the exam.
    await stoppable(examSection(pad, ask, TESTS.faraday, say)) // Miraç's four questions; the result goes into Defterim
    step()
    await stoppable(pad.home({
      title: 'Evde dene: folyodan kafes', safe: 'Prize ve kablolara dokunma. Folyoyu mikrodalga fırına koyma.',
      steps: ['Bir telefonu alüminyum folyoya iki kat sar ya da kapaklı metal bir kutuya koy.', 'Başka bir telefondan onu ara.', 'Folyoyu aç ve yeniden ara.'],
      ask: 'Folyonun içindeyken telefon çaldı mı? Neden?'
    }))
    step()
    finish()
  }
  /**
   * Brings back the saved page and the cabin that stood under the sphere when the stage began.
   * The table rows are ['Lastikli metal kafes', '0 kV/m', 'Yeşil'].
   */
  function restore(saved) {
    const from = saved.stage
    pad.resume({ ...saved, rows: [] })
    // The table goes back with the cabin keys the lever uses, so a new strike replaces its old row.
    for (const row of saved.rows ?? []) {
      const key = Object.keys(ROUNDS).find(one => ROUNDS[one].name === row[0])
      if (!key) continue
      fields[key] = ROUNDS[key].field
      pad.record(key, ...row)
    }
    guess = saved.guess ?? 0
    done = DONE_AT[from]
    pad.progress(done / TASKS)
    view = 'bench'
    room.show(screen)
    if (from < 3) return // The plastic cabin is already under the sphere.
    plastic.visible = false
    plastic.position.copy(AWAY)
    cage.visible = true
    // "Lastiksiz" starts with the cage on its tyres; "Araba" with the cage on the plate.
    lift = from === 3 ? LIFT : 0
    tyres.visible = from === 3
    cage.position.set(0, lift, 0)
    cabin = from === 3 ? 'tyres' : 'cage'
  }
  function finish() {
    const { bus } = ctx, result = faradayResult(fields)
    pad.progress(1)
    pad.stage(STAGES.length)
    pad.finish() // Defterim: done, with the score and the time
    confetti()
    sfx('win')
    say('Tamam, ikna oldum! Yıldırımda seni lastik değil, metal kabuk koruyor.', 'convinced')
    if (result) bus.emit('experiment:done', result)
    const teacher = result && GUIDES[ID]
    pad.finish()
    pad.sheet(`<h2>Kanıtladın! Puanın %${pad.score}</h2><p>Plastik kabinde ${FIELD} kV/m, metal kafeste lastikli de lastiksiz de 0 kV/m. Koruyan lastik değil, yükü dışından toprağa ileten metal kabuk. Tahminin “${GUESSES[guess]}” idi${guess === 1 ? ', kanıtladın' : '; ölçüm onu değiştirdi'}. Süren ${pad.time}.</p>${pad.table}`, [
      ...teacher ? [["Can'ı ikna et", () => { pad.closeSheet(); bus.emit('teacher:open', { experimentId: ID, result }) }]] : [],
      ['Deneylere dön', () => bus.emit('scene:goto', { to: 'hub' })],
      ['Tekrar yap', start]
    ])
  }

  function reset() {
    for (const key of Object.keys(fields)) delete fields[key]
    for (const one of [cage, car]) {
      one.position.copy(AWAY)
      one.visible = false
    }
    plastic.position.set(0, 0, 0)
    plastic.visible = true
    tyres.visible = true
    cabin = 'plastic'
    lift = raise = glow = dark = shake = 0
    strike = null
    pulled = false
    boltCore.visible = boltGlow.visible = false
    lamp.material.color.setHex(0x3a4b5c)
    readout.show('–', '#7fa6c0')
  }
  function stop() {
    live = close = false
    timeline.clear()
    for (const reject of stops) reject(STOP)
    stops = []
    picking?.reject(STOP)
    picking = null
    strike = null
    hush()
  }
  function start() {
    stop()
    done = 0
    pad.open()
    reset()
    chat.reset()
    pad.goggles(false)
    pad.held(null)
    pad.stage(0)
    hand.pose('relaxed')
    retreat()
    turn = { x: 0, y: 0 }
    view = 'intro'
    room.show(brief)
    pad.root.classList.remove('down')
    live = true
    lesson().catch(error => { if (error !== STOP) throw error })
  }

  /** "kolu çek", "kafes", "araba", "devam": the words do what a click does. */
  function command(text) {
    const words = fold(text), options = pad.root.querySelectorAll('.pd-options button:not(:disabled)')
    if (text.includes('?') || / (neden|niye|nasil|nedir|mi|mu|ne olur) /.test(words)) return null
    if (options.length) {
      const index = [/ (a|birinci|ilk) /, / (b|ikinci) /, / (c|ucuncu) /].findIndex(pattern => pattern.test(words))
      const option = [...options].find(button => words.includes(fold(button.lastChild.textContent))) ?? options[index]
      option?.click()
      return option ? 'Seçtim.' : null
    }
    const button = pad.root.querySelector('.pd-row .pd-main, .pd-sheet:not([hidden]) .pd-main')
    if (button && / (devam|tamam|anladim|gec) /.test(words)) {
      button.click()
      return 'Devam!'
    }
    if (!picking) return null
    const names = { kol: 'lever', plastik: 'plastic', kabin: 'plastic', kafes: 'cage', lastik: 'cage', araba: 'car' }
    const id = Object.entries(names).find(([word, one]) => words.includes(' ' + word) && picking.ids.includes(one))?.[1]
    if (!id) return null
    return choose(id) ? 'Tamam!' : null
  }

  // ---- Mouse ----------------------------------------------------------------------------------
  const point = event => mouse.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2)
  function under() {
    if (!picking) return null
    ray.setFromCamera(mouse, ctx.camera)
    let best = null, near = Infinity
    for (const id of picking.ids) {
      const hit = ray.ray.intersectBox(box.setFromObject(items.get(id).object).expandByScalar(.02), spot), distance = hit ? hit.distanceTo(ctx.camera.position) : Infinity
      if (distance < near) [best, near] = [id, distance]
    }
    return best
  }
  function pointerdown(event) {
    point(event)
    drag = { x: event.clientX, y: event.clientY, far: 0 }
  }
  function pointermove(event) {
    point(event)
    if (!drag) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    Object.assign(drag, { x: event.clientX, y: event.clientY, far: drag.far + Math.hypot(dx, dy) })
    if (drag.far < SAFE || pad.paused) return
    turn.x = clamp(turn.x + dx * .0044, -2.8, 2.8)
    turn.y = clamp(turn.y + dy * .0036, -.6, .6)
  }
  function pointerup(event) {
    const far = drag?.far ?? SAFE
    drag = null
    point(event)
    if (far >= SAFE) return
    const id = stations.away ? null : under()
    if (id) choose(id)
    else stations.click(mouse, ctx.camera)
  }
  function listen(on) {
    const canvas = ctx.renderer.domElement, change = on ? 'addEventListener' : 'removeEventListener'
    canvas[change]('pointerdown', pointerdown)
    window[change]('pointermove', pointermove)
    window[change]('pointerup', pointerup)
    if (!on) canvas.style.cursor = ''
  }

  return {
    id: 'faraday-lab',
    async init(context) {
      ctx = context
      build(await loadKit())
      pad = createLabPad({
        stages: STAGES, theory: THEORY, columns: ['Kabin', 'İçerideki alan', 'Sensör'], empty: 'Henüz ölçüm yok. Kolu çek.', journal: { id: 'faraday', title: 'Yıldırım kafesi' },
        onPause: value => { if (value) hush() }, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }),
        onSelect: () => picking && choose(picking.ids[focus] ?? null),
        onStep(by) { if (picking) focus = ((focus < 0 ? (by > 0 ? -1 : 0) : focus) + by + picking.ids.length) % picking.ids.length }
      })
      chat = createAsk({
        root: pad.root, command, quiet: hush, say: text => say(text, 'thinking'),
        context: () => ({ step: `Yıldırım kafesi: kabin ${ROUNDS[cabin].name}, ölçümler ${Object.entries(fields).map(([id, value]) => `${ROUNDS[id].name} ${value} kV/m`).join(', ') || 'yok'}`, quiz })
      })
    },
    enter() {
      ctx.scene.add(group)
      ctx.scene.background = new T.Color(0xc9ced3)
      fov = ctx.camera.fov
      exposure = ctx.renderer.toneMappingExposure
      ctx.camera.fov = VIEWS.intro.fov
      ctx.camera.updateProjectionMatrix()
      eye.set(...VIEWS.intro.eye)
      aim.set(...VIEWS.intro.look).sub(eye).normalize()
      document.exitPointerLock?.()
      listen(true)
      stations.mount()
      start()
    },
    update(dt) {
      const { camera } = ctx, now = performance.now() / 1000
      if (!pad.paused) {
        timeline.update(dt)
        chat.update()
        pad.update(dt)
        if (strike) strikeUpdate(dt)
      }
      const { eye: [x, y, z], look: [lx, ly, lz], fov: wide } = VIEWS[close && view === 'bench' ? 'close' : view]
      if (Math.abs(camera.fov - wide) > .05) {
        camera.fov = damp(camera.fov, wide, 2.5, dt)
        camera.updateProjectionMatrix()
      }
      eye.x = damp(eye.x, x, 3, dt)
      eye.y = damp(eye.y, y, 3, dt)
      eye.z = damp(eye.z, z, 3, dt)
      look.set(lx, ly, lz).sub(eye).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP, turn.x)
      look.y += Math.tan(turn.y) * Math.hypot(look.x, look.z)
      aim.lerp(look.normalize(), 1 - Math.exp(-gaze(drag) * dt)).normalize()
      shake = Math.max(0, shake - dt * 3)
      camera.position.set(eye.x + clamp(mouse.x, -1, 1) * .02 + (Math.random() - .5) * shake * .012, eye.y + (Math.random() - .5) * shake * .012, eye.z)
      camera.up.set(0, 1, 0)
      camera.lookAt(spot.copy(camera.position).add(aim))
      stations.update(dt, camera, spot)
      camera.updateMatrixWorld()

      if (hand.goal.rest) {
        hand.goal.turn = [0, .1, 0]
        hand.goal.at.set(.3, -.28 + Math.sin(now * 1.4) * .004, -.56).applyMatrix4(camera.matrixWorld)
      }
      left.goal.at.set(-.3, -.75, -.4).applyMatrix4(camera.matrixWorld)
      hand.update(dt, camera)
      left.update(dt, camera)

      // The cage rides on its tyres; the lever leans towards the student while pulled.
      if (!moving && (cabin === 'tyres' || cabin === 'cage')) cage.position.y = lift + raise
      pivot.rotation.x = damp(pivot.rotation.x, pulled ? -.7 : .6, 9, dt)
      glow = Math.max(0, glow - dt / .7)
      metal.emissiveIntensity = carPaint.emissiveIntensity = glow * 3
      cable.material.emissiveIntensity = Math.max(0, cable.material.emissiveIntensity - dt / .9)
      flashLight.intensity *= Math.exp(-dt * 14)
      if (!strike) {
        chrome.emissiveIntensity = Math.max(0, chrome.emissiveIntensity - dt * 2)
        boltCore.visible = boltGlow.visible = false
        dark = damp(dark, 0, 3, dt)
      }
      ctx.renderer.toneMappingExposure = exposure * (1 - (1 - DARK) * dark)

      can.root.position.y = 1.3 + Math.sin(now) * .01
      can.update(dt, camera.position)

      hover = drag?.far >= SAFE || pad.root.querySelector(':hover') ? null : under()
      if (hover) focus = -1
      ctx.renderer.domElement.style.cursor = hover || stations.hover(mouse, camera) ? 'pointer' : 'grab'
      const id = live && picking && !pad.paused ? hover ?? picking.ids[focus] : null
      if (!id) return pad.tag(null)
      box.setFromObject(items.get(id).object).getCenter(spot)
      spot.y += .06
      spot.project(camera)
      pad.tag(items.get(id).name, (spot.x + 1) / 2 * innerWidth, (1 - spot.y) / 2 * innerHeight, true)
    },
    exit() {
      stop()
      listen(false)
      stations.unmount()
      pad.close()
      room.show(null)
      ctx.renderer.toneMappingExposure = exposure
      ctx.camera.fov = fov
      ctx.camera.updateProjectionMatrix()
      group.removeFromParent()
    },
    dispose() {
      pad.dispose()
      boltCore.geometry.dispose()
      boltGlow.geometry.dispose()
      readout.map.dispose()
      disposeTree(group)
    }
  }
}
