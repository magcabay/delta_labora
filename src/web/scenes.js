// The 3D pictures of the site: the laboratory bench of the first screen, and Can alone.
import * as T from 'three'
import { createCan } from '../core/can.js'
import { createEarth } from '../planet/earth.js'
import { createStage } from './stage.js'
import { still } from './dom.js'

const TURN = Math.PI * 2 / 60 // The Earth needs 60 seconds for one turn.
const CYAN = 0x22d3ee, SUN = new T.Vector3(-.86, .55, .38)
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
  // Fade the atmosphere to transparency at the edge of the WebGL canvas.
  const air = earth.group.children[1].material
  air.blending = T.NormalBlending
  air.fragmentShader = air.fragmentShader.replace('vec3(.2, .5, 1.) * glow * .95, 1.', 'vec3(.16, .53, 1.), glow * .87')
  earth.group.rotation.y = -1.72
  // Light lines of the projector over the real surface.
  const lines = new T.Mesh(new T.SphereGeometry(radius * 1.012, 64, 48), new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, power: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 n, v, p; void main() { p = position; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `
      varying vec3 n, v, p; uniform float time, power;
      void main() {
        float rim = pow(1. - max(0., dot(n, v)), 3.);
        float scan = smoothstep(.996, 1., sin(p.y * 4. - time * .9)) * .022;
        gl_FragColor = vec4(vec3(.13, .83, .93) * (rim * .22 + scan) * power, 1.);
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
  let angle = 2.97, time = 0, power = 1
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

// A graduated optical table and a pair of laboratory flasks. Static geometry is shared between frames.
function instruments(world, light) {
  const metal = new T.MeshStandardMaterial({ color: 0x193855, metalness: .72, roughness: .28 })
  function mesh(parent, geometry, material, x, y, z) {
    const item = new T.Mesh(geometry, material)
    item.position.set(x, y, z)
    parent.add(item)
    return item
  }
  const surface = paint(1024, 1024, ctx => {
    ctx.translate(512, 512)
    ctx.fillStyle = '#0a1c32'
    ctx.fillRect(-512, -512, 1024, 1024)
    ctx.strokeStyle = '#274463'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    for (let i = -500; i <= 500; i += 40) {
      ctx.moveTo(i, -512); ctx.lineTo(i, 512)
      ctx.moveTo(-512, i); ctx.lineTo(512, i)
    }
    ctx.stroke()
    for (const radius of [171, 186, 447, 490, 508]) {
      ctx.beginPath()
      ctx.arc(0, 0, radius, 0, Math.PI * 2)
      ctx.strokeStyle = radius === 490 ? '#559cc9' : '#33638c'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    for (let i = 0; i < 180; i++) {
      ctx.rotate(Math.PI / 90)
      ctx.fillStyle = i % 5 ? '#4681a6' : '#97d8fa'
      ctx.fillRect(-1, 454, 2, i % 5 ? 13 : 26)
    }
  })
  surface.colorSpace = T.SRGBColorSpace
  surface.anisotropy = light ? 2 : 8
  const base = mesh(world, new T.CylinderGeometry(1.66, 1.61, .092, 128), metal, 0, -.052, 0)
  base.scale.z = .79
  const top = mesh(world, new T.CircleGeometry(1.66, 128), new T.MeshBasicMaterial({ map: surface, toneMapped: false }), 0, -.004, 0)
  top.rotation.x = -Math.PI / 2
  top.scale.y = .79
  const rim = mesh(world, new T.TorusGeometry(1.657, .004, 6, 128), new T.MeshBasicMaterial({ color: 0x4289b5 }), 0, -.013, 0)
  rim.rotation.x = -Math.PI / 2
  rim.scale.y = .79
  const glass = new T.MeshPhysicalMaterial({ color: 0xb8e9ff, metalness: .18, roughness: .09, clearcoat: 1, transparent: true, opacity: .32, depthWrite: false, side: T.DoubleSide })
  const line = new T.MeshBasicMaterial({ color: 0xc7efff, transparent: true, opacity: .69 })
  function bottle(x, z, size, tint, tall) {
    const group = new T.Group()
    world.add(group)
    group.position.set(x, 0, z)
    group.scale.setScalar(size)
    const lathe = (profile, mat) => mesh(group, new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), light ? 28 : 56), mat, 0, 0, 0)
    const neck = tall ? .056 : .15
    const profile = tall ? [[.14, .01], [.16, .03], [.16, .06], [.056, .33], [.056, .47]] : [[.14, .01], [.15, .02], [.15, .35]]
    lathe(profile, glass)
    const fill = tall ? .18 : .16
    const liquid = new T.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: .36, roughness: .16, transparent: true, opacity: .88 })
    lathe([[0,.012],[.135,.012],[.148,.03],[.148,.06],[tall ? .106 : .148,fill],[0,fill]], liquid)
    for (const [radius, y] of [[neck, tall ? .47 : .35],[.144,.014],[tall ? .106 : .148,fill]]) {
      mesh(group, new T.TorusGeometry(radius, .004, 8, 48), line, 0, y, 0).rotation.x = Math.PI / 2
    }
    for (let i = 0; i < 7; i++) {
      const y = .07 + .035 * i, radius = tall ? .16 - (y - .06) * .38 : .15
      mesh(group, new T.BoxGeometry(i % 2 ? .027 : .054, .004, .003), line, 0, y, radius + .003)
    }
  }
  bottle(-1.16, -.14, 1.42, 0x1474eb, true)
  bottle(-.82, -.22, .9, 0x19bdb8, false)
  bottle(1.03, .52, .93, 0x8163e5, false)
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
  if (!hero) {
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
  }

  const radius = hero ? .735 : .66, hologram = createHologram(radius), height = hero ? 1.32 : 1.2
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
  can.root.scale.setScalar(hero ? .81 : .66)
  world.add(can.root)
  const home = hero ? new T.Vector3(1.13, 1.01, .44) : new T.Vector3(.86, .72, .7), actor = createActor(can)

  let prism = null
  if (hero) {
    prism = createPrism()
    prism.root.position.set(-.66, .155, .76)
    prism.root.scale.setScalar(1.22)
    prism.root.rotation.y = .12
    world.add(prism.root)
    instruments(world, light)
  }
  const dust = light ? null : createDust(110)
  if (dust) world.add(dust)

  const look = new T.Vector3(), eye = new T.Vector3(), follow = tracker(stage, can, place), gaze = { x: 0, y: 0 }
  let time = still() ? 9 : 0, distance = 6, shift = 0
  can.wave(still() ? 0 : 3.4)
  onCan(actor)
  return {
    resize(aspect) {
      // Wide: the bench stands on the right of the text. Narrow: it fills its own box.
      const wide = hero && stage.host.dataset.layout === 'wide'
      distance = hero ? (wide ? 6.08 : 5.98) : 5.2
      shift = wide ? -.08 : 0
      // Keep Can's waving hand and the entire greeting button inside the camera.
      const halfWidth = Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * aspect
      distance = Math.max(distance, home.z + .12 + (home.x - shift + .68) / halfWidth)
    },
    update(dt, pointer) {
      time = still() ? Math.max(time, 1.4) : time + dt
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
      const turn = gaze.x * .044, lift = .145 - gaze.y * .02
      eye.set(Math.sin(turn) * distance, 1.05 + Math.sin(lift) * distance, Math.cos(turn) * distance)
      look.set(shift, hero ? .95 : .98, 0)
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
export const canScene = ({ onCan = () => {}, place = () => {}, close = false } = {}) => async stage => {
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
  disc.visible = wide.visible = !close
  scene.add(key, rim, can.root, disc, wide)
  const look = new T.Vector3(), follow = tracker(stage, can, place)
  let distance = 3.4
  onCan(createActor(can))
  return {
    resize(aspect) { distance = 3.5 / Math.min(1, aspect) },
    update(dt, pointer) {
      if (close) camera.position.set(0, .42, 2.05)
      else camera.position.set(0, .12, distance)
      camera.lookAt(0, close ? .3 : -.1, 0)
      camera.updateMatrixWorld()
      can.update(dt, look.set(pointer.x * 1.1, 0, 3))
      follow()
    }
  }
}


// Large cities with their real coordinates: [latitude, longitude, size]. They light up when night falls.
const CITIES = [[41.01,28.98,3],[39.93,32.86,2],[38.42,27.14,1.6],[40.19,29.06,1.4],[36.9,30.7,1.2],[37,35.32,1.3],[37.07,37.38,1.2],[41,39.72,.8],[37.87,32.48,1],[38.73,35.48,.9],[41.29,36.33,.8],[39.9,41.27,.7],[37.91,40.24,.9],
  [37.98,23.73,1.8],[40.64,22.94,1],[42.7,23.32,1.2],[44.43,26.1,1.6],[44.79,20.45,1.2],[45.81,15.98,.9],[47.5,19.04,1.5],[48.21,16.37,1.5],[50.09,14.42,1.2],[52.23,21.01,1.5],[50.06,19.94,1],[52.52,13.4,1.8],[53.55,9.99,1.3],[48.14,11.58,1.4],[50.11,8.68,1.4],[51.45,7.01,1.8],[52.37,4.9,1.5],[50.85,4.35,1.3],[48.86,2.35,2.4],[45.76,4.84,1.1],[43.3,5.37,1.1],[41.9,12.5,1.7],[45.46,9.19,1.8],[40.85,14.27,1.5],[38.12,13.36,.9],[41.39,2.17,1.6],[40.42,-3.7,1.9],[38.72,-9.14,1.3],[51.51,-.13,2.4],
  [50.45,30.52,1.7],[46.48,30.72,1],[49.99,36.23,1.1],[47.1,28.86,.8],[44.62,33.53,.7],[47.24,39.7,1.1],[45.04,38.98,.9],[55.76,37.62,2.6],[41.72,44.79,1],[40.18,44.51,1],[40.41,49.87,1.4],[35.69,51.39,2.4],[38.08,46.29,1.1],[36.3,59.6,1.1],[33.31,44.37,1.9],[36.19,44.01,1],[30.51,47.78,1.1],[29.38,47.98,1.3],[24.71,46.68,1.7],[21.49,39.19,1.3],[25.2,55.27,1.5],
  [33.51,36.29,1.2],[36.2,37.13,1],[33.89,35.5,1.2],[32.08,34.78,1.5],[31.95,35.93,1.2],[31.77,35.22,.9],[35.19,33.38,.7],[30.04,31.24,2.6],[31.2,29.92,1.6],[30.6,32.27,.8],[25.69,32.64,.7],[32.89,13.19,1],[36.81,10.18,1.1],[36.75,3.06,1.2]]

function createCities() {
  const spots = [], sizes = []
  let seed = 7
  const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647)
  for (const [lat, lon, size] of CITIES) for (let i = 0; i < 5 + size * 9; i++) {
    // Suburbs lie around the centre, thinner with the distance.
    const far = i ? .18 + random() ** 1.7 * (.7 + size * .55) : 0, turn = random() * 6.283
    const a = T.MathUtils.degToRad(lat + Math.sin(turn) * far * .75), b = T.MathUtils.degToRad(lon + Math.cos(turn) * far)
    spots.push(Math.cos(a) * Math.cos(b) * 1.001, Math.sin(a) * 1.001, -Math.cos(a) * Math.sin(b) * 1.001)
    sizes.push(i ? .5 + random() * .7 : 1.1 + size * .55)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(spots, 3))
  shape.setAttribute('size', new T.Float32BufferAttribute(sizes, 1))
  return new T.Points(shape, new T.ShaderMaterial({
    uniforms: { night: { value: 0 }, scale: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float size; uniform float scale; varying float facing;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        facing = smoothstep(.0, .22, dot(normalize(mat3(modelMatrix) * position), normalize(cameraPosition - world.xyz)));
        gl_Position = projectionMatrix * viewMatrix * world;
        gl_PointSize = size * scale;
      }`,
    fragmentShader: `uniform float night; varying float facing;
      void main() {
        float d = length(gl_PointCoord - .5) * 2., core = pow(max(0., 1. - d), 2.2);
        gl_FragColor = vec4(mix(vec3(1., .42, .08), vec3(1., .82, .5), core) * core * 4. * night * facing, 1.);
        #include <colorspace_fragment>
      }`
  }))
}

