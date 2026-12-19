import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Laboratory materials. Each stands on its origin, so it can be put on a bench as it is.
const steel = (color = 0x8d99a8, roughness = .22) => new T.MeshStandardMaterial({ color, metalness: .9, roughness })

function assemble(...parts) {
  const group = new T.Group()
  for (const [geometry, material, x = 0, y = 0, z = 0] of parts) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    group.add(mesh)
  }
  return group
}

export function createBall(radius = .09) {
  return assemble([new T.SphereGeometry(radius, 40, 28), steel(), 0, radius, 0])
}

/** Feather lying along X, .3 m long. */
export function createFeather() {
  const length = .3, rows = 40, columns = 8, geometry = new T.PlaneGeometry(1, 1, rows, columns)
  const points = geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    const along = points.getX(i) + .5, across = points.getY(i) * 2
    const notch = 1 - .16 * Math.max(0, Math.sin(along * 47 + Math.sign(across) * 2)) ** 6
    const width = .042 * Math.sin(Math.PI * Math.min(1, along * .93 + .07)) ** .6 * notch
    points.setXYZ(i, (along - .5) * length - Math.abs(across) * .02, .025 + Math.abs(across) ** 1.5 * .014 + Math.sin(along * Math.PI) * .03, across * width)
  }
  geometry.computeVertexNormals()
  const vane = new T.MeshPhysicalMaterial({ color: 0xf4f8fc, side: T.DoubleSide, roughness: .7, sheen: 1 })
  const group = assemble([geometry, vane])
  const curve = new T.CatmullRomCurve3([[-.19, .015], [-.15, .025], [0, .056], [.14, .027]].map(([x, y]) => new T.Vector3(x, y, 0)))
  group.add(new T.Mesh(new T.TubeGeometry(curve, 24, .0025, 6), new T.MeshStandardMaterial({ color: 0xcdb58c })))
  return group
}

export function createPump() {
  const shell = new T.MeshPhysicalMaterial({ color: 0xd5dee9, roughness: .3, clearcoat: .6 })
  const dark = new T.MeshStandardMaterial({ color: 0x263246, roughness: .5 })
  const glow = new T.MeshBasicMaterial({ color: new T.Color(0x45d0ff).multiplyScalar(2) })
  const pump = assemble(
    [new RoundedBoxGeometry(.3, .05, .2, 4, .02), dark, 0, .025, 0],
    [new RoundedBoxGeometry(.26, .17, .17, 6, .04), shell, 0, .13, 0],
    [new T.CylinderGeometry(.03, .036, .09, 24), steel(), .07, .25, 0],
    [new T.TorusGeometry(.034, .009, 10, 28), steel(), .07, .29, 0],
    [new T.CylinderGeometry(.026, .026, .016, 24), glow, -.07, .215, 0])
  pump.children[3].rotation.x = Math.PI / 2
  return pump
}

export function createStopwatch() {
  const face = new T.MeshBasicMaterial({ color: 0x0b2030 })
  const watch = assemble(
    [new T.CylinderGeometry(.08, .08, .03, 48), steel(0xb7c4d4), 0, .09, 0],
    [new T.CylinderGeometry(.066, .066, .032, 48), face, 0, .09, 0],
    [new T.CylinderGeometry(.014, .014, .04, 16), steel(), 0, .185, 0],
    [new T.BoxGeometry(.004, .05, .004), new T.MeshBasicMaterial({ color: 0x6fe0ff }), 0, .11, .018])
  watch.children[0].rotation.x = watch.children[1].rotation.x = Math.PI / 2
  return watch
}
