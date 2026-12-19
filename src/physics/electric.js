import * as T from 'three'
import { hud } from '../core/hud.js'
import { sfx } from '../core/sfx.js'
import { narrate } from '../core/speech.js'
import { createChart } from './chart.js'
import { decimal } from './fall.js'
import { circuitResult, LAMP_OHMS } from './result.js'
import './panel.css'

const VOLTS = [1.5, 3, 4.5] // Low voltage cells only
const FUSE_AMPS = 1 // The safety fuse opens above this
const LOOP = { left: -.6, right: .6, back: -.1, front: .34 } // The copper track on the board, bench coordinates
const DOTS = 28
const WARM = 0xffc27a

/**
 * Slots on the track, in the order the current goes round: from the cell's + end along the front,
 * up the right side, along the back through the lamp, down the left side through the fuse.
 * kinds: what may be plugged in, so the ammeter's two points always sit either side of the lamp.
 * turn: the part lies along the track.
 */
const SLOTS = [
  { id: 'cell', x: -.25, z: LOOP.front, turn: 0, kinds: ['cell'], label: 'Pil' },
  { id: 'switch', x: .3, z: LOOP.front, turn: 0, kinds: ['switch', 'wire'], label: 'Anahtar' },
  { id: 'gap', x: LOOP.right, z: (LOOP.back + LOOP.front) / 2, turn: Math.PI / 2, kinds: ['wire'], label: 'Kablo' },
  // A wire here instead of the lamp is the short circuit the fuse guards against.
  { id: 'lamp', x: 0, z: LOOP.back, turn: 0, kinds: ['lamp', 'wire'], label: 'Ampul' }
]
/** Where the ammeter clips on: either side of the lamp. The current reaches "before" first. */
const PROBES = [
  { id: 'before', x: .3, z: LOOP.back, label: 'Ampulden önce' },
  { id: 'after', x: -.3, z: LOOP.back, label: 'Ampulden sonra' }
]
const FUSE = { x: LOOP.left, z: (LOOP.back + LOOP.front) / 2 }

const LINES = {
  start: { id: 'circuit-start', text: 'Pili, anahtarı, ampulü ve kabloyu tahtadaki yuvalara sürükle. Biz yalnız düşük gerilimli pil kullanırız. Prizle asla deneme!' },
  claim: { id: 'circuit-claim', mood: 'stubborn', text: 'Ampul yandı! Akım ampulde harcanır, pile dönen akım azdır. İnanmıyorsan ampermetreyi ampulün iki yanına takıp ölç.' },
  same: { id: 'circuit-same', mood: 'surprised', text: 'Ampulden önce de sonra da aynı akım mı? Hmm… Hocaya bunu nasıl açıklarsın?' },
  short: { id: 'circuit-short', mood: 'surprised', text: 'Dur! Kısa devre oldu: akım ampule uğramadan pile döndü, sigorta attı. Ampulü yerine tak, sonra sigortayı değiştir.' }
}

function label(text, { width = .16, height = .05, color = '#13243a', background = '#f3f6fa' } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = Math.round(256 * height / width)
  const pen = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false }))
  mesh.rotation.x = -Math.PI / 2
  const draw = (value, ink = color) => {
    pen.clearRect(0, 0, canvas.width, canvas.height)
    if (background) {
      pen.fillStyle = background
      pen.beginPath()
      pen.roundRect(2, 2, canvas.width - 4, canvas.height - 4, 14)
      pen.fill()
    }
    pen.fillStyle = ink
    pen.font = `700 ${Math.round(canvas.height * .58)}px Inter, sans-serif`
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(value, canvas.width / 2, canvas.height / 2 + 2)
    map.needsUpdate = true
  }
  draw(text)
  return { mesh, draw }
}

const standard = (color, options = {}) => new T.MeshStandardMaterial({ color, roughness: .45, ...options })

