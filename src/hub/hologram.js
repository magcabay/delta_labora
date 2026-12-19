import * as T from 'three'

const ORBITS = 4, TRAIL = 26

/** The atom of the logo as a large hologram floating above the hall. */
export function createHologram() {
  const root = new T.Group(), spin = new T.Group(), node = new T.Object3D()
  root.add(spin)
  const glow = (color, power = 1.4) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), transparent: true, depthWrite: false })
  const core = new T.Group(), ball = new T.IcosahedronGeometry(.16, 3)
  const parts = [0x2f9dff, 0xff7a45].map(color => new T.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: .5, roughness: .25, clearcoat: 1 }))
  for (let i = 0; i < 13; i++) {
    const y = 1 - i / 12 * 2, r = Math.sqrt(1 - y * y), angle = i * 2.4
    const mesh = new T.Mesh(ball, parts[i % 2])
    mesh.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r).multiplyScalar(.21)
    core.add(mesh)
  }
  spin.add(core)
  const colors = [0x2fa8f0, 0xa04dff, 0x21c971, 0xff8a3c]
  const orbits = colors.map((color, i) => {
    const orbit = new T.Group()
    orbit.rotation.set(Math.PI / 2 - .35, 0, 0)
    const holder = new T.Group()
    holder.rotation.z = i * Math.PI / ORBITS
    holder.rotation.y = i * .7
    holder.add(orbit)
    const line = new T.Mesh(new T.TorusGeometry(1.45, .009, 6, 110), glow(color, 1))
    line.material.opacity = .55
    const trail = new T.InstancedMesh(new T.SphereGeometry(.075, 12, 10), glow(color, 1.7), TRAIL)
    trail.frustumCulled = false
    orbit.add(line, trail)
    spin.add(holder)
    return trail
  })
  let time = 0
  return {
    root,
    update(dt) {
      time += dt
      spin.rotation.y += dt * .22
      spin.position.y = Math.sin(time * .9) * .08
      core.rotation.set(time * .5, time * .8, 0)
      core.scale.setScalar(1 + Math.sin(time * 2.6) * .05)
      orbits.forEach((trail, i) => {
        for (let k = 0; k < TRAIL; k++) {
          const angle = time * (1.7 + i * .23) + i * 1.6 - k * .045
          node.position.set(Math.cos(angle) * 1.45, Math.sin(angle) * 1.45, 0)
          node.scale.setScalar((1 - k / TRAIL) ** 1.6 + .001)
          node.updateMatrix()
          trail.setMatrixAt(k, node.matrix)
        }
        trail.instanceMatrix.needsUpdate = true
      })
    }
  }
}
