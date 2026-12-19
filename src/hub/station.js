import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createSpace } from '../core/space.js'
import { createEarth } from '../planet/earth.js'
import { CHOICES } from './experiments.js'

const R = 9.6, TOP = 6.3, VIEW = { s: 9, h: 2.65, y: 3.2 } // Window: half width along the wall, half height, middle
const CARD = { w: 2.55, h: 3.2, far: 4.7, step: .6 } // The screens stand on an arc of 4.7 m around the middle.

/** From "along the wall" to the round wall. s = 0 looks to -Z. */
const onWall = (s, y, r = R) => new T.Vector3(Math.sin(s / R) * r, y, -Math.cos(s / R) * r)
/** Edge of the window: between an ellipse and a rectangle. */
function edge(angle, grow = 0) {
  const c = Math.cos(angle), s = Math.sin(angle), power = 2 / 3.6
  return [Math.sign(c) * Math.abs(c) ** power * (VIEW.s + grow), VIEW.y + Math.sign(s) * Math.abs(s) ** power * (VIEW.h + grow)]
}

/** Dark floor plates with thin light lines. */
function floorTexture() {
  const SIZE = 1024, half = SIZE / 2, canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), pen = canvas.getContext('2d')
  pen.fillStyle = '#33455f'
  pen.fillRect(0, 0, SIZE, SIZE)
  pen.translate(half, half)
  for (const [r, width, color] of [[.95, 46, '#8fa3bd'], [.62, 5, '#7fc4ee'], [.36, 5, '#7fc4ee']]) {
    pen.beginPath()
    pen.arc(0, 0, r * half, 0, 7)
    pen.lineWidth = width
    pen.strokeStyle = color
    pen.stroke()
  }
  pen.strokeStyle = '#4d6281'
  pen.lineWidth = 3
  for (let i = 0; i < 24; i++) {
    const a = (i + .5) * Math.PI / 12, from = i % 2 ? .36 : .62
    pen.beginPath()
    pen.moveTo(Math.cos(a) * from * half, Math.sin(a) * from * half)
    pen.lineTo(Math.cos(a) * half, Math.sin(a) * half)
    pen.stroke()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

/** One floating screen with the picture of an experiment. */
function createCard({ subject, title, claim, color, image }) {
  const W = 688, H = 864, canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), pen = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const lines = (text, width) => text.split(' ').reduce((rows, word) => {
    const next = rows.at(-1) ? rows.at(-1) + ' ' + word : word
    if (pen.measureText(next).width > width && rows.at(-1)) rows.push(word)
    else rows[rows.length - 1] = next
    return rows
  }, [''])
  function draw(picture) {
    pen.clearRect(0, 0, W, H)
    pen.save()
    pen.beginPath()
    pen.roundRect(8, 8, W - 16, H - 16, 52)
    pen.fillStyle = '#0b1833'
    pen.fill()
    pen.clip()
    if (picture) pen.drawImage(picture, 0, 0, W, W * picture.height / picture.width)
    const fade = pen.createLinearGradient(0, 290, 0, 470)
    fade.addColorStop(0, '#0b183300')
    fade.addColorStop(1, '#0b1833')
    pen.fillStyle = fade
    pen.fillRect(0, 290, W, H)
    pen.restore()
    pen.beginPath()
    pen.roundRect(8, 8, W - 16, H - 16, 52)
    pen.lineWidth = 9
    pen.strokeStyle = color
    pen.stroke()
    pen.fillStyle = color
    pen.font = '700 32px Inter, sans-serif'
    pen.fillText(subject.toLocaleUpperCase('tr'), 48, 494)
    pen.fillStyle = '#ffffff'
    pen.font = '700 58px Inter, sans-serif'
    const rows = lines(title, W - 90)
    rows.forEach((row, i) => pen.fillText(row, 46, 562 + i * 66))
    pen.fillStyle = '#c4d3ec'
    pen.font = '500 34px Inter, sans-serif'
    lines(`“${claim}”`, W - 96).forEach((row, i) => pen.fillText(row, 48, 566 + rows.length * 66 + i * 46))
    map.needsUpdate = true
  }
  draw(null)
  const picture = new Image()
  picture.onload = () => draw(picture)
  picture.src = image

  const root = new T.Group(), panel = new T.Mesh(new T.PlaneGeometry(CARD.w, CARD.h), new T.MeshBasicMaterial({ map, transparent: true, color: new T.Color(1.15, 1.15, 1.15), side: T.DoubleSide }))
  const tone = new T.Color(color)
  const glow = new T.Mesh(new T.PlaneGeometry(CARD.w * 1.5, CARD.h * 1.4), new T.ShaderMaterial({
    uniforms: { tone: { value: tone }, power: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 at; uniform vec3 tone; uniform float power;
      void main() {
        vec2 q = abs(at) - vec2(${(CARD.w / 2 - .16).toFixed(3)}, ${(CARD.h / 2 - .16).toFixed(3)});
        float d = length(max(q, 0.)) - .16;
        gl_FragColor = vec4(tone * exp(-9. * max(d, 0.)) * .55 * power * smoothstep(.5, .3, d), 1.);
      }`
  }))
  glow.position.z = -.02
  // Light beam from the stand.
  const beam = new T.Mesh(new T.CylinderGeometry(CARD.w * .48, .26, .75, 40, 1, true), new T.MeshBasicMaterial({ color: tone, transparent: true, opacity: .13, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }))
  beam.position.y = .62
  beam.scale.z = .18
  const floating = new T.Group()
  floating.add(panel, glow)
  root.add(floating, beam)
  return { root, floating, glow, beam }
}

/** Bright hall of a science station above the Earth, with one screen for every experiment. */
export function createStation() {
  const group = new T.Group()
  const white = new T.MeshStandardMaterial({ color: 0xdfe6ee, roughness: .42, metalness: .08, side: T.DoubleSide }), soft = new T.MeshStandardMaterial({ color: 0xb9c5d4, roughness: .5, side: T.DoubleSide })
  const dark = new T.MeshStandardMaterial({ color: 0x2a3850, roughness: .35, metalness: .5 }), light = new T.MeshBasicMaterial({ color: new T.Color(0x8fdcff).multiplyScalar(1.5) }), warm = new T.MeshBasicMaterial({ color: new T.Color(0xffffff).multiplyScalar(1.25) })
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  // Outside: stars and the day side of the Earth.
  const space = createSpace(), earth = createEarth(74, new T.Vector3(-.9, .28, .12))
  earth.group.position.set(40, -44, -128)
  earth.group.rotation.set(.35, 2.4, .3)
  group.add(space, earth.group)

  const mirror = new Reflector(new T.CircleGeometry(R, 72), { textureWidth: 640, textureHeight: 360, color: 0xb4c3d6 })
  mirror.rotation.x = -Math.PI / 2
  group.add(mirror)
  add(new T.CircleGeometry(R, 72).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: floorTexture(), transparent: true, opacity: .62, roughness: .35 }), 0, .004)

  // Front wall with the wide window: a band between the window and the edges of the wall.
  const AROUND = 220, STEPS = 10, HALF = 11.2, points = [], index = []
  for (let k = 0; k <= STEPS; k++) for (let i = 0; i <= AROUND; i++) {
    const angle = i / AROUND * Math.PI * 2, [s, y] = edge(angle, .12), c = Math.cos(angle), n = Math.sin(angle)
    const reach = Math.min(HALF / Math.max(1e-4, Math.abs(c)), (n > 0 ? TOP - VIEW.y : VIEW.y) / Math.max(1e-4, Math.abs(n))), t = k / STEPS
    points.push(onWall(T.MathUtils.lerp(s, c * reach, t), T.MathUtils.lerp(y, VIEW.y + n * reach, t)))
  }
  for (let k = 0; k < STEPS; k++) for (let i = 0; i < AROUND; i++) {
    const a = k * (AROUND + 1) + i
    index.push(a, a + 1, a + AROUND + 1, a + 1, a + AROUND + 2, a + AROUND + 1)
  }
  const front = new T.BufferGeometry().setFromPoints(points)
  front.setIndex(index)
  front.computeVertexNormals()
  add(front, white)
  const loop = (grow, r) => new T.CatmullRomCurve3(Array.from({ length: 160 }, (_, i) => onWall(...edge(i / 160 * Math.PI * 2, grow), r)), true)
  add(new T.TubeGeometry(loop(.12, R - .02), 320, .17, 14, true), white)
  add(new T.TubeGeometry(loop(-.09, R + .06), 320, .05, 8, true), dark)
  add(new T.TubeGeometry(loop(.36, R - .05), 320, .022, 8, true), light)
  // Two slim posts divide the glass.
  for (const s of [-4.9, 4.9]) {
    const post = add(new T.CylinderGeometry(.06, .06, VIEW.h * 2 - .06, 14), white)
    post.position.copy(onWall(s, VIEW.y, R + .05))
  }
  // The rest of the round wall: panels, ribs, and lines of light.
  const gap = HALF / R, rest = Math.PI * 2 - gap * 2, PANELS = 9
  add(new T.CylinderGeometry(R, R, TOP, 96, 1, true, Math.PI + gap, rest).scale(-1, 1, 1), white, 0, TOP / 2)
  for (let i = 0; i <= PANELS; i++) {
    const s = (gap + rest * i / PANELS) * R, rib = add(new RoundedBoxGeometry(.3, TOP, .3, 3, .08), soft)
    rib.position.copy(onWall(s, TOP / 2, R - .05))
    rib.rotation.y = -s / R
    const line = add(new T.BoxGeometry(.035, TOP - 1, .02), light)
    line.position.copy(onWall(s, TOP / 2, R - .22))
    line.rotation.y = -s / R
  }
  const base = y => add(new T.TorusGeometry(R - .1, .1, 10, 120).rotateX(Math.PI / 2), soft, 0, y)
  base(.08)
  base(TOP)
  add(new T.TorusGeometry(R - .24, .02, 8, 120).rotateX(Math.PI / 2), light, 0, .17)
  // Ceiling: a white bowl around a round skylight.
  add(new T.LatheGeometry([[R, TOP], [8.2, 6.8], [6, 7.05], [4.3, 7.1], [4.15, 7.35]].map(([x, y]) => new T.Vector2(x, y)), 96), white)
  for (const [r, y, tube] of [[6.9, 6.92, .06], [4.2, 7.08, .04]]) add(new T.TorusGeometry(r, tube, 10, 120).rotateX(Math.PI / 2), warm, 0, y)
  for (let i = 0; i < 3; i++) add(new T.BoxGeometry(8.4, .1, .12).rotateY(i * Math.PI / 3), white, 0, 7.3)

  // Screens on one long curved desk.
  const desk = new T.Shape(), from = Math.PI / 2 - .92, to = Math.PI / 2 + .92
  desk.absarc(0, 0, CARD.far + .42, from, to)
  desk.absarc(0, 0, CARD.far - .42, to, from, true)
  const slab = new T.ExtrudeGeometry(desk, { depth: .16, bevelSize: .05, bevelThickness: .05, bevelSegments: 4, curveSegments: 40 }).rotateX(-Math.PI / 2)
  add(slab, white, 0, .2).castShadow = true
  add(new T.TorusGeometry(CARD.far - .48, .016, 8, 60, 1.84).rotateZ(from).rotateX(-Math.PI / 2), light, 0, .28)
  const cards = CHOICES.map((choice, i) => {
    const card = createCard(choice), angle = (i - (CHOICES.length - 1) / 2) * CARD.step
    card.root.position.set(Math.sin(angle) * CARD.far, 0, -Math.cos(angle) * CARD.far)
    card.root.rotation.y = -angle
    const lens = new T.Mesh(new T.CylinderGeometry(.3, .34, .07, 40), dark), ring = new T.Mesh(new T.TorusGeometry(.28, .018, 8, 48).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(choice.color).multiplyScalar(1.7) }))
    lens.position.y = .44
    ring.position.y = .48
    card.root.add(lens, ring)
    group.add(card.root)
    return card
  })
  // Two quiet plants: something alive in the white hall.
  const leaf = new T.MeshStandardMaterial({ color: 0x4f9a58, roughness: .7, side: T.DoubleSide })
  for (const s of [12.6, -14.4]) {
    const pot = add(new T.CylinderGeometry(.36, .27, .62, 32), white)
    pot.position.copy(onWall(s, .31, R - 1))
    for (let i = 0; i < 17; i++) {
      const turn = i * 2.4, lean = .25 + i % 5 * .17, shape = new T.SphereGeometry(1, 12, 10).scale(.1, .55, .02).translate(0, .55, 0)
      const blade = new T.Mesh(shape, leaf)
      blade.position.copy(pot.position).setY(.58)
      blade.rotation.set(lean, turn, 0, 'YXZ')
      blade.scale.setScalar(.75 + i % 3 * .2)
      blade.castShadow = true
      group.add(blade)
    }
  }
  let time = 0, shown = 0
  return {
    group,
    /** The desk keeps the student out; the view passes over it. */
    collider: { minX: -4, maxX: 4, minZ: -5.6, maxZ: -3.4, height: .9, camera: false },
    /** Where to stand to choose. */
    spot: { x: 0, z: -1.9, radius: 2 },
    /** Hides the screens; they rise one after the other. */
    reset() { shown = -.6 },
    update(dt) {
      time += dt
      shown += dt
      earth.update(dt)
      earth.group.rotation.y += dt * .006
      cards.forEach(({ floating, glow, beam }, i) => {
        const t = T.MathUtils.clamp((shown - i * .28) / .7, 0, 1), open = 1 - (1 - t) ** 3
        floating.position.y = .95 + CARD.h / 2 + Math.sin(time * .9 + i * 1.7) * .035 - (1 - open) * .9
        floating.scale.set(open + .001, open ** 2 + .001, 1)
        beam.material.opacity = .13 * open
        glow.material.uniforms.power.value = .8 + Math.sin(time * 1.6 + i * 2.1) * .2
      })
    },
    dispose: () => mirror.dispose()
  }
}
