import * as T from 'three'
import { decimal } from './fall.js'

/** Low voltage cells only. */
export const VOLTS = [1.5, 3, 4.5]
export const WARM = 0xffc27a

/**
 * Parts of the lamp circuit. Sizes are about twice the real ones: the board is seen from a step away.
 * Every part lies on the board at y 0; turn it with rotation.y.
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

export function makeCell(volts) {
  const group = new T.Group()
  const length = .13 + volts * .012 // Bigger cells hold more volts
  const body = new T.Mesh(new T.CylinderGeometry(.034, .034, length, 24).rotateZ(Math.PI / 2), standard(volts === 1.5 ? 0x2f8fd0 : volts === 3 ? 0x2a9d6a : 0xc0632a, { metalness: .3 }))
  const cap = new T.Mesh(new T.CylinderGeometry(.013, .013, .016, 16).rotateZ(Math.PI / 2), standard(0xd7dde5, { metalness: .9, roughness: .2 }))
  cap.position.x = length / 2 + .008 // + end to the right
  const tag = label(decimal(volts, 1) + ' V', { width: .1, height: .04 })
  tag.mesh.position.y = .0345
  group.add(body, cap, tag.mesh)
  group.position.y = .034
  return { group, span: length + .02 }
}

export function makeSwitch() {
  const group = new T.Group()
  const base = new T.Mesh(new T.BoxGeometry(.13, .018, .06), standard(0x243246))
  base.position.y = .009
  const pivot = new T.Group()
  pivot.position.set(-.045, .03, 0)
  const lever = new T.Mesh(new T.BoxGeometry(.1, .008, .016).translate(.05, 0, 0), standard(0xc7ccd4, { metalness: .9, roughness: .25 }))
  const knob = new T.Mesh(new T.SphereGeometry(.012, 12, 8), standard(0xe0303f))
  knob.position.x = .1
  pivot.add(lever, knob)
  const post = new T.Mesh(new T.BoxGeometry(.012, .03, .022), standard(0xc7ccd4, { metalness: .9 }))
  post.position.set(.05, .02, 0)
  group.add(base, pivot, post)
  return { group, span: .14, pivot }
}

export function makeLamp() {
  const group = new T.Group()
  const socket = new T.Mesh(new T.CylinderGeometry(.03, .034, .04, 20), standard(0x2a3442, { metalness: .4 }))
  socket.position.y = .02
  const glass = new T.Mesh(new T.SphereGeometry(.045, 24, 16), new T.MeshStandardMaterial({
    color: 0xfff6e8, emissive: WARM, emissiveIntensity: 0, transparent: true, opacity: .55, roughness: .1
  }))
  glass.position.y = .085
  const filament = new T.Mesh(new T.TorusGeometry(.012, .0025, 6, 16, Math.PI), new T.MeshBasicMaterial({ color: 0x5a4a3a }))
  filament.position.y = .085
  const light = new T.PointLight(WARM, 0, 2.2, 1.6)
  light.position.y = .1
  group.add(socket, glass, filament, light)
  return { group, span: .1, glass, filament, light }
}

export function makeWire() {
  const group = new T.Group()
  const sleeve = new T.Mesh(new T.CylinderGeometry(.009, .009, .13, 10).rotateZ(Math.PI / 2), standard(0xd23b3b))
  sleeve.position.y = .012
  group.add(sleeve)
  for (const side of [-1, 1]) {
    const tip = new T.Mesh(new T.CylinderGeometry(.006, .006, .02, 8).rotateZ(Math.PI / 2), standard(0xc98a4a, { metalness: .9, roughness: .3 }))
    tip.position.set(side * .074, .012, 0)
    group.add(tip)
  }
  return { group, span: .16 }
}

export function makeMeter() {
  const group = new T.Group()
  const body = new T.Mesh(new T.BoxGeometry(.12, .045, .09), standard(0xf0b429, { roughness: .6 }))
  body.position.y = .0225
  const face = label('— A', { width: .1, height: .045, color: '#7fe0ff', background: '#050b16' })
  face.mesh.position.set(0, .046, -.005)
  const letter = label('A', { width: .03, height: .02, color: '#13243a', background: null })
  letter.mesh.position.set(0, .046, .033)
  group.add(body, face.mesh, letter.mesh)
  return { group, span: .12, face }
}
