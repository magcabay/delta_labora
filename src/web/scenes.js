// The 3D pictures of the site: the laboratory bench of the first screen, and Can alone.
import * as T from 'three'
import { createCan } from '../core/can.js'
import { loadKit } from '../chem/kit.js'
import { createEarth } from '../planet/earth.js'
import { still } from './dom.js'

const TURN = Math.PI * 2 / 60 // The Earth needs 60 seconds for one turn.
const CYAN = 0x22d3ee, SUN = new T.Vector3(-.75, .55, .8)
const ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3

/** Our own shaders are written for the bloom of the laboratory; here they go straight to the screen. */
function toScreen(root) {
  root.traverse(({ material }) => {
    if (material?.isShaderMaterial) material.fragmentShader = material.fragmentShader.replace(/\}\s*$/, '#include <colorspace_fragment>\n}')
  })
  return root
}
const glow = (color, opacity, extra = {}) => new T.MeshBasicMaterial({ color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false, ...extra })

/** Picture made in code, for soft edges and light. */
function paint(width, height, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  draw(canvas.getContext('2d'))
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

function createSatellite() {
  const root = new T.Group()
  const foil = new T.MeshStandardMaterial({ color: 0xd9a441, metalness: .85, roughness: .32 }), steel = new T.MeshStandardMaterial({ color: 0xdfe6ee, metalness: .7, roughness: .3 })
  const cells = paint(128, 64, pen => {
    pen.fillStyle = '#16306b'
    pen.fillRect(0, 0, 128, 64)
    pen.strokeStyle = '#7fa4e8'
    pen.lineWidth = 2
    for (let x = 0; x <= 128; x += 16) { pen.moveTo(x, 0); pen.lineTo(x, 64) }
    for (let y = 0; y <= 64; y += 32) { pen.moveTo(0, y); pen.lineTo(128, y) }
    pen.stroke()
  })
  const panel = new T.MeshStandardMaterial({ map: cells, metalness: .4, roughness: .3, emissive: 0x16306b, emissiveIntensity: .35 })
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    root.add(mesh)
    return mesh
  }
  add(new T.BoxGeometry(.05, .05, .07), foil)
  for (const side of [-1, 1]) {
    add(new T.BoxGeometry(.13, .003, .052), panel, side * .105)
    add(new T.CylinderGeometry(.003, .003, .05), steel, side * .035).rotation.z = Math.PI / 2
  }
  add(new T.SphereGeometry(.026, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), new T.MeshStandardMaterial({ color: 0xf2f5f9, side: T.DoubleSide, roughness: .4 }), 0, -.05, 0)
  return root
}

