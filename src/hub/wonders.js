import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { noiseShader } from '../core/noise.js'
import { boulderGeometry, earthMaterial, seeded } from './rock.js'

// What stands on the four islands. Every wonder is built around (0, 0, 0) and faces +Z.
const node = new T.Object3D()
const bright = (color, power) => new T.Color(color).multiplyScalar(power)

/** Soft round puff for mist, steam and clouds. */
let puff = null
export function puffTexture() {
  if (puff) return puff
  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), pen = canvas.getContext('2d'), random = seeded(12)
  for (let i = 0; i < 46; i++) {
    const angle = random() * 7, far = random() ** .7 * 62, r = 26 + random() * 38, x = 128 + Math.cos(angle) * far, y = 132 + Math.sin(angle) * far * .7
    const fade = pen.createRadialGradient(x, y - r * .2, 0, x, y, r), tone = 255 - Math.max(0, y - 128) * .5
    fade.addColorStop(0, `rgba(${tone}, ${tone}, ${tone}, .34)`)
    fade.addColorStop(1, `rgba(${tone}, ${tone}, ${tone}, 0)`)
    pen.fillStyle = fade
    pen.fillRect(0, 0, 256, 256)
  }
  puff = new T.CanvasTexture(canvas)
  puff.colorSpace = T.SRGBColorSpace
  return puff
}
/** Puffs that rise, grow and fade. */
function createSteam({ count, radius, height, size, color = 0xffffff, opacity = .5, speed = .12 }) {
  const group = new T.Group(), random = seeded(count)
  const puffs = Array.from({ length: count }, (_, i) => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: puffTexture(), color, transparent: true, depthWrite: false, rotation: random() * 7 }))
    group.add(sprite)
    return { sprite, t: i / count, angle: random() * 7, far: radius * (.35 + random() * .65) }
  })
  return {
    group, power: 1,
    update(dt) {
      for (const item of puffs) {
        item.t = (item.t + dt * speed) % 1
        const { t, sprite } = item, far = item.far * (.6 + t * .8)
        sprite.position.set(Math.cos(item.angle) * far, t * height, Math.sin(item.angle) * far)
        sprite.scale.setScalar(size * (.5 + t))
        sprite.material.opacity = opacity * this.power * Math.sin(t * Math.PI)
      }
    }
  }
}