// The map texture puts Greenwich on +X. Project the same surface points as the shader.
/** @returns {{ travel(share: number): void, dispose(): void }} travel: 0 is the day map, 1 is Istanbul at night */
export function mountEarth(host) {
  const map = host.closest('.journey')
  const reset = map.querySelector('.atlas-reset')
  const pins = [...map.querySelectorAll('.study')].map(link => {
    const lat = T.MathUtils.degToRad(+link.dataset.lat), lon = T.MathUtils.degToRad(+link.dataset.lon)
    return { link, point: new T.Vector3(Math.cos(lat)*Math.cos(lon), Math.sin(lat), -Math.cos(lat)*Math.sin(lon)) }
  })
  const origin = -Math.PI / 2 - T.MathUtils.degToRad(26)
  const istanbul = -Math.PI / 2 - T.MathUtils.degToRad(28.98), label = map.querySelector('.city')
  const morning = new T.Vector3(-.65, .45, .85).normalize(), night = new T.Vector3(.12, .74, -.66).normalize(), home = new T.Vector3(Math.cos(.7158) * Math.cos(.5058), Math.sin(.7158), -Math.cos(.7158) * Math.sin(.5058))
  let share = 0, cities = null
  let yaw = origin, tilt = 0, held = null, speed = 0, elapsed = 0
  const projected = new T.Vector3()
  function locate(surface, camera) {
    surface.updateWorldMatrix(true, false)
    camera.updateMatrixWorld()
    const width = host.clientWidth
    for (const { link, point } of pins) {
      projected.copy(point).applyMatrix4(surface.matrixWorld)
      const front = projected.z * camera.position.z > 1
      projected.project(camera)
      const x = (projected.x + 1) * 50, y = (1 - projected.y) * 50
      const visible = front && x > 6 && x < 94 && y > 30 && y < 94
      link.hidden = !visible
      if (!visible) continue
      link.style.left = x + '%'
      link.style.setProperty('--point', (x * width / 100) + 'px')
      link.style.top = y + '%'
      link.classList.toggle('below', y < 50)
    }
  }
  const stage = createStage(host, async ({ scene, camera, renderer }) => {
    const earth = createEarth(1, morning)
    toScreen(earth.group)
    const [surface, air] = earth.group.children
    surface.material.fragmentShader = surface.material.fragmentShader.replace('city * vec3(1.6, .95, .4)', '0. * city').replace('vec4(result, 1.)', 'vec4(result / (1. + .42 * result), 1.)')
    air.material.blending = T.NormalBlending
    air.material.fragmentShader = air.material.fragmentShader.replace('vec3(.2, .5, 1.) * glow * .95, 1.', 'vec3(.18, .53, 1.), glow * .7 * thin(depth)')
    air.material.uniforms.dusk = { value: 0 }
    air.material.fragmentShader = air.material.fragmentShader.replace('void main', 'uniform float dusk; float thin(float d) { return mix(1., .12 + 1.5 * smoothstep(.22, .42, d), dusk); }\nvoid main')
    scene.add(earth.group)
    cities = createCities()
    surface.add(cities)
    const sun = surface.material.uniforms.toSun.value
    let ratio = 1
    return {
      resize(aspect) {
        ratio = aspect
        cities.material.uniforms.scale.value = Math.max(2.4, host.clientHeight / 175) * renderer.getPixelRatio()
      },
      update(dt) {
        if (!held && !map.querySelector('.study:is(:hover,:focus-visible)')) {
          elapsed += dt
          yaw += dt * speed
          speed *= Math.exp(-5 * dt)
        }
        earth.update(dt)
        const go = T.MathUtils.smootherstep(share, 0, 1), dusk = T.MathUtils.smoothstep(share, .08, .7)
        // First a step back, then down to the horizon. The picture is shifted, so the edge of the Earth stays where we want it.
        camera.position.z = T.MathUtils.lerp(2.37, 1.6, go) + .28 * Math.sin(Math.PI * Math.min(1, share / .55)) ** 2
        const edge = T.MathUtils.lerp(.265, ratio < 1 ? .115 : .13, go), half = Math.tan(T.MathUtils.degToRad(15))
        camera.setViewOffset(ratio, 1, 0, .5 - edge - .5 * Math.tan(Math.asin(1 / camera.position.z)) / half, ratio, 1)
        const drift = yaw + .035 * Math.sin(elapsed * .22), turn = Math.PI * 2
        const way = ((istanbul - drift) % turn + turn * 1.5) % turn - Math.PI
        surface.rotation.y = drift + way * go
        earth.group.rotation.x = T.MathUtils.lerp(tilt, .035, go)
        sun.lerpVectors(morning, night, dusk).normalize()
        air.material.uniforms.dusk.value = go
        cities.material.uniforms.night.value = T.MathUtils.smoothstep(share, .4, .85)
        if (share < .2) locate(surface, camera)
        if (share > .5) {
          camera.updateMatrixWorld()
          earth.group.updateMatrixWorld(true)
          projected.copy(home).applyMatrix4(surface.matrixWorld).project(camera)
          label.style.left = (projected.x + 1) * 50 + '%'
          label.style.top = (1 - projected.y) * 50 + '%'
        }
      }
    }
  })
  if (!stage) return { travel() {}, dispose() {} }
  reset.onclick = () => {
    yaw = origin
    tilt = speed = elapsed = 0
    reset.hidden = true
    stage.poke()
    host.focus({ preventScroll: true })
  }
  host.onpointerdown = event => {
    if (event.button || held) return
    host.setPointerCapture(event.pointerId)
    speed = 0
    held = { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp }
  }
  host.onpointermove = event => {
    if (held?.id !== event.pointerId) return
    const dx = (event.clientX - held.x) * 1.1 / host.clientHeight
    reset.hidden = false
    yaw += dx
    tilt = T.MathUtils.clamp(tilt + (event.clientY - held.y) * 1.1 / host.clientHeight, -1.35, 1.35)
    speed = still() ? 0 : T.MathUtils.clamp(dx * 1000 / Math.max(8, event.timeStamp - held.t), -3, 3)
    held.x = event.clientX
    held.y = event.clientY
    held.t = event.timeStamp
    stage.poke()
  }
  host.onlostpointercapture = () => { held = null }
  host.onkeydown = event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    reset.hidden = false
    yaw += event.key === 'ArrowLeft' ? -.2 : event.key === 'ArrowRight' ? .2 : 0
    tilt = T.MathUtils.clamp(tilt + (event.key === 'ArrowUp' ? -.14 : event.key === 'ArrowDown' ? .14 : 0), -1.35, 1.35)
    stage.poke()
  }
  return {
    travel(to) { if (to !== share) { share = to; stage.poke() } },
    dispose: () => stage.dispose()
  }
}
