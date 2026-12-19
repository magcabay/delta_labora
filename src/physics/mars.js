import * as T from 'three'
import { createPortal } from '../core/portal.js'
import { disposeTree } from '../core/room.js'
import { createSign } from '../core/sign.js'

const SKY = 0xc98a5e, FLAT = 16

/** Small repeatable random numbers, so Mars looks the same on every visit. */
function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

function dust(random, gray) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const pen = canvas.getContext('2d')
  if (gray) pen.filter = 'grayscale(1) brightness(1.5)'
  pen.fillStyle = '#a5532c'
  pen.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) {
    const shade = 120 + random() * 90
    pen.fillStyle = `rgba(${shade + 50}, ${shade * .55}, ${shade * .32}, ${.15 + random() * .35})`
    const size = random() ** 3 * 9 + 1
    pen.fillRect(random() * 256, random() * 256, size, size)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(40, 40)
  map.anisotropy = 8
  return map
}

/** Stars and the Earth, as seen from the Moon. */
function createMoonSky() {
  const group = new T.Group(), random = seeded(77), stars = new Float32Array(900 * 3), point = new T.Vector3()
  for (let i = 0; i < 900; i++) point.set(random() - .5, random() * .55 + .02, random() - .5).normalize().multiplyScalar(260).toArray(stars, i * 3)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(stars, 3))
  group.add(new T.Points(geometry, new T.PointsMaterial({ color: 0xffffff, size: 1.5, sizeAttenuation: false, fog: false })))
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), pen = canvas.getContext('2d')
  pen.fillStyle = '#1c5fb4'
  pen.fillRect(0, 0, 1024, 512)
  const blobs = (count, colors, size) => {
    for (let i = 0; i < count; i++) {
      const x = random() * 1024, y = 60 + random() * 390
      pen.fillStyle = colors[i % colors.length]
      for (let k = 0; k < 14; k++) {
        pen.beginPath()
        pen.ellipse(x + (random() - .5) * size * 2.4, y + (random() - .5) * size, size * (.2 + random() * .5), size * (.12 + random() * .3), random() * 3, 0, 7)
        pen.fill()
      }
    }
  }
  blobs(16, ['#3f8a4a', '#7d8f4d', '#a98f58'], 62)
  pen.filter = 'blur(3px)'
  blobs(46, ['#ffffff70', '#ffffff48'], 56)
  pen.fillStyle = '#f4faff'
  pen.fillRect(0, 0, 1024, 34)
  pen.fillRect(0, 478, 1024, 34)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const earth = new T.Mesh(new T.SphereGeometry(13, 48, 32), new T.MeshStandardMaterial({ map, roughness: .8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .25 }))
  earth.position.set(-105, 52, 22)
  earth.rotation.z = .4
  group.add(earth)
  group.visible = false
  return group
}

/**
 * The Mars surface around the drop tube: a flat landing area, hills, rocks, drifting dust,
 * the research base and a portal back to the laboratory.
 * @param {{x:number, z:number}} tube Where the drop tube stands
 */
