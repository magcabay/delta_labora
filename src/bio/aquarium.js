import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const WATER = .185, RADIUS = .06, MOST = 90, FAST = .05
const TIPS = [[0, .135, 0], [-.026, .108, .014], [.024, .118, -.012]]

/** A stem with rings of small leaves, standing on the origin. */
function stem(height, bend) {
  const parts = [], at = y => bend * (y / height) ** 2
  const path = new T.CatmullRomCurve3([0, .35, .7, 1].map(t => new T.Vector3(at(t * height), t * height, 0)))
  parts.push(new T.TubeGeometry(path, 12, .0022, 7).toNonIndexed())
  for (let y = .012; y < height - .006; y += .0085) for (let i = 0; i < 4; i++) {
    const leaf = new T.SphereGeometry(1, 8, 6).scale(.013, .0014, .0042).translate(.013, 0, 0).rotateZ(.35).rotateY(i * Math.PI / 2 + y * 90)
    parts.push(leaf.translate(at(y), y, 0).toNonIndexed())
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
  const glass = new T.MeshPhysicalMaterial({ color: 0xe2f1fa, transparent: true, opacity: .1, roughness: .04, clearcoat: 1, envMapIntensity: 2.2, side: T.DoubleSide, depthWrite: false })
  const wall = put(group, turned([[0, 0], [RADIUS, 0], [RADIUS + .004, .006], [RADIUS + .004, .2], [RADIUS + .007, .203], [RADIUS + .001, .203], [RADIUS, .008], [0, .006]]), glass)
  const water = put(group, new T.CylinderGeometry(RADIUS - .001, RADIUS - .001, WATER, 48).translate(0, WATER / 2 + .007, 0), new T.MeshPhysicalMaterial({ color: 0x9fd6ea, transparent: true, opacity: .16, roughness: .05, depthWrite: false }))
  water.renderOrder = 2
  wall.renderOrder = 3

  // The plant first lies in a dish.
  const plant = new T.Group(), green = standard(0x3fa648, .55, { emissive: 0x2f8f2a, emissiveIntensity: 0, side: T.DoubleSide })
  TIPS.forEach(([x, y, z], i) => { put(plant, stem(y - .004, [.004, -.01, .009][i]), green, x * .5, 0, z) })
  const dish = put(group, new T.CylinderGeometry(.075, .062, .014, 40).translate(0, .007, 0), standard(0x7f93a6, .4))

  // The lamp stands on a ruler.
  const lamp = new T.Group(), dark = standard(0x2b343f, .45), bulb = standard(0xfff3cf, .4, { emissive: 0xffe6a0, emissiveIntensity: 0 })
  put(lamp, new T.CylinderGeometry(.034, .038, .012, 36), dark, .02, .012)
  put(lamp, new T.CylinderGeometry(.0045, .0045, .09, 12), dark, .02, .055)
  put(lamp, new T.CylinderGeometry(.024, .034, .05, 32).rotateZ(Math.PI / 2), standard(0x0070d1, .4), .025, .1)
  put(lamp, new T.CircleGeometry(.029, 32).rotateY(-Math.PI / 2), bulb, -.0015, .1).castShadow = false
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
      distance += (aquarium.goal - distance) * (1 - Math.exp(-6 * dt))
      lamp.position.x = distance
      cone.scale.x = Math.max(.02, distance)
      cone.position.x = distance - .002
      const power = aquarium.on ? 1 : 0
      beam.intensity = power * .12
      bulb.emissiveIntensity = power * 3
      cone.material.opacity = power * .07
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
