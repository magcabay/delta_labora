import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { REGIONS, SPECIES } from './survey.js'

const TILE = .23, GAP = .252, HIGH = .03
const matrix = new T.Matrix4(), turn = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), place = new T.Vector3(), size = new T.Vector3()

/** The same numbers at every visit: the model must not change when the student comes back. */
function dice(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
/** One geometry out of coloured parts: [geometry, color, x, y, z]. */
function join(parts) {
  return mergeGeometries(parts.map(([geometry, color, x = 0, y = 0, z = 0]) => {
    const part = (geometry.index ? geometry.toNonIndexed() : geometry).translate(x, y, z), tint = new T.Color(color), colors = new Float32Array(part.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    part.setAttribute('color', new T.BufferAttribute(colors, 3))
    part.deleteAttribute('uv')
    return part
  }))
}
/** Everything in it glows in its own colour. */
function glowing(options) {
  const material = new T.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, ...options })
  material.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;') }
  return material
}
/** The three animals, about 1 unit tall, looking to +Z. Wings and number of legs tell them apart. */
function animals() {
  const ball = (r, x = 1, y = 1, z = 1) => new T.SphereGeometry(r, 20, 14).scale(x, y, z), leg = (r, h) => new T.CapsuleGeometry(r, h, 4, 8)
  const eyes = (y, z, gap, r = 1) => [-1, 1].flatMap(side => [[ball(.085 * r), '#ffffff', side * gap, y, z], [ball(.052 * r), '#14202e', side * gap, y, z + .05 * r], [ball(.018 * r), '#ffffff', side * gap + .02, y + .025, z + .095 * r]])
  const feelers = (y, z, color, tip) => [-1, 1].flatMap(side => [[new T.CylinderGeometry(.012, .016, .24, 6).rotateZ(side * -.35).rotateX(.3), color, side * .13, y, z], [ball(.04), tip, side * .17, y + .13, z + .04]])
  const { tombik, pulkanat, uzunbacak } = SPECIES
  return {
    tombik: join([[ball(.42, 1, .82, 1.15), tombik.color, 0, .5, 0], [ball(.3, 1.1, .5, 1.1), '#fff0cf', 0, .34, .08], ...eyes(.64, .4, .16, 1.25),
      // Stripes over the back.
      ...[-.2, .02, .22].map((z, i) => [new T.TorusGeometry([.37, .405, .36][i], .028, 8, 24, Math.PI * .8).rotateZ(Math.PI * .1).scale(1, .84, 1), '#c9741a', 0, .5, z]),
      ...feelers(.95, .22, '#b06a12', '#ffe9a8'),
      ...[-1, 1].flatMap(side => [-.26, 0, .26].map(z => [leg(.055, .2), '#b06a12', side * .3, .14, z]))]),
    pulkanat: join([[ball(.27, .85, .85, 1.5), pulkanat.color, 0, .52, 0], [ball(.17, .9, .7, 1.4), '#d6fffa', 0, .42, .12], ...[-.4, 0, .4].map(a => [new T.ConeGeometry(.07, .42, 8).scale(1, 1, .35).rotateX(-Math.PI / 2).rotateY(a), '#14857c', -Math.sin(a) * .18, .54, -.5]), ...eyes(.62, .36, .12),
      [new T.ConeGeometry(.05, .14, 10).rotateX(Math.PI / 2), '#ffb15c', 0, .53, .46],
      ...[-1, 1].flatMap(side => [[ball(.42, 1, .05, .62).rotateZ(side * .5), '#b8fff6', side * .46, .78, -.04], [ball(.24, 1, .07, .5).rotateZ(side * .5), '#5fe6d8', side * .36, .74, -.02]]),
      ...[-1, 1].map(side => [leg(.04, .22), '#14857c', side * .12, .15, 0])]),
    uzunbacak: join([[ball(.25, .9, .9, 1.25), uzunbacak.color, 0, .95, 0], [leg(.07, .22), uzunbacak.color, 0, 1.2, .24], [ball(.16), uzunbacak.color, 0, 1.42, .28], [ball(.1, 1, .7, 1.3), '#ffd0da', 0, 1.38, .4], ...eyes(1.47, .4, .08),
      ...[[-.14, 1.02, .1], [.15, 1.04, -.04], [.05, 1.15, -.14], [-.1, 1.1, -.2]].map(([x, y, z]) => [ball(.055), '#ffc2cf', x, y, z]), [leg(.03, .16), '#a8274a', 0, 1.05, -.34],
      ...feelers(1.62, .24, '#a8274a', '#ffd0da'),
      ...[-1, 1].flatMap(side => [-.18, .18].map(z => [leg(.038, .66), '#a8274a', side * .16, .4, z]))])
  }
}

