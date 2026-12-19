import * as T from 'three'
import { noiseShader } from '../core/noise.js'

/** Small repeatable random numbers, so the islands look the same on every visit. */
export function seeded(seed) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}
/** Smooth noise, 0 to 1. */
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), mix = T.MathUtils.lerp
  const [u, v, w] = [x - X, y - Y, z - Z].map(t => t * t * (3 - 2 * t))
  const row = (b, c) => mix(hash(X, Y + b, Z + c), hash(X + 1, Y + b, Z + c), u)
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w)
}
const rough = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1, y * 2.1, z * 2.1) * .28 + noise(x * 4.4, y * 4.4, z * 4.4) * .17

const GRASS = [new T.Color(0x4f8a2c), new T.Color(0x9fc24a)], STONE = [new T.Color(0x54463d), new T.Color(0xb79c83)]

/** Rock and grass: vertex colours with fine painted grain on top. */
export const earthMaterial = () => {
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 })
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 grainAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ngrainAt = position;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 grainAt;\n${noiseShader}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .62 + .5 * fbm(grainAt * 2.3) + .3 * noise3(grainAt * vec3(9., 4., 9.));')
  }
  return material
}
function finish(positions, index, paint) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const normal = geometry.attributes.normal, count = normal.count, colors = new Float32Array(count * 3), color = new T.Color()
  for (let i = 0; i < count; i++) {
    paint(color, positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2], normal.getY(i))
    color.toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  return geometry
}

/**
 * Floating island: a grassy top at y = 0 and torn rock that narrows below.
 * @returns {{geometry: T.BufferGeometry, rim: (angle: number) => number, ground: (x: number, z: number) => number}}
 */
export function islandGeometry(radius, depth, seed) {
  const AROUND = 150, TOP = 20, SIDE = 46, positions = [], index = []
  const rim = angle => radius * (.84 + .3 * rough(Math.cos(angle) * 1.5 + seed, Math.sin(angle) * 1.5, seed))
  const ground = (x, z) => {
    const part = Math.hypot(x, z) / rim(Math.atan2(z, x))
    return (rough(x * .25 + seed, 1, z * .25) - .5) * 1.3 * T.MathUtils.smoothstep(part, .15, .6) - .5 * T.MathUtils.smoothstep(part, .86, 1)
  }
  for (let row = 0; row <= TOP + SIDE; row++) {
    for (let i = 0; i < AROUND; i++) {
      const angle = i / AROUND * Math.PI * 2, cos = Math.cos(angle), sin = Math.sin(angle), edge = rim(angle)
      if (row <= TOP) {
        const r = edge * row / TOP
        positions.push(cos * r, ground(cos * r, sin * r), sin * r)
      } else {
        const s = (row - TOP) / SIDE
        // Deep vertical folds, ledges, and stone teeth of different length.
        const fold = Math.abs(rough(cos * 3.4 + seed, s * 1.4, sin * 3.4) - .5) * 2, ledge = Math.abs(noise(cos * 2 + 9, s * 13 + seed, sin * 2) - .5)
        const r = edge * (1 - s) ** .62 * (1.04 - fold * .5 * Math.min(1, s * 5) - ledge * .22)
        const long = depth * (.62 + .75 * noise(cos * 2.2, seed, sin * 2.2))
        positions.push(cos * r, ground(cos * edge, sin * edge) - s ** 1.15 * T.MathUtils.lerp(long, depth, s), sin * r)
      }
    }
  }
  for (let row = 0; row < TOP + SIDE; row++) for (let i = 0; i < AROUND; i++) {
    const a = row * AROUND + i, b = row * AROUND + (i + 1) % AROUND, c = a + AROUND, d = b + AROUND
    index.push(a, b, c, b, d, c)
  }
  const geometry = finish(positions, index, (color, x, y, z, up) => {
    const n = rough(x * .6 + seed, y * .5, z * .6), moss = T.MathUtils.smoothstep(up + (n - .5) * .5 + (y > -1.6 ? .25 : -.15), .42, .62)
    const stone = STONE[0].clone().lerp(STONE[1], T.MathUtils.clamp(n * .9 + Math.sin(y * 3 + n * 8) * .12, 0, 1))
    color.copy(GRASS[0]).lerp(GRASS[1], rough(x * .5, 5, z * .5)).lerp(stone, 1 - moss)
  })
  return { geometry, rim, ground }
}

/** A boulder with moss on its upper side. */
export function boulderGeometry(seed) {
  const ROWS = 18, AROUND = 26, positions = [], index = []
  for (let row = 0; row <= ROWS; row++) for (let i = 0; i < AROUND; i++) {
    const tilt = row / ROWS * Math.PI, turn = i / AROUND * Math.PI * 2
    const x = Math.sin(tilt) * Math.cos(turn), y = Math.cos(tilt), z = Math.sin(tilt) * Math.sin(turn)
    // Cut faces: the surface steps between a few distances.
    const n = rough(x * 1.6 + seed, y * 1.6, z * 1.6 + seed), r = .72 + Math.round(n * 7) / 7 * .4 + n * .22
    positions.push(x * r, y * r * 1.25, z * r)
  }
  for (let row = 0; row < ROWS; row++) for (let i = 0; i < AROUND; i++) {
    const a = row * AROUND + i, b = row * AROUND + (i + 1) % AROUND
    index.push(a, b, a + AROUND, b, b + AROUND, a + AROUND)
  }
  return finish(positions, index, (color, x, y, z, up) => {
    const n = rough(x * 2 + seed, y * 2, z * 2)
    color.copy(STONE[0]).lerp(STONE[1], n).lerp(GRASS[1], T.MathUtils.smoothstep(up + n * .5, .95, 1.15) * .85)
  })
}
