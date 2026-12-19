import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { REGIONS, SPECIES } from './survey.js'

const TILE = .23, GAP = .252, HIGH = .03
const matrix = new T.Matrix4(), turn = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), place = new T.Vector3(), size = new T.Vector3()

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
/** The three animals, about 1 unit tall, looking to +Z. Wings and number of legs tell them apart. */
function animals() {
  const ball = (r, x = 1, y = 1, z = 1) => new T.SphereGeometry(r, 18, 14).scale(x, y, z), leg = (r, h) => new T.CapsuleGeometry(r, h, 4, 8)
  const eyes = (y, z, gap) => [-1, 1].flatMap(side => [[ball(.085), '#ffffff', side * gap, y, z], [ball(.045), '#14202e', side * gap, y, z + .06]])
  const { tombik, pulkanat, uzunbacak } = SPECIES
  return {
    tombik: join([[ball(.42, 1, .82, 1.15), tombik.color, 0, .5, 0], [ball(.3, 1.1, .5, 1.1), '#fff0cf', 0, .34, .08], ...eyes(.64, .4, .16),
      ...[-1, 1].flatMap(side => [-.26, 0, .26].map(z => [leg(.055, .2), '#b06a12', side * .3, .14, z]))]),
    pulkanat: join([[ball(.27, .85, .85, 1.5), pulkanat.color, 0, .52, 0], [new T.ConeGeometry(.12, .4, 12).rotateX(-Math.PI / 2), '#14857c', 0, .54, -.52], ...eyes(.62, .36, .12),
      ...[-1, 1].map(side => [ball(.42, 1, .07, .62).rotateZ(side * .5), '#b8fff6', side * .46, .78, -.04]),
      ...[-1, 1].map(side => [leg(.04, .22), '#14857c', side * .12, .15, 0])]),
    uzunbacak: join([[ball(.25, .9, .9, 1.25), uzunbacak.color, 0, .95, 0], [leg(.07, .22), uzunbacak.color, 0, 1.2, .24], [ball(.16), uzunbacak.color, 0, 1.42, .28], ...eyes(1.47, .4, .08),
      ...[-1, 1].flatMap(side => [-.18, .18].map(z => [leg(.038, .66), '#a8274a', side * .16, .4, z]))])
  }
}

