import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seeded } from './rock.js'

export const PLAZA = 11
const RAIL = PLAZA - .35, GATE = .17 // Half the opening of a bridge, rad

/** White marble with golden rings and a compass star. */
function marble() {
  const SIZE = 2048, half = SIZE / 2, random = seeded(5)
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), pen = canvas.getContext('2d')
  pen.fillStyle = '#e9e2d6'
  pen.fillRect(0, 0, SIZE, SIZE)
  pen.translate(half, half)
  const ring = (r, width, color) => {
    pen.beginPath()
    pen.arc(0, 0, r * half, 0, 7)
    pen.lineWidth = width
    pen.strokeStyle = color
    pen.stroke()
  }
  // Slabs of slightly different white, set in rings.
  for (const [inner, outer, count] of [[.0, .2, 8], [.2, .42, 16], [.42, .62, 24], [.62, .82, 32], [.82, 1, 48]]) {
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2, b = (i + 1) / count * Math.PI * 2, tone = random()
      pen.beginPath()
      pen.arc(0, 0, outer * half, a, b)
      pen.arc(0, 0, inner * half, b, a, true)
      pen.closePath()
      pen.fillStyle = `hsl(${32 + tone * 12} ${18 + tone * 16}% ${72 + random() * 10}%)`
      pen.fill()
      pen.lineWidth = 3
      pen.strokeStyle = '#a9977c90'
      pen.stroke()
    }
  }
  // Veins.
  for (let i = 0; i < 170; i++) {
    let x = (random() - .5) * SIZE, y = (random() - .5) * SIZE, turn = random() * 7
    pen.beginPath()
    pen.moveTo(x, y)
    for (let k = 0; k < 14; k++) {
      turn += (random() - .5) * .9
      pen.lineTo(x += Math.cos(turn) * 22, y += Math.sin(turn) * 22)
    }
    pen.lineWidth = 1 + random() * 3
    pen.strokeStyle = `rgba(120, 108, 98, ${.05 + random() * .13})`
    pen.stroke()
  }
  const GOLD = '#bf8f36'
  for (const [r, width] of [[.2, 12], [.215, 4], [.42, 14], [.62, 8], [.635, 4], [.82, 16], [.97, 8]]) ring(r, width, GOLD)
  const star = (points, outer, inner, turn, light, dark) => {
    for (let i = 0; i < points; i++) for (const side of [-1, 1]) {
      const a = i / points * Math.PI * 2 + turn, b = a + side * Math.PI / points
      pen.beginPath()
      pen.moveTo(0, 0)
      pen.lineTo(Math.cos(a) * outer * half, Math.sin(a) * outer * half)
      pen.lineTo(Math.cos(b) * inner * half, Math.sin(b) * inner * half)
      pen.closePath()
      pen.fillStyle = side > 0 ? light : dark
      pen.fill()
      pen.lineWidth = 3
      pen.strokeStyle = '#8d6a2a'
      pen.stroke()
    }
  }
  star(16, .4, .22, Math.PI / 16, '#cdbd9d', '#b3a283')
  star(8, .56, .15, 0, '#d6c6a2', '#a8936b')
  star(4, .78, .09, 0, '#d9b25a', '#a97c2c')
  pen.beginPath()
  pen.arc(0, 0, .085 * half, 0, 7)
  pen.fillStyle = '#f3ead6'
  pen.fill()
  ring(.085, 14, GOLD)
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2
    pen.beginPath()
    pen.arc(Math.cos(a) * .895 * half, Math.sin(a) * .895 * half, i % 4 ? 7 : 20, 0, 7)
    pen.fillStyle = GOLD
    pen.fill()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}
const baluster = () => new T.LatheGeometry([[.07, 0], [.07, .06], [.04, .1], [.075, .3], [.035, .52], [.06, .58], [.06, .62]].map(([x, y]) => new T.Vector2(x, y)), 10)
const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z)

/**
 * Round marble plaza high above the clouds, with a bridge toward every island.
 * @param {{angle: number, length: number}[]} bridges angle: 0 looks toward -Z, positive to the right
 */
