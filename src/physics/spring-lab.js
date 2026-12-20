import * as T from 'three'
import { gaze } from '../core/motion.js'
import { createCan } from '../core/can.js'
import { confetti } from '../core/confetti.js'
import { disposeTree } from '../core/room.js'
import { sfx } from '../core/sfx.js'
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
import { label, standard } from './circuit-parts.js'
import { GRAVITY, decimal } from './fall.js'
import { SPRING_K, springResult } from './result.js'
import { TESTS, examSection } from '../chem/exam.js'
import { save } from '../core/journal.js'
import { SPRING_LESSON } from './lessons.js'

const ID = 'spring' // Not in EXPERIMENTS yet; Miraç adds it with the catalog line.
const BENCH = .928
const STAND = new T.Vector3(.34, BENCH, -.3)
const TOP = .68, REST = .16 // Hook height above the bench, unloaded spring length (m)
const MASSES = [.1, .2, .4] // kg
const PULL = .03, WIDE = .06 // How far the hand pulls the mass down (m)
const FADE = .015 // Slow loss of swing so the motion looks real but stays countable
const VIEWS = {
  intro: { eye: [-.55, 1.6, 1.1], look: [-1.35, 1.72, -2.5], fov: 40 },
  bench: { eye: [.16, 1.44, 1.0], look: [.42, 1.27, -.3], fov: 50 },
  close: { eye: [.26, 1.46, .75], look: [.44, 1.36, -.3], fov: 42 }
}
const SAFE = 8
const STAGES = ['Tanıtım', 'Kütle as', 'Karşılaştır', 'Daha çok çek', 'Ay', 'Evde dene'], TASKS = 27
/** Tasks already ticked when each stage starts: a student who goes on from Defterim sees the right share. */
const DONE_AT = [0, 3, 12, 15, 19, 24]
/** The mission on the wall screen at the start. */
const MISSION = { from: 'Oyun parkı · Tasarım ekibi', title: 'Yaylı salıncak', goal: 'Parkın yaylı salıncağında ağır çocukla hafif çocuk aynı hızda mı sallanır? Kütleleri yaya as, salınım süresini ölç: salıncağı sen tasarlayabilecek misin?', facts: ['Yay: k = 20 N/m', 'Kütle: 100, 200, 400 g', 'Ölçü: 10 salınım'] }
const GUESSES = ['Daha hızlı', 'Aynı hızda', 'Daha yavaş']
const THEORY = `<h3>Yayın uzaması</h3><p>Asılan kütlenin ağırlığı yayı uzatır: x = m·g / k. Bu yayın sertliği k = 20 N/m. Kütle 2 katı olunca uzama da 2 katı olur.</p>
  <h3>Periyot</h3><p>Bir gidip gelme bir salınımdır; süresi periyottur (T). T = 2π·√(m / k). Kütle 4 katı olunca periyot √4 = 2 katı olur.</p>
  <h3>Neden 10 salınım?</h3><p>Tek salınım çok kısa sürer, elle ölçmek zordur. 10 salınımın süresini ölçüp 10'a bölmek hatayı küçültür.</p>
  <h3>Genlik ve yerçekimi</h3><p>Ne kadar çektiğin (genlik) ve g periyodu değiştirmez; formülde yoktur. g yalnız uzamayı değiştirir.</p>`
const { damp, clamp } = T.MathUtils
const period = mass => 2 * Math.PI * Math.sqrt(mass / SPRING_K)
const grams = mass => Math.round(mass * 1000) + ' g'
const cm = metres => decimal(metres * 100, 1) + ' cm'

/** The wall screen: the spring, the two formulas and k. */
function poster() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1216, height: 640 }), pen = canvas.getContext('2d')
  pen.fillStyle = '#0d1d33'
  pen.fillRect(0, 0, 1216, 640)
  pen.fillStyle = '#ffffff'
  pen.font = '700 40px Inter, sans-serif'
  pen.fillText('Yay ve kütle', 60, 74)
  pen.fillStyle = '#ffb347'
  pen.font = '600 44px Inter, sans-serif'
  pen.fillText('x = m · g / k', 560, 250)
  pen.fillText('T = 2π · √(m / k)', 560, 360)
  pen.fillStyle = '#c9d8ea'
  pen.font = '500 30px Inter, sans-serif'
  pen.fillText('k = 20 N/m', 560, 450)
  pen.fillText('x: uzama   T: periyot', 560, 500)
  // Ceiling, zigzag spring and a mass.
  pen.strokeStyle = '#7fc4ee'
  pen.lineWidth = 7
  pen.beginPath()
  pen.moveTo(170, 130); pen.lineTo(390, 130)
  pen.moveTo(280, 130); pen.lineTo(280, 170)
  for (let i = 0; i < 12; i++) pen.lineTo(i % 2 ? 250 : 310, 185 + i * 18)
  pen.lineTo(280, 410); pen.lineTo(280, 430)
  pen.stroke()
  pen.fillStyle = '#d6a64a'
  pen.fillRect(225, 430, 110, 90)
  pen.fillStyle = '#0d1d33'
  pen.font = '700 34px Inter, sans-serif'
  pen.textAlign = 'center'
  pen.fillText('m', 280, 488)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

