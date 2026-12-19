import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createSign } from '../core/sign.js'

const BUBBLES = 46

/** Hand washing machine with running water and foam. Faces +X; the hands go to `hands`. */
export function createWasher(x, z) {
  const group = new T.Group(), node = new T.Object3D()
  group.position.set(x, 0, z)
  const shell = new T.MeshPhysicalMaterial({ color: 0xbccad9, roughness: .25, clearcoat: .8 })
  const steel = new T.MeshStandardMaterial({ color: 0xa9b7c6, metalness: .9, roughness: .2 })
  const glow = new T.MeshBasicMaterial({ color: new T.Color(0x35b6f5).multiplyScalar(1.6) })
  const done = new T.MeshBasicMaterial({ color: new T.Color(0x2fd08a).multiplyScalar(1.7) })
  const idle = new T.MeshStandardMaterial({ color: 0x8ea0b4, roughness: .5 })
  function add(geometry, material, px, py, pz) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(px, py, pz)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  add(new RoundedBoxGeometry(.5, .78, .9, 5, .05), shell, 0, .39, 0)
  add(new RoundedBoxGeometry(.14, 1.75, .9, 5, .05), shell, -.22, .9, 0)
  const basin = add(new T.LatheGeometry([[0, .02], [.12, .025], [.2, .07], [.225, .13], [.24, .13]].map(p => new T.Vector2(...p)), 48),
    Object.assign(steel.clone(), { side: T.DoubleSide }), .04, .72, 0)
  basin.castShadow = false
  const spout = new T.CatmullRomCurve3([[-.16, 1.2, 0], [-.02, 1.22, 0], [.08, 1.2, 0], [.1, 1.13, 0]].map(p => new T.Vector3(...p)))
  add(new T.TubeGeometry(spout, 24, .022, 14), steel, 0, 0, 0)

  // Progress ring on the back panel: 20 marks for the 20 seconds of real washing.
  const marks = Array.from({ length: 20 }, (_, i) => {
    const angle = Math.PI / 2 - i / 20 * Math.PI * 2
    const mark = add(new T.BoxGeometry(.012, .045, .014), idle, -.145, 1.48 + Math.sin(angle) * .15, -Math.cos(angle) * .15)
    mark.rotation.x = Math.PI / 2 - angle
    return mark
  })
  const sign = createSign('El Yıkama', { height: .2 })
  sign.position.set(-.1, 1.98, 0)
  sign.rotation.y = Math.PI / 2
  group.add(sign)

  const water = add(new T.CylinderGeometry(.014, .022, .36, 16, 8, true), new T.MeshPhysicalMaterial({
    color: 0x9fdcff, transparent: true, opacity: .6, roughness: .05, depthWrite: false
  }), .1, .95, 0)
  water.castShadow = false
  const foam = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), new T.MeshPhysicalMaterial({
    color: 0xf2faff, transparent: true, opacity: .72, roughness: .05, clearcoat: 1, depthWrite: false
  }), BUBBLES)
  foam.frustumCulled = false
  group.add(foam)
  const seeds = Array.from({ length: BUBBLES }, () => [Math.random(), Math.random(), Math.random()])

  let time = 0
  return {
    group,
    /** @param {number} progress 0 before washing, 1 when finished */
    update(dt, progress) {
      time += dt
      const running = progress > 0 && progress < 1
      water.visible = running
      water.scale.x = water.scale.z = 1 + Math.sin(time * 31) * .12
      foam.visible = running
      const amount = Math.min(1, progress * 5) * Math.min(1, (1 - progress) * 6)
      seeds.forEach(([a, b, c], i) => {
        const life = (time * (.35 + a * .3) + b) % 1, angle = c * 6.28 + time * (a - .5)
        const loose = i % 3 === 0 // Every third bubble floats away.
        node.position.set(.12 + Math.cos(angle) * (.05 + a * .07), (loose ? .95 + life * .6 : .93 + b * .09), Math.sin(angle) * (.07 + b * .1))
        node.scale.setScalar(amount * (loose ? .016 * Math.sin(life * Math.PI) : .014 + c * .02))
        node.updateMatrix()
        foam.setMatrixAt(i, node.matrix)
      })
      foam.instanceMatrix.needsUpdate = true
      marks.forEach((mark, i) => { mark.material = progress * 20 > i ? (progress >= 1 ? done : glow) : idle })
    }
  }
}
