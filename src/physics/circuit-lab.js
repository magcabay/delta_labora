import * as T from 'three'
import { gaze } from '../core/motion.js'
import { createCan } from '../core/can.js'
import { confetti } from '../core/confetti.js'
import { EXPERIMENTS } from '../core/contracts.js'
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
import { VOLTS, label, makeCell, makeFuse, makeLamp, makeMeter, makeSwitch, makeWire, standard } from './circuit-parts.js'
import { decimal } from './fall.js'
import { LAMP_OHMS, circuitResult } from './result.js'
import { TESTS, examSection } from '../chem/exam.js'
import { save } from '../core/journal.js'
import { CIRCUIT_LESSON } from './lessons.js'

const BENCH = .928 // Top of the mat on the student's bench
const RIG = new T.Vector3(.16, BENCH, -.3), SIZE = .42 // The board is built in its own units, then made smaller
/** Where the student looks. The bench view keeps the board right of the mission card. */
const VIEWS = {
  intro: { eye: [-.55, 1.6, 1.1], look: [-1.35, 1.72, -2.5], fov: 40 },
  bench: { eye: [.04, 1.38, .5], look: [-.1, .9, -.4], fov: 50 },
  close: { eye: [.1, 1.3, .3], look: [.02, .93, -.4], fov: 38 }
}
// Under the tips of thumb, index and middle finger in the pinch pose, in the hand's own space: the top of a held part is here.
const GRIP = new T.Vector3(-.015, -.03, .035)
const SAFE = 8, PART = 1.3 // Parts are drawn a little larger than the board so they read from the bench
const LOOP = { left: -.6, right: .6, back: -.1, front: .34 }, TRAY = -.42, DOTS = 28
/** Where parts plug in, in the order the current goes round from the + end of the cell. */
const SLOTS = {
  cell: { x: -.25, z: LOOP.front, turn: 0, label: 'Pil' },
  switch: { x: .3, z: LOOP.front, turn: 0, label: 'Anahtar' },
  gap: { x: LOOP.right, z: (LOOP.back + LOOP.front) / 2, turn: Math.PI / 2, label: 'Kablo' },
  lamp: { x: 0, z: LOOP.back, turn: 0, label: 'Ampul' }
}
/** The ammeter clips on either side of the lamp. The current reaches "before" first. */
const PROBES = { before: { x: .3, z: LOOP.back, label: 'Ampulden önce' }, after: { x: -.3, z: LOOP.back, label: 'Ampulden sonra' } }
const FUSE = { x: LOOP.left, z: (LOOP.back + LOOP.front) / 2 }
const STAGES = ['Tanıtım', 'Devre kur', 'Ölç', 'Pil değiştir', 'Kısa devre', 'Evde dene'], TASKS = 23
/** Tasks already ticked when each stage starts: a student who goes on from Defterim sees the right share. */
const DONE_AT = [0, 3, 9, 15, 18, 22]
/** The mission on the wall screen at the start. */
const MISSION = { from: 'Okul tiyatrosu · Işık ekibi', title: 'Akım ampulde biter mi?', goal: 'Yarın gösteri var, sahne ışığı sönük. Herkes akımın ampulde bittiğini söylüyor. Akımı ampulden önce ve sonra ölç: ışığı geri getirebilecek misin?', facts: ['Pil: 1,5 / 3 / 4,5 V', 'Ampul: 10 Ω', 'Ölçü: ampermetre'] }
const GUESSES = ['Öncekinden az', 'Öncekiyle aynı', 'Sıfır olur']
const THEORY = `<h3>Basit elektrik devresi</h3><p>Pil, anahtar, ampul ve kablolar kesintisiz bir yol kurarsa devre kapalıdır ve akım dolaşır. Yol bir yerden kopunca akım her yerde durur.</p>
  <h3>Ohm yasası</h3><p>I = V / R. Akım (amper) gerilimle (volt) artar, dirençle (ohm) azalır. Ampulün direnci 10 Ω.</p>
  <h3>Ampermetre</h3><p>Akımı ölçer ve devreye seri bağlanır: akım onun içinden geçer.</p>
  <h3>Güvenlik</h3><p>Yalnız düşük gerilimli pillerle çalışılır. Prizdeki elektrik öldürücüdür: prizle asla deneme yapılmaz. Kısa devrede akım çok büyür, sigorta devreyi keser.</p>`
const { damp, clamp } = T.MathUtils