/** A coil along -y from 0 to -1; the group is stretched to the spring length. */
class Coil extends T.Curve {
  getPoint(t, target = new T.Vector3()) {
    const turns = 16, radius = .014, end = .04 // Straight bits at both ends
    if (t < end || t > 1 - end) return target.set(0, -t, 0)
    const a = (t - end) / (1 - 2 * end) * turns * Math.PI * 2
    return target.set(Math.sin(a) * radius, -t, Math.cos(a) * radius)
  }
}

/** Slotted brass mass with a hook on top. The origin is the bottom; top is the hook. */
function makeMass(mass) {
  const group = new T.Group(), brass = standard(0xc9a04a, { metalness: .8, roughness: .35 })
  const radius = .02 + mass * .03, height = .02 + mass * .14
  const body = new T.Mesh(new T.CylinderGeometry(radius, radius, height, 28), brass)
  body.position.y = height / 2
  const groove = standard(0x8a6a2a, { metalness: .6, roughness: .5 })
  for (let y = .012; y < height - .004; y += .016) {
    const ring = new T.Mesh(new T.CylinderGeometry(radius + .0008, radius + .0008, .0015, 28), groove)
    ring.position.y = y
    group.add(ring)
  }
  const rod = new T.Mesh(new T.CylinderGeometry(.0022, .0022, .016, 8), standard(0x9aa3ad, { metalness: .9, roughness: .3 }))
  rod.position.y = height + .008
  const hook = new T.Mesh(new T.TorusGeometry(.007, .0018, 8, 20), rod.material)
  hook.position.y = height + .022
  const tag = label(grams(mass), { width: .05, height: .02 })
  tag.mesh.rotation.set(0, 0, 0)
  tag.mesh.position.set(0, height / 2, radius + .002)
  tag.draw(grams(mass))
  group.add(body, rod, hook, tag.mesh)
  group.traverse(mesh => { if (mesh.isMesh) mesh.castShadow = true })
  return { group, top: height + .03, radius }
}

/** Vertical ruler in cm, zero at the end of the unloaded spring. */
function makeRuler() {
  const span = .44, canvas = Object.assign(document.createElement('canvas'), { width: 192, height: 1408 }), pen = canvas.getContext('2d')
  const px = canvas.height / span
  pen.fillStyle = '#f4f1e6'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.fillStyle = '#1d2a3c'
  pen.font = '700 40px Inter, sans-serif'
  pen.textAlign = 'right'
  for (let i = 0; i <= 41; i++) {
    const y = (.02 + i * .01) * px, long = i % 5 === 0
    pen.fillRect(0, y - 2, long ? 80 : 44, 4)
    if (long && i) pen.fillText(String(i), canvas.width - 14, y + 14)
  }
  pen.fillText('cm', canvas.width - 14, 46)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const mesh = new T.Mesh(new T.PlaneGeometry(.05, span), new T.MeshStandardMaterial({ map, roughness: .7 }))
  return { mesh, span }
}

