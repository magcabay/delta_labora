import * as T from 'three'
import { decimal } from './fall.js'

/** Low voltage cells only: one, two or three 1,5 V cells in a holder. */
export const VOLTS = [1.5, 3, 4.5]
export const WARM = 0xffc27a

/**
 * Parts of the lamp circuit, modelled after a school electricity kit. Sizes are about twice the real ones:
 * the board is seen from a step away. Every part stands on the board at y 0; turn it with rotation.y.
 * The current goes along x, the + end is on the right.
 */
export function label(text, { width = .16, height = .05, color = '#13243a', background = '#f3f6fa' } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = Math.round(256 * height / width)
  const pen = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false }))
  mesh.rotation.x = -Math.PI / 2
  const draw = (value, ink = color) => {
    pen.clearRect(0, 0, canvas.width, canvas.height)
    if (background) {
      pen.fillStyle = background
      pen.beginPath()
      pen.roundRect(2, 2, canvas.width - 4, canvas.height - 4, 14)
      pen.fill()
    }
    pen.fillStyle = ink
    pen.font = `700 ${Math.round(canvas.height * .58)}px Inter, sans-serif`
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(value, canvas.width / 2, canvas.height / 2 + 2, canvas.width - 20)
    map.needsUpdate = true
  }
  draw(text)
  return { mesh, draw }
}

export const standard = (color, options = {}) => new T.MeshStandardMaterial({ color, roughness: .45, ...options })
const brass = () => standard(0xc9a14a, { metalness: .9, roughness: .28 })
const steel = () => standard(0xd5dbe2, { metalness: .95, roughness: .22 })
const plastic = color => standard(color, { roughness: .55 })
const along = geometry => geometry.rotateZ(Math.PI / 2) // Cylinders lie along x
const mesh = (geometry, material, x = 0, y = 0, z = 0) => {
  const made = new T.Mesh(geometry, material)
  made.position.set(x, y, z)
  return made
}

/** A screw terminal: brass post with a coloured insulating cap. */
function terminal(color, x, y, z) {
  const group = new T.Group()
  group.add(mesh(new T.CylinderGeometry(.005, .005, .016, 10), brass(), 0, .008, 0))
  group.add(mesh(new T.CylinderGeometry(.009, .01, .012, 16), plastic(color), 0, .02, 0))
  group.add(mesh(new T.CylinderGeometry(.0035, .0035, .004, 8), brass(), 0, .028, 0))
  group.position.set(x, y, z)
  return group
}

/** One AA-like cell along x, + nub at +x when flip is 1. */
function aaCell(flip = 1) {
  const group = new T.Group(), length = .1, radius = .0145
  group.add(mesh(along(new T.CylinderGeometry(radius, radius, length * .78, 24)), standard(0x1b2a44, { roughness: .35, metalness: .2 }), -flip * length * .11))
  group.add(mesh(along(new T.CylinderGeometry(radius * 1.004, radius * 1.004, length * .22, 24)), standard(0xd9a441, { roughness: .3, metalness: .5 }), flip * length * .39))
  group.add(mesh(along(new T.CylinderGeometry(radius * .96, radius * .96, .003, 24)), steel(), -flip * (length / 2 + .0015)))
  group.add(mesh(along(new T.CylinderGeometry(radius * .38, radius * .38, .005, 16)), steel(), flip * (length / 2 + .0025)))
  return group
}

/** A spring contact: a few steel turns. */
function spring(x, z) {
  const curve = new T.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => new T.Vector3(i * .0004 * Math.sign(x) * -1, Math.cos(i * .8) * .008, Math.sin(i * .8) * .008)))
  return mesh(new T.TubeGeometry(curve, 48, .0011, 5), steel(), x, .02, z)
}

