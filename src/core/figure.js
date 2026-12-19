import * as T from 'three'
import lab from '../assets/figure-student-lab.webp'
import student1 from '../assets/figure-student.webp'
import student2 from '../assets/figure-student-2.webp'
import student3 from '../assets/figure-student-3.webp'
import student4 from '../assets/figure-student-4.webp'

/**
 * Bodies made from drawings. Each picture holds a front view, a back view and the outline
 * (scripts/figures.mjs). The outline is inflated like a balloon, the two views are the skin,
 * and bones move it. All drawings share one pose, so one skeleton fits everybody.
 */
const PICTURES = { student: student1, 'student-2': student2, 'student-3': student3, 'student-4': student4, lab }

const UNIT = 1.65 / 356, CELL = 1.5, COLUMNS = 160, ROWS = 248
const { smoothstep, clamp } = T.MathUtils
const SHOULDER = [.195, 1.163], ALONG = [.571, -.821], HIP = .69, KNEE = .408, NECK = 1.25
/** Angle of the arms in the drawings, away from hanging straight down. */
const SPREAD = .607
/** Hair that falls over the collar stays visible on the coat. */
const LONG_HAIR = new Set(['student-4'])
const ELBOW = .205, WRIST = .375

/** Distance along the arm and above its middle line, for a point of the drawing. */
const onArm = (x, y) => {
  const px = Math.abs(x) - SHOULDER[0], py = y - SHOULDER[1]
  return [px * ALONG[0] + py * ALONG[1], -px * ALONG[1] + py * ALONG[0]]
}

const BONES = ['body', 'head', 'armLeft', 'foreLeft', 'armRight', 'foreRight', 'legLeft', 'shinLeft', 'legRight', 'shinRight']
function weigh(x, y, coat) {
  const weights = {}, right = x > 0
  const [along, above] = onArm(x, y)
  const low = -.07 - .11 * smoothstep(along, .12, .42)
  const arm = smoothstep(along, -.03, .07) * smoothstep(above, low - .022, low), fore = smoothstep(along, ELBOW - .035, ELBOW + .035)
  weights[right ? 'armRight' : 'armLeft'] = arm * (1 - fore)
  weights[right ? 'foreRight' : 'foreLeft'] = arm * fore
  const head = (1 - arm) * smoothstep(y, 1.235, 1.275)
  weights.head = head
  // A coat moves like one piece of cloth, trousers as two legs.
  const leg = (1 - arm) * (1 - (coat ? smoothstep(y, .4, .8) : smoothstep(y, HIP - .09, HIP + .05)))
  const wide = coat ? .02 + .12 * smoothstep(y, .38, .46) : .02, side = smoothstep(x, -wide, wide)
  const shin = 1 - smoothstep(y, KNEE - .045, KNEE + .045)
  weights.legRight = leg * side * (1 - shin)
  weights.shinRight = leg * side * shin
  weights.legLeft = leg * (1 - side) * (1 - shin)
  weights.shinLeft = leg * (1 - side) * shin
  weights.body = Math.max(0, 1 - arm - head - leg)
  const top = Object.entries(weights).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((total, [, w]) => total + w, 0)
  return top.map(([name, weight]) => [BONES.indexOf(name), weight / sum])
}