/**
 * Spring and mass, first person: the hand hangs 100, 200 and 400 g on a k = 20 N/m spring,
 * pulls and lets go; the student times 10 swings. x = m·g/k, T = 2π·√(m/k).
 * Can's claim: "Ağır kütle daha hızlı sallanır!"
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createSpringScene() {
  const group = new T.Group(), rig = new T.Group(), timeline = createTimeline(), ray = new T.Raycaster(), mouse = new T.Vector2(9, 9), box = new T.Box3()
  const spot = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3(), held = new T.Vector3(), eye = new T.Vector3(...VIEWS.intro.eye), items = new Map()
  let ctx, room, can, hand, left, pad, chat, coil, pointer3, watch, screen, fov = 62
  let picking = null, carry = null, hover = null, focus = -1, drag = null, turn = { x: 0, y: 0 }, view = 'bench', close = false, quiz = null, live = false, done = 0, guess = 0
  let stops = [], back = false // back: going on from the step saved in Defterim
  const trials = []
  /** hung: the mass on the hook; stretch eases to m·g/k; swing is the free motion; holding is set while the hand holds the mass. */
  let hung = null, gravity = GRAVITY.earth, stretch = 0, swing = { amp: 0, t0: 0 }, holding = null, clock = 0, timing = null, shown = ''

  const say = (text, mood = 'happy') => narrate(can, [{ text, mood }])
  const stations = createStations() // A click on the wall screen or the window glides the camera there
  let brief = null
  const stoppable = promise => Promise.race([promise, new Promise((_, reject) => stops.push(reject))])
  /** Moves the progress bar; tick also checks the next box in the task list. */
  const step = (tick = true) => {
    pad.progress(Math.min(1, ++done / TASKS))
    if (tick) pad.tick()
  }
  const offset = () => holding ?? (hung ? swing.amp * Math.exp(-FADE * (clock - swing.t0)) * Math.cos(Math.sqrt(SPRING_K / hung.mass) * (clock - swing.t0)) : 0)
  const end = () => TOP - REST - stretch - offset() // Local height of the spring's lower end
  const world = (x, y, z) => rig.localToWorld(new T.Vector3(x, y, z))

  // ---- The stand -----------------------------------------------------------------------------
  function build(kit) {
    room = createLabRoom(kit)
    brief = drawBriefing(MISSION)
    screen = poster()
    group.add(room.group)
    rig.position.copy(STAND)
    group.add(rig)

    const steel = standard(0x9aa3ad, { metalness: .9, roughness: .3 }), dark = standard(0x1d2a3c, { roughness: .7 })
    const base = new T.Mesh(new T.BoxGeometry(.26, .02, .16), dark)
    base.position.set(-.08, .01, 0)
    const rod = new T.Mesh(new T.CylinderGeometry(.008, .008, TOP + .06, 16), steel)
    rod.position.set(-.17, (TOP + .06) / 2, 0)
    const arm = new T.Mesh(new T.CylinderGeometry(.006, .006, .19, 12).rotateZ(Math.PI / 2), steel)
    arm.position.set(-.08, TOP + .02, 0)
    const clamp3 = new T.Mesh(new T.BoxGeometry(.03, .03, .03), dark)
    clamp3.position.set(-.17, TOP + .02, 0)
    const hook = new T.Mesh(new T.CylinderGeometry(.003, .003, .02, 8), steel)
    hook.position.set(0, TOP + .01, 0)
    rig.add(base, rod, arm, clamp3, hook)
    for (const mesh of [base, rod, arm, clamp3]) mesh.castShadow = mesh.receiveShadow = true

    coil = new T.Mesh(new T.TubeGeometry(new Coil(), 420, .0022, 6), standard(0x56606b, { metalness: .85, roughness: .3 }))
    coil.position.set(0, TOP, 0)
    coil.castShadow = true
    rig.add(coil)

    const ruler = makeRuler()
    ruler.mesh.position.set(-.05, TOP - REST + .02 - ruler.span / 2, -.02)
    rig.add(ruler.mesh)
    pointer3 = new T.Mesh(new T.BoxGeometry(.04, .0025, .003), new T.MeshBasicMaterial({ color: 0xe0362c }))
    rig.add(pointer3)

    // The stopwatch, clamped to a short rod right of the spring so it stays in view.
    const body = new T.Mesh(new T.BoxGeometry(.12, .07, .025), dark)
    body.position.set(.14, .36, .02)
    body.rotation.y = -.25
    const post = new T.Mesh(new T.CylinderGeometry(.005, .005, .36, 10), steel)
    post.position.set(.14, .18, -.01)
    rig.add(post)
    watch = label('0,00 s', { width: .1, height: .04, color: '#5ff0b0', background: '#0b1626' })
    watch.mesh.rotation.set(0, 0, 0)
    watch.mesh.position.set(0, 0, .013)
    body.add(watch.mesh)
    rig.add(body)
    item('watch', 'Kronometre', body)

    // Masses on the bench right of the stand.
    MASSES.forEach((mass, i) => {
      const made = makeMass(mass), id = 'mass-' + mass * 1000
      const part = { id, name: grams(mass) + ' kütle', mass, ...made, home: new T.Vector3(.1 + i * .085, .002, .12) }
      part.group.position.copy(part.home)
      rig.add(part.group)
      item(id, part.name, part.group, part)
    })

    hand = createHand(kit.hand)
    left = createHand(kit.hand, -1)
    for (const side of [hand, left]) side.wear(true, true)
    can = createCan()
    can.root.scale.setScalar(.42)
    can.root.position.set(1.18, 1.28, -.95)
    group.add(hand.group, left.group, can.root)
  }
  function item(id, name, object, part = null) {
    items.set(id, { id, name, object, part })
  }

  // ---- The hand -------------------------------------------------------------------------------
  async function reach(at, seconds = .5) {
    hand.goal.rest = false
    hand.goal.at.copy(at)
    hand.goal.turn = [-.5, 0, 0]
    await timeline.wait(seconds)
  }
  const retreat = () => { hand.goal.rest = true }
  const grip = part => rig.localToWorld(part.group.position.clone().add(spot.set(0, part.top - .01, .02)))
  /** Takes the mass off the hook back to the bench, or from the bench onto the hook. */
  async function carryTo(part, toHook) {
    hand.pose('flat')
    await reach(grip(part).add(spot.set(0, .06, .02)), .5)
    await reach(grip(part), .3)
    hand.pose('pinch')
    sfx('take')
    pad.held(part.name)
    if (hung === part) {
      hung = null
      holding = null
      swing.amp = 0
    }
    carry = part
    const goal = toHook ? world(0, TOP - REST, 0) : rig.localToWorld(part.home.clone().add(spot.set(0, part.top, 0)))
    await reach(grip(part).add(spot.set(0, .08, 0)), .35)
    await reach(goal.clone().add(spot.set(0, .05, .02)), .6)
    await reach(goal.clone().add(spot.set(0, -.005, .02)), .3)
    carry = null
    if (toHook) {
      hung = part
      swing = { amp: 0, t0: clock }
      // The hand lowers the mass slowly while the spring takes the weight.
      await timeline.tween(1, () => hand.goal.at.copy(world(0, TOP - REST - stretch - .005, .02)))
    } else {
      part.group.position.copy(part.home)
      part.group.rotation.set(0, 0, 0)
    }
    sfx('click')
    pad.held(null)
    hand.pose('relaxed')
    await reach(hand.goal.at.clone().add(spot.set(0, .06, .06)), .25)
    retreat()
  }
  /** Holds the mass, pulls it down and lets go. */
  async function pull(distance) {
    const part = hung
    hand.pose('flat')
    await reach(grip(part).add(spot.set(0, .04, .03)), .45)
    holding = offset()
    await reach(grip(part), .25)
    hand.pose('grasp')
    sfx('take')
    const from = holding
    await timeline.tween(.7, t => {
      holding = from + (distance - from) * t
      hand.goal.at.copy(grip(part))
    })
    await timeline.wait(.3)
    swing = { amp: distance, t0: clock }
    holding = null
    sfx('click')
    hand.pose('flat')
    await reach(hand.goal.at.clone().add(spot.set(0, .02, .1)), .2)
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
        onWrong: () => question.recap && remind(SPRING_LESSON, say)(question.recap)
      }))
      return order[answer]
    } finally { quiz = null }
  }
  const stage = (index, ...list) => {
    pad.stage(index)
    pad.tasks(list)
  }
  const trial = key => trials.find(one => one.key === key)

  /** The student starts and stops the stopwatch; 10 swings must be within 10 % of the truth. */
  async function time(key, amplitude) {
    const truth = period(hung.mass)
    close = true
    for (;;) {
      pad.mission('10 salınımı ölç', 'Kütle salınıyor. Başlat’a bas. Kronometredeki sayaç 10 salınımı gösterince Durdur’a bas.', 'Bir salınım: kütle en alttan çıkıp yine en alta dönene kadar.')
      await stoppable(pad.choose('Başlat'))
      timing = { from: clock, stopped: null }
      sfx('click')
      pad.mission('Sayıyorsun…', 'Sayaç 10’u gösterince Durdur’a bas.')
      await stoppable(pad.choose('Durdur'))
      const ten = clock - timing.from
      timing.stopped = ten
      sfx('click')
      if (Math.abs(ten / 10 - truth) / truth <= .1) {
        const row = { key, mass: hung.mass, g: gravity, amplitude, stretch: hung.mass * gravity / SPRING_K, tenTime: ten, period: ten / 10 }
        const at = trials.findIndex(one => one.key === key)
        if (at < 0) trials.push(row)
        else trials[at] = row
        const where = key === 'wide' ? ' · 6 cm' : gravity === GRAVITY.moon ? ' · Ay' : ''
        pad.record(key, grams(hung.mass) + where, cm(row.stretch), decimal(ten, 2) + ' s', decimal(row.period, 2) + ' s')
        await timeline.wait(.8)
        close = false
        timing = null
        return row
      }
      say(ten / 10 < truth ? 'Biraz erken durdurdun. Sayaç 10’a varınca dur.' : 'Biraz geç kaldın. Sayaç 10’u gösterir göstermez dur.', 'thinking')
      await timeline.wait(.6)
      timing = null
    }
  }

  async function present() {
    view = 'intro'
    const slides = [
      ['Yay ve kütle', 'Bir oyun parkı yaylı salıncak yapıyor. Ağır çocukla hafif çocuk aynı hızda mı sallanır? Bunun için yayın nasıl salındığını bilmemiz gerek. Yaya kütle as, salınımları ölç. Salıncağı sen tasarlayabilecek misin?'],
      ['Yay', 'Yayın sertliği k = 20 N/m. Kütle asınca yay uzar; arkadaki cetvel uzamayı gösterir.'],
      ['Periyot', 'Bir gidip gelme bir salınımdır, süresi periyottur. Tek salınım çok kısa; 10 salınımın süresini ölçüp 10’a böleceğiz.']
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
    await stoppable(teach({ slides: SPRING_LESSON, say }))
    step()
    view = 'bench'
    say(`${ctx.store.name || 'Arkadaşım'}, bence ağır kütle daha hızlı sallanır! Ağır cisim daha hızlı düşer, daha hızlı da sallanır.`, 'stubborn')
    guess = await ask({ title: 'Önce tahmin et', stem: '400 g’lık kütle, 100 g’lık kütleye göre nasıl sallanır?', options: GUESSES, open: true })
    save(ID, { guess }) // Kept for the final sheet if the student goes on later
    step()
    await ask({ title: 'Neden böyle düşündün?', stem: 'Tahmininin gerekçesini seç. Ölçünce ona geri döneceğiz.', options: ['Ağır olan her şeyi daha hızlı yapar', 'Ağır kütleyi hareket ettirmek daha zordur', 'Emin değilim, ölçüp göreceğim'], open: true })
    step()
  }

  async function masses() {
    for (let i = 0; i < MASSES.length; i++) {
      const left3 = MASSES.filter(mass => !trial(String(mass * 1000))).map(mass => 'mass-' + mass * 1000)
      pad.mission(i ? 'Başka bir kütle as' : 'Kütleyi as', i ? 'Masadaki başka bir kütleye tıkla. Elin eskisini indirip yenisini asar.' : 'Masadaki kütlelerden birine tıkla. Elin onu yayın kancasına asar. 100 g ile başlayabilirsin.', 'Yay çok uzarsa kütle masaya değmez; merak etme.')
      const id = await pick(left3, 'Henüz asmadığın bir kütleye tıkla.')
      if (hung) await carryTo(hung, false)
      await carryTo(items.get(id).part, true)
      await timeline.wait(.6)
      say(`Yay ${cm(hung.mass * gravity / SPRING_K)} uzadı.`, 'thinking')
      step(false)
      pad.mission('Çek ve bırak', 'Kütleye tıkla. Elin onu 3 cm aşağı çekip bırakır.')
      await pick([hung.id], 'Yaydaki kütleye tıkla.')
      await pull(PULL)
      step(false)
      await time(String(hung.mass * 1000), PULL)
      step()
    }
  }

  async function compare() {
    const [light, , heavy] = MASSES.map(mass => trial(String(mass * 1000)))
    stage(2, 'Neden yavaş?', 'Kaç katı?', 'Uzama')
    say(guess === 2 ? 'Ağır olan daha yavaş mı? Sen bunu bilmiştin!' : 'Ağır olan daha yavaş mı sallanıyor? Ben tam tersini sanıyordum…', 'surprised')
    await ask({
      recap: 'Yay aynı yay. Ağır kütleyi aynı kuvvetle hızlandırmak daha uzun sürer: kütle hareketin değişmesine direnir (eylemsizlik).', title: 'Neden yavaş?', stem: 'Ağır kütle neden daha yavaş sallandı?',
      options: ['Aynı yay kuvveti ağır kütleyi daha yavaş hızlandırır', 'Ağır kütle havaya daha çok sürtünür', 'Ağır kütle yayı gevşetti'], correct: 0,
      why: ['Doğru. F = m·a: kuvvet aynıyken kütle büyüyünce ivme küçülür.', 'Hava burada çok az etki eder; sorun kütlenin kendisi.', 'Kütleyi indirince yay eski boyuna döner; gevşemedi.']
    })
    step()
    await ask({
      recap: 'T = 2π·√(m / k). Kütle 4 katı olunca periyot √4 = 2 katı olur.', title: 'Kütle ve periyot', stem: `Kütle 100 g’dan 400 g’a, yani 4 katına çıktı. Periyot ${decimal(light.period, 2)} s’den ${decimal(heavy.period, 2)} s’ye çıktı. Kaç katı oldu?`,
      options: ['Yaklaşık 2 katı', '4 katı', 'Aynı kaldı'], correct: 0,
      why: ['Doğru. Periyot kütlenin kareköküyle büyür.', 'Uzama 4 katı oldu, periyot değil. Veri sekmesine bak.', 'Sayılar farklı: 400 g daha yavaş.']
    })
    step()
    await ask({
      recap: 'x = m·g / k. Kütle 2 katı olunca yayı çeken ağırlık da 2 katı olur, uzama 2 katı olur.', title: 'Uzama', stem: `Uzama 100 g’da ${cm(light.stretch)}, 400 g’da ${cm(heavy.stretch)}. Neden?`,
      options: ['Ağırlık kütleyle aynı oranda artar', 'Yay ağır kütlede yumuşar', 'Cetvel kaydı'], correct: 0,
      why: ['Doğru. Ağırlık m·g, yay bu kuvvet kadar uzar: x = m·g / k.', 'k sabit: yay hep aynı sertlikte.', 'Cetvel sabit; uzamayı kırmızı çizgi gösteriyor.']
    })
    step()
  }

  async function wide() {
    say('Peki daha çok çekersek? Kütle daha uzun yol gider, kesin daha yavaş sallanır!', 'stubborn')
    // After going on, a second "tahmin" title would replace the first prediction in the lab report.
    await ask({ title: back ? 'Sence ne olur?' : 'Önce tahmin et', stem: `${grams(hung.mass)}’ı 3 cm yerine 6 cm çekip bırakırsak periyot ne olur?`, options: ['Artar', 'Aynı kalır', 'Azalır'], open: true })
    step()
    pad.mission('Daha çok çek', 'Kütleye tıkla. Elin bu kez 6 cm çekip bırakır.')
    await pick([hung.id], 'Yaydaki kütleye tıkla.')
    await pull(WIDE)
    step()
    const row = await time('wide', WIDE), before = trial(String(hung.mass * 1000))
    step()
    await ask({
      recap: 'Çok çekince yay daha güçlü çeker, kütle daha hızlı gider. Yol 2 katı, hız da 2 katı: süre aynı kalır.', title: 'Neden değişmedi?', stem: `3 cm’de ${decimal(before.period, 2)} s, 6 cm’de ${decimal(row.period, 2)} s. Yol uzadığı hâlde periyot neden aynı?`,
      options: ['Uzun yolu daha hızlı gidiyor', 'Yay yoruldu', 'Kronometre yanlış ölçtü'], correct: 0,
      why: ['Doğru. Yay ne kadar uzarsa o kadar güçlü çeker; kütle daha hızlı koşar.', 'Yay yorulsaydı periyot değişirdi; değişmedi.', 'İki ölçüm de formülle uyuşuyor: T = 2π·√(m/k).']
    })
    step()
  }

  async function moon() {
    say('Ay’da her şey hafif. Orada yay kesin daha yavaş sallanır!', 'stubborn')
    await ask({ title: back ? 'Sence ne olur?' : 'Önce tahmin et', stem: 'Aynı yay ve aynı kütle Ay’da (g = 1,62 m/s²) nasıl sallanır?', options: ['Daha yavaş', 'Aynı hızda', 'Daha hızlı'], open: true })
    step()
    pad.mission('Ay’ın yerçekimi', 'Yerçekimini Ay’ınkine ayarlayalım. Düğmeye bas ve cetvele bak.')
    await stoppable(pad.choose('Ay yerçekimine geç'))
    gravity = GRAVITY.moon
    sfx('freeze')
    await timeline.wait(1.6)
    say(`Yay kısaldı! Uzama ${cm(hung.mass * gravity / SPRING_K)} oldu.`, 'surprised')
    step()
    pad.mission('Çek ve bırak', 'Kütleye tıkla. Elin onu 3 cm çekip bırakır.')
    await pick([hung.id], 'Yaydaki kütleye tıkla.')
    await pull(PULL)
    const row = await time('moon', PULL), earth = trial(String(hung.mass * 1000))
    step()
    await ask({
      recap: 'Uzama g ile değişir: x = m·g / k. Periyot formülü T = 2π·√(m / k) içinde g yok; Ay’da da aynıdır.', title: 'Ay’da ne değişti?', stem: `Dünya’da ${decimal(earth.period, 2)} s, Ay’da ${decimal(row.period, 2)} s. Uzama ise kısaldı. Neden?`,
      options: ['g yalnız uzamayı değiştirir, periyodu değil', 'Ay’da kütle hafifler, periyot da kısalır', 'Ay’da yay sertleşir'], correct: 0,
      why: ['Doğru. Ağırlık azaldı, yay az uzadı; ama kütle aynı, yay aynı: periyot aynı.', 'Kütle değişmez, ağırlık değişir. Periyot aynı çıktı.', 'k sabit; yay aynı yay.']
    })
    step()
    pad.mission('Dünya’ya dön', 'Yerçekimini yeniden Dünya’nınkine ayarla.')
    await stoppable(pad.choose('Dünya yerçekimine dön'))
    gravity = GRAVITY.earth
    step(false)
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
    back = false
    if (saved && !saved.done && saved.stage > 0 && saved.stage < STAGES.length) {
      pad.tasks([])
      pad.mission(`Tekrar hoş geldin, ${ctx.store.name || 'kaşif'}!`, `Geçen sefer “${STAGES[saved.stage]}” adımında kalmıştın. Ölçümlerin, puanın ve süren defterinde duruyor.`)
      if (await stoppable(pad.choose('Kaldığın yerden devam et', 'Baştan başla')) === 0) {
        back = true
        from = restore(saved)
      }
    }
    if (from < 1) {
      stage(0, 'Deneyi tanı', 'Tahmin et', 'Nedenini söyle')
      await present()
    }
    if (from < 2) {
      stage(1, '100 g', '200 g', '400 g')
      await masses()
    }
    if (from < 3) await compare()
    if (from < 4) {
      stage(3, 'Tahmin et', '6 cm çek', 'Ölç', 'Nedenini söyle')
      await wide()
    }
    if (from < 5) {
      stage(4, 'Tahmin et', 'Ay’a ayarla', 'Ölç', 'Nedenini söyle')
      await moon()
    }
    stage(5, 'Sınav', 'Evde dene')
    // Before the home sheet, as in the other labs: the sheet stays open after pad.home() and would cover the exam.
    await stoppable(examSection(pad, ask, TESTS.spring, say)) // Miraç's four questions; the result goes into Defterim
    step()
    await stoppable(pad.home({
      title: 'Evde dene: lastik salıncak', safe: 'Lastiği yüzüne doğru germe. Bir yetişkinle dene.',
      steps: ['Bir lastiği kapı koluna ya da kaleme as.', 'Ucuna küçük bir poşet bağla, içine 2 bozuk para koy.', 'Poşeti biraz çekip bırak. 10 salınımı say, telefonla süresini ölç.', 'Parayı 8’e çıkar ve yeniden ölç.'],
      ask: 'Para 4 katı olunca 10 salınımın süresi ne oldu? Neden?'
    }))
    step()
    finish()
  }
  /**
   * Brings back the saved page and the bench for a student who goes on from Defterim.
   * The table rows are ['400 g · 6 cm', '20,0 cm', '8,89 s', '0,89 s']. Returns the stage to start from:
   * from "Karşılaştır" on, all three masses must have been measured, otherwise the masses are hung again.
   */
  function restore(saved) {
    const keyOf = name => name.includes('6 cm') ? 'wide' : name.includes('Ay') ? 'moon' : String(Number.parseInt(name, 10))
    const number = text => Number.parseFloat(String(text).replace(',', '.'))
    const rows = (saved.rows ?? []).map(row => ({ row, key: keyOf(String(row[0])), mass: Number.parseInt(row[0], 10) / 1000 }))
    const measured = MASSES.every(mass => rows.some(({ key }) => key === String(mass * 1000)))
    const from = saved.stage >= 2 && !measured ? 1 : saved.stage
    pad.resume({ ...saved, rows: [] })
    // The table goes back with the same keys the bench uses, so a new reading replaces its old row.
    for (const { row, key } of rows) pad.record(key, ...row)
    guess = saved.guess ?? 0
    done = DONE_AT[from]
    pad.progress(done / TASKS)
    view = 'bench'
    room.show(screen)
    if (from < 2) return from
    for (const { row, key, mass } of rows) trials.push({ key, mass, g: key === 'moon' ? GRAVITY.moon : GRAVITY.earth, amplitude: key === 'wide' ? WIDE : PULL, stretch: number(row[1]) / 100, tenTime: number(row[2]), period: number(row[3]) })
    // The last mass hung in "Kütle as" stays on the hook for the next stages.
    const last = rows.filter(({ key }) => /^\d+$/.test(key)).at(-1)
    hung = items.get('mass-' + last.key).part
    swing = { amp: 0, t0: clock }
    return from
  }
  function finish() {
    const { bus } = ctx, result = springResult(trials)
    pad.progress(1)
    pad.stage(STAGES.length)
    pad.finish() // Defterim: done, with the score and the time
    confetti()
    sfx('win')
    say('Tamam, ikna oldum! Ağır kütle daha yavaş sallanıyor: periyot kütlenin kareköküyle büyüyor.', 'convinced')
    if (result) bus.emit('experiment:done', result)
    const teacher = result && GUIDES[ID]
    pad.finish()
    pad.sheet(`<h2>Kanıtladın! Puanın %${pad.score}</h2><p>Kütle 4 katı olunca periyot 2 katı oldu: T = 2π·√(m/k). Çekme miktarı ve yerçekimi periyodu değiştirmedi. Tahminin “${GUESSES[guess]}” idi${guess === 2 ? ', kanıtladın' : '; ölçüm onu değiştirdi'}. Süren ${pad.time}.</p>${pad.table}`, [
      ...teacher ? [["Can'ı ikna et", () => { pad.closeSheet(); bus.emit('teacher:open', { experimentId: ID, result }) }]] : [],
      ['Deneylere dön', () => bus.emit('scene:goto', { to: 'hub' })],
      ['Tekrar yap', start]
    ])
  }

  function reset() {
    hung = null
    holding = null
    swing = { amp: 0, t0: 0 }
    stretch = 0
    gravity = GRAVITY.earth
    timing = null
    trials.length = 0
    for (const { part } of items.values()) {
      if (!part) continue
      part.group.position.copy(part.home)
      part.group.rotation.set(0, 0, 0)
    }
  }
  function stop() {
    live = close = false
    timeline.clear()
    for (const reject of stops) reject(STOP)
    stops = []
    picking?.reject(STOP)
    picking = carry = null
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

  /** "100 gramı as", "başlat", "durdur", "devam": the words do what a click does. */
  function command(text) {
    const words = fold(text), options = pad.root.querySelectorAll('.pd-options button:not(:disabled)')
    if (text.includes('?') || / (neden|niye|nasil|nedir|mi|mu|ne olur) /.test(words)) return null
    if (options.length) {
      const index = [/ (a|birinci|ilk) /, / (b|ikinci) /, / (c|ucuncu) /].findIndex(pattern => pattern.test(words))
      const option = [...options].find(button => words.includes(fold(button.lastChild.textContent))) ?? options[index]
      option?.click()
      return option ? 'Seçtim.' : null
    }
    const button = [...pad.root.querySelectorAll('.pd-row button, .pd-sheet:not([hidden]) .pd-main')].find(one => words.includes(fold(one.textContent.split(' ')[0])))
      ?? (/ (devam|tamam|anladim|gec) /.test(words) && pad.root.querySelector('.pd-row .pd-main'))
    if (button) {
      button.click()
      return 'Tamam!'
    }
    if (!picking) return null
    const id = picking.ids.find(one => / (kutle|agirlik|cek|birak) /.test(words) && (!/\d/.test(words) || words.includes(one.split('-')[1])))
    if (!id) return null
    return choose(id) ? `${items.get(id).name} geliyor.` : null
  }

  // ---- Mouse ----------------------------------------------------------------------------------
  const point = event => mouse.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2)
  function under() {
    if (!picking) return null
    ray.setFromCamera(mouse, ctx.camera)
    let best = null, near = Infinity
    for (const id of picking.ids) {
      const hit = ray.ray.intersectBox(box.setFromObject(items.get(id).object).expandByScalar(.015), spot), distance = hit ? hit.distanceTo(ctx.camera.position) : Infinity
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
    id: 'spring-lab',
    async init(context) {
      ctx = context
      build(await loadKit())
      pad = createLabPad({
        stages: STAGES, theory: THEORY, columns: ['Kütle', 'Uzama', '10 salınım', 'Periyot'], empty: 'Henüz ölçüm yok. Kütle as, çek ve 10 salınımı ölç.', journal: { id: 'spring', title: 'Yay ve kütle' },
        onPause: value => { if (value) hush() }, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }),
        onSelect: () => picking && choose(picking.ids[focus] ?? null),
        onStep(by) { if (picking) focus = ((focus < 0 ? (by > 0 ? -1 : 0) : focus) + by + picking.ids.length) % picking.ids.length }
      })
      chat = createAsk({
        root: pad.root, command, quiet: hush, say: text => say(text, 'thinking'),
        context: () => ({ step: `Yay ve kütle: k = ${SPRING_K} N/m, g = ${decimal(gravity, 2)} m/s², asılı kütle ${hung ? grams(hung.mass) : 'yok'}, uzama ${cm(stretch)}, periyot ${hung ? decimal(period(hung.mass), 2) + ' s' : '–'}`, quiz })
      })
    },
    enter() {
      ctx.scene.add(group)
      ctx.scene.background = new T.Color(0xc9ced3)
      fov = ctx.camera.fov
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
        clock += dt
        timeline.update(dt)
        chat.update()
        pad.update(dt)
      }
      // On a phone the close view puts the stopwatch under Can's talk button; the bench view keeps it in sight.
      const { eye: [x, y, z], look: [lx, ly, lz], fov: wide } = VIEWS[close && view === 'bench' && ctx.camera.aspect >= 1 ? 'close' : view]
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
      camera.position.set(eye.x + clamp(mouse.x, -1, 1) * .02, eye.y, eye.z)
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

      // The spring takes the weight slowly; the mass hangs from its lower end.
      if (!pad.paused) stretch = damp(stretch, hung ? hung.mass * gravity / SPRING_K : 0, 3, dt)
      const low = end()
      coil.scale.y = TOP - low
      pointer3.position.set(-.035, low, -.012)
      if (hung) hung.group.position.set(0, low - hung.top, 0)
      if (carry) {
        rig.worldToLocal(hand.root.localToWorld(held.set(0, -.03, -.06)))
        carry.group.position.set(held.x, held.y - carry.top, held.z)
      }

      // Stopwatch: time and swings since Başlat.
      const elapsed = timing ? timing.stopped ?? clock - timing.from : 0
      const swings = timing && hung ? Math.floor(elapsed / period(hung.mass) + 1e-6) : 0
      const text = `${decimal(elapsed, 2)} s · ${swings}`
      if (text !== shown) watch.draw(shown = text, timing?.stopped != null ? '#ffd27a' : '#5ff0b0')

      can.root.position.y = 1.28 + Math.sin(now) * .01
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