/** Holographic Earth over its projector, with the satellite on its orbit. power: 0 (off) to 1. */
function createHologram(radius) {
  const root = new T.Group(), globe = new T.Group(), earth = createEarth(radius, SUN)
  toScreen(earth.group)
  // Light lines of the projector over the real surface.
  const lines = new T.Mesh(new T.SphereGeometry(radius * 1.012, 64, 48), new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, power: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 n, v, p; void main() { p = position; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `
      varying vec3 n, v, p; uniform float time, power;
      void main() {
        float rim = pow(1. - max(0., dot(n, v)), 3.);
        float scan = smoothstep(.985, 1., sin(p.y * 4. - time * .9)) * .35 + (.5 + .5 * sin(p.y * 150.)) * .035;
        gl_FragColor = vec4(vec3(.13, .83, .93) * (rim * .75 + scan) * power, 1.);
        #include <colorspace_fragment>
      }`
  }))
  globe.add(earth.group, lines)
  globe.rotation.z = -.36 // Tilt of the axis.
  const orbit = new T.Group(), far = radius * 1.5, trail = new T.Mesh(new T.TorusGeometry(far, .0035, 8, 220), new T.ShaderMaterial({
    uniforms: { head: { value: 0 }, power: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec2 p; uniform float head, power;
      void main() {
        float behind = mod(head - atan(p.y, p.x), 6.2831853) / 6.2831853;
        gl_FragColor = vec4(vec3(.35, .85, 1.) * (.22 + .9 * pow(1. - behind, 7.)) * power, 1.);
        #include <colorspace_fragment>
      }`
  }))
  const satellite = createSatellite()
  satellite.scale.setScalar(radius * 1.9)
  orbit.add(trail, satellite)
  orbit.rotation.set(-1.18, .3, 0)
  root.add(globe, orbit)
  let angle = 2.4, time = 0, power = 1
  return {
    root,
    set power(value) {
      power = value
      root.scale.setScalar(.82 + .18 * value)
      root.visible = value > .01
      lines.material.uniforms.power.value = value
      trail.material.uniforms.power.value = value
    },
    get power() { return power },
    update(dt) {
      time += dt
      earth.update(dt) // Turns the surface slowly and moves the clouds on their own.
      earth.group.rotation.y += dt * (TURN - .015)
      lines.material.uniforms.time.value = time
      angle = (angle + dt * .42) % (Math.PI * 2)
      trail.material.uniforms.head.value = angle
      satellite.position.set(Math.cos(angle) * far, Math.sin(angle) * far, 0)
      satellite.rotation.z = angle
    }
  }
}

/** Glass prism that splits a white beam. The colours leave in the right order: red bends least. */
function createPrism() {
  const root = new T.Group(), size = .2, shape = new T.Shape([0, 1, 2].map(i => new T.Vector2(Math.sin(i * Math.PI * 2 / 3) * size, Math.cos(i * Math.PI * 2 / 3) * size)))
  const glass = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .26, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }),
    new T.MeshPhysicalMaterial({ color: 0xcfe9ff, transparent: true, opacity: .3, roughness: .03, metalness: .05, clearcoat: 1, envMapIntensity: 3, side: T.DoubleSide, depthWrite: false }))
  glass.position.z = -.13
  const edges = new T.LineSegments(new T.EdgesGeometry(glass.geometry, 30), new T.LineBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: .55 }))
  edges.position.copy(glass.position)
  root.add(glass, edges)
  const strip = (points, color, opacity) => {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    geometry.setIndex([0, 1, 2, 0, 2, 3])
    const fade = new T.Color(color)
    geometry.setAttribute('color', new T.Float32BufferAttribute([fade.r, fade.g, fade.b, 1, fade.r, fade.g, fade.b, 1, fade.r, fade.g, fade.b, 0, fade.r, fade.g, fade.b, 0], 4))
    const mesh = new T.Mesh(geometry, glow(0xffffff, opacity, { vertexColors: true }))
    root.add(mesh)
    return mesh
  }
  const beams = [strip([[-.07, .028, .02], [-.07, .012, .02], [-1.05, -.13, .02], [-1.05, -.114, .02]], 0xffffff, 1)]
  const colors = [0xff3b30, 0xff9500, 0xffe14d, 0x34d95f, 0x29c5f6, 0x3f6bff, 0x9b4dff]
  colors.forEach((color, i) => {
    const a = .03 - i * .0035, top = .12 - i * .062
    beams.push(strip([[.075, a, .02], [.075, a - .0045, .02], [1.15, top - .062, .02], [1.15, top, .02]], color, .75))
  })
  beams.push(strip([[-.07, .028, .02], [-.07, .012, .02], [.078, .008, .02], [.078, .03, .02]], 0xdff3ff, .5))
  return { root, beams }
}

function createDust(count) {
  const places = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) places.set([(Math.random() - .5) * 5, Math.random() * 2.6, (Math.random() - .6) * 3], i * 3)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(places, 3))
  const dot = paint(32, 32, pen => {
    const soft = pen.createRadialGradient(16, 16, 0, 16, 16, 16)
    soft.addColorStop(0, '#fff')
    soft.addColorStop(1, '#fff0')
    pen.fillStyle = soft
    pen.fillRect(0, 0, 32, 32)
  })
  return new T.Points(geometry, new T.PointsMaterial({ map: dot, color: 0x9fd8ff, size: .022, transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending }))
}

/** Follows Can on the screen: `place(x, y, size)` in pixels of the host. */
function tracker(stage, can, place) {
  const at = new T.Vector3(), edge = new T.Vector3()
  return () => {
    const { width, height } = stage.size
    can.root.getWorldPosition(at)
    edge.copy(at).y += .62 * can.root.scale.y
    at.project(stage.camera)
    edge.project(stage.camera)
    place((at.x + 1) / 2 * width, (1 - at.y) / 2 * height, Math.abs(edge.y - at.y) / 2 * height * 2)
  }
}

/** Can's small life on the site: moods that pass, a wave, a talking mouth. */
function createActor(can) {
  let rest = 'happy', timer
  return {
    mood(name, seconds = 0) {
      clearTimeout(timer)
      can.setMood(name)
      if (seconds) timer = setTimeout(() => can.setMood(rest), seconds * 1000)
      else rest = name
      if (still()) for (let i = 0; i < 12; i++) can.update(.1) // The arms take their place at once.
    },
    wave: seconds => can.wave(seconds),
    talk(on) { can.talking = on }
  }
}

/**
 * The bench of the first screen: hologram, prism, glassware and Can.
 * @param {object} options
 * @param {'hero'|'auth'} [options.kind] auth shows only the Earth and Can
 * @param {(actor: object) => void} [options.onCan]
 * @param {(x: number, y: number, size: number) => void} [options.place]
 */
export const benchScene = ({ kind = 'hero', onCan = () => {}, place = () => {} } = {}) => async stage => {
  const { scene, camera, light } = stage, hero = kind === 'hero', world = new T.Group()
  scene.add(world)
  scene.environmentIntensity = .42
  const key = new T.DirectionalLight(0xeaf3ff, 2.1)
  key.position.set(-3, 4, 4)
  const rim = new T.DirectionalLight(0x5aa8ff, 1.6)
  rim.position.set(4, 2, -3)
  const lamp = new T.PointLight(CYAN, 2.2, 3.4)
  lamp.position.set(0, .35, .5)
  scene.add(key, rim, lamp)

  // The bench fades into the page, so there is no edge between the picture and the text.
  const bench = new T.Mesh(new T.CircleGeometry(3.4, 64), new T.MeshStandardMaterial({
    color: 0x0f2748, roughness: .3, metalness: .35, transparent: true,
    alphaMap: paint(256, 256, pen => {
      const soft = pen.createRadialGradient(128, 128, 20, 128, 128, 128)
      soft.addColorStop(0, '#fff')
      soft.addColorStop(.45, '#888')
      soft.addColorStop(1, '#000')
      pen.fillStyle = soft
      pen.fillRect(0, 0, 256, 256)
    })
  }))
  bench.rotation.x = -Math.PI / 2
  world.add(bench)

  const radius = hero ? .6 : .66, hologram = createHologram(radius), height = hero ? 1.18 : 1.2
  hologram.root.position.set(0, height, 0)
  const metal = new T.MeshStandardMaterial({ color: 0x1d2c44, metalness: .8, roughness: .3 })
  const foot = new T.Mesh(new T.CylinderGeometry(.4, .46, .09, 64), metal)
  foot.position.y = .045
  const ring = new T.Mesh(new T.TorusGeometry(.33, .011, 12, 72), glow(CYAN, 1))
  ring.rotation.x = Math.PI / 2
  ring.position.y = .095
  const cone = new T.Mesh(new T.CylinderGeometry(radius * .96, .3, height - .1, 64, 1, true), new T.ShaderMaterial({
    uniforms: { power: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'varying float h; varying vec3 n, v; void main() { h = uv.y; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying float h; varying vec3 n, v; uniform float power; void main() { gl_FragColor = vec4(.1, .7, 1., pow(max(0., 1. - h), 1.7) * (.25 + .5 * pow(abs(dot(n, v)), 1.5)) * power * .38); }'
  }))
  cone.position.y = .1 + (height - .1) / 2
  world.add(hologram.root, foot, ring, cone)

  const can = createCan()
  can.root.scale.setScalar(hero ? .72 : .66)
  world.add(can.root)
  const home = hero ? new T.Vector3(1.22, .74, .55) : new T.Vector3(.86, .72, .7), actor = createActor(can)

  let prism = null
  if (hero) {
    prism = createPrism()
    prism.root.position.set(-.82, .125, .78)
    prism.root.rotation.y = .12
    world.add(prism.root)
    // The same glassware as in the chemistry laboratory. The bench works without it, so it may come later.
    loadKit().then(kit => {
      const put = (scale, names, x, z, turn = 0) => {
        const piece = kit.piece(scale, ...names)
        piece.position.set(x, 0, z)
        piece.rotation.y = turn
        world.add(piece)
      }
      put(2.2, ['beaker_large'], -1.12, -.28, .4)
      put(2.5, ['bottle_clear_a', 'bottle_content_a', 'bottle_clear_lid'], -.76, -.62)
      put(2.5, ['bottle_clear_b', 'bottle_content_b', 'bottle_clear_b_cork'], 1.72, -.42)
      if (!light) {
        put(2.4, ['bottle_dark_a', 'bottle_dark_a_lid'], -1.52, -.66)
        put(2.3, ['bottle_clear_d', 'bottle_content_d', 'bottle_clear_d_cork'], 1.34, -.78)
        put(2, ['beaker_med'], .82, -.5)
      }
    }).catch(() => {})
  }
  const dust = light ? null : createDust(70)
  if (dust) world.add(dust)

  const look = new T.Vector3(), eye = new T.Vector3(), follow = tracker(stage, can, place), gaze = { x: 0, y: 0 }
  let time = still() ? 9 : 0, distance = 6, shift = 0
  can.wave(still() ? 0 : 3.4)
  onCan(actor)
  return {
    resize(aspect) {
      // Wide: the bench stands on the right of the text. Narrow: it fills its own box.
      const wide = hero && stage.host.dataset.layout === 'wide'
      distance = wide ? Math.max(6.1, 6.1 * 1.65 / Math.max(1, aspect)) : Math.max(5.2, 5.4 / Math.min(1.25, aspect) * (hero ? 1.08 : .95))
      shift = wide ? -Math.min(1.28, .74 * aspect) : 0
      // Keep Can's waving hand and the entire greeting button inside the camera.
      const halfWidth = Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * aspect
      distance = Math.max(distance, home.z + .12 + (home.x - shift + .56) / halfWidth)
    },
    update(dt, pointer) {
      time += dt
      const power = ease((time - .15) / .95)
      hologram.power = power
      cone.material.uniforms.power.value = power * (.94 + Math.sin(time * 2.1) * .06)
      ring.material.opacity = power
      lamp.intensity = 2.2 * power
      if (prism) for (const beam of prism.beams) beam.visible = power > .5
      hologram.update(dt)
      const arrive = ease((time - .3) / 1.1)
      can.root.position.set(home.x + (1 - arrive) * .7, home.y + (1 - arrive) * .35 + Math.sin(time * .8) * .018, home.z)
      gaze.x = T.MathUtils.damp(gaze.x, pointer.x, 4, dt)
      gaze.y = T.MathUtils.damp(gaze.y, pointer.y, 4, dt)
      // At most 2.5 degrees around the bench.
      const turn = gaze.x * .044, lift = .1 - gaze.y * .02
      eye.set(Math.sin(turn) * distance, 1.05 + Math.sin(lift) * distance, Math.cos(turn) * distance)
      look.set(shift, hero ? .93 : .98, 0)
      camera.position.copy(eye).x += shift
      camera.lookAt(look)
      camera.updateMatrixWorld()
      can.update(dt, look.set(home.x * .4 + gaze.x * 1.5 + shift * .6, 1, 4))
      if (dust) {
        dust.rotation.y = Math.sin(time * .05) * .12
        dust.position.y = Math.sin(time * .11) * .06
      }
      follow()
    }
  }
}

/** Can alone, large, for the conversation. */
export const canScene = ({ onCan = () => {}, place = () => {} } = {}) => async stage => {
  const { scene, camera } = stage
  scene.environmentIntensity = .6
  const key = new T.DirectionalLight(0xffffff, 2.2), rim = new T.DirectionalLight(0x4aa3ff, 2.4)
  key.position.set(-2, 3, 4)
  rim.position.set(3, 1.5, -3)
  const can = createCan(), disc = new T.Mesh(new T.RingGeometry(.4, .412, 96), glow(CYAN, .5)), wide = new T.Mesh(new T.RingGeometry(.62, .625, 96), glow(CYAN, .22))
  for (const ring of [disc, wide]) {
    ring.rotation.x = -Math.PI / 2
    ring.position.y = -.82
  }
  scene.add(key, rim, can.root, disc, wide)
  const look = new T.Vector3(), follow = tracker(stage, can, place)
  let distance = 3.4
  onCan(createActor(can))
  return {
    resize(aspect) { distance = 3.5 / Math.min(1, aspect) },
    update(dt, pointer) {
      camera.position.set(0, .12, distance)
      camera.lookAt(0, -.1, 0)
      camera.updateMatrixWorld()
      can.update(dt, look.set(pointer.x * 1.1, 0, 3))
      follow()
    }
  }
}