const noise = (x, z) => Math.sin(x * 61 + z * 23) * .5 + Math.sin(z * 83 - x * 37 + 2) * .3 + Math.sin((x + z) * 151) * .2
const POND = { x: -.078, z: .078, r: .027 }
const HEIGHTS = {
  ova: (x, z) => Math.sin(x * 38) * Math.cos(z * 30) * .003 - .008 * Math.exp(-(((x - POND.x) ** 2 + (z - POND.z) ** 2) / .0005)),
  // Steps of rock: the slope climbs to the right.
  yamac(x, z) {
    const up = (x / TILE + .5) * 5, floor = Math.floor(up), rest = up - floor
    return .01 + (floor + T.MathUtils.smoothstep(rest, .35, .95)) / 5 * .08 + noise(x, z) * .0016
  },
  orman: (x, z) => Math.cos(x * 30 + 1) * Math.sin(z * 34) * .004 + noise(x, z) * .0012
}
/** Colours of the ground: the two tones that mix on top, and the layers of soil on the cut side. */
const GROUND = { ova: ['#c3bd58', '#7fa344'], yamac: ['#8b7397', '#5e4f73'], orman: ['#2f7a5e', '#4f9a63'] }
const SOIL = { ova: ['#6b4a2f', '#8f6a42', '#5a4636'], yamac: ['#51435f', '#6d5a7b', '#3d3549'], orman: ['#3b3024', '#5f4631', '#443a35'] }