export function createMars(tube) {
  const random = seeded(4207)
  const group = new T.Group()
  const bounds = { minX: -18, maxX: 18, minZ: -16, maxZ: 16, height: 14 }
  const colliders = []
  const rock = new T.MeshStandardMaterial({ color: 0x7a3a22, roughness: .95, flatShading: true })
  const metal = new T.MeshStandardMaterial({ color: 0xb8c4d2, metalness: .75, roughness: .3 })
  const glow = new T.MeshBasicMaterial({ color: new T.Color(0x45bdf7).multiplyScalar(1.8) })

  const ground = new T.PlaneGeometry(300, 300, 150, 150).rotateX(-Math.PI / 2)
  const points = ground.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i)
    const rise = T.MathUtils.smoothstep(Math.hypot(x, z), FLAT, FLAT + 45)
    const hills = Math.sin(x * .05 + 1) * Math.cos(z * .06) * 6 + Math.sin(x * .17 + z * .11) * 1.6 + Math.sin(x * .5) * Math.sin(z * .43) * .3
    points.setY(i, (hills + 3) * rise)
  }
  ground.computeVertexNormals()
  const soil = { mars: dust(random), moon: dust(seeded(99), true) }
  const floor = new T.Mesh(ground, new T.MeshStandardMaterial({ map: soil.mars, roughness: .97 }))
  floor.receiveShadow = true
  group.add(floor)

  for (let i = 0; i < 90; i++) {
    const angle = random() * Math.PI * 2, distance = FLAT + 2 + random() ** 1.5 * 70
    const size = .4 + random() ** 2 * 3
    const stone = new T.Mesh(new T.DodecahedronGeometry(size, 0), rock)
    stone.position.set(Math.cos(angle) * distance, size * .3, Math.sin(angle) * distance)
    stone.rotation.set(random() * 3, random() * 3, random() * 3)
    stone.scale.y = .5 + random() * .5
    stone.castShadow = stone.receiveShadow = true
    group.add(stone)
  }
  // Pebbles inside the walkable area are too small to block anyone.
  for (let i = 0; i < 40; i++) {
    const pebble = new T.Mesh(new T.DodecahedronGeometry(.06 + random() * .12, 0), rock)
    pebble.position.set((random() - .5) * 30, .03, (random() - .5) * 28)
    if (Math.hypot(pebble.position.x - tube.x, pebble.position.z - tube.z) < 2.5) continue
    group.add(pebble)
  }

  const pad = new T.Mesh(new T.CylinderGeometry(1.9, 2.05, .08, 64), metal)
  pad.position.set(tube.x, .04, tube.z)
  pad.receiveShadow = true
  const ring = new T.Mesh(new T.TorusGeometry(1.8, .02, 8, 96).rotateX(Math.PI / 2), glow)
  ring.position.set(tube.x, .085, tube.z)
  group.add(pad, ring)

  // Research base: a glass dome where Can works.
  const dome = new T.Mesh(new T.SphereGeometry(5, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshPhysicalMaterial({
    color: 0xd9ecff, transparent: true, opacity: .28, roughness: .1, metalness: .2, side: T.DoubleSide, depthWrite: false
  }))
  dome.position.set(9, 0, -24)
  const rim = new T.Mesh(new T.TorusGeometry(5, .18, 12, 80).rotateX(Math.PI / 2), metal)
  rim.position.copy(dome.position)
  const base = createSign('Mars Araştırma Üssü', { height: .45 })
  base.position.set(9, 6, -24)
  group.add(dome, rim, base)

  const sign = createSign(`Mars · g ölçüm alanı`, { height: .24 })
  sign.position.set(tube.x - 1.6, 2.1, tube.z + .3)
  group.add(sign)

  const portal = createPortal({ label: 'Fizik Laboratuvarı', color: 0x2f8fd0 })
  const door = { x: tube.x + 7.5, z: tube.z + 1.5, turn: -Math.PI / 2 }
  portal.root.position.set(door.x, 0, door.z)
  portal.root.rotation.y = door.turn
  group.add(portal.root)

  const sun = new T.DirectionalLight(0xffe1c4, 2.4)
  sun.position.set(14, 22, 10)
  sun.target.position.set(tube.x, 0, tube.z)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -.0004
  sun.shadow.normalBias = .03
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 70 })
  const air = new T.HemisphereLight(0xffcfa8, 0x6a2c16, 1.5)
  group.add(sun, sun.target, air)

  // Fine dust drifting in the thin air.
  const count = 700, specks = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    specks[i * 3] = (random() - .5) * 40
    specks[i * 3 + 1] = random() * 9
    specks[i * 3 + 2] = (random() - .5) * 40
  }
  const cloud = new T.BufferGeometry()
  cloud.setAttribute('position', new T.BufferAttribute(specks, 3))
  const motes = new T.Points(cloud, new T.PointsMaterial({ color: 0xf0b483, size: .05, transparent: true, opacity: .7, depthWrite: false }))
  group.add(motes)

  const moonSky = createMoonSky()
  group.add(moonSky)
  const skies = { mars: new T.Color(SKY), moon: new T.Color(0x03050a) }
  const fog = new T.Fog(SKY, 30, 170)
  let place = 'mars'

  return {
    group, bounds, colliders, portal,
    get sky() { return skies[place] },
    get fog() { return place === 'mars' ? fog : null },
    /** The same ground as the Moon: gray dust, black sky, hard sunlight and the Earth above. @param {"mars"|"moon"} next */
    become(next) {
      place = next
      const moon = next === 'moon'
      floor.material.map = soil[next]
      rock.color.set(moon ? 0x8b8d92 : 0x7a3a22)
      sun.color.set(moon ? 0xffffff : 0xffe1c4)
      sun.intensity = moon ? 3.4 : 2.4
      air.color.set(moon ? 0x9db4d6 : 0xffcfa8)
      air.groundColor.set(moon ? 0x34363c : 0x6a2c16)
      air.intensity = moon ? .55 : 1.5
      moonSky.visible = moon
      for (const part of [dome, rim, base, sign, portal.root, motes]) part.visible = !moon
    },
    /** Where to stand to use the portal. */
    door: { x: door.x - 1.7, z: door.z },
    update(dt) {
      portal.update(dt)
      const position = cloud.attributes.position
      for (let i = 0; i < count; i++) {
        let x = position.getX(i) + dt * .45, y = position.getY(i) + Math.sin(i + x) * dt * .05
        if (x > 20) x -= 40
        position.setXY(i, x, y)
      }
      position.needsUpdate = true
    },
    dispose: () => disposeTree(group)
  }
}
