import * as T from 'three'
import { createPortal } from '../core/portal.js'
import { disposeTree } from '../core/room.js'
import { createSign } from '../core/sign.js'

const FLAT = 16
// Late afternoon on Mars: a butterscotch sky, darker overhead, and a low sun with the faint blue
// glow that Martian dust gives the sun. The fog is the horizon colour, so far hills melt into the sky.
const HORIZON = 0xe2ab82, ZENITH = 0x8c4f36, SUN = 0xffe0b8, AUREOLE = 0xa9c8e8
const SUN_DIRECTION = new T.Vector3(-.43, .17, -.89).normalize() // Low, behind the tube and left of it in the experiment view

/** Small repeatable random numbers, so Mars looks the same on every visit. */
function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

/** Soft sand: blurred blots and fine grains, repeated over the edges so the tile wraps. Gray for the Moon. */
function dust(random, gray) {
  const SIZE = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const pen = canvas.getContext('2d')
  if (gray) pen.filter = 'grayscale(1) brightness(1.5)'
  pen.fillStyle = '#a9592f'
  pen.fillRect(0, 0, SIZE, SIZE)
  const blot = (x, y, radius, color) => {
    for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) {
      const cx = x + dx, cy = y + dy
      if (cx + radius < 0 || cx - radius > SIZE || cy + radius < 0 || cy - radius > SIZE) continue
      const fade = pen.createRadialGradient(cx, cy, 0, cx, cy, radius)
      fade.addColorStop(0, color)
      fade.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'))
      pen.fillStyle = fade
      pen.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)
    }
  }
  // Broad light and dark patches, then small grains, all with soft edges.
  for (let i = 0; i < 70; i++) {
    const light = random() < .5
    blot(random() * SIZE, random() * SIZE, 30 + random() * 90, light ? `rgba(214, 138, 92, ${.18 + random() * .2})` : `rgba(120, 52, 28, ${.15 + random() * .2})`)
  }
  for (let i = 0; i < 1400; i++) {
    const shade = random()
    blot(random() * SIZE, random() * SIZE, 1.5 + random() ** 3 * 5, shade < .5 ? `rgba(92, 40, 22, ${.2 + random() * .3})` : `rgba(232, 164, 116, ${.2 + random() * .3})`)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(30, 30)
  map.anisotropy = 8
  return map
}

/** Sky dome: horizon to zenith, the sun's glow and its disc. Drawn behind everything, without fog. */
function sky() {
  const material = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {
      horizon: { value: new T.Color(HORIZON) }, zenith: { value: new T.Color(ZENITH) },
      sun: { value: new T.Color(SUN) }, aureole: { value: new T.Color(AUREOLE) },
      sunDirection: { value: SUN_DIRECTION }
    },
    vertexShader: `
      varying vec3 view;
      void main() {
        view = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 view;
      uniform vec3 horizon, zenith, sun, aureole, sunDirection;
      void main() {
        vec3 dir = normalize(view);
        vec3 color = mix(horizon, zenith, pow(smoothstep(-.02, .7, dir.y), .8));
        float toward = max(dot(dir, sunDirection), 0.);
        color = mix(color, aureole, pow(toward, 40.) * .45);
        color += sun * (pow(toward, 6.) * .28 + pow(toward, 300.) * .9 + smoothstep(.9993, .9996, toward) * 3.);
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const dome = new T.Mesh(new T.SphereGeometry(400, 48, 24), material)
  dome.renderOrder = -1
  dome.frustumCulled = false
  return dome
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
  // Wide, slow changes of colour break the repeat of the sand: darker hollows, paler crests.
  const tint = new Float32Array(points.count * 3), shade = new T.Color()
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i)
    const swell = Math.sin(x * .045 + z * .03) * .5 + Math.sin(x * .013 - z * .021 + 2) * .5
    shade.setRGB(1, .93 + swell * .05, .88 + swell * .08).multiplyScalar(.9 + swell * .1 + points.getY(i) * .012)
    tint.set([shade.r, shade.g, shade.b], i * 3)
  }
  ground.setAttribute('color', new T.BufferAttribute(tint, 3))
  const soil = { mars: dust(random), moon: dust(seeded(99), true) }
  const floor = new T.Mesh(ground, new T.MeshStandardMaterial({ map: soil.mars, roughness: .97, vertexColors: true }))
  floor.receiveShadow = true
  const marsSky = sky()
  group.add(floor, marsSky)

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

  // Low sun from the sky's bright spot: long shadows reach across the landing area.
  const sun = new T.DirectionalLight(0xffd3a6, 2.7)
  sun.target.position.set(tube.x + 2, 0, tube.z + 8) // Shadows run toward the camera
  sun.position.copy(sun.target.position).addScaledVector(SUN_DIRECTION, 60)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -.0004
  sun.shadow.normalBias = .04
  sun.shadow.radius = 3
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 22, bottom: -22, near: 1, far: 130 })
  const air = new T.HemisphereLight(0xf4c09a, 0x5a2414, 1.25)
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
  const skies = { mars: new T.Color(HORIZON), moon: new T.Color(0x03050a) }
  const fog = new T.Fog(HORIZON, 30, 170)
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
      floor.material.vertexColors = !moon // The warm swells belong to Mars.
      floor.material.needsUpdate = true
      sun.color.set(moon ? 0xffffff : 0xffd3a6)
      sun.intensity = moon ? 3.4 : 2.7
      air.color.set(moon ? 0x9db4d6 : 0xf4c09a)
      air.groundColor.set(moon ? 0x34363c : 0x5a2414)
      air.intensity = moon ? .55 : 1.25
      moonSky.visible = moon
      marsSky.visible = !moon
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
