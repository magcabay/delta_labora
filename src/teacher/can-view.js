import * as T from 'three'
import { createCan } from '../core/can.js'
import { disposeTree } from '../core/room.js'

/** Our own moods on top of the shared robot: the shared mood to start from. */
const EXTRA = { suspicious: 'stubborn', shy: 'thinking' }
const CONFETTI = 36, PARTY = 2.6, SPIN = 1

/** Adds eyelids, red cheeks and a folding antenna to Can's head. */
function dressHead(can) {
  const head = can.root.children[0].children[0]
  const flat = (color, opacity = 1) => new T.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false })
  const add = (geometry, material, x, y) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, .293)
    mesh.renderOrder = 2
    mesh.visible = false
    head.add(mesh)
    return mesh
  }
  const lid = new T.PlaneGeometry(.1, .034), cheek = new T.CircleGeometry(.032, 24)
  const black = flat(0x04070d), pink = flat(0xff6f91, .75)
  const lids = [], cheeks = []
  for (const side of [-1, 1]) {
    lids.push(add(lid, black, side * .105, .034), add(lid, black, side * .105, -.026))
    cheeks.push(add(cheek, pink, side * .17, -.06))
  }
  const antenna = new T.Group()
  antenna.position.y = .25
  const parts = head.children.filter(({ geometry }) =>
    geometry?.parameters.radiusTop === .01 || geometry?.parameters.radius === .036)
  for (const part of parts) {
    part.position.y -= antenna.position.y
    antenna.add(part)
  }
  head.add(antenna)
  return { head, lids, cheeks, antenna }
}

function createConfetti() {
  const group = new T.Group(), shape = new T.PlaneGeometry(.06, .1)
  const colors = [0x0a74c4, 0x0f8059, 0xffad33].map(color => new T.MeshBasicMaterial({ color, side: T.DoubleSide }))
  for (let i = 0; i < CONFETTI; i++) group.add(new T.Mesh(shape, colors[i % colors.length]))
  group.visible = false
  return {
    group,
    draw(t) {
      group.children.forEach((piece, i) => {
        const angle = i * 2.4, speed = .35 + (i % 7) * .07
        piece.position.set(Math.cos(angle) * speed * t * 1.2, .1 + (1.1 + (i % 5) * .22) * t - 1.1 * t * t, Math.sin(angle) * speed * t * .6 + .3)
        piece.rotation.set(t * (3 + i % 4), t * (2 + i % 3), i)
      })
    }
  }
}

/** Can in a small canvas of his own, because a dialog covers the main scene. */
export function createCanView(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, .1, 10)
  camera.position.set(0, .05, 3.3)
  const key = new T.DirectionalLight(0xfff4e2, 2.6)
  key.position.set(1.5, 2, 3)
  const can = createCan(), { head, lids, cheeks, antenna } = dressHead(can), confetti = createConfetti()
  scene.add(new T.HemisphereLight(0xdcebff, 0x5d7490, 1.8), key, can.root, confetti.group)
  let width = 0, height = 0, mood = 'happy', party = PARTY
  return {
    set talking(value) { can.talking = value },
    /** Can's shared moods, and also suspicious (narrow eyes) and shy (red cheeks, antenna down). */
    setMood(next) {
      mood = next
      can.setMood(EXTRA[next] ?? next)
      for (const mesh of lids) mesh.visible = next === 'suspicious'
      for (const mesh of cheeks) mesh.visible = next === 'shy'
    },
    /** One turn around and confetti. */
    celebrate() { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) party = 0 },
    update(dt) {
      if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
        width = canvas.clientWidth
        height = canvas.clientHeight
        if (!width || !height) return
        renderer.setSize(width, height, false)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
      }
      head.rotation.x = T.MathUtils.damp(head.rotation.x, mood === 'shy' ? .3 : 0, 6, dt)
      antenna.rotation.z = T.MathUtils.damp(antenna.rotation.z, mood === 'shy' ? 1.9 : 0, 5, dt)
      party = Math.min(PARTY, party + dt)
      can.root.rotation.y = T.MathUtils.smootherstep(party, 0, SPIN) * Math.PI * 2
      confetti.group.visible = party < PARTY
      if (confetti.group.visible) confetti.draw(party)
      can.update(dt)
      renderer.render(scene, camera)
    },
    dispose() {
      disposeTree(scene)
      renderer.dispose()
    }
  }
}
