import * as T from 'three'

/**
 * Simple student figure, 1.75 m tall, facing -Z with its feet at y = 0.
 * Attach gear (coat, goggles, gloves) to the anchors; it follows the animation.
 */
export function createCharacter() {
  const material = color => new T.MeshStandardMaterial({ color, roughness: .8 })
  const skin = material(0xe0a884), hair = material(0x33241c), shirt = material(0x2f8fb3)
  const trousers = material(0x2b3850), shoes = material(0xf2f2ee), eyes = material(0x1b1b22)

  const root = new T.Group()
  function group(parent, x, y, z) {
    const node = new T.Group()
    node.position.set(x, y, z)
    parent.add(node)
    return node
  }
  function part(parent, geometry, look, x, y, z) {
    const mesh = new T.Mesh(geometry, look)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }

  const body = group(root, 0, 0, 0)
  const torso = group(body, 0, 1.12, 0)
  part(torso, new T.CapsuleGeometry(.17, .28, 6, 16), shirt, 0, .02, 0).scale.set(1.15, 1, .8)
  part(torso, new T.CylinderGeometry(.055, .06, .12, 12), skin, 0, .34, 0)

  const head = group(body, 0, 1.59, 0)
  part(head, new T.SphereGeometry(.135, 24, 18), skin, 0, 0, 0).scale.set(.92, 1.1, 1)
  part(head, new T.SphereGeometry(.146, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, .025, .018).scale.y = 1.05
  for (const x of [-.047, .047]) part(head, new T.SphereGeometry(.016, 10, 8), eyes, x, .005, -.128)

  function limb(x, y, length, radius, look) {
    const pivot = group(body, x, y, 0)
    part(pivot, new T.CapsuleGeometry(radius, length - radius * 2, 4, 12), look, 0, -length / 2, 0)
    return pivot
  }
  const armLeft = limb(-.245, 1.36, .5, .052, shirt), armRight = limb(.245, 1.36, .5, .052, shirt)
  const legLeft = limb(-.095, .9, .84, .078, trousers), legRight = limb(.095, .9, .84, .078, trousers)
  const handLeft = group(armLeft, 0, -.53, 0), handRight = group(armRight, 0, -.53, 0)
  for (const hand of [handLeft, handRight]) part(hand, new T.SphereGeometry(.055, 14, 10), skin, 0, 0, 0)
  for (const leg of [legLeft, legRight]) part(leg, new T.BoxGeometry(.12, .09, .26), shoes, 0, -.855, -.04)

  let phase = 0, stride = 0
  return {
    root,
    anchors: { head, torso, armLeft, armRight, handLeft, handRight },
    /** speed in m/s on the ground. */
    update(dt, speed, airborne) {
      stride = T.MathUtils.damp(stride, airborne ? .35 : Math.min(1, speed / 3.2), 10, dt)
      phase += dt * (3 + speed * 2)
      const swing = Math.sin(phase) * stride
      legLeft.rotation.x = swing * .62
      legRight.rotation.x = -swing * .62
      armLeft.rotation.x = -swing * .5
      armRight.rotation.x = swing * .5
      armLeft.rotation.z = -.07
      armRight.rotation.z = .07
      body.position.y = Math.abs(Math.cos(phase)) * .025 * stride
    }
  }
}