/** Physics: water that flows up into the sky, and rocks without weight. */
export function createWaterfall() {
  const group = new T.Group(), time = { value: 0 }, random = seeded(31), HEIGHT = 46
  const water = strands => new T.ShaderMaterial({
    uniforms: { time }, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `
      varying vec2 at; varying float edge;
      void main() {
        at = uv;
        vec4 view = modelViewMatrix * vec4(position, 1.);
        edge = abs(dot(normalize(normalMatrix * normal), normalize(-view.xyz)));
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec2 at; varying float edge; uniform float time;
      ${noiseShader}
      void main() {
        float a = at.x * 6.2832, up = at.y * ${strands ? '40.' : '16.'} - time * ${strands ? '3.' : '2.4'};
        float n = noise3(vec3(cos(a) * 5., up * .5, sin(a) * 5.)) * .6 + noise3(vec3(cos(a) * 14., up, sin(a) * 14.)) * .4;
        float foam = smoothstep(.45, .8, n);
        vec3 color = mix(vec3(.22, .62, .82), vec3(1.15), foam);
        float fade = smoothstep(1., .55, at.y) * smoothstep(0., .02, at.y);
        gl_FragColor = vec4(color, fade * (.42 + foam * .55) * smoothstep(0., .35, edge));
        #include <colorspace_fragment>
      }`
  })
  for (const radius of [1.9, 1.35]) {
    const profile = Array.from({ length: 40 }, (_, i) => {
      const t = i / 39
      return new T.Vector2(radius * (1 + .9 * Math.exp(-t * 26) + t * .5), t * HEIGHT)
    })
    group.add(new T.Mesh(new T.LatheGeometry(profile, 48), water(false)))
  }
  for (const turn of [0, Math.PI]) {
    const path = new T.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => {
      const t = i / 59, angle = t * 15 + turn, r = 3.1 + Math.sin(t * 9) * .35
      return new T.Vector3(Math.cos(angle) * r, .4 + t * 30, Math.sin(angle) * r)
    }))
    const tube = new T.TubeGeometry(path, 240, .26, 10)
    // Along the tube becomes "up" for the shader.
    const uv = tube.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i))
    group.add(new T.Mesh(tube, water(true)))
  }
  const pool = new T.Mesh(new T.CircleGeometry(5, 64).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: { time }, transparent: true,
    vertexShader: 'varying vec2 at; void main() { at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec2 at; uniform float time;
      ${noiseShader}
      void main() {
        float r = length(at), wave = sin(r * 7. + time * 5. + noise3(vec3(at * 1.4, time * .4)) * 4.);
        float foam = smoothstep(.8, 1., wave) * .5 + smoothstep(3., 1.9, r);
        gl_FragColor = vec4(mix(vec3(.12, .5, .68), vec3(1.), clamp(foam, 0., 1.)), .93 * smoothstep(5., 4.6, r));
        #include <colorspace_fragment>
      }`
  }))
  pool.position.y = .42
  const mist = createSteam({ count: 14, radius: 3.6, height: 3.2, size: 4, opacity: .5, speed: .16 })
  mist.group.position.y = .4
  group.add(pool, mist.group)
  const rocks = Array.from({ length: 26 }, (_, i) => {
    const angle = random() * Math.PI * 2, big = i < 8
    return { angle, far: 5 + random() * 5.5, y: 4 + random() * 15, size: big ? .7 + random() * .7 : .14 + random() * .3, spin: (random() - .5) * .5, phase: random() * 7 }
  })
  const floating = new T.InstancedMesh(boulderGeometry(4), earthMaterial(), rocks.length)
  floating.frustumCulled = false
  group.add(floating)
  return {
    group,
    update(dt) {
      const t = time.value += dt
      mist.update(dt)
      rocks.forEach((rock, i) => {
        const angle = rock.angle + t * .03
        node.position.set(Math.cos(angle) * rock.far, rock.y + Math.sin(t * .5 + rock.phase) * .7, Math.sin(angle) * rock.far)
        node.rotation.set(rock.phase + t * rock.spin, t * rock.spin * .7, rock.phase)
        node.scale.setScalar(rock.size)
        node.updateMatrix()
        floating.setMatrixAt(i, node.matrix)
      })
      floating.instanceMatrix.needsUpdate = true
    }
  }
}

/** Chemistry: giant crystals that glow from the inside. */
export function createCrystals(ground) {
  const group = new T.Group(), random = seeded(8), time = { value: 0 }
  const palettes = [[0xff5fb0, 0x7c5cff, 0x35e0d8], [0x2fe3d0, 0x3f8cff, 0xb9f5ff], [0xffa24d, 0xff6aa8, 0xffe0a0], [0xb35cff, 0xff7fe0, 0x6fb4ff]]
  function prism(height, width, palette) {
    const SIDES = 6, parts = [], tip = new T.Vector3((random() - .5) * width * .5, height, (random() - .5) * width * .5)
    const ring = (y, r) => Array.from({ length: SIDES }, (_, i) => new T.Vector3(Math.cos(i / SIDES * 6.2832 + .2) * r * (1 + (i % 3) * .12), y, Math.sin(i / SIDES * 6.2832 + .2) * r))
    const low = ring(-.8, width * .72), high = ring(height * .74, width)
    for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES
      parts.push(low[i], high[i], low[j], low[j], high[i], high[j], high[i], tip, high[j])
    }
    const geometry = new T.BufferGeometry().setFromPoints(parts), tints = new Float32Array(parts.length * 3)
    const [a, b, c] = palettes[palette].map(color => new T.Color(color)), color = new T.Color()
    parts.forEach(({ y }, i) => {
      const t = T.MathUtils.clamp(y / height, 0, 1)
      color.copy(c).lerp(b, Math.min(1, t * 2)).lerp(a, Math.max(0, t * 2 - 1)).toArray(tints, i * 3)
    })
    geometry.setAttribute('color', new T.BufferAttribute(tints, 3))
    geometry.computeVertexNormals()
    return geometry
  }
  const list = []
  const cluster = (x, z, big, count, palette) => {
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + random(), lean = i ? .25 + random() * .3 : .05, height = big * (i ? .28 + random() * .4 : 1)
      node.position.set(x + Math.cos(angle) * big * (i ? .16 : 0), 0, z + Math.sin(angle) * big * (i ? .16 : 0))
      node.position.y = ground(node.position.x, node.position.z)
      node.rotation.set(Math.sin(angle) * lean, random() * 3, -Math.cos(angle) * lean)
      node.scale.setScalar(1)
      node.updateMatrix()
      list.push(prism(height, height * .15 + .06, (palette + (i % 3 ? i : 0)) % 4).applyMatrix4(node.matrix))
    }
  }
  cluster(0, -1.5, 13, 9, 0)
  cluster(-4.6, 1, 6.5, 7, 3)
  cluster(4.8, .4, 7.5, 7, 1)
  cluster(-2.6, 4.4, 3, 6, 2)
  cluster(3.4, 4.8, 2.6, 6, 0)
  cluster(5.2, -4, 5, 5, 2)
  cluster(-5, -4, 5.5, 5, 1)
  const glass = new T.ShaderMaterial({
    uniforms: { time }, vertexColors: true,
    vertexShader: `
      varying vec3 tint, at, facing, eye;
      void main() {
        tint = color; at = position;
        vec4 view = modelViewMatrix * vec4(position, 1.);
        facing = normalize(normalMatrix * normal); eye = normalize(-view.xyz);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec3 tint, at, facing, eye; uniform float time;
      ${noiseShader}
      void main() {
        vec3 n = normalize(facing);
        float edge = pow(1. - abs(dot(n, normalize(eye))), 2.2);
        float depth = fbm(at * 1.1 + refract(-eye, n, .7) * 2.2);
        float shine = pow(max(0., dot(reflect(-normalize(eye), n), normalize(vec3(-.5, .7, .5)))), 24.);
        float pulse = .9 + .18 * sin(time * 1.2 + at.x);
        vec3 color = tint * (.3 + depth * 1.25) * pulse + tint * smoothstep(.55, .75, depth) * .7 + edge * vec3(.75, .85, 1.) * .7 + shine;
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  group.add(new T.Mesh(mergeGeometries(list), glass))
  const glint = createGlints(90, 8, 12, 0xd9c2ff)
  group.add(glint.points)
  return { group, update(dt) { time.value += dt; glint.update(dt) } }
}

/** Small lights that drift upward. */
function createGlints(count, radius, height, color) {
  const random = seeded(count + 3), positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const angle = random() * 7, far = Math.sqrt(random()) * radius
    positions.set([Math.cos(angle) * far, random() * height, Math.sin(angle) * far], i * 3)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  const points = new T.Points(geometry, new T.PointsMaterial({ color: bright(color, 1.8), size: .17, map: puffTexture(), transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  points.frustumCulled = false
  let time = 0
  return {
    points,
    update(dt) {
      time += dt
      for (let i = 0; i < count; i++) {
        positions[i * 3] += Math.sin(time + i) * dt * .25
        positions[i * 3 + 1] = (positions[i * 3 + 1] + dt * (.25 + i % 5 * .08)) % height
      }
      geometry.attributes.position.needsUpdate = true
    }
  }
}
/** A bunch of small leaves with a clear background. */
function leafTexture() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), pen = canvas.getContext('2d'), random = seeded(3)
  for (let i = 0; i < 44; i++) {
    const angle = random() * 7, far = Math.sqrt(random()) * 48, tone = 205 + random() * 50
    pen.fillStyle = `rgb(${tone}, ${tone}, ${tone})`
    pen.beginPath()
    pen.ellipse(64 + Math.cos(angle) * far, 64 + Math.sin(angle) * far, 11, 5.5, random() * 7, 0, 7)
    pen.fill()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
/**
 * Leaves in round clumps, lit by the low sun. Blossoms of a tree or green bushes.
 * @param {{x:number, y:number, z:number, r:number, colors:number[]}[]} clumps
 */
export function createLeaves(clumps, perClump, size) {
  const random = seeded(clumps.length), sun = new T.Vector3(-.6, .75, .35).normalize(), out = new T.Vector3(), color = new T.Color(), time = { value: 0 }
  const material = new T.MeshBasicMaterial({ map: leafTexture(), alphaTest: .4, side: T.DoubleSide })
  material.onBeforeCompile = shader => {
    shader.uniforms.time = time
    // The clear background of the picture is black: keep it out of the leaf edges.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', 'vec4 leaf = texture2D(map, vMapUv); diffuseColor *= vec4(leaf.rgb / max(leaf.a, .05), leaf.a);')
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sway = instanceMatrix[3].x * 1.7 + instanceMatrix[3].y; transformed.xy += vec2(sin(time * 1.3 + sway), cos(time * 1.1 + sway)) * .07;')
  }
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, clumps.length * perClump)
  clumps.forEach(({ x, y, z, r, colors }, c) => {
    const base = new T.Color(colors[c % colors.length]), other = new T.Color(colors[(c + 1) % colors.length])
    for (let i = 0; i < perClump; i++) {
      out.randomDirection()
      out.set(random() - .5, random() - .42, random() - .5).normalize()
      const far = r * (.62 + random() * .4)
      node.position.set(x + out.x * far, y + out.y * far * .72, z + out.z * far)
      node.rotation.set(random() * 7, random() * 7, random() * 7)
      node.scale.setScalar(size * (.7 + random() * .6))
      node.updateMatrix()
      mesh.setMatrixAt(c * perClump + i, node.matrix)
      const light = .62 + .6 * Math.max(0, out.dot(sun)) + .22 * Math.max(0, out.y)
      mesh.setColorAt(c * perClump + i, color.copy(base).lerp(other, random() ** 3).multiplyScalar(light * (.9 + random() * .25)))
    }
  })
  mesh.frustumCulled = false
  return { mesh, update(dt) { time.value += dt } }
}

/** Biology: a giant glowing tree. */
export function createTree() {
  const group = new T.Group(), random = seeded(21), parts = [], tips = []
  const limb = (points, thick, thin) => {
    const path = new T.CatmullRomCurve3(points), STEPS = 18, tube = new T.TubeGeometry(path, STEPS, 1, 10), at = tube.attributes.position, center = new T.Vector3(), p = new T.Vector3()
    for (let i = 0; i < at.count; i++) {
      const t = Math.floor(i / 11) / STEPS
      path.getPointAt(Math.min(1, t), center)
      p.fromBufferAttribute(at, i).sub(center).multiplyScalar(T.MathUtils.lerp(thick, thin, t ** .8) * (1 + .16 * Math.sin(i % 11 * 2.1 + t * 9))).add(center)
      at.setXYZ(i, p.x, p.y, p.z)
    }
    tube.computeVertexNormals()
    parts.push(tube)
  }
  const v = (x, y, z) => new T.Vector3(x, y, z), split = v(.3, 6, 0)
  limb([v(0, -.6, 0), v(-.35, 2, .2), v(.35, 4.2, -.1), split], 1.7, .95)
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.2832 + random() * .4, far = 3.4 + random() * 2
    limb([v(Math.cos(a) * .6, 1.5, Math.sin(a) * .6), v(Math.cos(a) * 1.6, .6, Math.sin(a) * 1.6), v(Math.cos(a + .3) * far * .7, .35, Math.sin(a + .3) * far * .7), v(Math.cos(a + .1) * far, -.5, Math.sin(a + .1) * far)], .62, .12)
  }
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.2832 + random() * .5, far = i % 3 ? 5 + random() * 1.4 : 2.6, top = 8.6 + random() * 2.2 + (i % 3 ? 0 : 3)
    const elbow = v(Math.cos(a) * far * .45, 7.2 + random(), Math.sin(a) * far * .45), tip = v(Math.cos(a + .25) * far, top, Math.sin(a + .25) * far)
    limb([split.clone().setY(5.2), elbow, tip], .55, .12)
    tips.push(tip)
    for (let k = 0; k < 2; k++) {
      const side = a + (k ? .75 : -.6), end = v(Math.cos(side) * far * 1.02, top - .6 + random() * 1.8, Math.sin(side) * far * 1.02)
      limb([elbow, elbow.clone().lerp(end, .5).add(v(0, .5, 0)), end], .26, .06)
      tips.push(end)
    }
  }
  const bark = new T.MeshStandardMaterial({ color: 0x9a6a3c, roughness: .9, emissive: 0xffa040, emissiveIntensity: .14 }), time = { value: 0 }
  bark.onBeforeCompile = shader => {
    shader.uniforms.time = time
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 barkAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nbarkAt = position;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 barkAt; uniform float time;\n${noiseShader}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat grain = fbm(barkAt * vec3(4., .7, 4.)); diffuseColor.rgb *= .45 + grain * 1.1;')
      // Light runs up in the bark.
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float vein = smoothstep(.05, .0, abs(noise3(barkAt * vec3(2.2, .55, 2.2)) - .5));
        totalEmissiveRadiance += vec3(.2, 1., .85) * vein * (.35 + .9 * pow(.5 + .5 * sin(barkAt.y * 1.3 - time * 2.), 4.));`)
  }
  const wood = new T.Mesh(mergeGeometries(parts), bark)
  const colors = [0xffc9b4, 0x8ff0dc, 0xffdfb8, 0xffb0cd, 0x7fe3d8, 0xffd2c2]
  const clumps = tips.map(({ x, y, z }) => ({ x, y: y + .4, z, r: 1.7 + random() * .9, colors }))
  for (let i = 0; i < 9; i++) clumps.push({ x: (random() - .5) * 6, y: 11 + random() * 2, z: (random() - .5) * 6, r: 2 + random() * .7, colors })
  const leaves = createLeaves(clumps, 150, .85), lights = createGlints(120, 8.5, 13, 0xa8ffe6)
  group.add(wood, leaves.mesh, lights.points)
  return {
    group,
    update(dt) {
      time.value += dt
      leaves.update(dt)
      lights.update(dt)
    }
  }
}

const REST = 14, RISE = 11, AWAY = 5, TRIP = REST + RISE * 2 + AWAY // s

/** Space: a rocket that takes off, and later lands again on its tail. */
export function createRocket() {
  const group = new T.Group(), rocket = new T.Group()
  const white = new T.MeshStandardMaterial({ color: 0xf2f4f7, roughness: .35, metalness: .1 }), dark = new T.MeshStandardMaterial({ color: 0x2b3440, roughness: .5, metalness: .4 })
  const red = new T.MeshStandardMaterial({ color: 0xd8432f, roughness: .45 }), steel = new T.MeshStandardMaterial({ color: 0x5c6875, metalness: .6, roughness: .45 })
  const concrete = new T.MeshStandardMaterial({ color: 0xa7a196, roughness: .9 })
  const put = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const lathe = points => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), 40)
  put(rocket, lathe([[0, 0], [.95, 0], [.95, 6.4], [.8, 6.9], [.8, 8.8], [.74, 9.5], [.55, 10.2], [.28, 10.8], [0, 11.1]]), white, 0, .9)
  for (const y of [2.6, 5.2, 8]) put(rocket, new T.CylinderGeometry(y > 7 ? .815 : .965, y > 7 ? .815 : .965, .22, 40), y === 5.2 ? red : dark, 0, y + .9)
  put(rocket, lathe([[.28, .9], [.35, .5], [.62, 0], [.5, 0], [.26, .6]]), dark)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 1.32, z = Math.sin(a) * 1.32
    put(rocket, lathe([[0, 0], [.4, 0], [.4, 3.8], [.28, 4.4], [0, 4.9]]), white, x, .7, z)
    put(rocket, new T.CylinderGeometry(.41, .41, .16, 28), red, x, 3.9, z)
    put(rocket, lathe([[.14, .6], [.32, 0], [.26, 0], [.1, .5]]), dark, x, .1, z)
  }
  for (const [y, z] of [[8.6, .78], [7.9, .8]]) {
    const pane = put(rocket, new T.SphereGeometry(.2, 20, 14), new T.MeshStandardMaterial({ color: 0x1d4f86, roughness: .1, metalness: .4, emissive: 0x2b86d8, emissiveIntensity: .5 }), 0, y + .9, z)
    pane.scale.z = .4
  }
  const fire = new T.Group(), flame = (r, h, color, power, opacity) => {
    const mesh = put(fire, new T.ConeGeometry(r, h, 28, 1, true).rotateX(Math.PI).translate(0, -h / 2, 0), new T.MeshBasicMaterial({ color: bright(color, power), transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }))
    return mesh
  }
  flame(.95, 7, 0xff7a1f, 1.6, .55)
  flame(.6, 5, 0xffc05a, 2, .7)
  flame(.3, 3.2, 0xfff2d0, 2.4, .9)
  fire.position.y = .2
  rocket.add(fire)
  rocket.position.y = .75
  group.add(rocket)

  put(group, new T.CylinderGeometry(5, 5.3, .5, 8), concrete, 0, .3)
  put(group, new T.CylinderGeometry(2.1, 2.1, .12, 40), dark, 0, .6)
  put(group, new T.TorusGeometry(2.9, .07, 8, 60).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: bright(0xffb13d, 1.4) }), 0, .57)
  // Lattice tower with arms.
  const bars = [], bar = (a, b, w) => {
    const length = a.distanceTo(b), geometry = new T.BoxGeometry(w, length, w)
    node.position.copy(a).lerp(b, .5)
    node.quaternion.setFromUnitVectors(node.up, b.clone().sub(a).normalize())
    node.scale.setScalar(1)
    node.updateMatrix()
    bars.push(geometry.applyMatrix4(node.matrix))
  }
  const lattice = (x, z, half, height, step) => {
    const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => [x + i * half, z + k * half])
    corner.forEach(([cx, cz], i) => {
      const [nx, nz] = corner[(i + 1) % 4]
      bar(new T.Vector3(cx, .4, cz), new T.Vector3(cx, height, cz), .14)
      for (let y = .4; y + step <= height + .01; y += step) {
        bar(new T.Vector3(cx, y, cz), new T.Vector3(nx, y + step, nz), .07)
        bar(new T.Vector3(cx, y + step, cz), new T.Vector3(nx, y + step, nz), .09)
      }
    })
  }
  lattice(3.6, -.6, .75, 12.4, 1.2)
  lattice(-3.9, -1.2, .4, 8.8, .8)
  bar(new T.Vector3(3.6, 12.4, -.6), new T.Vector3(3.6, 15.4, -.6), .08)
  put(group, mergeGeometries(bars), steel)
  node.quaternion.identity()
  const arms = [[5, 1.6], [8.6, 1.9]].map(([y, length]) => {
    const arm = new T.Group()
    arm.position.set(2.85, y, -.6)
    put(arm, new T.BoxGeometry(length, .28, .34), red, -length / 2)
    group.add(arm)
    return arm
  })
  const lamp = put(group, new T.SphereGeometry(.16, 14, 10), new T.MeshBasicMaterial({ color: bright(0xff3b2f, 2.2) }), 3.6, 15.5, -.6)
  const steam = createSteam({ count: 16, radius: 3.4, height: 3, size: 3.6, color: 0xfff3e2, opacity: .6, speed: .22 })
  steam.group.position.y = .5
  group.add(steam.group)
  const trail = createSteam({ count: 12, radius: .7, height: -7, size: 2.6, color: 0xfff0dc, opacity: .6, speed: .7 })
  rocket.add(trail.group)
  let time = 0
  return {
    group,
    update(dt) {
      time = (time + dt) % TRIP
      // Up with growing speed, gone for a moment, and down again like a reusable rocket.
      const up = T.MathUtils.clamp((time - REST) / RISE, 0, 1), down = T.MathUtils.clamp((TRIP - time) / RISE, 0, 1), t = Math.min(up, down)
      rocket.position.y = .75 + t ** 2.4 * 170
      rocket.visible = t < 1
      const burn = t > 0 && t < 1 ? 1 : T.MathUtils.smoothstep(time, REST - 2.5, REST) * .8 * Number(time < REST)
      fire.visible = burn > .02
      fire.scale.set(burn, burn * (1 + Math.random() * .18), burn)
      trail.power = burn
      trail.update(dt)
      steam.power = .45 + burn * .55 * (1 - Math.min(1, t * 4))
      steam.update(dt * (1 + burn))
      const open = T.MathUtils.smoothstep(time, REST - 4, REST - 1) * T.MathUtils.smoothstep(TRIP - time, 0, 2)
      for (const arm of arms) arm.rotation.y = -open * 1.5
      lamp.visible = time % 1.2 < .6
    }
  }
}