/** The schematic on the wall screen: cell, switch, lamp, two ammeters and the fuse. */
function schematic() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1216, height: 640 }), pen = canvas.getContext('2d')
  pen.fillStyle = '#0d1d33'
  pen.fillRect(0, 0, 1216, 640)
  pen.fillStyle = '#ffffff'
  pen.font = '700 40px Inter, sans-serif'
  pen.fillText('Basit elektrik devresi', 60, 74)
  pen.fillStyle = '#ffb347'
  pen.font = '600 32px Inter, sans-serif'
  pen.fillText('I = V / R', 60, 120)
  const [left, right, top, bottom] = [240, 980, 210, 560]
  pen.strokeStyle = '#7fc4ee'
  pen.lineWidth = 7
  pen.strokeRect(left, top, right - left, bottom - top)
  const gap = (x, y, w, h) => { pen.fillStyle = '#0d1d33'; pen.fillRect(x, y, w, h) }
  // Cell: long and short plate.
  gap(470, bottom - 10, 60, 20)
  pen.lineWidth = 8
  pen.strokeStyle = '#ffffff'
  pen.beginPath()
  pen.moveTo(478, bottom - 42); pen.lineTo(478, bottom + 42); pen.moveTo(522, bottom - 24); pen.lineTo(522, bottom + 24)
  pen.stroke()
  // Switch.
  gap(700, bottom - 10, 90, 20)
  pen.beginPath()
  pen.moveTo(700, bottom); pen.lineTo(780, bottom - 40)
  pen.stroke()
  // Lamp and the two ammeters on the top wire.
  const ring = (x, text) => {
    gap(x - 46, top - 10, 92, 20)
    pen.fillStyle = '#0d1d33'
    pen.beginPath(); pen.arc(x, top, 42, 0, Math.PI * 2); pen.fill(); pen.stroke()
    pen.fillStyle = '#ffffff'
    pen.font = '700 42px Inter, sans-serif'
    pen.textAlign = 'center'
    pen.fillText(text, x, top + 15)
    pen.textAlign = 'left'
  }
  ring(610, '×')
  pen.strokeStyle = '#ffb347'
  ring(420, 'A')
  ring(800, 'A')
  pen.fillStyle = '#c9d8ea'
  pen.font = '500 26px Inter, sans-serif'
  pen.textAlign = 'center'
  for (const [x, text] of [[420, 'sonra'], [610, 'ampul'], [800, 'önce'], [500, 'pil'], [745, 'anahtar']]) pen.fillText(text, x, x === 500 || x === 745 ? bottom + 80 : top - 62)
  // Fuse on the left wire.
  gap(left - 10, 350, 20, 70)
  pen.strokeStyle = '#ffffff'
  pen.strokeRect(left - 18, 350, 36, 70)
  pen.textAlign = 'left'
  pen.fillText('sigorta', left + 30, 395)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