export function makeCell(volts) {
  const group = new T.Group(), count = Math.round(volts / 1.5), width = count * .034 + .012, length = .128
  // Black holder: floor and four walls, the cells lie in it side by side, in series.
  const black = plastic(0x1c1f24)
  group.add(mesh(new T.BoxGeometry(length, .004, width), black, 0, .002))
  for (const side of [-1, 1]) {
    group.add(mesh(new T.BoxGeometry(length, .02, .003), black, 0, .01, side * (width / 2 - .0015)))
    group.add(mesh(new T.BoxGeometry(.004, .024, width), black, side * (length / 2 - .002), .012))
  }
  for (let i = 0; i < count; i++) {
    const z = (i - (count - 1) / 2) * .034, flip = i % 2 ? -1 : 1
    const cell = aaCell(flip)
    cell.position.set(0, .019, z)
    group.add(cell, spring(-flip * .057, z))
  }
  // Red + and black − terminals stand on the ends, the volts are printed on a strap.
  group.add(terminal(0xd8333f, length / 2 + .012, 0, 0), terminal(0x22262c, -length / 2 - .012, 0, 0))
  group.add(mesh(new T.BoxGeometry(.03, .004, .02), black, length / 2 + .006, .002), mesh(new T.BoxGeometry(.03, .004, .02), black, -length / 2 - .006, .002))
  const tag = label(decimal(volts, volts % 1 ? 1 : 0) + ' V', { width: .05, height: .022, color: '#13243a', background: '#f5f7fa' })
  tag.mesh.position.set(0, .036, 0)
  group.add(tag.mesh)
  return { group, span: length + .04 }
}

/** Knife switch: the copper blade turns on a hinge at -x and drops into the brass jaw at +x. */
export function makeSwitch() {
  const group = new T.Group()
  group.add(mesh(new T.BoxGeometry(.15, .012, .064), standard(0xb98a55, { roughness: .7 }), 0, .006))
  const post = (x, gap) => {
    for (const side of [-1, 1]) group.add(mesh(new T.BoxGeometry(.012, .026, .003), brass(), x, .025, side * gap))
    group.add(mesh(new T.BoxGeometry(.016, .004, .016), brass(), x, .014))
  }
  post(-.045, .0045)
  post(.045, .003)
  group.add(mesh(new T.CylinderGeometry(.0022, .0022, .016, 8).rotateX(Math.PI / 2), steel(), -.045, .03))
  const pivot = new T.Group()
  pivot.position.set(-.045, .03, 0)
  pivot.add(mesh(new T.BoxGeometry(.11, .012, .0028).translate(.055, 0, 0), standard(0xd8894f, { metalness: .85, roughness: .3 })))
  pivot.add(mesh(new T.CylinderGeometry(.0045, .0055, .03, 14), plastic(0x15181c), .11, .016, 0))
  pivot.add(mesh(new T.SphereGeometry(.0065, 14, 10), plastic(0x15181c), .11, .033, 0))
  group.add(pivot, terminal(0x22262c, -.062, .012, .02), terminal(0x22262c, .062, .012, .02))
  return { group, span: .15, pivot }
}

