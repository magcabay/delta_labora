import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const box = (w, h, d, r = .012) => new RoundedBoxGeometry(w, h, d, 2, r)
const tube = (r, h, top = r) => new T.CylinderGeometry(top, r, h, 24)
const lathe = points => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), 28)
const path = (points, r) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * 6, r, 8)

/** Collects shapes and joins them per material, so a full wall costs a few draw calls. */
function createBuilder() {
  const buckets = new Map(), node = new T.Object3D()
  return {
    put(geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      node.position.set(x, y, z)
      node.rotation.set(rx, ry, rz)
      node.updateMatrix()
      const flat = geometry.index ? geometry.toNonIndexed() : geometry
      if (!buckets.has(material)) buckets.set(material, [])
      buckets.get(material).push(flat.applyMatrix4(node.matrix))
    },
    finish() {
      const group = new T.Group()
      for (const [material, list] of buckets) {
        const mesh = new T.Mesh(mergeGeometries(list), material)
        mesh.castShadow = !material.transparent
        mesh.receiveShadow = true
        if (material.transparent) mesh.renderOrder = 1
        group.add(mesh)
      }
      return group
    }
  }
}

function createMaterials(accent) {
  const solid = (color, roughness, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
  const glow = (color, power) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) })
  const liquid = color => new T.MeshStandardMaterial({ color, roughness: .15, emissive: color, emissiveIntensity: .25 })
  return {
    cabinet: solid(0xb9c4d0, .45), door: solid(0xccd5df, .35), top: solid(0x2b3440, .25, .1), steel: solid(0xa7b3c0, .22, .9),
    dark: solid(0x1c2430, .5), white: solid(0xdde4ec, .35), wood: solid(0x9a6b43, .6), leaf: solid(0x2f8a45, .6),
    soil: solid(0x3a2719, .9), clay: solid(0xb5623d, .7), copper: solid(0xc57a3f, .3, .85),
    glass: new T.MeshPhysicalMaterial({ color: 0xcfeeff, transparent: true, opacity: .2, roughness: .05, depthWrite: false, side: T.DoubleSide }),
    screen: glow(0x0d3b4a, 1), trace: glow(0x58ffc0, 1.7), accent: glow(accent, 1.5), lamp: glow(0xfff2d8, 1.15),
    red: liquid(0xe0473f), blue: liquid(0x2f86ea), green: liquid(0x35b865), violet: liquid(0x9a4fe0), amber: liquid(0xeb9a2c)
  }
}