export function createPlaza(bridges) {
  const group = new T.Group()
  const stone = new T.MeshStandardMaterial({ color: 0xd6cbb9, roughness: .55 }), gold = new T.MeshStandardMaterial({ color: 0xe0ac48, metalness: .85, roughness: .28 })
  const add = (geometry, material, shadow = true) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = shadow
    group.add(mesh)
    return mesh
  }
  const floor = add(new T.CircleGeometry(PLAZA, 96).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: marble(), roughness: .3, metalness: .05, envMapIntensity: 1.3 }))
  floor.castShadow = false
  add(new T.LatheGeometry([[PLAZA, -.001], [PLAZA + .18, -.06], [PLAZA + .18, -.4], [PLAZA - .25, -.6], [PLAZA - .5, -1.4], [PLAZA - 2.5, -2.4], [5, -3.4], [0, -6]].map(([x, y]) => new T.Vector2(x, y)).reverse(), 96), stone, false)

  const posts = [], rails = [], caps = []
  const open = angle => bridges.some(bridge => Math.abs(Math.atan2(Math.sin(angle - bridge.angle), Math.cos(angle - bridge.angle))) < GATE)
  const COUNT = 150
  for (let i = 0; i < COUNT; i++) {
    const angle = i / COUNT * Math.PI * 2
    if (open(angle)) continue
    posts.push(new T.Matrix4().makeTranslation(Math.sin(angle) * RAIL, .1, -Math.cos(angle) * RAIL))
    const width = 2 * Math.PI * RAIL / COUNT + .03
    for (const [h, d, y] of [[.1, .24, .05], [.1, .22, .77]]) rails.push(box(width, h, d, 0, y, -RAIL).rotateY(-angle))
  }
  const pillar = (x, y, z, turn = 0) => {
    rails.push(box(.36, 1.1, .36, 0, .55, 0).rotateY(turn).translate(x, y, z), box(.46, .09, .46, 0, 1.13, 0).rotateY(turn).translate(x, y, z))
    caps.push(new T.SphereGeometry(.17, 20, 14).translate(x, y + 1.36, z))
  }
  for (const { angle } of bridges) for (const side of [-1, 1]) pillar(Math.sin(angle + side * GATE) * RAIL, 0, -Math.cos(angle + side * GATE) * RAIL, -angle)
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6 + .2
    if (![-.1, 0, .1].some(near => open(angle + near))) pillar(Math.sin(angle) * RAIL, 0, -Math.cos(angle) * RAIL, -angle)
  }
  // Bridges: an arched deck with rails, built toward -Z and turned.
  for (const { angle, length } of bridges) {
    const STEPS = 26, turn = new T.Matrix4().makeRotationY(-angle)
    for (let i = 0; i < STEPS; i++) {
      const t = (i + .5) / STEPS, y = Math.sin(t * Math.PI) * .9, z = -PLAZA + .2 - t * length, slope = Math.cos(t * Math.PI) * Math.PI * .9 / length
      const under = .25 + Math.abs(t - .5) ** 2 * 7
      rails.push(box(3, .2, length / STEPS + .06, 0, 0, 0).rotateX(slope).translate(0, y - .1, z).applyMatrix4(turn), box(2.7, under, length / STEPS + .02, 0, y - .2 - under / 2, z).applyMatrix4(turn))
      for (const side of [-1.42, 1.42]) {
        rails.push(box(.18, .1, length / STEPS + .05, 0, 0, 0).rotateX(slope).translate(side, y + .76, z).applyMatrix4(turn))
        posts.push(new T.Matrix4().makeTranslation(side, y + .1, z).premultiply(turn))
      }
    }
    for (const side of [-1.42, 1.42]) {
      const at = new T.Vector3(side, -.1, -PLAZA + .2 - length).applyMatrix4(turn)
      pillar(at.x, at.y, at.z, -angle)
    }
  }
  add(mergeGeometries(rails), stone)
  add(mergeGeometries(caps), gold)
  const columns = new T.InstancedMesh(baluster(), stone, posts.length)
  posts.forEach((matrix, i) => columns.setMatrixAt(i, matrix))
  columns.castShadow = true
  group.add(columns)
  return group
}
