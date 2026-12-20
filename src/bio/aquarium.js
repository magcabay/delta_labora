import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { glassy } from '../chem/kit.js'

const WATER = .185, RADIUS = .06, MOST = 90, FAST = .05
const TIPS = [[0, .135, 0], [-.026, .108, .014], [.024, .118, -.012]]

/** A stem with rings of small leaves, standing on the origin. */
function stem(height, bend) {
  const parts = [], at = y => bend * (y / height) ** 2, tint = new T.Color(), young = new T.Color('#b6e36a')
  const paint = (geometry, color) => {
    const points = geometry.attributes.position, colors = new Float32Array(points.count * 3)
    for (let i = 0; i < points.count; i++) color(i).toArray(colors, i * 3)
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    return geometry
  }
  const path = new T.CatmullRomCurve3([0, .35, .7, 1].map(t => new T.Vector3(at(t * height), t * height, 0)))
  parts.push(paint(new T.TubeGeometry(path, 12, .0019, 7).toNonIndexed(), () => tint.set('#5d8f3a')))
  // Whorls like those of waterweed: long leaves that hang below, short and pale ones that close at the tip.
  for (let y = .014, ring = 0; y < height; y += .0105 - y * .03, ring++) {
    const up = y / height, long = .0235 * (1 - up ** 4 * .62), wide = .0062 * (1 - up * .25)
    for (let i = 0; i < 5; i++) {
      const leaf = new T.PlaneGeometry(1, 1, 6, 2).rotateX(-Math.PI / 2), points = leaf.attributes.position
      for (let n = 0; n < points.count; n++) {
        const t = points.getX(n) + .5, side = points.getZ(n) * 2
        points.setXYZ(n, t * long, (t * .5 - t * t * (1.05 - up * .95)) * long * .8 + Math.abs(side) * wide * .22, side * wide * Math.sin(Math.PI * (.12 + t * .88)) ** .7 * .5)
      }
      leaf.computeVertexNormals()
      const flat = leaf.rotateZ(up ** 3 * .95).rotateY(i * Math.PI * .4 + ring * .63).translate(at(y), y, 0).toNonIndexed()
      parts.push(paint(flat, n => tint.set(n % 3 ? '#4fae45' : '#2f8a3c').lerp(young, up ** 2 * .8)))
    }
  }
  return mergeGeometries(parts)
}

/**
 * A glass of water with a water plant, a lamp on a ruler and a bowl of baking soda.
 * The lamp is a real light, so the plant gets brighter by itself when it comes nearer.
 */