// Equipment. Each stands on y = 0 and faces +Z; x, y, z is its place.
const tools = {
  scope({ put }, m, x, y, z) {
    put(box(.42, .28, .26, .02), m.white, x, y + .15, z)
    put(box(.22, .18, .01), m.screen, x - .07, y + .16, z + .132)
    const wave = Array.from({ length: 15 }, (_, i) => [x - .165 + i * .0136, y + .16 + Math.sin(i * .9) * .05, z + .14])
    put(path(wave, .003), m.trace)
    for (const [dx, dy] of [[.09, .21], [.15, .21], [.09, .13], [.15, .13]]) put(tube(.018, .02), m.dark, x + dx, y + dy, z + .138, Math.PI / 2)
  },
  cradle({ put }, m, x, y, z) {
    put(box(.34, .025, .2), m.dark, x, y + .012, z)
    for (const dz of [-.08, .08]) {
      put(path([[x - .14, y, z + dz], [x - .14, y + .26, z + dz], [x + .14, y + .26, z + dz], [x + .14, y, z + dz]], .006), m.steel)
    }
    for (let i = -2; i <= 2; i++) {
      put(new T.SphereGeometry(.022, 18, 14), m.steel, x + i * .045, y + .08, z)
      for (const side of [-1, 1]) put(tube(.0012, .185), m.steel, x + i * .045, y + .17, z + side * .04, side * .44)
    }
  },
  spring({ put }, m, x, y, z) {
    put(box(.16, .02, .16), m.dark, x, y + .01, z)
    put(tube(.007, .5), m.steel, x - .05, y + .26, z)
    put(tube(.005, .14), m.steel, x + .01, y + .49, z, 0, 0, Math.PI / 2)
    put(path(Array.from({ length: 60 }, (_, i) => [x + .06 + Math.cos(i * .8) * .018, y + .47 - i * .0037, z + Math.sin(i * .8) * .018]), .0025), m.copper)
    put(tube(.026, .07), m.copper, x + .06, y + .21, z)
  },
  weights({ put }, m, x, y, z) {
    for (const [i, size] of [.045, .036, .028, .02].entries()) {
      put(tube(size, size * 1.7), m.copper, x + i * .1, y + size * .85, z)
      put(tube(size * .35, size * .6), m.copper, x + i * .1, y + size * 2, z)
    }
  },
  flask({ put }, m, x, y, z, color = 'blue', size = 1) {
    const s = value => value * size
    put(lathe([[0, 0], [s(.075), 0], [s(.08), s(.015)], [s(.022), s(.15)], [s(.022), s(.21)], [s(.03), s(.215)]]), m.glass, x, y, z)
    put(lathe([[0, s(.006)], [s(.07), s(.006)], [s(.046), s(.075)], [0, s(.075)]]), m[color], x, y, z)
  },
  bottle({ put }, m, x, y, z, color = 'amber') {
    put(lathe([[0, 0], [.04, 0], [.042, .11], [.018, .145], [.018, .165], [0, .165]]), m[color], x, y, z)
    put(tube(.021, .03), m.dark, x, y + .18, z)
    put(box(.05, .05, .004, .001), m.white, x, y + .06, z + .041)
  },
  rack({ put }, m, x, y, z) {
    put(box(.34, .015, .08), m.wood, x, y + .03, z)
    put(box(.34, .015, .08), m.wood, x, y + .12, z)
    for (const side of [-1, 1]) put(box(.015, .14, .08), m.wood, x + side * .165, y + .07, z)
    for (const [i, color] of ['red', 'amber', 'green', 'blue', 'violet'].entries()) {
      put(tube(.013, .17), m.glass, x - .12 + i * .06, y + .12, z)
      put(tube(.011, .08), m[color], x - .12 + i * .06, y + .08, z)
    }
  },
  burner({ put }, m, x, y, z) {
    put(tube(.055, .02), m.dark, x, y + .01, z)
    put(tube(.013, .16), m.steel, x, y + .1, z)
    put(new T.ConeGeometry(.013, .08, 16), m.accent, x, y + .22, z)
  },
  microscope({ put }, m, x, y, z) {
    put(box(.16, .03, .22), m.dark, x, y + .015, z)
    put(box(.045, .28, .05), m.white, x, y + .16, z - .08)
    put(box(.05, .05, .17), m.white, x, y + .3, z - .02)
    put(box(.13, .014, .13), m.dark, x, y + .13, z + .02)
    put(tube(.024, .1), m.steel, x, y + .22, z + .04)
    put(tube(.011, .04), m.copper, x, y + .155, z + .04)
    put(tube(.024, .13), m.dark, x, y + .37, z - .04, -.6)
    put(tube(.028, .02), m.steel, x + .035, y + .16, z - .08, 0, 0, Math.PI / 2)
  },
  plant({ put }, m, x, y, z, size = 1) {
    put(tube(.06 * size, .12 * size, .08 * size), m.clay, x, y + .06 * size, z)
    put(tube(.074 * size, .01), m.soil, x, y + .118 * size, z)
    for (let i = 0; i < 11; i++) {
      const leaf = new T.SphereGeometry(.05 * size, 10, 8).scale(.5, 2.3, .16).translate(0, .11 * size, 0)
      put(leaf, m.leaf, x, y + .12 * size, z, .25 + i % 3 * .33, i * 2.4, 0)
    }
  },
  aquarium({ put }, m, x, y, z) {
    put(new T.BoxGeometry(.7, .4, .32), m.glass, x, y + .21, z)
    put(box(.68, .05, .3), m.soil, x, y + .035, z)
    put(box(.72, .04, .34), m.dark, x, y + .43, z)
    put(box(.6, .008, .2), m.lamp, x, y + .405, z)
    for (let i = 0; i < 9; i++) {
      const height = .14 + i * 7 % 5 * .035
      put(path([[0, 0, 0], [.015, height * .4, .01], [-.012, height * .75, 0], [.01, height, 0]], .007), m.leaf, x - .28 + i * .07, y + .06, z + (i % 3 - 1) * .07)
    }
  },
  helix({ put }, m, x, y, z) {
    put(tube(.07, .02), m.dark, x, y + .01, z)
    const strand = turn => Array.from({ length: 22 }, (_, i) => [x + Math.cos(i * .45 + turn) * .05, y + .03 + i * .02, z + Math.sin(i * .45 + turn) * .05])
    const left = strand(0), right = strand(Math.PI)
    put(path(left, .009), m.blue)
    put(path(right, .009), m.red)
    for (let i = 0; i < 22; i += 2) put(path([left[i], right[i]], .004), i % 4 ? m.amber : m.green)
  }
}