/** Three regions of the planet as a model on the bench. Animals show themselves only at night. */
export function createDiorama() {
  const group = new T.Group(), tiles = {}, shapes = animals(), wind = { value: 0 }
  const life = glowing({ roughness: .45 }), shine = glowing({ roughness: .3 })
  Object.keys(REGIONS).forEach((key, i) => {
    const tile = new T.Group(), roll = dice(97 + i * 31), between = (a, b) => a + roll() * (b - a), tint = new T.Color(), other = new T.Color()
    const paint = (geometry, color) => {
      const spots = geometry.attributes.position, colors = new Float32Array(spots.count * 3)
      for (let n = 0; n < spots.count; n++) color(spots.getX(n), spots.getY(n), spots.getZ(n)).toArray(colors, n * 3)
      geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
      geometry.computeVertexNormals()
      return geometry
    }
    const top = new T.PlaneGeometry(TILE, TILE, 48, 48).rotateX(-Math.PI / 2), spots = top.attributes.position
    for (let n = 0; n < spots.count; n++) spots.setY(n, HIGH + HEIGHTS[key](spots.getX(n), spots.getZ(n)))
    paint(top, (x, y, z) => {
      tint.set(GROUND[key][0]).lerp(other.set(GROUND[key][1]), T.MathUtils.clamp(.5 + noise(x, z) * .8, 0, 1))
      // Wet earth around the pond, pale edges on the rock.
      if (key === 'ova') tint.lerp(other.set('#6f5b34'), Math.exp(-(((x - POND.x) ** 2 + (z - POND.z) ** 2) / .0011)) * .8)
      if (key === 'yamac') tint.lerp(other.set('#cbb4d6'), T.MathUtils.smoothstep((x / TILE + .5) * 5 % 1, .72, .98) * .6)
      return tint
    })
    const ground = new T.Mesh(top, new T.MeshStandardMaterial({ vertexColors: true, roughness: .92 }))
    ground.receiveShadow = true
    // The sides follow the ground and show layers of soil, so every region is a block cut out of the planet.
    const block = new T.BoxGeometry(TILE, 1, TILE, 48, 12, 48), corners = block.attributes.position
    for (let n = 0; n < corners.count; n++) corners.setY(n, (corners.getY(n) + .5) * (HIGH + HEIGHTS[key](corners.getX(n), corners.getZ(n)) - .0012))
    paint(block, (x, y, z) => {
      const part = y / (HIGH + HEIGHTS[key](x, z)) + noise(x + z, x - z) * .05
      return tint.set(part > .86 ? GROUND[key][1] : SOIL[key][part > .6 ? 0 : part > .3 ? 1 : 2])
    })
    const base = new T.Mesh(block, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 }))
    base.castShadow = true
    const plinth = new T.Mesh(new T.BoxGeometry(TILE + .008, .006, TILE + .008).translate(0, .001, 0), new T.MeshStandardMaterial({ color: 0x1d2630, roughness: .35, metalness: .4 }))
    tile.add(ground, base, plinth)

    const deco = [], lamps = []
    const put = (list, geometry, color, x, z, lift = 0) => list.push([geometry, color, x, HIGH + HEIGHTS[key](x, z) + lift, z])
    const rock = (r, color, x, z) => put(deco, new T.DodecahedronGeometry(r).scale(1, .7, 1.2).rotateY(roll() * 6), color, x, z, r * .25)
    const spread = (edge = .105) => [between(-edge, edge), between(-edge, edge)]
    if (key === 'ova') {
      for (let n = 0; n < 7; n++) rock(between(.004, .009), n % 2 ? '#a39b86' : '#8a8475', ...spread())
      for (let n = 0; n < 9; n++) {
        const a = n * .7, x = POND.x + Math.cos(a) * POND.r * 1.02, z = POND.z + Math.sin(a) * POND.r * 1.02
        if (Math.abs(x) < .11 && Math.abs(z) < .11) rock(between(.003, .005), '#b9b09a', x, z)
      }
      for (let n = 0; n < 22; n++) {
        const [x, z] = spread()
        put(deco, new T.CylinderGeometry(.0006, .0008, .014, 5), '#6f8f3a', x, z, .007)
        put(lamps, new T.SphereGeometry(.0026, 10, 8).scale(1, .6, 1), n % 3 ? '#ffe27a' : '#ff9ad0', x, z, .0145)
      }
    }
    if (key === 'yamac') {
      for (let n = 0; n < 16; n++) rock(between(.005, .012), ['#7b6789', '#9a86a8', '#5d4e6d'][n % 3], ...spread())
      for (let n = 0; n < 9; n++) {
        const [x, z] = spread(.1)
        for (let k = 0; k < 4; k++) {
          const tall = between(.008, .021)
          put(lamps, new T.OctahedronGeometry(1).scale(.0028, tall, .0028).rotateZ(between(-.5, .5)).rotateX(between(-.4, .4)), k % 2 ? '#b48cff' : '#7fd8ff', x + between(-.005, .005), z + between(-.005, .005), tall * .5)
        }
      }
    }
    if (key === 'orman') {
      for (let n = 0; n < 12; n++) {
        // The middle stays open: the animals walk there.
        const a = n * 2.4, far = .062 + (n % 4) * .013, x = Math.cos(a) * far * 1.05, z = Math.sin(a) * far, tall = between(.048, .082), wide = between(.013, .019)
        put(deco, new T.CylinderGeometry(.0022, .0042, tall, 8), '#6a5138', x, z, tall / 2)
        for (let k = 0; k < 3; k++) put(deco, new T.ConeGeometry(.0016, .014, 5).rotateZ(1.15).rotateY(k * 2.1 + n), '#5a4430', x + Math.cos(k * 2.1 + n) * .004, z - Math.sin(k * 2.1 + n) * .004, .002)
        for (let k = 0; k < 5; k++) {
          const clump = new T.IcosahedronGeometry(wide * between(.6, .95), 1), points = clump.attributes.position
          for (let m = 0; m < points.count; m++) {
            const rough = 1 + Math.sin(points.getX(m) * 900 + points.getY(m) * 700 + points.getZ(m) * 800) * .1
            points.setXYZ(m, points.getX(m) * rough, points.getY(m) * rough * .72, points.getZ(m) * rough)
          }
          clump.computeVertexNormals()
          put(deco, clump, ['#2c8f6d', '#3fae7c', '#1f7560', '#58c48a'][(n + k) % 4], x + Math.cos(k * 1.4) * wide * .6, z + Math.sin(k * 1.4) * wide * .6, tall + (k % 3) * wide * .42)
        }
      }
      for (let n = 0; n < 20; n++) {
        const [x, z] = spread(), r = between(.0026, .0052)
        put(deco, new T.CylinderGeometry(r * .25, r * .35, r * 2, 6), '#e9e2cf', x, z, r)
        put(lamps, new T.SphereGeometry(r, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), n % 2 ? '#5fffd0' : '#7fb8ff', x, z, r * 1.8)
      }
      for (let n = 0; n < 5; n++) rock(between(.005, .009), '#5c6f62', ...spread())
    }
    const things = new T.Mesh(join(deco), new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: key !== 'ova' })), lights = new T.Mesh(join(lamps), shine)
    things.castShadow = things.receiveShadow = true
    tile.add(things, lights)
    if (key === 'ova') {
      const pond = new T.Mesh(new T.CircleGeometry(POND.r, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x2f7fa8, roughness: .06, metalness: .25 }))
      pond.position.set(POND.x, HIGH - .0035, POND.z)
      tile.add(pond)
    }

    // Grass that bends in the wind: tall on the plain, short on the rock, dark in the forest.
    const [many, tall, dark, pale] = { ova: [900, .019, '#8ba53f', '#e0cf74'], yamac: [260, .009, '#7c8a62', '#b7a6c4'], orman: [620, .012, '#1f6b4c', '#63b873'] }[key]
    const blade = new T.ConeGeometry(.0011, 1, 3, 2, true).translate(0, .5, 0), straw = new T.MeshStandardMaterial({ roughness: .8, side: T.DoubleSide })
    straw.onBeforeCompile = shader => {
      shader.uniforms.wind = wind
      shader.vertexShader = 'uniform float wind;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.x += sin(wind * 1.7 + instanceMatrix[3].x * 40. + instanceMatrix[3].z * 25.) * position.y * position.y * .0035;`)
    }
    const grass = new T.InstancedMesh(blade, straw, many)
    for (let n = 0; n < many; n++) {
      let [x, z] = spread(.112)
      if (key === 'ova' && Math.hypot(x - POND.x, z - POND.z) < POND.r + .002) [x, z] = [z + .02, -x]
      grass.setMatrixAt(n, matrix.compose(place.set(x, HIGH + HEIGHTS[key](x, z) - .001, z), turn.setFromEuler(new T.Euler(between(-.35, .35), roll() * 6, between(-.35, .35))), size.set(1, tall * between(.55, 1.15), 1)))
      grass.setColorAt(n, tint.set(dark).lerp(other.set(pale), roll()))
    }
    grass.receiveShadow = true
    tile.add(grass)
    tile.position.x = (i - 1) * GAP
    tiles[key] = tile
    group.add(tile)
  })

  // One instanced mesh per species over all regions, plus one late visitor of the forest.
  const herds = {}, crowd = Object.fromEntries(Object.keys(REGIONS).map(key => [key, []]))
  for (const species of Object.keys(SPECIES)) {
    const body = new T.BoxGeometry(.018, species === 'uzunbacak' ? .034 : .02, .018).translate(0, species === 'uzunbacak' ? .017 : .011, 0)
    const list = Object.keys(REGIONS).flatMap((region, r) => Array.from({ length: REGIONS[region].counts[species] }, (_, i) => ({ region, r, i, phase: i * 2.4 + r + species.length })))
    for (const one of list) {
      // What the student clicks: a box that walks with the animal and is never drawn.
      one.object = new T.Mesh(body)
      one.object.visible = false
      group.add(one.object)
      crowd[one.region].push({ species, object: one.object })
    }
    if (species === 'uzunbacak') list.push({ region: 'orman', r: 2, i: 0, phase: 1, late: true })
    const mesh = new T.InstancedMesh(shapes[species], life, list.length)
    mesh.frustumCulled = false
    mesh.castShadow = true
    herds[species] = { mesh, list: list.map(one => ({ ...one, shown: 0 })) }
    group.add(mesh)
  }
  const model = new T.Mesh(shapes.tombik, life)
  model.visible = false
  // Pale dust that drifts over the model at night.
  const dust = new T.BufferGeometry(), roll = dice(11), home = Float32Array.from({ length: 270 }, (_, i) => i % 3 === 1 ? .05 + roll() * .1 : (roll() - .5) * (i % 3 ? TILE : GAP * 3)), glow = document.createElement('canvas')
  glow.width = glow.height = 32
  const pen = glow.getContext('2d'), spread = pen.createRadialGradient(16, 16, 0, 16, 16, 16)
  spread.addColorStop(0, '#fff')
  spread.addColorStop(1, '#fff0')
  pen.fillStyle = spread
  pen.fillRect(0, 0, 32, 32)
  dust.setAttribute('position', new T.BufferAttribute(home.slice(), 3))
  const spores = new T.Points(dust, new T.PointsMaterial({ map: new T.CanvasTexture(glow), color: 0xa8ffe9, size: .0045, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }))
  spores.frustumCulled = false
  const moon = new T.PointLight(0x8fb4ff, 0, 2.2, 2)
  moon.position.set(-.15, .62, .22)
  group.add(model, spores, moon)
  let out = 0, late = 0, big = 0, lit = new Set()

  return {
    group, tiles,
    /** The animals of one region: { species, object }. */
    animals: key => crowd[key],
    /** Where a camera trap stands on the tile: in the back corner, so its lens looks at the animals and at the student. */
    stand: (key, target) => tiles[key].getWorldPosition(target).add(place.set(-TILE * .41, HIGH + HEIGHTS[key](-TILE * .41, -TILE * .41) - .002, -TILE * .41)),
    set night(on) { out = on ? 1 : 0 },
    /** Long-legged visitor that only another night shows. */
    set late(on) { late = on ? 1 : 0 },
    /** These species jump and glow: names like "ova:tombik". */
    set lit(names) { lit = new Set(names) },
    /** Shows one animal large above the model. */
    look(species) {
      model.visible = Boolean(species)
      if (!species) return
      model.geometry = shapes[species]
      big = 0
    },
    reset() {
      out = late = 0
      lit = new Set()
      model.visible = false
      for (const { list } of Object.values(herds)) for (const one of list) one.shown = 0
    },
    update(dt, time) {
      wind.value = time
      for (const [species, { mesh, list }] of Object.entries(herds)) {
        list.forEach((one, i) => {
          const goal = one.late ? late : out, lifted = lit.has(one.region + ':' + species)
          one.shown += (goal - one.shown) * (1 - Math.exp(-dt * (1.2 + (i * 7 % 5) * .5)))
          // Each animal walks its own loop inside its tile.
          const t = time * .22 + one.phase, wide = .035 + (i * 37 % 60) / 1000
          // The late visitor stays at the front edge, where no tree hides it.
          const x = one.late ? -.045 + Math.sin(t) * .03 : Math.cos(t + Math.sin(t * .7)) * wide, z = one.late ? .098 : Math.sin(t * 1.1) * wide * .95, dx = -Math.sin(t), dz = Math.cos(t * 1.1)
          const hop = Math.abs(Math.sin(time * (lifted ? 7 : 5) + one.phase)) * (lifted ? .011 : .003), fly = species === 'pulkanat' ? .022 + Math.sin(time * 2 + one.phase) * .006 : 0
          const s = Math.max(.0001, one.shown * (species === 'tombik' ? .019 : .021) * (lifted ? 1.25 : 1) * (one.late ? 1.35 : 1))
          place.set((one.r - 1) * GAP + x, HIGH + HEIGHTS[one.region](x, z) + hop + fly, z)
          one.object?.position.copy(place)
          mesh.setMatrixAt(i, matrix.compose(place, turn.setFromAxisAngle(UP, Math.atan2(dx, dz)), size.setScalar(s)))
        })
        mesh.instanceMatrix.needsUpdate = true
      }
      const ease = 1 - Math.exp(-2 * dt)
      life.emissiveIntensity += ((out ? .75 : .12) - life.emissiveIntensity) * ease
      shine.emissiveIntensity += ((out ? 1.5 + Math.sin(time * 1.3) * .25 : .05) - shine.emissiveIntensity) * ease
      spores.material.opacity += ((out ? .8 : 0) - spores.material.opacity) * ease
      moon.intensity += ((out ? .42 : 0) - moon.intensity) * ease
      const points = dust.attributes.position
      for (let n = 0; n < points.count; n++) points.setXYZ(n, home[n * 3] + Math.sin(time * .3 + n) * .012, home[n * 3 + 1] + Math.sin(time * .5 + n * 1.7) * .012, home[n * 3 + 2] + Math.cos(time * .27 + n) * .012)
      points.needsUpdate = true
      big += (1 - big) * (1 - Math.exp(-5 * dt))
      model.scale.setScalar(.13 * big)
      model.position.set(0, (model.geometry === shapes.uzunbacak ? .15 : .19) + Math.sin(time * 1.6) * .006, 0)
      model.rotation.y = Math.sin(time * .6) * 1.1
    }
  }
}