/** Outline to geometry. Solving a membrane under pressure gives round limbs and one smooth body. */
function inflate(image, coat) {
  const canvas = document.createElement('canvas')
  canvas.width = COLUMNS
  canvas.height = ROWS
  const pen = canvas.getContext('2d', { willReadFrequently: true })
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(image, image.width * 2 / 3, 0, image.width / 3, image.height, 0, 0, COLUMNS, ROWS)
  const pixels = pen.getImageData(0, 0, COLUMNS, ROWS).data, count = COLUMNS * ROWS
  const cover = Float32Array.from({ length: count }, (_, i) => pixels[i * 4] / 255), inside = []
  for (let i = 0; i < count; i++) {
    const x = i % COLUMNS, y = i / COLUMNS | 0
    if (cover[i] > .5 && x && y && x < COLUMNS - 1 && y < ROWS - 1) inside.push(i)
    else cover[i] = Math.min(cover[i], .5)
  }
  const square = new Float32Array(count), push = 2 * (CELL * UNIT) ** 2
  for (let pass = 0; pass < 260; pass++) {
    for (const i of inside) square[i] += 1.9 * ((square[i - 1] + square[i + 1] + square[i - COLUMNS] + square[i + COLUMNS] + push) / 4 - square[i])
  }

  const used = new Int32Array(count).fill(-1), order = [], faces = []
  const solid = new Uint8Array(count)
  for (const i of inside) solid[i] = 1
  const take = i => { if (used[i] < 0) { used[i] = order.length; order.push(i) } return used[i] }
  for (let y = 0; y < ROWS - 1; y++) for (let x = 0; x < COLUMNS - 1; x++) {
    const a = y * COLUMNS + x, cell = [a, a + 1, a + COLUMNS, a + COLUMNS + 1]
    const full = cell.filter(i => solid[i]).length
    if (full < 1) continue
    const [p, q, r, s] = cell.map(take)
    faces.push(p, q, r, q, s, r)
  }
  const n = order.length, position = new Float32Array(n * 6), uv = new Float32Array(n * 4)
  const bone = new Uint16Array(n * 8), weight = new Float32Array(n * 8)
  for (const [k, i] of order.entries()) {
    let column = i % COLUMNS, row = i / COLUMNS | 0
    if (!solid[i]) {
      // Edge points slide onto the outline.
      let sumX = 0, sumY = 0, near = 0
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
        const j = i + dx + dy * COLUMNS
        if (column + dx < 0 || column + dx >= COLUMNS || !solid[j]) continue
        const t = clamp((.5 - cover[i]) / Math.max(.01, cover[j] - cover[i]), 0, 1)
        sumX += dx * t; sumY += dy * t; near++
      }
      if (near) { column += sumX / near; row += sumY / near }
    }
    const px = 30 + (column + .5) * CELL, py = 14 + (row + .5) * CELL
    // The student looks to -Z, so the left edge of the front view is at +X.
    const x = (149.5 - px) * UNIT, y = (380 - py) * UNIT
    const deep = Math.sqrt(square[i]) * T.MathUtils.lerp(.86, 1.12, smoothstep(y, 1.2, 1.32))
    const toe = 1 - smoothstep(y, .05, .11)
    const u = (px - 30) / 240 / 3, v = 1 - (py - 14) / 372, mirrored = (299 - px - 30) / 240 / 3
    position.set([x, y, -deep * (1 + toe * 1.3)], k * 3)
    position.set([x, y, deep * (1 + toe * .25)], (n + k) * 3)
    uv.set([u, v], k * 2)
    uv.set([1 / 3 + mirrored, v], (n + k) * 2)
    for (const [slot, [index, amount]] of weigh(x, y, coat).entries()) {
      for (const at of [k, n + k]) { bone[at * 4 + slot] = index; weight[at * 4 + slot] = amount }
    }
  }
  const index = []
  for (let f = 0; f < faces.length; f += 3) {
    const [a, b, c] = [faces[f], faces[f + 1], faces[f + 2]]
    index.push(a, c, b, n + a, n + b, n + c)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geometry.setAttribute('skinIndex', new T.BufferAttribute(bone, 4))
  geometry.setAttribute('skinWeight', new T.BufferAttribute(weight, 4))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // Front and back meet at the outline: one shared normal hides the seam.
  const normal = geometry.attributes.normal, one = new T.Vector3(), two = new T.Vector3()
  for (const [k, i] of order.entries()) {
    if (solid[i]) continue
    one.fromBufferAttribute(normal, k).add(two.fromBufferAttribute(normal, n + k)).normalize()
    normal.setXYZ(k, one.x, one.y, one.z)
    normal.setXYZ(n + k, one.x, one.y, one.z)
  }
  // A point without a direction would become NaN, and the bloom spreads that over the whole screen.
  for (let i = 0; i < normal.count; i++) {
    one.fromBufferAttribute(normal, i)
    if (!(one.lengthSq() > .25)) normal.setXYZ(i, 0, 0, i < n ? -1 : 1)
  }
  return geometry
}

const parts = new Map()
/** Geometry and texture of one picture, made once. */
function getPart(name) {
  if (!parts.has(name)) {
    parts.set(name, (async () => {
      const image = new Image()
      image.src = PICTURES[name]
      await image.decode()
      const map = new T.Texture(image)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 8
      map.needsUpdate = true
      return { geometry: inflate(image, name === 'lab'), map }
    })())
  }
  return parts.get(name)
}

/**
 * @param {string} id One of looks.js
 * @returns {Promise<null | { root: T.Group, wear(worn: Set<string>): void, update(pose: object): void }>}
 */