/**
 * Electric circuit, first person: the student's hand plugs the parts into the board,
 * closes the switch and measures the current on both sides of the lamp. I = V / R with a 10 Ω lamp.
 * Can's claim: "Akım ampulde harcanır!"
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createCircuitScene() {
  const group = new T.Group(), rig = new T.Group(), timeline = createTimeline(), ray = new T.Raycaster(), mouse = new T.Vector2(9, 9), box = new T.Box3()
  const spot = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3(), held = new T.Vector3(), pinch = new T.Vector3(), facing = new T.Quaternion(), eye = new T.Vector3(...VIEWS.intro.eye), items = new Map()
  let ctx, room, can, hand, left, pad, chat, dots, fuseGlass, fuseWire, screen, fov = 62
  let picking = null, carry = null, hover = null, focus = -1, drag = null, turn = { x: 0, y: 0 }, view = 'bench', close = false, quiz = null, live = false, done = 0, flash = 0, flow = 0, guess = 0
  let stops = [], back = false // back: going on from the step saved in Defterim
  const plugged = {}, readings = []
  let state = { closed: false, volts: 0, ohms: 0, amps: 0 }, switchOn = false, fuseOk = true

  const say = (text, mood = 'happy') => narrate(can, [{ text, mood }])
  const stations = createStations() // A click on the wall screen or the window glides the camera there
  let brief = null
  const stoppable = promise => Promise.race([promise, new Promise((_, reject) => stops.push(reject))])
  const step = () => {
    pad.progress(Math.min(1, ++done / TASKS))
    pad.tick()
  }

  // ---- The board -----------------------------------------------------------------------------
  function build(kit) {
    room = createLabRoom(kit)
    brief = drawBriefing(MISSION)
    screen = schematic()
    group.add(room.group)
    rig.position.copy(RIG)
    rig.scale.setScalar(SIZE)
    group.add(rig)

    const board = new T.Mesh(new T.BoxGeometry(2.1, .02, 1.12), standard(0x1d2a3c, { roughness: .8 }))
    board.position.set(0, .01, -.05)
    board.receiveShadow = true
    rig.add(board)
    const copper = standard(0xc98a4a, { metalness: .85, roughness: .3 })
    const track = (x1, z1, x2, z2) => {
      const strip = new T.Mesh(new T.BoxGeometry(Math.abs(x2 - x1) + .014, .004, Math.abs(z2 - z1) + .014), copper)
      strip.position.set((x1 + x2) / 2, .022, (z1 + z2) / 2)
      rig.add(strip)
    }
    track(LOOP.left, LOOP.front, LOOP.right, LOOP.front)
    track(LOOP.right, LOOP.back, LOOP.right, LOOP.front)
    track(LOOP.left, LOOP.back, LOOP.right, LOOP.back)
    track(LOOP.left, LOOP.back, LOOP.left, LOOP.front)
    const mark = (x, z, turn, color, w = .17, d = .08) => {
      const mesh = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color, transparent: true, opacity: .45, depthWrite: false }))
      mesh.position.set(x, .026, z)
      mesh.rotation.y = turn
      rig.add(mesh)
      return mesh
    }
    const tag = (text, x, z, width = .26) => {
      const { mesh } = label(text, { width, height: width * .28 })
      mesh.position.set(x, .027, z)
      rig.add(mesh)
      return mesh
    }
    for (const [id, slot] of Object.entries(SLOTS)) {
      slot.pad = mark(slot.x, slot.z, slot.turn, 0x2f9dff)
      if (id === 'gap') tag(slot.label, slot.x + .14, slot.z).rotation.z = Math.PI / 2
      else tag(slot.label, slot.x, slot.z + (slot.z === LOOP.front ? .1 : .13)) // Inside the loop, where the part cannot hide it
    }
    for (const probe of Object.values(PROBES)) {
      probe.pad = mark(probe.x, probe.z, 0, 0xf0b429, .09, .09)
      tag(probe.label, probe.x, probe.z + .13, .34)
    }
    const fuse = makeFuse()
    fuse.group.position.set(FUSE.x, .02, FUSE.z)
    fuse.group.scale.setScalar(PART)
    fuse.group.traverse(mesh => { if (mesh.isMesh) mesh.castShadow = true })
    fuseGlass = fuse.glass
    fuseWire = fuse.wire
    tag('Sigorta', FUSE.x - .13, FUSE.z, .24).rotation.z = Math.PI / 2
    rig.add(fuse.group)
    item('fuse', 'Sigorta', fuse.group)

    // Current: bright dots round the track, faster for a larger current.
    dots = new T.InstancedMesh(new T.SphereGeometry(.008, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(0xffd27a).multiplyScalar(2), toneMapped: false }), DOTS)
    dots.visible = false
    rig.add(dots)

    // Parts on the tray at the back of the board, left to right.
    const tray = new T.Mesh(new T.BoxGeometry(1.95, .012, .2), standard(0x3a4a60, { roughness: .8 }))
    tray.position.set(0, .026, TRAY)
    rig.add(tray)
    const add = (id, name, made, x, extra = {}) => {
      made.group.scale.setScalar(PART)
      const part = { id, name, ...made, home: new T.Vector3(x, made.group.position.y + .032, TRAY), slot: null, ...extra }
      part.group.position.copy(part.home)
      part.group.traverse(mesh => { if (mesh.isMesh) mesh.castShadow = true })
      rig.add(part.group)
      item(id, name, part.group, part)
      return part
    }
    // The mission card covers the left of the screen, so the ammeter waits at the right end.
    VOLTS.forEach((volts, i) => add('cell-' + volts, decimal(volts, 1) + ' V pil', makeCell(volts), -.8 + i * .235, { volts }))
    add('switch', 'Anahtar', makeSwitch(), -.09)
    add('lamp', 'Ampul', makeLamp(), .12)
    add('wire-a', 'Kablo', makeWire(), .3)
    add('wire-b', 'Kablo', makeWire(), .5)
    add('meter', 'Ampermetre', makeMeter(), .77)
    const lamp = items.get('lamp').part
    lamp.light.distance = 1.4

    hand = createHand(kit.hand)
    left = createHand(kit.hand, -1)
    for (const side of [hand, left]) side.wear(true, true)
    can = createCan()
    can.root.scale.setScalar(.42)
    can.root.position.set(.9, 1.3, -1.45)
    group.add(hand.group, left.group, can.root)
  }
  function item(id, name, object, part = null) {
    items.set(id, { id, name, object, part })
  }

  // ---- What the circuit does ------------------------------------------------------------------
  function evaluate() {
    const cell = plugged.cell, inLoop = Object.values(plugged)
    const complete = Object.keys(SLOTS).every(id => plugged[id]) && cell?.volts
    const ohms = plugged.lamp?.id === 'lamp' ? LAMP_OHMS : 0
    const open = plugged.switch?.id === 'switch' && !switchOn
    const closed = Boolean(complete && !open && fuseOk)
    if (closed && ohms === 0) {
      // Short circuit: the current would be huge, the fuse opens at once.
      fuseOk = false
      flash = 1
      sfx('impact')
      state = { closed: false, volts: cell.volts, ohms, amps: 0 }
    } else state = { closed, volts: cell?.volts ?? 0, ohms, amps: closed ? cell.volts / ohms : 0 }
    const meter = items.get('meter').part
    meter.face.draw(meter.slot ? decimal(state.amps, 2) + ' A' : '— A', state.amps > 0 ? '#5ff0b0' : '#7fe0ff')
    if (meter.slot && state.amps > 0) {
      let row = readings.find(reading => reading.voltage === state.volts)
      if (!row) readings.push(row = { voltage: state.volts })
      row[meter.slot] = state.amps
      const cellText = value => value === undefined ? '–' : decimal(value, 2) + ' A'
      pad.record(state.volts, decimal(state.volts, 1) + ' V', cellText(row.before), cellText(row.after))
    }
    return inLoop
  }

  // ---- The hand -------------------------------------------------------------------------------
  async function reach(at, seconds = .5) {
    hand.goal.rest = false
    hand.goal.at.copy(at)
    // The arm's own direction, as in the chemistry and biology benches. The extra downward pitch (-.5) bent the wrist
    // about 30° more and the hand stood crooked over the parts. The small turn matches the resting hand, so there is no twist.
    hand.goal.turn = [0, .1, 0]
    await timeline.wait(seconds)
  }
  const retreat = () => { hand.goal.rest = true }
  /** Brings the pinching fingertips `lift` above the top of the part standing at `at`. */
  function pinchAt(part, at, lift, seconds) {
    hand.root.getWorldQuaternion(facing)
    return reach(at.clone().add(spot.set(0, part.grip + lift, 0)).sub(pinch.copy(GRIP).applyQuaternion(facing)), seconds)
  }
  /** The hand takes a part and puts it where it belongs: a slot, a probe or back on the tray. */
  async function move(part, to) {
    const from = rig.localToWorld(part.group.position.clone())
    // Height of the part: the fingertips close on its top, never lower than 2 cm above the board.
    part.grip = Math.max(.02, box.setFromObject(part.group).max.y - from.y)
    hand.pose('flat')
    await pinchAt(part, from, .06, .55)
    await pinchAt(part, from, 0, .3)
    hand.pose('pinch')
    sfx('take')
    pad.held(part.name)
    if (part.slot) {
      if (SLOTS[part.slot]) {
        delete plugged[part.slot]
        SLOTS[part.slot].pad.visible = true
      } else PROBES[part.slot].pad.visible = true
      part.slot = null
      evaluate()
    }
    carry = part
    const target = to === 'home' ? part.home : (SLOTS[to] ?? PROBES[to])
    const goal = rig.localToWorld(new T.Vector3(target.x, 0, target.z))
    await pinchAt(part, from, .08, .3)
    await pinchAt(part, goal, .08, .6)
    await pinchAt(part, goal, 0, .3)
    carry = null
    part.group.rotation.y = to === 'home' ? 0 : SLOTS[to]?.turn ?? 0
    if (to === 'home') part.group.position.copy(part.home)
    else {
      part.group.position.set(target.x, part.home.y, target.z)
      part.slot = to
      target.pad.visible = false
      if (SLOTS[to]) plugged[to] = part
    }
    sfx('click')
    pad.held(null)
    hand.pose('relaxed')
    await pinchAt(part, goal, .06, .25)
    retreat()
    evaluate()
  }
  /** Presses the lever of the switch. */
  async function flip() {
    const part = items.get('switch').part, at = rig.localToWorld(part.group.position.clone())
    hand.pose('flat')
    await reach(at.clone().add(spot.set(.02, .08, .04)), .5)
    await reach(at.clone().add(spot.set(.02, .03, .02)), .2)
    switchOn = !switchOn
    sfx('click')
    evaluate()
    await reach(at.clone().add(spot.set(.02, .1, .06)), .25)
    hand.pose('relaxed')
    retreat()
  }
  /** Changes the fuse: the pinching fingertips close on the top of its glass, as when a part is taken, never in the board. */
  async function newFuse() {
    const fuse = items.get('fuse').object, at = rig.localToWorld(fuse.position.clone())
    const glass = { grip: Math.max(.02, box.setFromObject(fuse).max.y - at.y) }
    hand.pose('pinch')
    await pinchAt(glass, at, .06, .5)
    await pinchAt(glass, at, 0, .3)
    fuseOk = true
    sfx('click')
    evaluate()
    hand.pose('relaxed')
    await pinchAt(glass, at, .06, .25)
    retreat()
  }
  /** Puts a part straight into a slot or probe, without the hand. */
  function seat(part, to) {
    const target = SLOTS[to] ?? PROBES[to]
    part.group.rotation.y = SLOTS[to]?.turn ?? 0
    part.group.position.set(target.x, part.home.y, target.z)
    part.slot = to
    target.pad.visible = false
    if (SLOTS[to]) plugged[to] = part
  }
  /**
   * Builds the board as it stood when the stage began, for a student who goes on from Defterim.
   * rows: the saved table, one row per cell: ['3,0 V', '0,30 A', '0,30 A'].
   */
  function restore(from, rows = []) {
    done = DONE_AT[from]
    pad.progress(done / TASKS)
    view = 'bench'
    room.show(screen)
    if (from < 2) return
    const number = text => Number.parseFloat(String(text).replace(',', '.'))
    const volts = rows.map(row => number(row[0])).filter(value => VOLTS.includes(value))
    // Measuring uses the first cell; trying cells uses the other two; the short circuit keeps the last one tried.
    const cell = (from >= 4 ? volts.at(-1) : volts[0]) ?? 3
    // The readings come back as the table had them: a cell tried only after the lamp keeps "–" before it.
    const amps = text => Number.isFinite(number(text)) ? number(text) : undefined
    for (const value of from >= 4 ? volts : from === 3 ? [cell] : []) {
      const row = rows.find(one => number(one[0]) === value)
      readings.push({ voltage: value, before: row ? amps(row[1]) : value / LAMP_OHMS, after: row ? amps(row[2]) : value / LAMP_OHMS })
    }
    seat(items.get('cell-' + cell).part, 'cell')
    seat(items.get('switch').part, 'switch')
    seat(items.get('wire-a').part, 'gap')
    seat(items.get('lamp').part, 'lamp')
    if (from >= 3) seat(items.get('meter').part, 'after')
    switchOn = true
    evaluate()
  }

  // ---- The student ----------------------------------------------------------------------------
  /** Waits until the student clicks (or says) one of the ids. */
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
      // Answers are written with the right one first; the student sees them in a new order each time.
      const order = question.options.map((_, i) => i)
      if (!question.open) order.sort(() => Math.random() - .5)
      const answer = await stoppable(pad.ask({
        ...question, options: order.map(i => question.options[i]), why: Array.isArray(question.why) ? order.map(i => question.why[i]) : question.why,
        correct: question.open ? undefined : order.indexOf(question.correct ?? 0),
        onWrong: () => question.recap && remind(CIRCUIT_LESSON, say)(question.recap)
      }))
      return order[answer]
    } finally { quiz = null }
  }
  const stage = (index, ...list) => {
    pad.stage(index)
    pad.tasks(list)
  }

  async function present() {
    view = 'intro'
    const slides = [
      ['Elektrik devresi', 'Okul tiyatrosu yarın gösteri yapacak ama sahne ışığı sönük yanıyor. Herkes akımın ampulde bittiğini söylüyor. Işığı düzeltmek için akımın devrede nasıl dolaştığını bilmemiz gerek. Devreyi kur, akımı iki yerden ölç. Işığı geri getirebilecek misin?'],
      ['Devre', 'Pil, anahtar, ampul ve kabloyla bir devre kuracağız. Duvardaki ekranda devrenin şeması var.'],
      ['Ampermetre', 'Sarı alet ampermetre. Akımı ölçer. Onu ampulün önüne ve arkasına takıp akımı karşılaştıracağız.'],
      ['Güvenlik', 'Biz yalnız düşük gerilimli pil kullanırız. Prizdeki elektrik öldürür: prizle asla deneme yapma!']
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
    await stoppable(teach({ slides: CIRCUIT_LESSON, say }))
    step()
    view = 'bench'
    say(`${ctx.store.name || 'Arkadaşım'}, bence akım ampulde harcanır! Ampule giren akım çoktur, pile dönen akım azdır.`, 'stubborn')
    guess = await ask({ title: 'Önce tahmin et', stem: 'Akımı ampulden önce ve ampulden sonra ölçsek, sonraki akım ne olur?', options: GUESSES, open: true })
    save('circuit', { guess }) // Kept for the final sheet if the student goes on later
    step()
    await ask({ title: 'Neden böyle düşündün?', stem: 'Tahmininin gerekçesini seç. Ölçünce ona geri döneceğiz.', options: ['Ampul akımın bir kısmını kullanır', 'Akım bir halkada dolaşır', 'Emin değilim, ölçüp göreceğim'], open: true })
    step()
  }

  async function assemble() {
    const order = [
      ['cell', ['cell-1.5', 'cell-3', 'cell-4.5'], 'Pili tak', 'Tepsideki pillerden birine tıkla. Elin onu “Pil” yuvasına takar. 3 V ile başlayabilirsin.'],
      ['switch', ['switch'], 'Anahtarı tak', 'Şimdi anahtara tıkla.'],
      ['gap', ['wire-a', 'wire-b'], 'Kabloyu tak', 'Kırmızı kablolardan birine tıkla: sağdaki boşluğu kapatacak.'],
      ['lamp', ['lamp'], 'Ampulü tak', 'Son olarak ampule tıkla.']
    ]
    for (const [slot, ids, title, text] of order) {
      pad.mission(title, text, 'Mavi yuvalar boş yerleri gösterir. Parçanın üstüne gelince adı çıkar.')
      const id = await pick(ids, 'Sırayla gidelim: ' + text)
      await move(items.get(id).part, slot)
      step()
    }
    pad.mission('Anahtarı kapat', 'Devre hazır ama anahtar açık. Anahtara tıkla.')
    await pick(['switch'], 'Anahtara tıkla.')
    await flip()
    step()
    close = true
    say('Ampul yandı! Gördün mü, ampul akımı yiyor. Pile dönen akım az kalıyor.', 'stubborn')
    await timeline.wait(1.2)
    close = false
    await ask({
      recap: 'Akım ancak kesintisiz, kapalı bir yolda dolaşır. Anahtar yolu tamamlayınca ampul yandı.', title: 'Neden yandı?', stem: 'Anahtarı kapatınca ampul neden yandı?',
      options: ['Devre kapandı, akım dolaşabildi', 'Pil ampule ışık gönderdi', 'Anahtar ısındı ve ampulü yaktı'], correct: 0,
      why: ['Doğru. Yol kesintisiz olunca yükler pilden çıkıp ampulden geçerek pile döner.', 'Pil ışık değil, yükleri iten bir gerilim sağlar.', 'Anahtar yalnız yolu açar ya da kapatır.']
    })
    step()
  }

  async function measure() {
    const meter = items.get('meter').part
    pad.mission('Ampulden önce ölç', 'Sarı ampermetreye tıkla. Elin onu ampulden önceki sarı noktaya takar.')
    await pick(['meter'], 'Ampermetreye tıkla.')
    await move(meter, 'before')
    close = true
    step()
    await timeline.wait(1.2)
    pad.mission('Şimdi ampulden sonra', `Ampulden önce ${decimal(state.amps, 2)} A. Ampermetreye yine tıkla, ampulün öbür yanına taşı.`)
    await pick(['meter'], 'Ampermetreye tıkla.')
    await move(meter, 'after')
    step()
    await timeline.wait(1.2)
    close = false
    say(guess === 1 ? 'İkisi de aynı mı? Sen bunu bilmiştin!' : 'İkisi de aynı mı? Ama ben akımın harcandığından emindim…', 'surprised')
    await ask({
      recap: 'Tek yollu bir devrede akım her noktada aynıdır. Ampule ne kadar akım girerse o kadarı çıkar.', title: 'Ölçüm ne diyor?', stem: `Ampulden önce de sonra da ${decimal(state.amps, 2)} A. Bu ne anlatır?`,
      options: ['Akım ampulde harcanmaz', 'Ampul akımı çoğaltır', 'Ampermetre bozuk'], correct: 0,
      why: ['Doğru. Yükler ampulden geçip yoluna devam eder; hiçbiri ampulde kalmaz.', 'Öyle olsa sonraki akım büyük çıkardı.', 'İki ölçüm de I = V / R = 3 / 10 ile uyuşuyor.']
    })
    step()
    await ask({
      recap: 'Pil yüklere enerji verir. Ampulde harcanan akım değil, bu enerjidir: ışığa ve ısıya dönüşür.', title: 'Peki ampulde ne harcanıyor?', stem: 'Akım azalmıyorsa ampul ışığını nereden alıyor?',
      options: ['Elektrik enerjisini ışığa ve ısıya dönüştürüyor', 'Akımın bir kısmını ışığa çeviriyor', 'Hiçbir şey harcanmıyor'], correct: 0,
      why: ['Doğru. Enerji dönüşür; akım aynı kalır. Ampule dokunsan ısındığını hissederdin.', 'Ölçüm bunu yalanlıyor: akım iki yanda aynı.', 'Pil zamanla biter: bir şey harcanıyor.']
    })
    step()
    pad.mission('Anahtarı aç', 'Anahtara tıkla ve ampule bak.')
    await pick(['switch'], 'Anahtara tıkla.')
    await flip()
    await timeline.wait(.6)
    await ask({
      recap: 'Yol bir yerden kopunca akım her yerde durur; ampul de ampermetre de sıfıra iner.', title: 'Neden söndü?', stem: 'Anahtarı açınca ampul söndü, ampermetre 0 gösterdi. Neden?',
      options: ['Devre açıldı, akımın yolu kesildi', 'Pil bitti', 'Ampul bozuldu'], correct: 0,
      why: ['Doğru. Açık devrede akım dolaşamaz.', 'Anahtarı kapatınca yine yanar; pil bitmedi.', 'Ampul sağlam, yalnız yol kesik.']
    })
    step()
    pad.mission('Anahtarı yeniden kapat', 'Anahtara tıkla.')
    await pick(['switch'], 'Anahtara tıkla.')
    await flip()
    step()
  }

  async function cells() {
    for (let i = 0; i < 2; i++) {
      const used = readings.map(reading => reading.voltage), free = VOLTS.filter(volts => !used.includes(volts)).map(volts => 'cell-' + volts)
      pad.mission(i ? 'Son pil' : 'Başka bir pil dene', 'Tepsideki başka bir pile tıkla. Elin eski pili çıkarıp yenisini takar. Ampermetre ne gösterecek?')
      const id = await pick(free, 'Henüz denemediğin bir pile tıkla.')
      await move(plugged.cell, 'home')
      await move(items.get(id).part, 'cell')
      close = true
      await timeline.wait(1.4)
      close = false
      step()
    }
    say('Pil büyüdükçe ampul de parladı. Akım da arttı mı? Veri sekmesine bak.', 'thinking')
    await ask({
      recap: 'I = V / R. Direnç aynı kalınca akım gerilimle aynı oranda artar.', title: 'Gerilim ve akım', stem: 'Gerilim 1,5 V’tan 4,5 V’a, yani 3 katına çıkınca akım ne oldu?',
      options: ['3 katına çıktı', 'Aynı kaldı', 'Yarıya indi'], correct: 0,
      why: ['Doğru. 0,15 A’dan 0,45 A’a: I = V / R.', 'Veri sekmesindeki sayılara bak.', 'Tersi oldu: akım arttı.']
    })
    step()
  }

  async function short() {
    pad.mission('Ya ampul olmasaydı?', 'Ampulün yerine ikinci kabloyu taksak ne olur?')
    // After going on, a second "tahmin" title would replace the first prediction in the lab report.
    await ask({ title: back ? 'Sence ne olur?' : 'Önce tahmin et', stem: 'Ampulün yuvasına kablo takarsak sence ne olur?', options: ['Akım çok büyür, tehlikeli olur', 'Hiçbir şey olmaz', 'Akım durur'], open: true })
    step()
    pad.mission('Kısa devre', 'İkinci kabloya tıkla. Elin ampulü çıkarıp yerine kabloyu takar.', 'Gerçek hayatta bunu yapma: kablo ve pil çok ısınır.')
    const wire = plugged.gap.id === 'wire-a' ? 'wire-b' : 'wire-a'
    await pick([wire], 'Tepsideki kabloya tıkla.')
    await move(plugged.lamp, 'home')
    await move(items.get(wire).part, 'lamp')
    step()
    can.jump?.()
    pad.root.classList.add('danger')
    await say('Dur! Kısa devre! Akım ampule uğramadan pile döndü, sigorta attı. Prizle böyle bir şey asla deneme!', 'surprised')
    pad.root.classList.remove('danger')
    await ask({
      recap: 'I = V / R: direnç sıfıra yaklaşınca akım çok büyür, teller ısınır. Sigorta bu yüzden devreyi keser.', title: 'Sigorta neden attı?', stem: 'Ampul yokken sigorta neden devreyi kesti?',
      options: ['Direnç çok küçüldü, akım çok büyüdü', 'Kablo pili boşalttı', 'Işık çıkmadığı için'], correct: 0,
      why: ['Doğru. Kablonun direnci çok küçük; akım tehlikeli ölçüde büyür.', 'Pil bitmedi: sigortayı değiştirince devre yine çalışacak.', 'Sigorta ışığa değil akıma bakar.']
    })
    step()
    pad.mission('Ampulü geri tak', 'Ampule tıkla. Elin kabloyu çıkarıp ampulü takar.')
    await pick(['lamp'], 'Ampule tıkla.')
    await move(plugged.lamp, 'home')
    await move(items.get('lamp').part, 'lamp')
    pad.mission('Sigortayı değiştir', 'Kısa devre gitti. Şimdi sigortaya tıkla.')
    await pick(['fuse'], 'Sigortaya tıkla.')
    await newFuse()
    step()
    say('Ampul yine yandı. Sigorta olmasa teller ısınıp yanabilirdi.', 'happy')
    await timeline.wait(1.2)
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
      pad.mission(`Tekrar hoş geldin, ${ctx.store.name || 'kaşif'}!`, `Geçen sefer “${STAGES[saved.stage]}” adımında kalmıştın. Ölçümlerin, puanın ve süren defterinde duruyor; devre o adımdaki gibi kurulur.`)
      if (await stoppable(pad.choose('Kaldığın yerden devam et', 'Baştan başla')) === 0) {
        from = saved.stage
        back = true
        // The table goes back with the same keys the board uses, so a new reading replaces its old row.
        pad.resume({ ...saved, rows: [] })
        for (const row of saved.rows ?? []) pad.record(Number.parseFloat(String(row[0]).replace(',', '.')), ...row)
        guess = saved.guess ?? 0
        restore(from, saved.rows)
      }
    }
    if (from < 1) {
      stage(0, 'Deneyi tanı', 'Tahmin et', 'Nedenini söyle')
      await present()
    }
    if (from < 2) {
      stage(1, 'Pili tak', 'Anahtarı tak', 'Kabloyu tak', 'Ampulü tak', 'Anahtarı kapat', 'Neden yandı?')
      await assemble()
    }
    if (from < 3) {
      stage(2, 'Ampulden önce ölç', 'Ampulden sonra ölç', 'Ölçümü açıkla', 'Enerjiyi bul', 'Anahtarı aç', 'Yeniden kapat')
      await measure()
    }
    if (from < 4) {
      stage(3, 'İkinci pil', 'Üçüncü pil', 'Gerilim ve akım')
      await cells()
    }
    if (from < 5) {
      stage(4, 'Tahmin et', 'Kabloyu tak', 'Sigortayı açıkla', 'Onar')
      await short()
    }
    stage(5, 'Sınav', 'Evde dene')
    // Before the home sheet, as in the other labs: the sheet stays open after pad.home() and would cover the exam.
    await stoppable(examSection(pad, ask, TESTS.circuit, say)) // Miraç's four questions; the result goes into Defterim
    step()
    await stoppable(pad.home({
      title: 'Evde dene: folyo devresi', safe: 'Yalnız 1,5 V kalem pil kullan. Prize, şarj aletine ve büyük pillere asla dokunma.',
      steps: ['Alüminyum folyodan iki şerit kes.', 'Bir el feneri ampulünü ya da LED’i pilin iki ucuna şeritlerle bağla.', 'Bir şeridi ortadan kes, sonra yeniden birleştir.'],
      ask: 'Şerit kopunca ampule ne oldu? Neden?'
    }))
    step()
    finish()
  }
  function finish() {
    const { bus } = ctx, result = circuitResult(readings)
    pad.progress(1)
    pad.stage(STAGES.length)
    pad.finish() // Defterim: done, with the score and the time
    confetti()
    sfx('win')
    say('Tamam, ikna oldum! Akım harcanmıyormuş; ampul enerjiyi ışığa ve ısıya dönüştürüyormuş.', 'convinced')
    bus.emit('experiment:done', result)
    const teacher = GUIDES[EXPERIMENTS.circuit]
    pad.finish()
    pad.sheet(`<h2>Kanıtladın! Puanın %${pad.score}</h2><p>Akım ampulden önce de sonra da aynı: akım harcanmaz, enerji ışığa ve ısıya dönüşür. Tahminin “${GUESSES[guess]}” idi${guess === 1 ? ', kanıtladın' : '; ölçüm onu değiştirdi'}. Süren ${pad.time}.</p>${pad.table}`, [
      ...teacher ? [["Can'ı ikna et", () => { pad.closeSheet(); bus.emit('teacher:open', { experimentId: EXPERIMENTS.circuit, result }) }]] : [],
      ['Deneylere dön', () => bus.emit('scene:goto', { to: 'hub' })],
      ['Tekrar yap', start]
    ])
  }

  function reset() {
    for (const key of Object.keys(plugged)) delete plugged[key]
    for (const { part } of items.values()) {
      if (!part) continue
      part.slot = null
      part.group.position.copy(part.home)
      part.group.rotation.set(0, 0, 0)
    }
    for (const target of [...Object.values(SLOTS), ...Object.values(PROBES)]) target.pad.visible = true
    readings.length = 0
    switchOn = false
    fuseOk = true
    flash = 0
    evaluate()
  }
  function stop() {
    live = close = false
    timeline.clear()
    for (const reject of stops) reject(STOP)
    stops = []
    picking?.reject(STOP)
    picking = carry = null
    pad.root.classList.remove('danger')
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

  /** "pile tıkla", "ampermetre", "devam": the words do what a click does. */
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
    if (button && / (devam|tamam|anladim|geç|gec) /.test(words)) {
      button.click()
      return 'Devam!'
    }
    if (!picking) return null
    const names = { pil: 'cell', anahtar: 'switch', ampul: 'lamp', kablo: 'wire', ampermetre: 'meter', sigorta: 'fuse' }
    const kind = Object.keys(names).find(name => words.includes(' ' + name))
    const id = kind && picking.ids.find(id => id.startsWith(names[kind]) && (names[kind] !== 'cell' || !/\d/.test(words) || words.includes(String(items.get(id).part.volts).replace('.', ','))))
    if (!id) return null
    return choose(id) ? `${items.get(id).name} geliyor.` : null
  }

  // ---- Mouse ----------------------------------------------------------------------------------
  const pointer = event => mouse.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2)
  function under() {
    if (!picking) return null
    ray.setFromCamera(mouse, ctx.camera)
    let best = null, near = Infinity
    for (const id of picking.ids) {
      const hit = ray.ray.intersectBox(box.setFromObject(items.get(id).object).expandByScalar(.012), spot), distance = hit ? hit.distanceTo(ctx.camera.position) : Infinity
      if (distance < near) [best, near] = [id, distance]
    }
    return best
  }
  function pointerdown(event) {
    pointer(event)
    drag = { x: event.clientX, y: event.clientY, far: 0 }
  }
  function pointermove(event) {
    pointer(event)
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
    pointer(event)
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

  // ---- Loop -----------------------------------------------------------------------------------
  const legs = (() => {
    const start = SLOTS.cell.x + .09, corners = [[start, LOOP.front], [LOOP.right, LOOP.front], [LOOP.right, LOOP.back], [LOOP.left, LOOP.back], [LOOP.left, LOOP.front], [start, LOOP.front]]
    return corners.slice(1).map(([x, z], i) => ({ from: corners[i], to: [x, z], length: Math.hypot(x - corners[i][0], z - corners[i][1]) }))
  })()
  const loopLength = legs.reduce((sum, leg) => sum + leg.length, 0), place = new T.Matrix4()
  function onLoop(distance) {
    distance = ((distance % loopLength) + loopLength) % loopLength
    for (const { from, to, length } of legs) {
      if (distance <= length) return [from[0] + (to[0] - from[0]) * distance / length, from[1] + (to[1] - from[1]) * distance / length]
      distance -= length
    }
    return legs[0].from
  }

  return {
    id: 'circuit-lab',
    async init(context) {
      ctx = context
      build(await loadKit())
      pad = createLabPad({
        stages: STAGES, theory: THEORY, columns: ['Pil', 'Ampulden önce', 'Ampulden sonra'], empty: 'Henüz ölçüm yok. Ampermetreyi devreye tak.', journal: { id: 'circuit', title: 'Elektrik devresi' },
        onPause: value => { if (value) hush() }, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }),
        onSelect: () => picking && choose(picking.ids[focus] ?? null),
        onStep(by) { if (picking) focus = ((focus < 0 ? (by > 0 ? -1 : 0) : focus) + by + picking.ids.length) % picking.ids.length }
      })
      chat = createAsk({
        root: pad.root, command, quiet: hush, say: text => say(text, 'thinking'),
        context: () => ({ step: `Elektrik devresi: pil ${decimal(state.volts, 1)} V, ampul ${LAMP_OHMS} Ω, akım ${decimal(state.amps, 2)} A, devre ${state.closed ? 'kapalı' : 'açık'}`, quiz })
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
      const { camera } = ctx, time = performance.now() / 1000
      if (!pad.paused) {
        timeline.update(dt)
        chat.update()
        pad.update(dt)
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
      camera.position.set(eye.x + clamp(mouse.x, -1, 1) * .02, eye.y, eye.z)
      camera.up.set(0, 1, 0)
      camera.lookAt(spot.copy(camera.position).add(aim))
      stations.update(dt, camera, spot)
      camera.updateMatrixWorld()

      if (hand.goal.rest) {
        hand.goal.turn = [0, .1, 0]
        hand.goal.at.set(.3, -.28 + Math.sin(time * 1.4) * .004, -.56).applyMatrix4(camera.matrixWorld)
      }
      left.goal.at.set(-.3, -.75, -.4).applyMatrix4(camera.matrixWorld)
      hand.update(dt, camera)
      left.update(dt, camera)
      if (carry) {
        // The part hangs under the pinching fingertips, held by its top.
        hand.root.localToWorld(held.copy(GRIP)).y -= carry.grip
        rig.worldToLocal(held)
        carry.group.position.copy(held)
      }

      // The lamp glows with the power I²R, the dots run with the current, the lever swings.
      const parts = id => items.get(id).part, lamp = parts('lamp'), power = state.amps * state.amps * state.ohms, glow = Math.min(1, power / 2)
      lamp.glass.material.emissiveIntensity = damp(lamp.glass.material.emissiveIntensity, glow * 3.2, 10, dt)
      lamp.light.intensity = lamp.glass.material.emissiveIntensity * .6
      lamp.filament.material.color.setHex(glow > 0 ? 0xffd27a : 0x5a4a3a)
      parts('switch').pivot.rotation.z = damp(parts('switch').pivot.rotation.z, switchOn ? 0 : .9, 12, dt)
      parts('meter').tick(dt)
      fuseWire.visible = fuseOk
      fuseGlass.material.color.setHex(fuseOk ? 0xdfefff : 0x4a2a2a)
      flash = Math.max(0, flash - dt * 2)
      fuseGlass.material.emissiveIntensity = flash * 3
      dots.visible = state.closed && state.amps > 0
      if (dots.visible) {
        flow += dt * state.amps * .9
        for (let i = 0; i < DOTS; i++) {
          const [x, z] = onLoop(flow + i * loopLength / DOTS)
          dots.setMatrixAt(i, place.makeTranslation(x, .03, z))
        }
        dots.instanceMatrix.needsUpdate = true
      }
      can.root.position.y = 1.3 + Math.sin(time) * .01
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