/** Small bulb screwed into a brass holder on a black base, with two terminals. */
export function makeLamp() {
  const group = new T.Group()
  group.add(mesh(new T.BoxGeometry(.1, .012, .07), plastic(0x1c1f24), 0, .006))
  group.add(terminal(0xd8333f, .036, .012, .018), terminal(0x22262c, -.036, .012, .018))
  group.add(mesh(new T.CylinderGeometry(.021, .023, .014, 24), plastic(0xe9e4da), 0, .019))
  // Threaded brass collar.
  const thread = []
  for (let i = 0; i <= 12; i++) thread.push(new T.Vector2(.0155 + (i % 2) * .0018, .026 + i * .0022))
  thread.push(new T.Vector2(.012, .026 + 12 * .0022))
  group.add(new T.Mesh(new T.LatheGeometry([new T.Vector2(0, .026), ...thread], 28), brass()))
  // Pear-shaped glass.
  const outline = [[.011, .053], [.013, .06], [.022, .07], [.03, .082], [.033, .095], [.031, .108], [.024, .12], [.013, .127], [0, .129]]
  const glass = new T.Mesh(new T.LatheGeometry(outline.map(([x, y]) => new T.Vector2(x, y)), 36), new T.MeshStandardMaterial({
    color: 0xfffbf2, emissive: WARM, emissiveIntensity: 0, transparent: true, opacity: .32, roughness: .04, metalness: 0, side: T.DoubleSide, depthWrite: false
  }))
  // Glass stem, two support wires and the coiled filament between them.
  group.add(mesh(new T.CylinderGeometry(.004, .007, .03, 12), new T.MeshStandardMaterial({ color: 0xf4f8ff, transparent: true, opacity: .5, roughness: .1 }), 0, .068))
  for (const side of [-1, 1]) group.add(mesh(new T.CylinderGeometry(.0008, .0008, .042, 5), steel(), side * .008, .08 + .001, 0).rotateZ(side * -.18))
  const coil = new T.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => new T.Vector3(-.011 + i * .00056, .1 + Math.sin(i * 1.4) * .0022, Math.cos(i * 1.4) * .0022)))
  const filament = new T.Mesh(new T.TubeGeometry(coil, 120, .0006, 5), new T.MeshBasicMaterial({ color: 0x5a4a3a }))
  const light = new T.PointLight(WARM, 0, 2.2, 1.6)
  light.position.y = .1
  group.add(glass, filament, light)
  return { group, span: .1, glass, filament, light }
}

/** A red test lead with a crocodile clip at each end. */
export function makeWire() {
  const group = new T.Group(), red = plastic(0xd23b3b)
  const curve = new T.CatmullRomCurve3([[-.05, .012, 0], [-.02, .014, .016], [.02, .014, -.014], [.05, .012, 0]].map(point => new T.Vector3(...point)))
  group.add(new T.Mesh(new T.TubeGeometry(curve, 40, .0042, 8), red))
  for (const side of [-1, 1]) {
    const clip = new T.Group()
    clip.add(mesh(along(new T.CylinderGeometry(.0065, .0048, .022)), red, 0, 0, 0))
    for (const jaw of [-1, 1]) clip.add(mesh(new T.BoxGeometry(.024, .002, .007), steel(), .021, jaw * .0028, 0).rotateZ(jaw * .1))
    clip.position.set(side * .062, .012, 0)
    clip.rotation.y = side > 0 ? 0 : Math.PI
    group.add(clip)
  }
  return { group, span: .16 }
}

/** Glass cartridge fuse in a holder with brass clips, along z (the left wire of the loop). */
export function makeFuse() {
  const group = new T.Group()
  group.add(mesh(new T.BoxGeometry(.044, .012, .15), plastic(0x1c1f24), 0, .006))
  for (const side of [-1, 1]) {
    group.add(mesh(new T.BoxGeometry(.03, .022, .012), brass(), 0, .02, side * .045))
    group.add(mesh(new T.CylinderGeometry(.0135, .0135, .018, 18).rotateX(Math.PI / 2), steel(), 0, .03, side * .045))
  }
  const glass = mesh(new T.CylinderGeometry(.012, .012, .074, 20).rotateX(Math.PI / 2), new T.MeshStandardMaterial({
    color: 0xdfefff, transparent: true, opacity: .4, roughness: .05, emissive: 0xff7a30, emissiveIntensity: 0, depthWrite: false
  }), 0, .03)
  const wire = mesh(new T.CylinderGeometry(.0009, .0009, .074, 6).rotateX(Math.PI / 2), standard(0xe0e4ea, { metalness: .9, roughness: .3 }), 0, .03)
  group.add(glass, wire)
  return { group, glass, wire }
}

