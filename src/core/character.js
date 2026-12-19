import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { loadFigure } from './figure.js'
import { lookOf } from './looks.js'
import { loadStudentModel } from './student-model.js'

const profile = points => points.map(([r, y]) => new T.Vector2(r, y))

/** Sculpted locks: [x, y, z, size, tilt] on the head, the face looks to -Z. */
const FRINGE = [[-.13, .13, -.125, .06, .5], [-.07, .165, -.15, .064, .4], [0, .18, -.155, .066, .2], [.07, .165, -.15, .064, -.2], [.135, .125, -.12, .058, -.5]]

function createHair(style, material) {
  const group = new T.Group()
  function lock(x, y, z, size, tilt = 0, stretch = [1.25, .8, 1]) {
    const mesh = new T.Mesh(new T.SphereGeometry(size, 18, 14), material)
    mesh.position.set(x, y, z)
    mesh.rotation.z = tilt
    mesh.scale.set(...stretch)
    mesh.castShadow = true
    group.add(mesh)
    return mesh
  }
  const cap = new T.Mesh(new T.SphereGeometry(.214, 40, 22, 0, Math.PI * 2, 0, Math.PI * .5), material)
  cap.position.set(0, .015, .016)
  cap.rotation.x = .62
  cap.castShadow = true
  group.add(cap)
  /** Locks spread evenly over the part of the head above and behind the face. */
  function cover(count, size, reach, wild) {
    for (let i = 0; i < count; i++) {
      const y = 1 - i / (count - 1) * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y)), angle = i * 2.39996
      const x = Math.cos(angle) * r, z = Math.sin(angle) * r
      if (z < -.25 - y * .3 && y < .62) continue // The face stays free.
      const s = size * (1 + Math.sin(i * 7.3) * wild)
      lock(x * reach, y * reach + .02, z * reach + .012, s, Math.sin(i * 3.1) * .8, [1.2, .85, 1.1])
    }
  }
  if (style === 'wavy') {
    cover(44, .06, .185, .22)
    for (const spec of FRINGE) lock(...spec)
    lock(-.03, .235, -.06, .055, .7)
    lock(.06, .24, -.04, .05, -.7)
  } else if (style === 'curly') {
    cover(110, .05, .2, .2)
    for (const [x, y, z, size] of FRINGE) lock(x, y + .025, z, size * .85, 0, [1, 1, 1])
  } else {
    for (const [x, y, z, size, tilt] of FRINGE) lock(x, y - .004, z, size, tilt + .35, [1.5, .6, .9])
    if (style === 'ponytail') {
      // High tail that swings out to one side, so it also shows from the front.
      lock(.07, .2, .15, .05, 0, [1, 1, 1])
      for (const [x, y, z, size] of [[.15, .225, .19, .062], [.225, .17, .2, .07], [.265, .07, .19, .07], [.27, -.04, .17, .06], [.255, -.13, .15, .042]]) lock(x, y, z, size, -.3, [.95, 1.25, .95])
      for (const side of [-1, 1]) {
        lock(side * .188, -.01, -.085, .034, side * -.1, [.7, 2.4, .9])
        lock(side * .185, -.1, -.09, .024, side * .15, [.7, 2.2, .9])
      }
    } else {
      // Long hair: down to the shoulders at the back, two thick locks in front.
      const curtain = new T.Mesh(new T.LatheGeometry(profile([[.195, .1], [.224, .02], [.236, -.1], [.24, -.2], [.225, -.28], [.18, -.31]]), 48, -Math.PI * .66, Math.PI * 1.32), material)
      curtain.material.side = T.DoubleSide
      curtain.castShadow = true
      group.add(curtain)
      for (const side of [-1, 1]) {
        lock(side * .2, -.03, -.07, .05, side * -.08, [.65, 2.2, .95])
        lock(side * .205, -.17, -.075, .05, side * .1, [.75, 1.9, .95])
        lock(side * .19, -.27, -.07, .038, side * .3, [.8, 1.5, .95])
      }
    }
  }
  return group
}

/**
 * Stylised student, 1.65 m tall, facing -Z with the feet at y = 0.
 * Attach gear to the anchors; it follows the animation.
 */