/** Three regions of the planet as a model on the bench. Animals show themselves only at night. */
export function createDiorama() {
  const group = new T.Group(), tiles = {}, shapes = animals(), life = new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, emissive: 0xffffff, emissiveIntensity: 0 })
  // Every animal glows in its own colour.
  life.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;') }
  const standard = (color, roughness = .9) => new T.MeshStandardMaterial({ color, roughness })
  const heights = { ova: (x, z) => Math.sin(x * 38) * Math.cos(z * 30) * .003, yamac: x => .012 + (x / TILE + .5) * .085, orman: (x, z) => Math.cos(x * 30 + 1) * Math.sin(z * 34) * .004 }
  const grounds = { ova: 0xb9c65a, yamac: 0x9a7fa8, orman: 0x3f8f78 }
  Object.keys(REGIONS).forEach((key, i) => {
    const tile = new T.Group(), top = new T.PlaneGeometry(TILE, TILE, 24, 24).rotateX(-Math.PI / 2), spots = top.attributes.position
    for (let n = 0; n < spots.count; n++) spots.setY(n, HIGH + heights[key](spots.getX(n), spots.getZ(n)))
    top.computeVertexNormals()
    const ground = new T.Mesh(top, standard(grounds[key]))
    ground.receiveShadow = true
    // The sides follow the ground, so the slope is a solid block.
    const block = new T.BoxGeometry(TILE, 1, TILE, 24, 1, 24), corners = block.attributes.position
    for (let n = 0; n < corners.count; n++) corners.setY(n, corners.getY(n) < 0 ? 0 : HIGH + heights[key](corners.getX(n), corners.getZ(n)) - .0015)
    block.computeVertexNormals()
    const base = new T.Mesh(block, standard(0x2b343f, .5))
    base.castShadow = true
    tile.add(ground, base)
    const deco = []
    const put = (geometry, color, x, z, lift = 0) => deco.push([geometry, color, x, HIGH + heights[key](x, z) + lift, z])
    for (let n = 0; n < (key === 'orman' ? 15 : 12); n++) {
      const a = n * 2.4, far = key === 'orman' ? .035 + (n % 5) * .016 : .05 + (n % 4) * .014, x = Math.cos(a) * far * 1.02, z = Math.sin(a) * far
      if (key === 'ova') put(new T.ConeGeometry(.004, .016, 5), '#dbe27a', x, z, .007)
      if (key === 'yamac') put(new T.DodecahedronGeometry(.007 + n % 3 * .003), '#c3a9d1', x, z, .003)
      if (key === 'orman') {
        const tall = .05 + n % 4 * .011
        put(new T.CylinderGeometry(.0025, .004, tall, 7), '#5b4a6b', x, z, tall / 2)
        put(new T.SphereGeometry(.015 + n % 3 * .003, 12, 9).scale(1, .7, 1), n % 2 ? '#54c79a' : '#2fa58c', x, z, tall)
      }
    }
    const things = new T.Mesh(join(deco), new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }))
    things.castShadow = true
    tile.add(things)
    tile.position.x = (i - 1) * GAP
    tiles[key] = tile
    group.add(tile)
  })
  // One instanced mesh per species over all regions, plus one late visitor of the forest.
  const herds = {}
  for (const species of Object.keys(SPECIES)) {
    const list = Object.keys(REGIONS).flatMap((region, r) => Array.from({ length: REGIONS[region].counts[species] }, (_, i) => ({ region, r, i, phase: i * 2.4 + r + species.length })))
    if (species === 'uzunbacak') list.push({ region: 'orman', r: 2, i: 0, phase: 1, late: true })
    const mesh = new T.InstancedMesh(shapes[species], life, list.length)
    mesh.frustumCulled = false
    herds[species] = { mesh, list: list.map(one => ({ ...one, shown: 0 })) }
    group.add(mesh)
  }
  const model = new T.Mesh(shapes.tombik, life)
  model.visible = false
  group.add(model)
  let out = 0, late = 0, bright = null, big = 0

  return {
    group, tiles,
    /** Where a camera trap stands on the tile. */
    stand: (key, target) => tiles[key].getWorldPosition(target).add(place.set(TILE * .4, HIGH + heights[key](TILE * .4, TILE * .4), TILE * .4)),
    set night(on) { out = on ? 1 : 0 },
    /** Long-legged visitor that only another night shows. */
    set late(on) { late = on ? 1 : 0 },
    /** Makes one species jump and glow; null ends it. */
    set bright(species) { bright = species },
    /** Shows one animal large above the model. */
    look(species) {
      model.visible = Boolean(species)
      if (!species) return
      model.geometry = shapes[species]
      big = 0
    },
    reset() {
      out = late = 0
      bright = null
      model.visible = false
      for (const { list } of Object.values(herds)) for (const one of list) one.shown = 0
    },
    update(dt, time) {
      for (const [species, { mesh, list }] of Object.entries(herds)) {
        const lifted = bright === species
        list.forEach((one, i) => {
          const goal = one.late ? late : out
          one.shown += (goal - one.shown) * (1 - Math.exp(-dt * (1.2 + (i * 7 % 5) * .5)))
          // Each animal walks its own loop inside its tile.
          const t = time * .22 + one.phase, wide = .035 + (i * 37 % 60) / 1000
          // The late visitor stays at the front edge, where no tree hides it.
          const x = one.late ? -.045 + Math.sin(t) * .03 : Math.cos(t + Math.sin(t * .7)) * wide, z = one.late ? .098 : Math.sin(t * 1.1) * wide * .95, dx = -Math.sin(t) , dz = Math.cos(t * 1.1)
          const hop = Math.abs(Math.sin(time * (lifted ? 7 : 5) + one.phase)) * (lifted ? .014 : .003), fly = species === 'pulkanat' ? .022 + Math.sin(time * 2 + one.phase) * .006 : 0
          const s = Math.max(.0001, one.shown * (species === 'tombik' ? .019 : .021) * (lifted ? 1.35 : 1) * (one.late ? 1.35 : 1))
          place.set((one.r - 1) * GAP + x, HIGH + heights[one.region](x, z) + hop + fly, z)
          mesh.setMatrixAt(i, matrix.compose(place, turn.setFromAxisAngle(UP, Math.atan2(dx, dz)), size.setScalar(s)))
        })
        mesh.instanceMatrix.needsUpdate = true
      }
      life.emissiveIntensity += ((out ? .75 : .12) - life.emissiveIntensity) * (1 - Math.exp(-2 * dt))
      big += (1 - big) * (1 - Math.exp(-5 * dt))
      model.scale.setScalar(.13 * big)
      model.position.set(0, .2 + Math.sin(time * 1.6) * .006, 0)
      model.rotation.y = Math.sin(time * .6) * 1.1
    }
  }
}
