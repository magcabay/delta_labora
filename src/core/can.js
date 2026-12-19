import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/** Arm pose per side: [shoulder swing, shoulder lift, elbow bend]. */
const MOODS = {
  happy: { color: '#5fdcff', left: [0, .35, .3], right: [0, .35, .3] },
  stubborn: { color: '#ffad33', left: [-.75, .1, 1.7], right: [-.75, .1, 1.7] },
  thinking: { color: '#55b8ff', left: [0, .2, .2], right: [-1.1, .1, 2.1] },
  surprised: { color: '#43ecff', left: [-.2, 1, 1.5], right: [-.2, 1, 1.5] },
  convinced: { color: '#4df59b', left: [0, 2.35, .5], right: [0, 2.35, .5] }
}

function drawFace(pen, mood, color, blink, talk) {
  const { width, height } = pen.canvas
  pen.clearRect(0, 0, width, height)
  pen.strokeStyle = pen.fillStyle = color
  pen.lineWidth = 13
  pen.lineCap = 'round'
  const arc = (x, y, r, from, to) => { pen.beginPath(); pen.arc(x, y, r, from, to); pen.stroke() }
  const line = (x1, y1, x2, y2) => { pen.beginPath(); pen.moveTo(x1, y1); pen.lineTo(x2, y2); pen.stroke() }
  const oval = (x, y, rx, ry) => { pen.beginPath(); pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); pen.fill() }
  for (const side of [-1, 1]) {
    const x = 128 + side * 56
    if (blink) line(x - 20, 66, x + 20, 66)
    else if (mood === 'convinced') arc(x, 76, 22, Math.PI * 1.1, Math.PI * 1.9)
    else if (mood === 'surprised') arc(x, 64, 25, 0, Math.PI * 2)
    else if (mood === 'stubborn') { oval(x, 72, 19, 20); line(x - side * 24, 46, x + side * 24, 32) }
    else if (mood === 'thinking' && side > 0) { line(x - 20, 70, x + 20, 70); line(x - 20, 42, x + 20, 30) }
    else oval(x, 64, 21, 27)
  }
  if (talk) oval(128, 116, 18, 5 + talk * 13)
  else if (mood === 'stubborn') arc(128, 136, 22, Math.PI * 1.2, Math.PI * 1.8)
  else if (mood === 'thinking') line(114, 120, 144, 114)
  else if (mood === 'surprised') oval(128, 120, 11, 14)
  else { pen.beginPath(); pen.arc(128, 104, 23, 0, Math.PI); pen.fill() }
}

/**
 * Can, the floating robot friend. About 1.2 m tall, centred on its root, facing +Z.
 * Moods: happy, stubborn, thinking, surprised, convinced.
 */