function makeCell(volts) {
  const group = new T.Group()
  const length = .13 + volts * .012 // Bigger cells hold more volts
  const body = new T.Mesh(new T.CylinderGeometry(.034, .034, length, 24).rotateZ(Math.PI / 2), standard(volts === 1.5 ? 0x2f8fd0 : volts === 3 ? 0x2a9d6a : 0xc0632a, { metalness: .3 }))
  const cap = new T.Mesh(new T.CylinderGeometry(.013, .013, .016, 16).rotateZ(Math.PI / 2), standard(0xd7dde5, { metalness: .9, roughness: .2 }))
  cap.position.x = length / 2 + .008 // + end to the right
  const tag = label(decimal(volts, 1) + ' V', { width: .1, height: .04 })
  tag.mesh.position.y = .0345
  group.add(body, cap, tag.mesh)
  group.position.y = .034
  return { group, span: length + .02 }
}

function makeSwitch() {
  const group = new T.Group()
  const base = new T.Mesh(new T.BoxGeometry(.13, .018, .06), standard(0x243246))
  base.position.y = .009
  const pivot = new T.Group()
  pivot.position.set(-.045, .03, 0)
  const lever = new T.Mesh(new T.BoxGeometry(.1, .008, .016).translate(.05, 0, 0), standard(0xc7ccd4, { metalness: .9, roughness: .25 }))
  const knob = new T.Mesh(new T.SphereGeometry(.012, 12, 8), standard(0xe0303f))
  knob.position.x = .1
  pivot.add(lever, knob)
  const post = new T.Mesh(new T.BoxGeometry(.012, .03, .022), standard(0xc7ccd4, { metalness: .9 }))
  post.position.set(.05, .02, 0)
  group.add(base, pivot, post)
  return { group, span: .14, pivot }
}

function makeLamp() {
  const group = new T.Group()
  const socket = new T.Mesh(new T.CylinderGeometry(.03, .034, .04, 20), standard(0x2a3442, { metalness: .4 }))
  socket.position.y = .02
  const glass = new T.Mesh(new T.SphereGeometry(.045, 24, 16), new T.MeshStandardMaterial({
    color: 0xfff6e8, emissive: WARM, emissiveIntensity: 0, transparent: true, opacity: .55, roughness: .1
  }))
  glass.position.y = .085
  const filament = new T.Mesh(new T.TorusGeometry(.012, .0025, 6, 16, Math.PI), new T.MeshBasicMaterial({ color: 0x5a4a3a }))
  filament.position.y = .085
  const light = new T.PointLight(WARM, 0, 2.2, 1.6)
  light.position.y = .1
  group.add(socket, glass, filament, light)
  return { group, span: .1, glass, filament, light }
}

function makeWire() {
  const group = new T.Group()
  const sleeve = new T.Mesh(new T.CylinderGeometry(.009, .009, .13, 10).rotateZ(Math.PI / 2), standard(0xd23b3b))
  sleeve.position.y = .012
  group.add(sleeve)
  for (const side of [-1, 1]) {
    const tip = new T.Mesh(new T.CylinderGeometry(.006, .006, .02, 8).rotateZ(Math.PI / 2), standard(0xc98a4a, { metalness: .9, roughness: .3 }))
    tip.position.set(side * .074, .012, 0)
    group.add(tip)
  }
  return { group, span: .16 }
}

function makeMeter() {
  const group = new T.Group()
  const body = new T.Mesh(new T.BoxGeometry(.12, .045, .09), standard(0xf0b429, { roughness: .6 }))
  body.position.y = .0225
  const face = label('— A', { width: .1, height: .045, color: '#7fe0ff', background: '#050b16' })
  face.mesh.position.set(0, .046, -.005)
  const letter = label('A', { width: .03, height: .02, color: '#13243a', background: null })
  letter.mesh.position.set(0, .046, .033)
  group.add(body, face.mesh, letter.mesh)
  return { group, span: .12, face }
}

/**
 * Electric circuit on the third bench: the student plugs a cell, a switch, a lamp and a wire into
 * the board with the mouse, closes the switch and measures the current on both sides of the lamp.
 * I = V / R with a 10 Ω lamp. A wire instead of the lamp is a short circuit: the fuse opens.
 * @param {import('../core/contracts.js').SceneContext} ctx
 * @param {object} options
 * @param {{x:number, z:number}} options.at Middle of the bench
 * @param {number} options.top Height of the bench top
 * @param {ReturnType<typeof import('./stage.js').createStage>} options.stage
 * @param {{done: Function, explain: Function}} options.report
 * @param {ReturnType<typeof import('../core/can.js').createCan>} options.can
 * @param {(experimentId: string, questionId: string) => Promise<unknown>} [options.ask] Can's quick question
 */
