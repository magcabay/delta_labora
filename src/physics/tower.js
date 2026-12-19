import * as T from 'three'
import { disposeTree } from '../core/room.js'

const BASE = .25, BALL = .12, TUBE = .4, GHOSTS = 48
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

/** Digital stopwatch on a stand. set(text) redraws it. */
function stopwatch() {
  const { map, pen } = canvasTexture(320, 120, () => {})
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  const screen = new T.Mesh(new T.PlaneGeometry(.8, .3), material)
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
 * Glass drop tube with a release clamp at the top and laser gates at both ends.
 * The ball's centre travels exactly `height` metres between the gates.
 * @param {number} height Metres between the gates
 */
export function createTower(height) {
  const group = new T.Group()
  const metal = new T.MeshStandardMaterial({ color: 0x9fb0c4, metalness: .85, roughness: .28 })
  const dark = new T.MeshStandardMaterial({ color: 0x243246, metalness: .5, roughness: .45 })
  const glowRing = new T.MeshBasicMaterial({ color: new T.Color(0x45bdf7).multiplyScalar(1.8) })
  const bottom = BASE + BALL, top = bottom + height, tubeHeight = height + .75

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

  // Release clamp: an electromagnet with two jaws that swing open.
  const magnet = BASE + tubeHeight - (top + BALL)
  add(new T.CylinderGeometry(.07, .07, magnet, 16), metal, 0, top + BALL + magnet / 2)
  const jaws = [-1, 1].map(side => {
    const pivot = new T.Group()
    pivot.position.set(side * .05, top + BALL + .04, 0)
    add(new T.BoxGeometry(.03, .2, .08), metal, side * .06, -.1, 0, pivot).rotation.z = side * .35
    group.add(pivot)
    return { pivot, side }
  })
  let open = 0, opening = 0

  // Two supports carry the scale and the stopwatch.
  add(new T.BoxGeometry(.05, tubeHeight, .05), metal, TUBE + .22, BASE + tubeHeight / 2, -.08)
  const scale = ruler(height)
  scale.position.set(TUBE + .43, bottom + height / 2, -.06)
  group.add(scale)
  add(new T.BoxGeometry(.05, 1.3, .05), metal, -(TUBE + .7), .65, .1)
  const clock = stopwatch()
  clock.screen.position.set(-(TUBE + .7), 1.45, .14)
  group.add(clock.screen)
  add(new T.BoxGeometry(.86, .36, .06), dark, -(TUBE + .7), 1.45, .1)

  const gates = { top: gate(TUBE * 2 + .3), bottom: gate(TUBE * 2 + .3) }
  gates.top.group.position.y = top
  gates.bottom.group.position.y = bottom
  group.add(gates.top.group, gates.bottom.group)

  const ball = add(new T.SphereGeometry(BALL, 32, 20), new T.MeshStandardMaterial({ color: 0x8a96a6, metalness: 1, roughness: .22 }), 0, top)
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
    /** Opens (true) or closes the clamp. */
    release(on) { opening = on ? 1 : 0 },
    flash(which) { gates[which].flash() },
    clock: clock.set,
    addGhost(metres) {
      if (ghosts.count >= GHOSTS) return
      ghosts.setMatrixAt(ghosts.count++, place.makeTranslation(0, bottom + metres, 0))
      ghosts.instanceMatrix.needsUpdate = true
    },
    clearGhosts() { ghosts.count = 0 },
    update(dt) {
      open = T.MathUtils.damp(open, opening, 14, dt)
      for (const { pivot, side } of jaws) pivot.rotation.z = side * open * .9
      gates.top.update(dt)
      gates.bottom.update(dt)
    },
    dispose: () => disposeTree(group)
  }
}