/** A camera trap on a short post: box, strap, glass eye and a panel of infrared lamps. Its eye looks to +Z. */
export function createTrap() {
  const trap = new T.Group(), shell = new T.MeshStandardMaterial({ color: 0x59683f, roughness: .7 }), black = new T.MeshStandardMaterial({ color: 0x11161b, roughness: .35 })
  const part = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry.translate(x, y, z), material)
    mesh.castShadow = true
    trap.add(mesh)
    return mesh
  }
  part(new T.CylinderGeometry(.0026, .0034, .032, 10), new T.MeshStandardMaterial({ color: 0x7a5a3a, roughness: .9 }), 0, .015, 0)
  part(new T.BoxGeometry(.026, .034, .016), shell, 0, .044, 0)
  part(new T.BoxGeometry(.028, .004, .018), black, 0, .0345, 0) // Strap and lid.
  part(new T.BoxGeometry(.028, .0025, .02), shell, 0, .0625, .001)
  part(new T.BoxGeometry(.02, .011, .002), black, 0, .0545, .008)
  const led = part(mergeGeometries([0, 1, 2, 3, 4].flatMap(i => [0, 1].map(j => new T.SphereGeometry(.00125, 8, 6).translate(-.007 + i * .0035, .0525 + j * .004, .0092)))), new T.MeshStandardMaterial({ color: 0x8a1f1a, emissive: 0xff3a2a, emissiveIntensity: .5 }))
  part(new T.CylinderGeometry(.0056, .0062, .004, 24).rotateX(Math.PI / 2), black, 0, .0435, .0095)
  part(new T.SphereGeometry(.0044, 20, 12).scale(1, 1, .5), new T.MeshPhysicalMaterial({ color: 0x16305a, roughness: .05, clearcoat: 1, metalness: .3 }), 0, .0435, .0112)
  return { trap, led }
}