export function createCan() {
  const white = new T.MeshPhysicalMaterial({ color: 0xcfd8e3, roughness: .28, clearcoat: .8, clearcoatRoughness: .15 })
  const dark = new T.MeshStandardMaterial({ color: 0x2a3342, roughness: .4, metalness: .4 })
  const glass = new T.MeshPhysicalMaterial({ color: 0x04070d, roughness: .08, clearcoat: 1 })
  const glow = new T.MeshBasicMaterial()

  const root = new T.Group(), body = new T.Group()
  root.add(body)
  function part(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }
  function joint(parent, x, y, z) {
    const node = new T.Group()
    node.position.set(x, y, z)
    parent.add(node)
    return node
  }

  const head = joint(body, 0, .3, 0)
  part(head, new RoundedBoxGeometry(.68, .52, .52, 8, .22), white)
  part(head, new RoundedBoxGeometry(.54, .36, .12, 8, .058), glass, 0, -.01, .225)
  for (const side of [-1, 1]) {
    part(head, new T.CylinderGeometry(.13, .13, .07, 32), white, side * .35).rotation.z = Math.PI / 2
    part(head, new T.TorusGeometry(.085, .014, 10, 32), glow, side * .39).rotation.y = Math.PI / 2
  }
  part(head, new T.CylinderGeometry(.01, .014, .16, 10), dark, 0, .33, 0)
  part(head, new T.SphereGeometry(.036, 20, 14), glow, 0, .43, 0)

  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 160 })
  const pen = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const screen = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  screen.color.setScalar(1.5)
  const face = part(head, new T.PlaneGeometry(.48, .3), screen, 0, -.01, .288)
  face.castShadow = false

  part(body, new T.CylinderGeometry(.09, .11, .1, 20), dark, 0, .01, 0)
  part(body, new T.SphereGeometry(.25, 36, 28), white, 0, -.23, 0).scale.set(1, 1.15, .9)
  part(body, new RoundedBoxGeometry(.26, .2, .06, 5, .028), dark, 0, -.2, .2).rotation.x = -.08
  part(body, new T.CapsuleGeometry(.012, .07, 4, 10), glow, 0, -.19, .236).rotation.z = Math.PI / 2
  const flame = part(body, new T.ConeGeometry(.1, .2, 24, 1, true),
    new T.MeshBasicMaterial({ transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 0, -.58, 0)
  flame.rotation.x = Math.PI
  flame.castShadow = false

  function arm(side) {
    const shoulder = joint(body, side * .27, -.1, 0)
    part(shoulder, new T.SphereGeometry(.062, 20, 14), dark)
    part(shoulder, new T.CapsuleGeometry(.042, .1, 6, 16), white, 0, -.11, 0)
    const elbow = joint(shoulder, 0, -.2, 0)
    part(elbow, new T.SphereGeometry(.046, 18, 12), dark)
    part(elbow, new T.CapsuleGeometry(.05, .09, 6, 16), white, 0, -.11, 0)
    part(elbow, new T.SphereGeometry(.05, 18, 12), dark, 0, -.215, 0)
    for (const x of [-.032, 0, .032]) part(elbow, new T.CapsuleGeometry(.014, .045, 4, 8), white, x, -.275, 0)
    return { side, shoulder, elbow }
  }
  const left = arm(-1), right = arm(1)

  let mood = 'happy', time = 0, waving = 0, talking = false, drawn = ''
  const target = new T.Vector3()
  function pose({ side, shoulder, elbow }, [swing, lift, bend], dt) {
    const ease = (value, goal) => T.MathUtils.damp(value, goal, 8, dt)
    shoulder.rotation.x = ease(shoulder.rotation.x, swing)
    shoulder.rotation.z = ease(shoulder.rotation.z, side * lift)
    // Raised arms bend in the frontal plane, lowered arms bend forward.
    const raised = lift > .9
    elbow.rotation.x = ease(elbow.rotation.x, raised ? 0 : -bend)
    elbow.rotation.z = ease(elbow.rotation.z, raised ? side * bend : (swing < -.5 ? -side * .8 : 0))
  }
  function setMood(next) {
    if (!Object.hasOwn(MOODS, next)) return console.warn('[can] Unknown mood: ' + next)
    mood = next
    glow.color.set(MOODS[mood].color).multiplyScalar(2)
    flame.material.color.set(MOODS[mood].color)
  }
  setMood(mood)

  return {
    root, setMood,
    /** Raises a hand for a few seconds. */
    wave: (seconds = 3) => { waving = seconds },
    /** Moves the mouth while speech is playing. */
    set talking(value) { talking = value },
    /** @param {{x:number,y:number,z:number}} [lookAt] World position to face */
    update(dt, lookAt) {
      time += dt
      waving = Math.max(0, waving - dt)
      body.position.y = Math.sin(time * 1.8) * .035
      head.rotation.z = Math.sin(time * .9) * .04 + (mood === 'thinking' ? .12 : 0)
      flame.scale.setScalar(1 + Math.sin(time * 17) * .07)
      pose(left, MOODS[mood].left, dt)
      pose(right, waving ? [0, 2.1, .35 + Math.sin(time * 9) * .45] : MOODS[mood].right, dt)
      if (lookAt) {
        root.getWorldPosition(target)
        const turn = Math.atan2(lookAt.x - target.x, lookAt.z - target.z) - root.rotation.y
        root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-4 * dt))
      }
      const blink = time % 3.7 > 3.58
      const talk = talking ? Math.round(Math.abs(Math.sin(time * 11)) * 4) / 4 + .05 : 0
      const key = mood + blink + talk
      if (key !== drawn) {
        drawn = key
        drawFace(pen, mood, MOODS[mood].color, blink, talk)
        map.needsUpdate = true
      }
    }
  }
}
