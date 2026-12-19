import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const profile = points => points.map(([r, y]) => new T.Vector2(r, y))

/**
 * Stylised student, 1.65 m tall, facing -Z with the feet at y = 0.
 * Attach gear to the anchors; it follows the animation.
 */
export function createCharacter() {
  const soft = (color, roughness = .7) => new T.MeshPhysicalMaterial({ color, roughness, sheen: .4, sheenRoughness: .6 })
  const skin = soft(0xe8b08c, .55), hair = soft(0x2b1d18, .5), hoodie = soft(0x2276b8)
  const trousers = soft(0x27334a), shoes = soft(0xe9eef4, .4), sole = soft(0x45bdf7, .4)
  const ink = new T.MeshPhysicalMaterial({ color: 0x17121a, roughness: .12, clearcoat: 1 })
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
  part(torso, new T.LatheGeometry(profile([[0, -.3], [.15, -.3], [.18, -.27], [.185, -.1], [.185, .06], [.165, .17], [.11, .24], [.06, .27]]), 40), hoodie).scale.z = .82
  part(torso, new T.TorusGeometry(.095, .038, 12, 32), hoodie, 0, .245, .02).rotation.x = Math.PI / 2 - .2
  part(torso, new T.CylinderGeometry(.052, .058, .12, 20), skin, 0, .28, 0)
  part(torso, new RoundedBoxGeometry(.2, .1, .03, 4, .014), hoodie, 0, -.14, -.145)
  for (const x of [-.04, .04]) part(torso, new T.CapsuleGeometry(.006, .09, 4, 8), shoes, x, .13, -.146)

  const head = group(body, 0, 1.42, 0)
  part(head, new T.SphereGeometry(.2, 40, 30), skin).scale.set(.96, 1.04, .94)
  part(head, new T.SphereGeometry(.018, 14, 10), skin, 0, -.02, -.19)
  for (const side of [-1, 1]) {
    part(head, new T.SphereGeometry(.04, 16, 12), skin, side * .192, -.015, 0).scale.x = .5
    part(head, new T.SphereGeometry(.027, 20, 16), ink, side * .068, .018, -.174).scale.set(.85, 1.2, .5)
    part(head, new T.SphereGeometry(.008, 10, 8), shine, side * .068 + .008, .033, -.187)
    part(head, new T.CapsuleGeometry(.007, .04, 4, 8), hair, side * .07, .075, -.176).rotation.z = Math.PI / 2 - side * .12
  }
  const smile = part(head, new T.TorusGeometry(.036, .006, 8, 20, Math.PI * .8), lips, 0, -.055, -.181)
  smile.rotation.z = Math.PI * 1.1
  part(head, new T.SphereGeometry(.212, 40, 20, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, .02, .018).rotation.x = .28
  for (const [x, y, z, size] of [[-.1, .15, -.13, .062], [-.03, .175, -.145, .068], [.05, .17, -.14, .066], [.115, .14, -.11, .058], [0, .2, 0, .09]]) {
    part(head, new T.SphereGeometry(size, 18, 14), hair, x, y, z).scale.set(1.15, .75, 1)
  }

  function arm(side) {
    const pivot = group(body, side * .205, 1.13, 0)
    part(pivot, new T.CapsuleGeometry(.054, .28, 8, 20), hoodie, 0, -.17, 0)
    part(pivot, new T.TorusGeometry(.042, .014, 8, 20), hoodie, 0, -.35, 0).rotation.x = Math.PI / 2
    const hand = group(pivot, 0, -.405, 0)
    part(hand, new T.SphereGeometry(.048, 20, 16), skin).scale.set(.85, 1.1, 1)
    part(hand, new T.CapsuleGeometry(.014, .03, 4, 10), skin, -side * .03, .005, -.035).rotation.x = .5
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

  let phase = 0, stride = 0, time = 0, hold = 0
  return {
    root,
    /** Holds both arms forward, for something attached to anchors.torso. */
    carrying: false,
    anchors: { head, torso, armLeft: left.pivot, armRight: right.pivot, handLeft: left.hand, handRight: right.hand },
    /**
     * @param {number} dt
     * @param {number} speed m/s on the ground
     * @param {boolean} airborne
     * @param {number} [spread] Extra angle of the arms away from the body
     */
    update(dt, speed, airborne, spread = 0) {
      time += dt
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
      right.pivot.rotation.z = T.MathUtils.damp(right.pivot.rotation.z, open, 8, dt)
      torso.scale.y = 1 + Math.sin(time * 2) * .008
      head.rotation.z = Math.sin(time * .8) * .02
      body.position.y = Math.abs(Math.cos(phase)) * .03 * stride
    }
  }
}
