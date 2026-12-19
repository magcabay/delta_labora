import * as T from 'three'
import { createFeather } from '../core/props.js'
import { disposeTree } from '../core/room.js'
import { createSign } from '../core/sign.js'

const BASE = .25, BALL = .1, TUBE = .4, GHOSTS = 48, MOTES = 160
const RIVAL = .22 // Earth's ball falls this far beside the student's
const LASER = 0xff4d5e

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')
  draw(pen)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return { map, pen }
}

/** Metre scale, 0 m at the lower gate. */
function ruler(height) {
  const scale = 96, margin = .25
  const { map } = canvasTexture(150, Math.ceil((height + margin * 2) * scale), pen => {
    const y = metres => pen.canvas.height - (margin + metres) * scale
    pen.fillStyle = '#0d1828d0'
    pen.fillRect(0, 0, pen.canvas.width, pen.canvas.height)
    pen.strokeStyle = pen.fillStyle = '#cfe6ff'
    pen.font = '600 30px Inter, sans-serif'
    pen.textBaseline = 'middle'
    for (let step = 0; step <= height * 10; step++) {
      const whole = step % 10 === 0, half = step % 5 === 0
      pen.lineWidth = whole ? 4 : 2
      pen.beginPath()
      pen.moveTo(0, y(step / 10))
      pen.lineTo(whole ? 46 : half ? 30 : 16, y(step / 10))
      pen.stroke()
      if (whole) pen.fillText(step / 10 + ' m', 58, y(step / 10))
    }
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(.36, height + margin * 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  mesh.renderOrder = 2
  return mesh
}

/** Digital display, e.g. a stopwatch. set(text) redraws it. */
function display(width = .8, height = .3) {
  const { map, pen } = canvasTexture(320, 120, () => {})
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  const screen = new T.Mesh(new T.PlaneGeometry(width, height), material)
  let shown = null
  function set(text, color = '#7fe0ff') {
    if (text === shown) return
    shown = text
    pen.fillStyle = '#050b16'
    pen.fillRect(0, 0, 320, 120)
    pen.strokeStyle = '#45bdf7'
    pen.lineWidth = 6
    pen.strokeRect(3, 3, 314, 114)
    pen.fillStyle = color
    pen.font = '700 64px ui-monospace, Consolas, monospace'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(text, 160, 64)
    map.needsUpdate = true
  }
  set('0,000 s')
  return { screen, set }
}

/** Round pressure dial, 0 to 110 kPa. set(kPa) turns the needle. */
function gauge() {
  const group = new T.Group(), angle = kPa => (135 - 270 * Math.min(kPa, 110) / 110) * Math.PI / 180
  const { map } = canvasTexture(256, 256, pen => {
    pen.fillStyle = '#e9eef4'
    pen.beginPath()
    pen.arc(128, 128, 124, 0, Math.PI * 2)
    pen.fill()
    pen.strokeStyle = pen.fillStyle = '#13243a'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    for (let kPa = 0; kPa <= 110; kPa += 5) {
      const a = Math.PI / 2 - angle(kPa), major = kPa % 50 === 0
      pen.lineWidth = major ? 5 : 2
      pen.beginPath()
      pen.moveTo(128 + Math.cos(a) * 112, 128 - Math.sin(a) * 112)
      pen.lineTo(128 + Math.cos(a) * (major ? 88 : 100), 128 - Math.sin(a) * (major ? 88 : 100))
      pen.stroke()
      if (major) {
        pen.font = '700 26px Inter, sans-serif'
        pen.fillText(String(kPa), 128 + Math.cos(a) * 68, 128 - Math.sin(a) * 68)
      }
    }
    pen.font = '600 22px Inter, sans-serif'
    pen.fillText('kPa', 128, 186)
  })
  const face = new T.Mesh(new T.CircleGeometry(.2, 48), new T.MeshBasicMaterial({ map }))
  const rim = new T.Mesh(new T.TorusGeometry(.2, .018, 10, 48), new T.MeshStandardMaterial({ color: 0xb7c4d4, metalness: .9, roughness: .25 }))
  const needle = new T.Mesh(new T.BoxGeometry(.012, .16, .006).translate(0, .06, 0), new T.MeshBasicMaterial({ color: 0xe0303f }))
  needle.position.z = .006
  group.add(face, rim, needle)
  return { group, set(kPa) { needle.rotation.z = angle(kPa) } }
}

/** A red beam across the tube with an emitter on each side. */
function gate(width) {
  const group = new T.Group()
  const beam = new T.MeshBasicMaterial({ color: new T.Color(LASER).multiplyScalar(1.6), toneMapped: false })
  const ray = new T.Mesh(new T.CylinderGeometry(.009, .009, width, 8).rotateZ(Math.PI / 2), beam)
  const box = new T.MeshStandardMaterial({ color: 0x2a3a52, metalness: .7, roughness: .35 })
  group.add(ray)
  for (const side of [-1, 1]) {
    const emitter = new T.Mesh(new T.BoxGeometry(.1, .1, .14), box)
    emitter.position.x = side * width / 2
    const lens = new T.Mesh(new T.SphereGeometry(.026, 12, 8), beam)
    lens.position.x = side * (width / 2 - .05)
    group.add(emitter, lens)
  }
  let glow = 0
  return {
    group,
    flash() { glow = 1 },
    update(dt) {
      glow = Math.max(0, glow - dt * 1.6)
      beam.color.set(LASER).multiplyScalar(1.6 + glow * 6)
    }
  }
}

/**
 * Glass drop tube with release clamps at the top and laser gates at both ends.
 * The ball's centre travels exactly `height` metres between the gates.
 * @param {number} height Metres between the gates
 * @param {object} [options]
 * @param {boolean} [options.feather] A feather falls beside the ball
 * @param {string} [options.label] Glass sign above the stopwatch
 * @param {boolean} [options.dial] Pressure dial on the right
 */
export function createTower(height, { feather: withFeather = false, label, dial = false } = {}) {
  const group = new T.Group()
  const metal = new T.MeshStandardMaterial({ color: 0x9fb0c4, metalness: .85, roughness: .28 })
  const dark = new T.MeshStandardMaterial({ color: 0x243246, metalness: .5, roughness: .45 })
  const glowRing = new T.MeshBasicMaterial({ color: new T.Color(0x45bdf7).multiplyScalar(1.8) })
  const bottom = BASE + BALL, top = bottom + height, tubeHeight = height + .75
  const ballX = withFeather ? -.17 : 0, featherX = .14

  function add(geometry, material, x = 0, y = 0, z = 0, parent = group) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  add(new T.CylinderGeometry(.62, .72, BASE, 48), dark, 0, BASE / 2)
  add(new T.TorusGeometry(.6, .015, 8, 64).rotateX(Math.PI / 2), glowRing, 0, BASE + .002)
  const glass = add(new T.CylinderGeometry(TUBE, TUBE, tubeHeight, 48, 1, true), new T.MeshStandardMaterial({
    color: 0x7fc4ee, transparent: true, opacity: .07, roughness: .15, envMapIntensity: .25, depthWrite: false
  }), 0, BASE + tubeHeight / 2)
  glass.castShadow = false
  glass.renderOrder = 1
  for (const y of [BASE + .02, BASE + tubeHeight]) add(new T.TorusGeometry(TUBE, .03, 10, 56).rotateX(Math.PI / 2), metal, 0, y)
  add(new T.CylinderGeometry(TUBE + .06, TUBE + .06, .1, 48), dark, 0, BASE + tubeHeight + .05)

  // Release clamps: an electromagnet with two jaws that swing open, one per object.
  const magnet = BASE + tubeHeight - (top + BALL)
  const jaws = []
  for (const x of withFeather ? [ballX, featherX] : [ballX]) {
    add(new T.CylinderGeometry(.05, .05, magnet, 16), metal, x, top + BALL + magnet / 2)
    for (const side of [-1, 1]) {
      const pivot = new T.Group()
      pivot.position.set(x + side * .04, top + BALL + .03, 0)
      add(new T.BoxGeometry(.025, .17, .07), metal, side * .05, -.085, 0, pivot).rotation.z = side * .35
      group.add(pivot)
      jaws.push({ pivot, side })
    }
  }
  let open = 0, opening = 0

  // Supports carry the scale and the stopwatch.
  add(new T.BoxGeometry(.05, tubeHeight, .05), metal, TUBE + .22, BASE + tubeHeight / 2, -.08)
  const scale = ruler(height)
  scale.position.set(TUBE + .43, bottom + height / 2, -.06)
  group.add(scale)
  add(new T.BoxGeometry(.05, 1.3, .05), metal, -(TUBE + .7), .65, .1)
  const clock = display()
  clock.screen.position.set(-(TUBE + .7), 1.45, .14)
  group.add(clock.screen)
  add(new T.BoxGeometry(.86, .36, .06), dark, -(TUBE + .7), 1.45, .1)
  if (label) {
    const sign = createSign(label, { height: .17 })
    sign.position.set(-(TUBE + .7), 1.88, .14)
    group.add(sign)
  }

  let pressure = null
  if (dial) {
    add(new T.BoxGeometry(.05, 1.05, .05), metal, TUBE + .95, .52, .1)
    const dialFace = gauge()
    dialFace.group.position.set(TUBE + .95, 1.2, .16)
    const readout = display(.44, .16)
    readout.screen.position.set(TUBE + .95, .86, .16)
    add(new T.BoxGeometry(.5, .2, .04), dark, TUBE + .95, .86, .13)
    group.add(dialFace.group, readout.screen)
    pressure = { dial: dialFace, readout }
  }

  const gates = { top: gate(TUBE * 2 + .3), bottom: gate(TUBE * 2 + .3) }
  gates.top.group.position.y = top
  gates.bottom.group.position.y = bottom
  group.add(gates.top.group, gates.bottom.group)

  const ball = add(new T.SphereGeometry(BALL, 32, 20), new T.MeshStandardMaterial({ color: 0x8a96a6, metalness: 1, roughness: .22 }), ballX, top)
  // Earth's ball: a see-through blue twin that races the student's ball on Mars.
  const rival = add(new T.SphereGeometry(BALL, 32, 20), new T.MeshStandardMaterial({
    color: 0x45bdf7, emissive: 0x2a9cf0, emissiveIntensity: 1.4, transparent: true, opacity: .75, depthWrite: false
  }), ballX + RIVAL, top)
  rival.castShadow = false
  rival.renderOrder = 2
  rival.visible = false
  // Soft halos around both balls during the race, so they read from the back of the hall.
  const { map: haloMap } = canvasTexture(64, 64, pen => {
    const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32)
    fade.addColorStop(0, '#ffffffff')
    fade.addColorStop(.35, '#ffffff66')
    fade.addColorStop(1, '#ffffff00')
    pen.fillStyle = fade
    pen.fillRect(0, 0, 64, 64)
  })
  const halo = color => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: haloMap, color, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }))
    sprite.scale.setScalar(.75)
    sprite.renderOrder = 3
    sprite.visible = false
    return sprite
  }
  const rivalHalo = halo(0x45bdf7), ballHalo = halo(0xf0a040)
  rival.add(rivalHalo)
  ball.add(ballHalo)
  // The feather turns around its middle.
  const plume = new T.Group()
  if (withFeather) {
    // Larger than life and faintly lit, so it reads from the far end of the room.
    const mesh = createFeather()
    mesh.scale.setScalar(1.4)
    mesh.position.y = -.05
    mesh.traverse(part => part.material?.emissive?.setHex(0x40505e))
    plume.add(mesh)
    plume.position.set(featherX, top, 0)
    group.add(plume)
  }

  // Air: faint specks inside the tube that fade as the pump empties it.
  let motes = null
  if (withFeather) {
    const specks = new Float32Array(MOTES * 3)
    for (let i = 0; i < MOTES; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (TUBE - .05)
      specks.set([Math.cos(a) * r, BASE + Math.random() * tubeHeight, Math.sin(a) * r], i * 3)
    }
    const cloud = new T.BufferGeometry()
    cloud.setAttribute('position', new T.BufferAttribute(specks, 3))
    motes = new T.Points(cloud, new T.PointsMaterial({ color: 0xbfe6ff, size: .025, transparent: true, opacity: .55, depthWrite: false }))
    group.add(motes)
  }

  // Stroboscope: a faint copy of the ball every tenth of a second shows the speed growing.
  const ghosts = new T.InstancedMesh(new T.SphereGeometry(BALL, 16, 10),
    new T.MeshBasicMaterial({ color: 0x45bdf7, transparent: true, opacity: .35, depthWrite: false }), GHOSTS)
  ghosts.count = 0
  ghosts.renderOrder = 1
  group.add(ghosts)
  const place = new T.Matrix4()

  return {
    group, top, bottom,
    /** Floor box for player colliders, in world space once the group is placed. */
    foot: () => ({
      minX: group.position.x - .75, maxX: group.position.x + .75,
      minZ: group.position.z - .75, maxZ: group.position.z + .75, height: top + 1
    }),
    /** Height of the ball's centre above the lower gate. */
    setBall(metres) { ball.position.y = bottom + metres },
    /** Earth's ball above the lower gate; null hides it. */
    setRival(metres) {
      rival.visible = rivalHalo.visible = ballHalo.visible = metres !== null
      if (metres !== null) rival.position.y = bottom + metres
    },
    /**
     * Feather above the lower gate. sway moves it sideways, roll and spin turn it.
     * Landed, it lies on the floor of the tube.
     */
    setFeather(metres, { sway = 0, roll = 0, spin = 0, landed = false } = {}) {
      plume.position.set(featherX + sway, landed ? BASE + .045 : bottom + metres, 0)
      plume.rotation.set(0, spin, landed ? 0 : roll)
    },
    /** Shows the objects in the clamps, or hides them before the student brings them. */
    loaded(on) {
      ball.visible = on
      plume.visible = on
    },
    get ballLoaded() { return ball.visible },
    /** Opens (true) or closes the clamps. */
    release(on) { opening = on ? 1 : 0 },
    flash(which) { gates[which].flash() },
    clock: clock.set,
    /** Pressure inside, kPa: needle, readout and the specks of air. */
    setPressure(kPa, text) {
      pressure?.dial.set(kPa)
      pressure?.readout.set(text, kPa < .05 ? '#5ff0b0' : '#7fe0ff')
      if (motes) motes.material.opacity = .55 * Math.min(1, kPa / 101.3)
    },
    addGhost(metres) {
      if (ghosts.count >= GHOSTS) return
      ghosts.setMatrixAt(ghosts.count++, place.makeTranslation(ballX, bottom + metres, 0))
      ghosts.instanceMatrix.needsUpdate = true
    },
    /** Stroboscope colour: blue on Earth, amber on Mars, as in the graph. */
    clearGhosts(color = 0x45bdf7) {
      ghosts.count = 0
      ghosts.material.color.setHex(color)
    },
    update(dt) {
      open = T.MathUtils.damp(open, opening, 14, dt)
      for (const { pivot, side } of jaws) pivot.rotation.z = side * open * .9
      gates.top.update(dt)
      gates.bottom.update(dt)
      if (motes) motes.rotation.y += dt * .15
    },
    dispose: () => disposeTree(group)
  }
}