export function createCircuitExperiment(ctx, { at, top, stage, report, can, ask }) {
  const group = new T.Group()
  group.position.set(at.x, top, at.z)

  // Board with the copper track.
  // The board covers the whole bench top: the bare metal top glares in this close view.
  const board = new T.Mesh(new T.BoxGeometry(2.12, .02, 1.22), standard(0x1d2a3c, { roughness: .8 }))
  board.position.set(0, .01, 0)
  board.receiveShadow = true
  group.add(board)
  const copper = standard(0xc98a4a, { metalness: .85, roughness: .3 })
  const track = (x1, z1, x2, z2) => {
    const strip = new T.Mesh(new T.BoxGeometry(Math.abs(x2 - x1) + .014, .004, Math.abs(z2 - z1) + .014), copper)
    strip.position.set((x1 + x2) / 2, .022, (z1 + z2) / 2)
    group.add(strip)
  }
  track(LOOP.left, LOOP.front, LOOP.right, LOOP.front)
  track(LOOP.right, LOOP.back, LOOP.right, LOOP.front)
  track(LOOP.left, LOOP.back, LOOP.right, LOOP.back)
  track(LOOP.left, LOOP.back, LOOP.left, LOOP.front)

  // Empty slots glow; while dragging, the ones that take the part glow brighter.
  const slotMaterial = () => new T.MeshBasicMaterial({ color: 0x45bdf7, transparent: true, opacity: .35, depthWrite: false })
  const pad = (x, z, turn, w = .17, d = .08) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), slotMaterial())
    mesh.position.set(x, .026, z)
    mesh.rotation.y = turn
    group.add(mesh)
    return mesh
  }
  for (const slot of SLOTS) {
    slot.pad = pad(slot.x, slot.z, slot.turn)
    const tag = label(slot.label, { width: .15, height: .042 })
    const out = slot.turn ? [.13, 0] : [0, slot.z === LOOP.front ? .09 : -.09]
    tag.mesh.position.set(slot.x + out[0], .027, slot.z + out[1])
    group.add(tag.mesh)
    slot.part = null
  }
  for (const probe of PROBES) {
    probe.pad = pad(probe.x, probe.z, 0, .09, .09)
    probe.pad.material.color.setHex(0xf0b429)
    const tag = label(probe.label, { width: .22, height: .04 })
    tag.mesh.position.set(probe.x, .027, probe.z - .1)
    group.add(tag.mesh)
  }
  // Safety fuse on the left side: a glowing wire in a glass tube, dark and broken once it opens.
  const fuseGlass = new T.Mesh(new T.CylinderGeometry(.016, .016, .09, 12).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0xdfefff, transparent: true, opacity: .4, roughness: .1 }))
  fuseGlass.position.set(FUSE.x, .04, FUSE.z)
  const fuseWire = new T.Mesh(new T.CylinderGeometry(.002, .002, .085, 6).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xd0d6de }))
  fuseWire.position.copy(fuseGlass.position)
  const fuseTag = label('Sigorta', { width: .14, height: .04 })
  fuseTag.mesh.position.set(FUSE.x - .1, .027, FUSE.z)
  fuseTag.mesh.rotation.z = Math.PI / 2
  group.add(fuseGlass, fuseWire, fuseTag.mesh)

  // Current: bright dots that run round the track, faster for a larger current.
  const corners = [[-.25 + .09, LOOP.front], [LOOP.right, LOOP.front], [LOOP.right, LOOP.back], [LOOP.left, LOOP.back], [LOOP.left, LOOP.front], [-.25 + .09, LOOP.front]]
  const legs = corners.slice(1).map(([x, z], i) => ({ from: corners[i], to: [x, z], length: Math.hypot(x - corners[i][0], z - corners[i][1]) }))
  const loopLength = legs.reduce((sum, leg) => sum + leg.length, 0)
  const dots = new T.InstancedMesh(new T.SphereGeometry(.007, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(0xffd27a).multiplyScalar(2), toneMapped: false }), DOTS)
  dots.visible = false
  group.add(dots)
  const place = new T.Matrix4()
  let flow = 0
  function pointOnLoop(distance) {
    distance = ((distance % loopLength) + loopLength) % loopLength
    for (const leg of legs) {
      if (distance <= leg.length) {
        const k = distance / leg.length
        return [leg.from[0] + (leg.to[0] - leg.from[0]) * k, leg.from[1] + (leg.to[1] - leg.from[1]) * k]
      }
      distance -= leg.length
    }
    return corners[0]
  }

  // Parts on the tray at the back of the bench.
  const parts = []
  const addPart = (kind, made, home, extra = {}) => {
    const part = { kind, ...made, home, slot: null, ...extra }
    // An invisible box a little larger than the part, so thin parts like the wire are easy to grab.
    const grip = new T.Mesh(new T.BoxGeometry(Math.max(made.span, .12), .1, .1))
    grip.visible = false
    grip.position.y = .03
    part.group.add(grip)
    part.group.position.set(home.x, part.group.position.y, home.z)
    part.group.userData.part = part
    part.group.traverse(mesh => { if (mesh.isMesh) mesh.castShadow = true })
    group.add(part.group)
    parts.push(part)
    return part
  }
  const TRAY = -.42
  // Left to right, so nothing hides behind the panel on narrow screens.
  const meter = addPart('meter', makeMeter(), { x: -.84, z: TRAY })
  VOLTS.forEach((volts, i) => addPart('cell', makeCell(volts), { x: -.6 + i * .21, z: TRAY }, { volts }))
  const switchPart = addPart('switch', makeSwitch(), { x: .05, z: TRAY }, { on: false })
  const lamp = addPart('lamp', makeLamp(), { x: .24, z: TRAY })
  addPart('wire', makeWire(), { x: .42, z: TRAY })
  addPart('wire', makeWire(), { x: .6, z: TRAY })
  const tray = new T.Mesh(new T.BoxGeometry(1.9, .012, .2), standard(0x3a4a60, { roughness: .8 }))
  tray.position.set(0, .006, TRAY)
  group.add(tray)

  // The panel on the right.
  const panel = document.createElement('dialog')
  panel.className = 'lab-panel'
  panel.tabIndex = -1
  panel.setAttribute('aria-labelledby', 'circuit-title')
  panel.innerHTML = `
    <header>
      <h2 id="circuit-title">Elektrik Devresi</h2>
      <span class="pill lp-place">Fizik laboratuvarı · Devre masası</span>
    </header>
    <p class="lp-hint" role="status"></p>
    <dl class="lp-vars">
      <div><dt>Değişen</dt><dd>Pilin gerilimi V</dd></div>
      <div><dt>Sabit</dt><dd>Ampul R = ${LAMP_OHMS} Ω</dd></div>
      <div><dt>Ölçülen</dt><dd>Akım I</dd></div>
    </dl>
    <div class="lp-clock"><span>I =</span><strong>0,00 A</strong></div>
    <p class="lp-formula">I = V / R</p>
    <p class="lp-assume">Yalnız düşük gerilimli pil. Prizle asla deneme!</p>
    <button type="button" class="btn lp-drop ec-switch" disabled>Anahtarı Kapat <kbd>Boşluk</kbd></button>
    <div class="lp-graph"></div>
    <table class="lp-trials">
      <caption>Ölçümler</caption>
      <thead><tr><th>V</th><th>Ampulden önce</th><th>Ampulden sonra</th></tr></thead>
      <tbody></tbody>
    </table>
    <div class="lp-actions">
      <button type="button" class="btn ghost ec-fuse" hidden>Sigortayı Değiştir</button>
      <button type="button" class="btn lp-explain" hidden>Hocaya Anlat →</button>
      <button type="button" class="btn ghost lp-close">Deneyden Çık <kbd>Esc</kbd></button>
    </div>`
  const $ = selector => panel.querySelector(selector)
  const chart = createChart({
    title: 'Akım – gerilim',
    x: { label: 'V', unit: 'V', max: 5, digits: 1 },
    y: { label: 'I', unit: 'A', max: .5, digits: 2 }
  })
  $('.lp-graph').replaceWith(chart.root)

  /** @type {Array<{voltage:number, before?:number, after?:number}>} */
  const readings = []
  let active = false, reported = '', fuseOk = true, said = new Set(), asked = false
  let state = { complete: false, closed: false, volts: 0, ohms: 0, amps: 0, short: false }

  const filled = () => SLOTS.filter(slot => slot.part)

  function evaluate() {
    const complete = SLOTS.every(slot => slot.part) && SLOTS[0].part?.kind === 'cell'
    const inLoop = filled().map(slot => slot.part)
    const open = inLoop.some(part => part.kind === 'switch' && !part.on)
    const volts = SLOTS[0].part?.kind === 'cell' ? SLOTS[0].part.volts : 0
    const ohms = inLoop.filter(part => part.kind === 'lamp').length * LAMP_OHMS
    const closed = complete && !open && fuseOk
    const short = closed && ohms === 0
    if (short) {
      fuseOk = false
      sfx('impact')
      flash = 1
      say('short')
    }
    const amps = closed && !short ? volts / ohms : 0
    state = { complete, closed: closed && !short, volts, ohms, amps, short }
    if (state.closed && !said.has('claim')) say('claim')
    record()
    render()
  }

  function say(key) {
    if (said.has(key) && key !== 'short') return
    said.add(key)
    narrate(can, [LINES[key]])
  }

  /** The ammeter shows the current where it is clipped on; a reading is kept while the lamp is lit. */
  function record() {
    const probe = meter.slot
    meter.face.draw(probe ? decimal(state.amps, 2) + ' A' : '— A', state.amps > 0 ? '#5ff0b0' : '#7fe0ff')
    if (!probe || !state.closed || !state.amps) return
    let row = readings.find(reading => reading.voltage === state.volts)
    if (!row) readings.push(row = { voltage: state.volts })
    if (row[probe.id] === state.amps) return
    row[probe.id] = state.amps
    if (probe.id === 'before' && !asked && ask) {
      asked = true
      ask('circuit', 'circuit-after-bulb')
    }
    if (row.before !== undefined && row.after !== undefined) say('same')
    // The result grows with every cell tried; the teacher gets the latest one.
    const result = circuitResult(readings), sent = JSON.stringify(result)
    if (result && sent !== reported) {
      reported = sent
      report.done(result)
    }
  }

  function hint() {
    if (!fuseOk) return 'Sigorta attı. Kısa devreyi gider (ampulü yuvasına tak), sonra sigortayı değiştir.'
    if (!state.complete) {
      const empty = SLOTS.filter(slot => !slot.part).map(slot => slot.label.toLocaleLowerCase('tr'))
      return `Parçaları fareyle tepsiden tahtaya sürükle. Boş yuva: ${empty.join(', ')}.`
    }
    if (!state.closed) return 'Devre hazır ama açık. Anahtarı kapat (tıkla veya Boşluk).'
    const row = readings.find(reading => reading.voltage === state.volts)
    if (!meter.slot && !row?.before) return 'Ampul yanıyor. Ampermetreyi (sarı) ampulden önceki noktaya tak.'
    if (row?.before === undefined) return 'Ampermetreyi ampulden önceki noktaya tak.'
    if (row?.after === undefined) return 'Şimdi ampermetreyi ampulden sonraki noktaya tak. Akım azalmış mı?'
    if (readings.filter(reading => reading.before !== undefined).length < 2) return 'İki yanda da aynı. Başka bir pille dene: akım gerilimle nasıl değişiyor?'
    return 'Ölçümlerin hazır. Grafiğe bak ve sonucu hocaya anlat.'
  }

  function render() {
    $('.lp-hint').textContent = hint()
    $('.lp-clock strong').textContent = decimal(state.amps, 2) + ' A'
    $('.lp-formula').textContent = state.closed
      ? `I = V / R = ${decimal(state.volts, 1)} / ${LAMP_OHMS} = ${decimal(state.amps, 2)} A`
      : 'I = V / R'
    const toggle = $('.ec-switch')
    const placed = Boolean(switchPart.slot)
    toggle.disabled = !placed
    toggle.firstChild.textContent = switchPart.on ? 'Anahtarı Aç ' : 'Anahtarı Kapat '
    $('.ec-fuse').hidden = fuseOk
    $('.ec-fuse').disabled = !lamp.slot // A new fuse would open again at once
    const explain = $('.lp-explain')
    explain.hidden = !circuitResult(readings)
    explain.classList.toggle('next', !explain.hidden)
    const amps = value => value === undefined ? '–' : decimal(value, 2) + ' A'
    $('.lp-trials tbody').replaceChildren(...readings.map(reading => {
      const row = document.createElement('tr')
      for (const text of [decimal(reading.voltage, 1) + ' V', amps(reading.before), amps(reading.after)]) {
        const cell = document.createElement('td')
        cell.textContent = text
        row.append(cell)
      }
      return row
    }))
    $('.lp-trials').hidden = !readings.length
    const points = readings.map(reading => ({ x: reading.voltage, y: reading.before ?? reading.after })).sort((a, b) => a.x - b.x)
    chart.root.hidden = !points.length
    chart.set(points.length ? [{ label: 'Ölçüm', color: '--blue', points: [{ x: 0, y: 0 }, ...points] }] : [])
  }

  // Dragging with the mouse: the part follows the pointer over the bench and snaps into a slot that takes it.
  const canvas = ctx.renderer.domElement, ray = new T.Raycaster(), pointer = new T.Vector2()
  const bench = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3()
  let held = null, press = null, flash = 0

  function aim(event) {
    const box = canvas.getBoundingClientRect()
    pointer.set((event.clientX - box.left) / box.width * 2 - 1, -(event.clientY - box.top) / box.height * 2 + 1)
    ray.setFromCamera(pointer, ctx.camera)
  }
  function partAt(event) {
    aim(event)
    const found = ray.intersectObjects(parts.map(part => part.group), true)[0]
    let node = found?.object
    while (node && !node.userData.part) node = node.parent
    return node?.userData.part ?? null
  }
  function onBench(event) {
    aim(event)
    bench.constant = -(top + .03)
    return ray.ray.intersectPlane(bench, hit) ? group.worldToLocal(hit.clone()) : null
  }
  const targets = part => part.kind === 'meter' ? PROBES : SLOTS.filter(slot => slot.kinds.includes(part.kind))

  function down(event) {
    if (!active || event.button !== 0) return
    const part = partAt(event)
    if (!part) return
    event.preventDefault()
    press = { part, x: event.clientX, y: event.clientY, moved: false }
    canvas.setPointerCapture(event.pointerId)
  }
  function move(event) {
    if (!active) return
    if (!press) {
      canvas.style.cursor = partAt(event) ? 'grab' : ''
      return
    }
    if (!press.moved && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 5) return
    if (!press.moved) {
      press.moved = true
      held = press.part
      unplug(held)
      for (const target of targets(held)) target.pad.material.opacity = .85
    }
    canvas.style.cursor = 'grabbing'
    const spot = onBench(event)
    if (spot) held.group.position.set(spot.x, held.group.position.y + 0, spot.z)
    held.group.position.y = .06 + (held.kind === 'cell' ? .034 : 0)
  }
  function up(event) {
    if (!press) return
    canvas.releasePointerCapture?.(event.pointerId)
    const { part, moved } = press
    press = null
    canvas.style.cursor = ''
    if (!moved) {
      // A click on the switch on the board flips it.
      if (part === switchPart && part.slot) flip()
      return
    }
    held = null
    for (const slot of [...SLOTS, ...PROBES]) slot.pad.material.opacity = slot.part ? 0 : .35
    const { x, z } = part.group.position
    const target = targets(part).filter(slot => !slot.part).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]
    if (target && Math.hypot(target.x - x, target.z - z) < .14) plug(part, target)
    else goHome(part)
    sfx('click')
    evaluate()
  }

  function plug(part, slot) {
    slot.part = part
    part.slot = slot
    part.group.position.set(slot.x, part.kind === 'cell' ? .034 + .02 : .022, slot.z)
    part.group.rotation.y = slot.turn ?? 0
    slot.pad.material.opacity = 0
  }
  function unplug(part) {
    if (!part.slot) return
    part.slot.part = null
    part.slot.pad.material.opacity = .35
    part.slot = null
    evaluate()
  }
  function goHome(part) {
    part.group.position.set(part.home.x, part.kind === 'cell' ? .034 : 0, part.home.z)
    part.group.rotation.y = 0
  }

  function flip() {
    if (!switchPart.slot) return
    switchPart.on = !switchPart.on
    sfx('click')
    evaluate()
  }

  function newFuse() {
    if (fuseOk) return
    fuseOk = true
    evaluate()
  }

  function keydown(event) {
    if (!active || event.repeat) return
    if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault()
      flip()
    } else if (event.code === 'Escape') {
      event.preventDefault()
      close()
    }
  }

  function open() {
    if (active) return
    if (!panel.isConnected) document.body.append(panel)
    active = true
    const centre = group.getWorldPosition(new T.Vector3())
    // The student stands at the left end of the bench, out of the close view.
    stage.open({ x: centre.x, z: centre.z }, { x: centre.x - 1.6, z: centre.z + .5 }, {
      camera: [.62, 1.8, 1.25], look: [.62, -.05, -.02], y: top
    })
    panel.show()
    // Otherwise the focus lands on "Deneyden Çık" (the switch button is still disabled) and Space closes the experiment.
    panel.focus()
    hud.steps(1)
    render()
    if (!said.has('start')) say('start')
  }

  function close() {
    if (!active) return
    active = false
    if (press) up({ pointerId: 0 })
    stage.close()
    panel.close()
  }

  $('.ec-switch').onclick = flip
  $('.ec-fuse').onclick = newFuse
  $('.lp-close').onclick = close
  $('.lp-explain').onclick = () => {
    const result = circuitResult(readings)
    if (!result) return
    close()
    report.explain(result)
  }
  panel.addEventListener('cancel', event => { event.preventDefault(); close() })
  window.addEventListener('keydown', keydown)
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  evaluate()

  return {
    group,
    get active() { return active },
    readings,
    open,
    close,
    update(dt) {
      // The switch lever swings, the lamp glows with the power I²R, the dots run with the current.
      switchPart.pivot.rotation.z = T.MathUtils.damp(switchPart.pivot.rotation.z, switchPart.on ? 0 : .55, 14, dt)
      const power = state.amps * state.amps * state.ohms, glow = Math.min(1, power / 2)
      lamp.glass.material.emissiveIntensity = T.MathUtils.damp(lamp.glass.material.emissiveIntensity, glow * 3.2, 10, dt)
      lamp.light.intensity = lamp.glass.material.emissiveIntensity * .9
      lamp.filament.material.color.setHex(glow > 0 ? 0xffd27a : 0x5a4a3a)
      fuseWire.visible = fuseOk
      fuseGlass.material.color.setHex(fuseOk ? 0xdfefff : 0x4a2a2a)
      if (flash > 0) {
        flash = Math.max(0, flash - dt * 3)
        fuseGlass.material.emissive = fuseGlass.material.emissive ?? new T.Color()
        fuseGlass.material.emissive.setHex(0xff7a30).multiplyScalar(flash * 3)
      }
      dots.visible = state.closed && state.amps > 0
      if (dots.visible) {
        flow += dt * state.amps * .9
        for (let i = 0; i < DOTS; i++) {
          const [x, z] = pointOnLoop(flow + i * loopLength / DOTS)
          dots.setMatrixAt(i, place.makeTranslation(x, .03, z))
        }
        dots.instanceMatrix.needsUpdate = true
      }
    },
    dispose() {
      window.removeEventListener('keydown', keydown)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      panel.remove()
    }
  }
}
