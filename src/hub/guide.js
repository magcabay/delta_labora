import * as T from 'three'

const COUNT = 16, GAP = .55

/** Arrows of light on the floor that run from the student to the next place. */
export function createGuide() {
  const shape = new T.Shape()
  for (const [i, [x, y]] of [[0, .16], [.16, -.02], [.16, -.12], [0, .05], [-.16, -.12], [-.16, -.02]].entries()) shape[i ? 'lineTo' : 'moveTo'](x, y)
  const mesh = new T.InstancedMesh(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false }), COUNT)
  mesh.frustumCulled = false
  const node = new T.Object3D(), base = new T.Color(0x0a8cf0), bright = new T.Color(0x9fe4ff).multiplyScalar(1.5), color = new T.Color()
  let time = 0
  return {
    mesh,
    /** @param {{x:number, z:number}|null} goal */
    update(dt, from, goal) {
      time += dt
      const dx = goal ? goal.x - from.x : 0, dz = goal ? goal.z - from.z : 0, length = Math.hypot(dx, dz)
      mesh.visible = length > 1.6
      if (!mesh.visible) return
      node.rotation.y = Math.atan2(-dx, -dz)
      for (let i = 0; i < COUNT; i++) {
        const along = .9 + i * GAP + (time * .5 % GAP), pulse = Math.max(0, Math.sin(time * 5 - i * .7)) ** 3
        node.position.set(from.x + dx / length * along, .03, from.z + dz / length * along)
        node.scale.setScalar(Math.max(.001, Math.min(1, (length - .5 - along) * 2, (along - .8) * 3)))
        node.updateMatrix()
        mesh.setMatrixAt(i, node.matrix)
        mesh.setColorAt(i, color.copy(base).lerp(bright, pulse))
      }
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    }
  }
}