export async function loadFigure(id) {
  if (!PICTURES[id]) return null
  const [own, suit] = await Promise.all([getPart(id), getPart('lab')])
  const root = new T.Group(), bones = {}
  function bone(name, parent, x, y) {
    const node = new T.Bone()
    node.position.set(x, y, 0)
    parent?.add(node)
    bones[name] = node
    return node
  }
  const body = bone('body', null, 0, 0)
  bone('head', body, 0, NECK)
  for (const [side, sign] of [['Left', -1], ['Right', 1]]) {
    const arm = bone('arm' + side, body, sign * SHOULDER[0], SHOULDER[1])
    bone('fore' + side, arm, sign * ALONG[0] * ELBOW, ALONG[1] * ELBOW)
    const leg = bone('leg' + side, body, sign * .097, HIP)
    bone('shin' + side, leg, 0, KNEE - HIP)
  }
  root.add(body)
  root.updateMatrixWorld(true)
  const skeleton = new T.Skeleton(BONES.map(name => bones[name]))

  /** show: 1 or 0 for the head, the clothes and the hands of this picture. */
  function skin({ geometry, map }) {
    const show = { value: new T.Vector3(1, 1, 1) }
    const material = new T.MeshStandardMaterial({ map, roughness: .78, emissive: 0x000000 })
    material.onBeforeCompile = shader => {
      shader.uniforms.show = show
      shader.uniforms.hair = { value: LONG_HAIR.has(id) ? 1.185 : 9 }
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 drawnAt; varying float facing;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ndrawnAt = position; facing = abs(normal.z);')
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 drawnAt; varying float facing; uniform vec3 show; uniform float hair;')
        // The sides stretch the rim of the drawing, so they take a blurred copy. The drawing lights itself a little.
        .replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vMapUv, 5.5 * (1. - smoothstep(.1, .62, facing)));')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .16;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          float across = abs(drawnAt.x);
          float alongArm = dot(vec2(across, drawnAt.y) - vec2(${SHOULDER}), vec2(${ALONG}));
          bool isHead = drawnAt.y > ${NECK.toFixed(3)} || (drawnAt.y > hair && across < .145 && (drawnAt.z > 0. || across > .075)), isHand = !isHead && across > .3 && alongArm > ${WRIST.toFixed(3)};
          if ((isHead ? show.x : isHand ? show.z : show.y) < .5) discard;`)
    }
    const mesh = new T.SkinnedMesh(geometry, material)
    mesh.castShadow = true
    mesh.frustumCulled = false
    root.add(mesh)
    mesh.bind(skeleton, new T.Matrix4())
    return { mesh, show: show.value }
  }
  const plain = skin(own), dressed = skin(suit)
  const figure = {
    root,
    /** Clothes and gloves come from the picture with the coat; the goggles are a 3D part. */
    wear(worn) {
      const coat = Number(worn.has('coat')), gloves = Number(worn.has('gloves'))
      plain.show.set(1, 1 - coat, 1 - gloves)
      dressed.show.set(0, coat, gloves)
      dressed.mesh.visible = Boolean(coat || gloves)
    },
    /** Follows the pose that character.js works out. */
    update({ lift, turn, head, left, right, legLeft, legRight, phase, stride, hold }) {
      body.position.y = lift
      body.rotation.y = turn
      bones.head.rotation.set(head.rotation.x, head.rotation.y - turn * .6, head.rotation.z)
      // A raised arm stops at shoulder height and the forearm waves; the shoulder would tear otherwise.
      const wave = smoothstep(right.rotation.z, .5, 2.2), shake = right.rotation.z - 2.5
      for (const [side, sign, pivot, leg] of [['Left', -1, left, legLeft], ['Right', 1, right, legRight]]) {
        bones['arm' + side].rotation.set(pivot.rotation.x, 0, (sign > 0 ? T.MathUtils.lerp(pivot.rotation.z, 1.12, wave) : pivot.rotation.z) - sign * SPREAD)
        bones['fore' + side].rotation.x = .12 + stride * .55 + hold * .25
        bones['fore' + side].rotation.z = sign > 0 ? wave * (1.45 + shake) : 0
        bones['leg' + side].rotation.x = leg.rotation.x * .85
        bones['shin' + side].rotation.x = -stride * (.12 + .85 * Math.max(0, -sign * Math.cos(phase)))
      }
    }
  }
  figure.wear(new Set())
  return figure
}