export function createCharacter() {
  const soft = (color, roughness = .7) => new T.MeshPhysicalMaterial({ color, roughness, sheen: .35, sheenRoughness: .6 })
  const skin = soft(0xe8b08c, .5), hair = soft(0x2b1d18, .42), sweater = soft(0x22335f, .85), collar = soft(0xe9eef4, .6)
  const trousers = soft(0x41454d), shoes = soft(0xe9eef4, .4), sole = soft(0xb9c4d0, .5)
  const white = new T.MeshPhysicalMaterial({ color: 0xf4f7fa, roughness: .15, clearcoat: 1 })
  const iris = new T.MeshPhysicalMaterial({ roughness: .12, clearcoat: 1 }), pupil = new T.MeshPhysicalMaterial({ color: 0x0d0a0b, roughness: .1, clearcoat: 1 })
  const shine = new T.MeshBasicMaterial({ color: 0xffffff }), lips = soft(0x9c4a45, .5)

  const root = new T.Group()
  function group(parent, x, y, z) {
    const node = new T.Group()
    node.position.set(x, y, z)
    parent.add(node)
    return node
  }
  function part(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }

  const body = group(root, 0, 0, 0)
  const torso = group(body, 0, .95, 0)
  part(torso, new T.LatheGeometry(profile([[0, -.3], [.15, -.3], [.172, -.285], [.172, -.24], [.186, -.225], [.185, -.1], [.185, .06], [.165, .17], [.11, .24], [.06, .27]]), 40), sweater).scale.z = .82
  part(torso, new T.TorusGeometry(.088, .02, 12, 32), sweater, 0, .245, .005).rotation.x = Math.PI / 2 - .15
  part(torso, new T.CylinderGeometry(.052, .06, .14, 20), skin, 0, .28, 0)
  for (const side of [-1, 1]) {
    const flap = part(torso, new RoundedBoxGeometry(.085, .05, .016, 3, .006), collar, side * .042, .238, -.098)
    flap.rotation.set(.5, side * .45, side * -.55)
  }

  const head = group(body, 0, 1.42, 0)
  part(head, new T.SphereGeometry(.2, 48, 36), skin).scale.set(.97, 1.06, .94)
  part(head, new T.SphereGeometry(.023, 18, 14), skin, 0, -.028, -.193)
  const lids = [], eyes = [], lashes = []
  for (const side of [-1, 1]) {
    part(head, new T.SphereGeometry(.045, 20, 16), skin, side * .196, -.02, .01).scale.set(.5, 1, .8)
    const eye = group(head, side * .07, .02, -.163)
    eye.rotation.y = side * -.3
    part(eye, new T.SphereGeometry(.041, 28, 22), white).scale.set(.95, 1.1, .5)
    const look = group(eye, side * -.004, 0, -.0145)
    part(look, new T.SphereGeometry(.025, 24, 18), iris).scale.z = .4
    part(look, new T.SphereGeometry(.0145, 20, 14), pupil, 0, 0, -.006).scale.z = .4
    part(look, new T.SphereGeometry(.0055, 10, 8), shine, .008, .01, -.012)
    eyes.push(look)
    const lid = part(eye, new T.SphereGeometry(.0435, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), skin)
    lid.scale.set(.98, 1.1, .56)
    lids.push(lid)
    for (const i of [0, 1, 2]) {
      const lash = part(eye, new T.CapsuleGeometry(.0028, .016, 4, 8), hair, side * (.026 + i * .007), .034 - i * .011, -.008)
      lash.rotation.z = side * (-.5 - i * .35)
      lashes.push(lash)
    }
    const brow = part(head, new T.CapsuleGeometry(.0095, .052, 6, 12), hair, side * .074, .092, -.17)
    brow.rotation.set(0, side * .35, Math.PI / 2 - side * .12)
  }
  const smile = part(head, new T.TorusGeometry(.042, .0065, 8, 24, Math.PI * .7), lips, 0, -.064, -.178)
  smile.rotation.set(-.15, 0, Math.PI * 1.15)

  function arm(side) {
    const pivot = group(body, side * .205, 1.13, 0)
    part(pivot, new T.CapsuleGeometry(.054, .28, 8, 20), sweater, 0, -.17, 0)
    part(pivot, new T.TorusGeometry(.04, .016, 8, 20), sweater, 0, -.35, 0).rotation.x = Math.PI / 2
    const hand = group(pivot, 0, -.405, 0)
    part(hand, new T.SphereGeometry(.046, 20, 16), skin).scale.set(.75, 1, .95)
    for (let i = 0; i < 4; i++) part(hand, new T.CapsuleGeometry(.0115, .034, 4, 10), skin, 0, -.05 + Math.abs(i - 1.5) * .005, (i - 1.5) * .021)
    part(hand, new T.CapsuleGeometry(.013, .03, 4, 10), skin, -side * .02, -.005, -.044).rotation.x = .6
    return { pivot, hand }
  }
  function leg(side) {
    const pivot = group(body, side * .092, .69, 0)
    part(pivot, new T.CylinderGeometry(.092, .066, .56, 24), trousers, 0, -.28, 0)
    part(pivot, new RoundedBoxGeometry(.125, .085, .24, 5, .04), shoes, 0, -.615, -.035)
    part(pivot, new RoundedBoxGeometry(.13, .03, .25, 4, .014), sole, 0, -.665, -.035)
    return pivot
  }
  const left = arm(-1), right = arm(1), legLeft = leg(-1), legRight = leg(1)

  // The body is a model (GLB) or a figure made from the drawing. The simple shapes above
  // are the fallback; they keep moving invisibly because gear hangs on them.
  const drawn = [skin, hair, sweater, collar, trousers, shoes, sole, white, iris, pupil, shine, lips]
  for (const material of drawn) material.visible = false
  const loaded = new Map(), worn = new Set()
  let chosen = null, model = null, figure = null, locks = null
  function load(key, make) {
    if (!loaded.has(key)) loaded.set(key, make().catch(error => { console.error('[character]', error); return null }))
    return loaded.get(key)
  }
  async function refresh() {
    const id = chosen, whole = worn.size === 3
    const suit = whole ? await load('lab:' + id, () => loadStudentModel(id + '-lab')) : null
    const next = suit ?? await load('model:' + id, () => loadStudentModel(id)), shape = next ? null : await load('figure:' + id, () => loadFigure(id))
    if (id !== chosen || whole !== (worn.size === 3)) return // Another choice was made meanwhile.
    model?.root.removeFromParent()
    figure?.root.removeFromParent()
    model = next
    figure = shape
    if (model ?? figure) root.add((model ?? figure).root)
    figure?.wear(worn)
    for (const material of drawn) material.visible = !model && !figure
    for (const anchor of [head, torso, left.pivot, right.pivot, left.hand, right.hand]) {
      for (const child of anchor.children) {
        const gear = child.userData.gear
        if (!gear || !worn.has(gear)) continue
        // The drawing shows coat and gloves; the goggles are fitted to its smaller head.
        child.visible = !suit && (!figure || gear === 'goggles')
        if (figure && gear === 'goggles') {
          child.scale.set(.68, .68, .62)
          child.position.set(0, -.012, -.045)
        }
      }
    }
  }

  let phase = 0, stride = 0, time = 0, hold = 0, greeting = 0
  function pose() {
    figure?.update({ lift: body.position.y, turn: torso.rotation.y, head, left: left.pivot, right: right.pivot, legLeft, legRight, phase, stride, hold })
  }
  return {
    root,
    /** Call after moving the anchors by hand. */
    pose,
    /** Holds both arms forward, for something attached to anchors.torso. */
    carrying: false,
    anchors: { head, torso, armLeft: left.pivot, armRight: right.pivot, handLeft: left.hand, handRight: right.hand },
    /** @param {string} id One of looks.js */
    setLook(id) {
      const look = lookOf(id)
      if (look.id === chosen) return
      chosen = look.id
      skin.color.set(look.skin)
      hair.color.set(look.hairColor)
      sweater.color.set(look.sweater)
      iris.color.set(look.eyes)
      for (const lash of lashes) lash.visible = Boolean(look.lashes)
      locks?.traverse(node => node.geometry?.dispose())
      locks?.removeFromParent()
      locks = createHair(look.hair, hair)
      head.add(locks)
      refresh()
    },
    /** Puts on one piece of gear, or everything. @param {...('coat'|'goggles'|'gloves')} pieces */
    dress(...pieces) {
      for (const id of pieces.length ? pieces : ['coat', 'goggles', 'gloves']) worn.add(id)
      refresh()
    },
    /** Waves with the right hand. */
    greet(seconds = 1.8) { greeting = seconds },
    /**
     * @param {number} dt
     * @param {number} speed m/s on the ground
     * @param {boolean} airborne
     * @param {number} [spread] Extra angle of the arms away from the body
     */
    update(dt, speed, airborne, spread = 0) {
      time += dt
      greeting = Math.max(0, greeting - dt)
      stride = T.MathUtils.damp(stride, airborne ? .3 : Math.min(1, speed / 4), 10, dt)
      phase += dt * (3 + speed * 2)
      const swing = Math.sin(phase) * stride
      legLeft.rotation.x = swing * .7
      legRight.rotation.x = -swing * .7
      hold = T.MathUtils.damp(hold, this.carrying ? 1 : 0, 9, dt)
      left.pivot.rotation.x = -swing * .6 * (1 - hold) + hold * 1.15
      right.pivot.rotation.x = swing * .6 * (1 - hold) + hold * 1.15
      const open = .14 + spread + (airborne ? .5 : 0)
      left.pivot.rotation.z = T.MathUtils.damp(left.pivot.rotation.z, -open, 8, dt)
      right.pivot.rotation.z = T.MathUtils.damp(right.pivot.rotation.z, greeting ? 2.5 + Math.sin(time * 11) * .3 : open, 8, dt)
      torso.scale.y = 1 + Math.sin(time * 2) * .008
      torso.rotation.y = swing * .12
      head.rotation.z = Math.sin(time * .8) * .02 + (greeting ? .08 : 0)
      // Blink now and then, and let the eyes wander a little.
      const blink = time % 3.7 < .14 ? Math.sin(time % 3.7 / .14 * Math.PI) : 0
      for (const lid of lids) lid.rotation.x = 1.05 - blink * 1.5
      for (const eye of eyes) eye.position.x = Math.sin(time * .6) * Math.sin(time * 1.7) * .005
      model?.update(dt, airborne ? 0 : speed, hold)
      body.position.y = Math.abs(Math.cos(phase)) * .03 * stride
      pose()
    }
  }
}