/** Analog ammeter, 0–0,5 A, with a needle and a small window that shows the value. */
export function makeMeter() {
  const group = new T.Group()
  group.add(mesh(new T.BoxGeometry(.13, .04, .12), plastic(0x2a3038), 0, .02))
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 340 }), pen = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  // The dial faces up and leans towards the student.
  const dial = new T.Mesh(new T.PlaneGeometry(.112, .074), new T.MeshBasicMaterial({ map, toneMapped: false }))
  dial.rotation.x = -Math.PI / 2 + .3
  dial.position.set(0, .058, -.018)
  const rim = new T.Mesh(new T.BoxGeometry(.12, .008, .084), plastic(0x15181c))
  rim.rotation.x = .3
  rim.position.set(0, .052, -.018)
  const riser = mesh(new T.BoxGeometry(.12, .016, .028), plastic(0x2a3038), 0, .048, -.046) // Holds the leaning dial up at the back
  group.add(riser, rim, dial, terminal(0xd8333f, .045, .04, .046), terminal(0x22262c, -.045, .04, .046))
  let angle = 0, target = 0, text = '—', ink = '#13243a'
  const FULL = .5, SWEEP = 1.6
  function paint() {
    pen.fillStyle = '#f7f3e8'
    pen.fillRect(0, 0, 512, 340)
    const cx = 256, cy = 318, r = 250
    pen.strokeStyle = '#1b1f24'
    pen.fillStyle = '#1b1f24'
    pen.lineWidth = 4
    pen.beginPath()
    pen.arc(cx, cy, r, -Math.PI / 2 - SWEEP / 2, -Math.PI / 2 + SWEEP / 2)
    pen.stroke()
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    for (let i = 0; i <= 50; i++) {
      const a = -Math.PI / 2 - SWEEP / 2 + SWEEP * i / 50, long = i % 10 === 0, mid = i % 5 === 0
      pen.lineWidth = long ? 4 : 2
      pen.beginPath()
      pen.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
      pen.lineTo(cx + Math.cos(a) * (r - (long ? 30 : mid ? 20 : 12)), cy + Math.sin(a) * (r - (long ? 30 : mid ? 20 : 12)))
      pen.stroke()
      if (long) {
        pen.font = '600 30px Inter, sans-serif'
        pen.fillText(i ? decimal(i / 100, 1) : '0', cx + Math.cos(a) * (r - 56), cy + Math.sin(a) * (r - 56))
      }
    }
    pen.font = '700 52px Inter, sans-serif'
    pen.fillText('A', cx, cy - 135)
    pen.fillStyle = '#0d1520'
    pen.beginPath()
    pen.roundRect(18, 268, 150, 54, 8)
    pen.fill()
    pen.fillStyle = ink
    pen.font = '700 36px Inter, sans-serif'
    pen.fillText(text, 93, 296)
    const a = -Math.PI / 2 - SWEEP / 2 + SWEEP * Math.min(1.04, angle / FULL)
    pen.strokeStyle = '#d0242f'
    pen.lineWidth = 5
    pen.beginPath()
    pen.moveTo(cx, cy)
    pen.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8))
    pen.stroke()
    pen.fillStyle = '#1b1f24'
    pen.beginPath()
    pen.arc(cx, cy, 14, 0, Math.PI * 2)
    pen.fill()
    map.needsUpdate = true
  }
  const face = {
    /** value: "0,15 A" or "— A". The needle swings there, the window shows the number. */
    draw(value, color = '#13243a') {
      const number = parseFloat(String(value).replace(',', '.'))
      target = Number.isFinite(number) ? number : 0
      text = Number.isFinite(number) ? value : '—'
      ink = color === '#7fe0ff' ? '#9fb4c8' : color
      paint()
    }
  }
  face.draw('— A')
  /** Swings the needle with a little overshoot, like a real coil meter. */
  let speed = 0
  function tick(dt) {
    if (Math.abs(target - angle) < 1e-4 && Math.abs(speed) < 1e-4) return
    speed += ((target - angle) * 60 - speed * 9) * Math.min(dt, .05)
    angle += speed * Math.min(dt, .05)
    paint()
  }
  return { group, span: .13, face, tick }
}