/** Equipment per subject: on the worktop and behind the glass doors. */
const SETS = {
  physics: {
    top: [['scope'], ['cradle'], ['spring'], ['weights'], ['scope']],
    shelf: [['weights'], ['spring'], ['cradle'], ['weights'], ['spring']]
  },
  chemistry: {
    top: [['rack'], ['flask', 'violet', 1.3], ['burner'], ['flask', 'green', 1.1], ['rack']],
    shelf: [['bottle', 'amber'], ['flask', 'blue'], ['bottle', 'red'], ['flask', 'violet'], ['bottle', 'green']]
  },
  biology: {
    top: [['microscope'], ['plant', 1.4], ['aquarium'], ['helix'], ['microscope']],
    shelf: [['plant', .9], ['bottle', 'green'], ['plant', 1.1], ['helix'], ['plant', .8]]
  }
}

/** Cabinets with a worktop, a sink, glass cupboards and equipment. Centred, facing +Z, .62 m deep. */
export function createCabinetWall(length, subject, accent) {
  const builder = createBuilder(), m = createMaterials(accent), { put } = builder
  const set = SETS[subject], count = Math.max(2, Math.floor(length / .95)), unit = length / count
  put(box(length, .05, .66, .01), m.top, 0, .93, .33)
  put(box(length, .5, .02), m.white, 0, 1.2, .01)
  put(box(length, .025, .025, .004), m.accent, 0, 1.545, .3)
  put(box(length - .06, .1, .5), m.dark, 0, .05, .28)
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + unit * (i + .5), sink = i === Math.floor(count / 2)
    put(box(unit - .012, .8, .56), m.cabinet, x, .5, .29)
    for (const side of [-1, 1]) {
      put(box(unit / 2 - .03, .72, .022, .008), m.door, x + side * unit / 4, .5, .578)
      put(tube(.007, .16), m.steel, x + side * .05, .68, .61)
    }
    // Cupboard with glass doors.
    put(box(unit - .012, .03, .34), m.cabinet, x, 1.57, .18)
    put(box(unit - .012, .03, .34), m.cabinet, x, 2.36, .18)
    put(box(unit - .04, .015, .3), m.glass, x, 1.96, .17)
    put(box(unit - .012, .8, .015), m.white, x, 1.96, .015)
    for (const side of [-1, 1]) {
      put(box(.02, .8, .34), m.cabinet, x + side * (unit / 2 - .016), 1.96, .18)
      put(box(unit / 2 - .03, .74, .008, .002), m.glass, x + side * unit / 4, 1.96, .35)
    }
    put(box(unit - .12, .012, .04), m.lamp, x, 2.335, .3)
    for (const [row, y] of [1.59, 1.97].entries()) {
      for (const side of [-1, 1]) {
        const [name, ...options] = set.shelf[(i * 2 + row + (side > 0)) % set.shelf.length]
        if (row === 0 || name !== 'spring') tools[name](builder, m, x + side * unit * .23 - (name === 'weights' ? .12 : 0), y, .17, ...options)
      }
    }
    if (sink) {
      put(box(.5, .02, .38), m.steel, x, .95, .34)
      put(box(.42, .012, .3), m.dark, x, .961, .34)
      put(path([[x, .95, .1], [x, 1.24, .1], [x, 1.32, .18], [x, 1.22, .3]], .014), m.steel)
      put(tube(.02, .05), m.steel, x + .12, .98, .1)
    } else {
      const [name, ...options] = set.top[i % set.top.length]
      tools[name](builder, m, x - (name === 'weights' ? .15 : 0), .955, .3, ...options)
    }
  }
  return builder.finish()
}

/** Laboratory stool, .62 m high. */
export function createStool(accent) {
  const builder = createBuilder(), m = createMaterials(accent)
  builder.put(tube(.17, .05), m.dark, 0, .62, 0)
  builder.put(tube(.02, .55), m.steel, 0, .33, 0)
  builder.put(new T.TorusGeometry(.13, .009, 8, 32), m.steel, 0, .24, 0, Math.PI / 2)
  for (let i = 0; i < 5; i++) builder.put(box(.2, .025, .035), m.steel, Math.cos(i * 1.2566) * .1, .05, Math.sin(i * 1.2566) * .1, 0, -i * 1.2566)
  return builder.finish()
}