export function createAquarium() {
  const group = new T.Group(), standard = (color, roughness = .6, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more })
  const put = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = !material.transparent
    parent.add(mesh)
    return mesh
  }
  const turned = points => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), 48)
  // The glass and its water.
  const glass = glassy(new T.MeshPhysicalMaterial({ color: 0xe2f1fa, transparent: true, opacity: .07, roughness: .04, clearcoat: 1, envMapIntensity: 2.2, side: T.DoubleSide, depthWrite: false }))
  const wall = put(group, turned([[0, 0], [RADIUS, 0], [RADIUS + .004, .006], [RADIUS + .004, .2], [RADIUS + .007, .203], [RADIUS + .001, .203], [RADIUS, .008], [0, .006]]), glass)
  const water = put(group, new T.CylinderGeometry(RADIUS - .001, RADIUS - .001, WATER, 48).translate(0, WATER / 2 + .007, 0), new T.MeshPhysicalMaterial({ color: 0x9fd6ea, transparent: true, opacity: .16, roughness: .05, depthWrite: false }))
  // The surface shows a bright edge where the water climbs the glass.
  const surface = put(group, new T.CircleGeometry(RADIUS - .001, 48).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ color: 0xd5f2fb, transparent: true, opacity: .3, roughness: .08, depthWrite: false, side: T.DoubleSide }), 0, WATER + .0075)
  const edge = put(group, new T.TorusGeometry(RADIUS - .0012, .0011, 8, 64).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0xf2fbff, transparent: true, opacity: .65, roughness: .1, depthWrite: false }), 0, WATER + .0078)
  surface.renderOrder = edge.renderOrder = 2
  // Millilitres on the glass.
  const scale = Object.assign(document.createElement('canvas'), { width: 256, height: 512 }), ink = scale.getContext('2d')
  ink.fillStyle = ink.strokeStyle = '#ffffff'
  ink.lineWidth = 5
  ink.font = '600 40px Inter, sans-serif'
  for (let i = 0; i < 9; i++) {
    const y = 490 - i * 56
    ink.strokeRect(20, y, i % 2 ? 44 : 84, 0)
    if (i % 2 === 0 && i) ink.fillText(i * 250, 118, y + 14)
  }
  const marking = new T.CanvasTexture(scale)
  marking.colorSpace = T.SRGBColorSpace
  put(group, new T.CylinderGeometry(RADIUS + .0046, RADIUS + .0046, .16, 24, 1, true, -.75, .8).translate(0, .1, 0), new T.MeshBasicMaterial({ map: marking, transparent: true, opacity: .8, depthWrite: false })).renderOrder = 4
  // Pebbles hold the stems.
  const stones = new T.InstancedMesh(new T.DodecahedronGeometry(1), standard(0xffffff, .85), 230), shade = new T.Color()
  for (let i = 0; i < 230; i++) {
    const far = Math.sqrt(i / 230) * (RADIUS - .006), a = i * 2.4, r = .0034 + i * 7 % 5 * .0006
    stones.setMatrixAt(i, new T.Matrix4().compose(new T.Vector3(Math.cos(a) * far, .0105 + i * 13 % 7 * .0011, Math.sin(a) * far), new T.Quaternion().setFromEuler(new T.Euler(i, i * 2, i * 3)), new T.Vector3(r * 1.2, r * .8, r)))
    stones.setColorAt(i, shade.set(['#c9b28c', '#a58f70', '#e0d2b4', '#8b8378', '#b9a48a'][i % 5]))
  }
  group.add(stones)
  water.renderOrder = 2
  wall.renderOrder = 3

  // The plant first lies in a dish.
  const plant = new T.Group(), green = standard(0xffffff, .5, { vertexColors: true, emissive: 0x2f8f2a, emissiveIntensity: 0, side: T.DoubleSide }), sway = { value: 0 }
  green.onBeforeCompile = shader => {
    shader.uniforms.sway = sway
    shader.vertexShader = 'uniform float sway;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.x += sin(sway * .9 + position.y * 22.) * position.y * .022;
      transformed.z += cos(sway * .7 + position.y * 17.) * position.y * .018;`)
  }
  TIPS.forEach(([x, y, z], i) => { put(plant, stem(y - .004, [.004, -.01, .009][i]), green, x * .5, 0, z) })
  const dish = put(group, turned([[0, .008], [.056, .008], [.066, .013], [.069, .013], [.058, 0], [0, 0]]), standard(0xf4f7f9, .25, { side: T.DoubleSide }))

  // The lamp stands on a ruler.
  const lamp = new T.Group(), dark = standard(0x2b343f, .45), bulb = standard(0xfff3cf, .4, { emissive: 0xffe6a0, emissiveIntensity: 0 })
  put(lamp, new T.CylinderGeometry(.034, .038, .012, 36), dark, .02, .012)
  put(lamp, new T.CylinderGeometry(.0045, .0045, .09, 12), dark, .02, .055)
  put(lamp, new T.CylinderGeometry(.024, .034, .05, 32).rotateZ(Math.PI / 2), standard(0x0070d1, .4), .025, .1)
  put(lamp, new T.CircleGeometry(.029, 32).rotateY(-Math.PI / 2), bulb, -.0015, .1).castShadow = false
  // Cooling ribs, a switch, and a red pointer that reads the ruler.
  for (let i = 0; i < 4; i++) put(lamp, new T.TorusGeometry(.0285 - i * .0016, .0016, 8, 36).rotateY(Math.PI / 2), dark, .018 + i * .009, .1)
  put(lamp, new T.TorusGeometry(.0335, .0022, 10, 44).rotateY(Math.PI / 2), standard(0xdfe7ee, .25, { metalness: .8 }), 0, .1)
  put(lamp, new T.SphereGeometry(.0075, 18, 12), dark, .02, .076)
  put(lamp, new T.CylinderGeometry(.005, .005, .004, 18), standard(0xe2483d, .35), .04, .02)
  put(lamp, new T.BoxGeometry(.0022, .003, .062), standard(0xe2483d, .4), 0, .008, .06).castShadow = false
  const beam = new T.SpotLight(0xfff0c8, 0, 1.2, .5, .6, 2)
  beam.position.set(-.004, .1, 0)
  beam.target.position.set(-1, .06, 0)
  const cone = put(group, new T.CylinderGeometry(.05, .028, 1, 40, 1, true).translate(0, .5, 0).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 0, .1)
  lamp.add(beam, beam.target)

  const marks = Object.assign(document.createElement('canvas'), { width: 1200, height: 130 }), pen = marks.getContext('2d')
  pen.fillStyle = '#f6f1df'
  pen.fillRect(0, 0, 1200, 130)
  pen.fillStyle = '#22303f'
  pen.textAlign = 'center'
  pen.font = '700 44px Inter, sans-serif'
  for (let cm = 0; cm <= 46; cm++) {
    const x = 30 + cm * 24.5
    pen.fillRect(x, 0, 3, cm % 5 ? 22 : 40)
    if (cm % 10 === 0) pen.fillText(cm, x + (cm ? 0 : 12), 92)
  }
  const print = new T.CanvasTexture(marks)
  print.colorSpace = T.SRGBColorSpace
  print.anisotropy = 8
  // 24.5 of 1200 pixels are one centimetre, so the strip is 1200 / 24.5 cm long and its zero is below the plant.
  const LONG = 12 / 24.5, ruler = put(group, new T.BoxGeometry(LONG, .005, .052), [dark, dark, new T.MeshStandardMaterial({ map: print, roughness: .6 }), dark, dark, dark], LONG / 2 - .3 / 24.5, .0025, .085)
  ruler.castShadow = false

  // Baking soda.
  const bowl = new T.Group(), white = standard(0xffffff, .95)
  put(bowl, turned([[0, 0], [.02, 0], [.038, .024], [.035, .024], [.018, .004], [0, .004]]), standard(0x7c93ab, .4, { side: T.DoubleSide }))
  const powder = put(bowl, new T.SphereGeometry(.03, 24, 12, 0, 7, 0, Math.PI / 2).scale(1, .45, 1), white, 0, .013)
  group.add(plant, lamp, bowl)

  const many = (count, geometry, material) => {
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.frustumCulled = false
    mesh.renderOrder = 1
    group.add(mesh)
    return mesh
  }
  const balls = many(MOST, new T.SphereGeometry(1, 10, 8), standard(0xffffff, .1, { emissive: 0xbfeaff, emissiveIntensity: .9 }))
  const grains = many(50, new T.SphereGeometry(.0017, 6, 4), white)
  const list = Array.from({ length: MOST }, () => ({ y: -1 })), matrix = new T.Matrix4(), size = new T.Vector3(), place = new T.Vector3(), still = new T.Quaternion()
  let next = 0, owed = 0, distance = .4

  const aquarium = {
    group, plant, lamp, bowl,
    /** Where things wait on the bench. */
    homes: { plant: new T.Vector3(.2, .018, .2), bowl: new T.Vector3(.38, 0, .2) },
    inside: new T.Vector3(0, .009, 0),
    on: false,
    /** Distance of the lamp in metres. */
    goal: .4,
    /** Bubbles a second; 0 while somebody else lets them out with emit(). */
    rate: 0,
    emit() {
      const [x, y, z] = TIPS[next % 3]
      Object.assign(list[next++ % MOST], { x, y: y + .006, z, r: .0034 + next * 7 % 5 * .0004, swing: next })
    },
    /** 0 to 1: the powder falls from the bowl into the water. */
    pour(t) {
      powder.scale.setScalar(Math.max(.001, 1 - t))
      for (let i = 0; i < 50; i++) {
        const own = t * 1.7 - i / 70, falls = own > 0 && own < 1
        matrix.makeTranslation(Math.sin(i * 5) * .018, falls ? .235 - own * own * .2 : -9, Math.cos(i * 3) * .014)
        grains.setMatrixAt(i, matrix)
      }
      grains.instanceMatrix.needsUpdate = true
    },
    reset() {
      for (const one of list) one.y = -1
      owed = aquarium.rate = 0
      aquarium.on = false
      aquarium.goal = distance = .4
      aquarium.pour(0)
      plant.position.copy(aquarium.homes.plant).x += .055
      plant.rotation.set(0, 0, Math.PI / 2)
      bowl.position.copy(aquarium.homes.bowl)
      bowl.rotation.set(0, 0, 0)
      dish.position.copy(aquarium.homes.plant).y = 0
    },
    update(dt, time) {
      sway.value = time
      distance += (aquarium.goal - distance) * (1 - Math.exp(-6 * dt))
      lamp.position.x = distance
      cone.scale.x = Math.max(.02, distance)
      cone.position.x = distance - .002
      const power = aquarium.on ? 1 : 0
      beam.intensity = power * .12
      bulb.emissiveIntensity = power * 3
      cone.material.opacity = power * .05
      green.emissiveIntensity = power * (.05 + Math.min(1, (.1 / distance) ** 2) * .5)
      for (owed += aquarium.rate * dt; owed >= 1; owed--) aquarium.emit()
      list.forEach((one, i) => {
        if (one.y > 0) one.y += FAST * dt
        if (one.y > WATER + .005) one.y = -1
        const shown = one.y > 0
        if (shown) place.set(one.x + Math.sin(time * 7 + one.swing) * .0025, one.y, one.z + Math.cos(time * 6 + one.swing * 2) * .0025)
        else place.set(0, -9, 0)
        balls.setMatrixAt(i, matrix.compose(place, still, size.setScalar(shown ? one.r : .001)))
      })
      balls.instanceMatrix.needsUpdate = true
    }
  }
  return aquarium
}
