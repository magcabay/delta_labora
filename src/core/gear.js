import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const lathe = (points, from = 0, length = Math.PI * 2) =>
  new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), 48, from, length)

/**
 * Safety gear. Each piece fits its character anchor at the anchor's origin;
 * `show` is its place in the display case.
 * @returns {Record<'coat'|'goggles'|'gloves', Array<{anchor:string, mesh:T.Group, show:number[]}>>}
 */
export function createGear() {
  const cloth = new T.MeshPhysicalMaterial({ color: 0xc6d0db, roughness: .65, sheen: .5, side: T.DoubleSide })
  const seam = new T.MeshStandardMaterial({ color: 0x9fb2c8, roughness: .6 })
  const blue = new T.MeshPhysicalMaterial({ color: 0x1d8fe0, roughness: .35, clearcoat: .5 })
  const rubber = new T.MeshStandardMaterial({ color: 0x1b2534, roughness: .6 })
  const lens = new T.MeshPhysicalMaterial({ color: 0x7fe0ff, transparent: true, opacity: .42, roughness: .05, clearcoat: 1 })

  function piece(anchor, show, ...parts) {
    const mesh = new T.Group()
    for (const [geometry, material, x = 0, y = 0, z = 0, edit] of parts) {
      const part = new T.Mesh(geometry, material)
      part.position.set(x, y, z)
      part.castShadow = true
      edit?.(part)
      mesh.add(part)
    }
    return { anchor, show, mesh }
  }
  const flat = mesh => { mesh.rotation.x = Math.PI / 2 }
  // The lathe leaves a slit at the front (-Z), like an open lab coat.
  const front = Math.PI + .16, around = Math.PI * 2 - .32
  const sleeve = (anchor, side) => piece(anchor, [side * .235, .16, 0],
    [new T.CapsuleGeometry(.068, .25, 8, 24), cloth, 0, -.155, 0],
    [new T.CylinderGeometry(.066, .068, .05, 24, 1, true), seam, 0, -.325, 0])
  const glove = (anchor, side) => piece(anchor, [side * .11, 0, 0],
    [new T.SphereGeometry(.061, 24, 18), blue, 0, -.005, 0, mesh => mesh.scale.set(.88, 1.1, 1)],
    [new T.CapsuleGeometry(.021, .03, 6, 12), blue, -side * .032, .003, -.04, mesh => { mesh.rotation.x = .5 }],
    [new T.CylinderGeometry(.056, .064, .08, 24, 1, true), blue, 0, .06, 0],
    [new T.TorusGeometry(.064, .008, 8, 24), blue, 0, .1, 0, flat])

  const gear = {
    coat: [
      piece('torso', [0, 0, 0],
        [lathe([[.245, -.56], [.222, -.3], [.212, -.05], [.212, .06], [.188, .18], [.125, .255]], front, around), cloth, 0, 0, 0, mesh => { mesh.scale.z = .86 }],
        [new T.TorusGeometry(.118, .026, 10, 32, Math.PI * 1.5), cloth, 0, .25, .01, mesh => mesh.rotation.set(Math.PI / 2 - .25, 0, -Math.PI * .25)],
        [new RoundedBoxGeometry(.075, .08, .012, 3, .005), seam, .1, .07, -.158, mesh => { mesh.rotation.y = -.45 }],
        [new T.CapsuleGeometry(.006, .05, 4, 8), blue, .1, .115, -.166],
        [new RoundedBoxGeometry(.09, .1, .012, 3, .005), seam, -.115, -.24, -.158, mesh => { mesh.rotation.y = .5 }],
        [new RoundedBoxGeometry(.09, .1, .012, 3, .005), seam, .115, -.24, -.158, mesh => { mesh.rotation.y = -.5 }]),
      sleeve('armLeft', -1), sleeve('armRight', 1)
    ],
    goggles: [piece('head', [0, 0, 0],
      [new RoundedBoxGeometry(.29, .125, .085, 6, .04), lens, 0, .02, -.175],
      [new T.TorusGeometry(.066, .011, 10, 32), rubber, -.07, .02, -.212, mesh => { mesh.scale.y = .85 }],
      [new T.TorusGeometry(.066, .011, 10, 32), rubber, .07, .02, -.212, mesh => { mesh.scale.y = .85 }],
      [new T.CylinderGeometry(.207, .207, .035, 48, 1, true), rubber, 0, .02, .005])],
    gloves: [glove('handLeft', -1), glove('handRight', 1)]
  }
  for (const [id, pieces] of Object.entries(gear)) for (const { mesh } of pieces) mesh.userData.gear = id
  return gear
}
