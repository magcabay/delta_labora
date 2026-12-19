import * as T from 'three'
import { glassy } from './kit.js'

export const DISH = { x: .16, y: .92, z: -.04, r: .31, h: .17, level: .105 }
const { r: R, level: LEVEL } = DISH

/** One pool of soft round particles. glow: light that adds up (flames, sparks), else matter (steam, bubbles). */
export function createParticles(count, glow) {
  const geometry = new T.BufferGeometry(), at = new Float32Array(count * 3), tint = new Float32Array(count * 4), size = new Float32Array(count)
  geometry.setAttribute('position', new T.BufferAttribute(at, 3))
  geometry.setAttribute('tint', new T.BufferAttribute(tint, 4))
  geometry.setAttribute('size', new T.BufferAttribute(size, 1))
  const points = new T.Points(geometry, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: glow ? T.AdditiveBlending : T.NormalBlending, uniforms: { tall: { value: 900 } },
    vertexShader: `attribute vec4 tint; attribute float size; varying vec4 color; uniform float tall;
      void main() { color = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = size * tall * projectionMatrix[1][1] / gl_Position.w; }`,
    fragmentShader: `varying vec4 color;
      void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(color.rgb, color.a * ${glow ? 'pow(1. - d, 1.7)' : 'smoothstep(1., .25, d)'}); }`
  }))
  points.frustumCulled = false
  points.renderOrder = glow ? 6 : 5
  const live = Array.from({ length: count }, () => ({ left: 0 }))
  let next = 0
  return {
    points,
    add(options) {
      Object.assign(live[next], { vx: 0, vy: 0, vz: 0, size: .02, grow: 0, alpha: 1, pull: 0, drag: 0, color: [1, 1, 1], floor: -9 }, options, { left: options.life })
      next = (next + 1) % count
    },
    update(dt) {
      points.material.uniforms.tall.value = innerHeight * Math.min(1.5, devicePixelRatio) / 2
      live.forEach((p, i) => {
        if (p.left <= 0) return void (size[i] = 0)
        p.left -= dt
        const slow = Math.exp(-p.drag * dt), t = Math.max(0, p.left / p.life)
        p.vx *= slow
        p.vy = p.vy * slow - p.pull * dt
        p.vz *= slow
        p.x += p.vx * dt
        p.y = Math.max(p.floor, p.y + p.vy * dt)
        p.z += p.vz * dt
        p.size += p.grow * dt
        at.set([p.x, p.y, p.z], i * 3)
        tint.set([...p.color, p.alpha * Math.min(1, t * 2.2, (1 - t) * 9 + .1)], i * 4)
        size[i] = p.left > 0 ? p.size : 0
      })
      for (const attribute of Object.values(geometry.attributes)) attribute.needsUpdate = true
    },
    clear() { for (const p of live) p.left = 0 }
  }
}

/** Running water as one smooth jet: it falls in a curve, gets thinner and wobbles. */
export function createStream() {
  const uniforms = { from: { value: new T.Vector3() }, push: { value: new T.Vector3() }, floor: { value: 0 }, wide: { value: 0 }, head: { value: 0 }, time: { value: 0 } }
  const mesh = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 20, 40, true).translate(0, .5, 0), new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `uniform vec3 from, push; uniform float floor, wide, head, time; varying vec3 n, w; varying float t;
      void main() {
        t = uv.y;
        float fall = (push.y + sqrt(push.y * push.y + 19.6 * (from.y - floor))) / 9.8, s = t * fall * head;
        vec3 mid = from + push * s - vec3(0., 4.9 * s * s, 0.);
        float r = wide / sqrt(1. + 5. * s / max(fall, .01)) * (1. + .16 * sin(t * 34. - time * 30. + position.x * 2.) + .1 * sin(t * 61. - time * 47.));
        r *= mix(1., 1.9, smoothstep(.93, 1., t * head));
        n = normalize(vec3(position.x, 0., position.z)); vec4 p = modelMatrix * vec4(mid + n * r * vec3(1., 0., 1.), 1.);
        w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `varying vec3 n, w; varying float t; uniform float time;
      void main() {
        vec3 v = normalize(cameraPosition - w); float edge = 1. - abs(dot(normalize(vec3(n.x, .15 * sin(t * 40. - time * 32.), n.z)), v));
        gl_FragColor = vec4(mix(vec3(.5, .74, .84), vec3(1.15), pow(edge, 1.6)), .3 + .6 * pow(edge, 1.3));
      }`
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  mesh.visible = false
  return {
    mesh,
    /** wide: radius at the lip in m, 0 closes it. head: how far the first water has fallen, 0 to 1. */
    set(from, push, floor, wide, head = 1) {
      uniforms.from.value.copy(from)
      uniforms.push.value.copy(push)
      uniforms.floor.value = floor
      uniforms.wide.value = wide
      uniforms.head.value = head
      mesh.visible = wide > .0003
    },
    update(dt) { uniforms.time.value += dt }
  }
}

/**
 * Glass dish with water that turns pink where a base forms, and the three metals.
 * seconds: real time of a rice-sized piece; show: time on the screen. Typical values, not a measurement of one sample.
 */
export const METALS = {
  lithium: { name: 'Lityum', symbol: 'Li', seconds: 48, show: 9, speed: .05, color: 0x8f969e, fizz: 26, steam: 5, shine: .62 },
  sodium: { name: 'Sodyum', symbol: 'Na', seconds: 17, show: 8, speed: .3, color: 0xc9d0d8, fizz: 60, steam: 16, shine: .2, melts: true },
  potassium: { name: 'Potasyum', symbol: 'K', seconds: 5, show: 5, speed: .5, color: 0xd6d8ea, fizz: 80, steam: 30, shine: .15, melts: true, burns: true }
}

export function createWater() {
  const group = new T.Group()
  group.position.set(DISH.x, DISH.y + .011, DISH.z)
  const glass = glassy(new T.MeshPhysicalMaterial({ color: 0xb4ccd8, roughness: .03, transparent: true, opacity: .06, envMapIntensity: 1.6, clearcoat: 1, side: T.DoubleSide, depthWrite: false }), .6)
  const profile = [[0, .008], [R - .02, .008], [R - .004, .02], [R, .04], [R, DISH.h - .008], [R + .008, DISH.h], [R + .012, DISH.h - .006], [R + .008, .02], [R - .01, 0], [0, 0]]
  const bowl = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 96), glass)
  bowl.renderOrder = 4
  const rim = new T.Mesh(new T.TorusGeometry(R + .005, .005, 10, 120).rotateX(Math.PI / 2), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .08, transparent: true, opacity: .75, envMapIntensity: 3 }))
  rim.position.y = DISH.h - .002
  const SIZE = 192, canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), pen = canvas.getContext('2d'), map = new T.CanvasTexture(canvas)
  map.colorSpace = T.NoColorSpace
  const uniforms = { dye: { value: map }, time: { value: 0 }, at: { value: new T.Vector2() }, stir: { value: 0 }, ring: { value: new T.Vector3(0, 0, -9) }, flare: { value: new T.Color(0, 0, 0) } }
  const surface = new T.Mesh(new T.CircleGeometry(R - .006, 80).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 p, w; void main() { p = position; vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `varying vec3 p, w; uniform sampler2D dye; uniform float time, stir; uniform vec2 at; uniform vec3 flare, ring;
      // A drop: two or three rings that run outwards and fade.
      float wave(vec2 q) {
        float age = time - ring.z, d = length(q - ring.xy) - age * .16;
        return .9 * sin(d * 300.) * exp(-d * d * 1400.) * exp(-age * 1.8) * step(0., age);
      }
      float tall(vec2 q) {
        float d = length(q - at);
        return sin(q.x * 31. + time * 1.6) * .10 + sin(q.y * 37. - time * 1.3 + q.x * 12.) * .10 + sin((q.x + q.y) * 63. + time * 2.4) * .05 + stir * sin(d * 170. - time * 22. + 1.6 * sin(atan(q.y - at.y, q.x - at.x) * 5. + time * 3.) + 2. * sin(q.x * 90. - time * 7.)) * exp(-d * 18.) + wave(q);
      }
      void main() {
        vec2 e = vec2(.002, 0.); float h = tall(p.xz);
        vec3 n = normalize(vec3(h - tall(p.xz + e), .016, h - tall(p.xz + e.yx))), v = normalize(cameraPosition - w);
        float pink = texture2D(dye, vec2(p.x, -p.z) / ${(R * 2).toFixed(3)} + .5 + n.xz * .03).r;
        float edge = .03 + .5 * pow(1. - max(dot(n, v), 0.), 4.), spark = pow(max(dot(reflect(-v, n), normalize(vec3(-.25, .9, -.45))), 0.), 90.);
        float near = length(p.xz - at);
        vec3 color = mix(vec3(.34, .62, .72), vec3(.86, .03, .36), smoothstep(.02, .75, pink)) + vec3(.9) * edge * (1. - .65 * pink) + vec3(1.2) * spark + flare * exp(-near * 13.);
        // White, broken water where the jet or the metal stirs it.
        float foam = stir * exp(-near * 45.) * (.55 + .45 * sin(p.x * 400. + time * 9.) * sin(p.z * 380. - time * 7.));
        color += vec3(.9) * foam;
        gl_FragColor = vec4(color, clamp(.34 + pink * .6 + edge * .5 + spark + foam, 0., .96));
      }`
  }))
  surface.renderOrder = 2
  const bodyTint = new T.MeshStandardMaterial({ color: 0x9fd4e6, transparent: true, opacity: .3, roughness: .1, depthWrite: false })
  const body = new T.Mesh(new T.CylinderGeometry(R - .006, R - .02, 1, 80, 1, true).translate(0, .5, 0), bodyTint)
  body.renderOrder = 1
  body.position.y = .012
  const matter = createParticles(420, false), light = createParticles(320, true)
  const flash = new T.PointLight(0xc58bff, 0, 1.6, 2)
  const point = new T.Vector3()
  group.add(bowl, rim, surface, body, matter.points, light.points, flash)

  // Real drops: one swells at the tip of the dropper, lets go, falls faster and rings the water where it lands.
  const dropShape = new T.SphereGeometry(1, 20, 14)
  dropShape.translate(0, -1, 0)
  for (let i = 0; i < dropShape.attributes.position.count; i++) {
    point.fromBufferAttribute(dropShape.attributes.position, i)
    const up = Math.max(0, point.y + 1) // 0 at the bottom, 2 at the top: a pointed top like a tear.
    dropShape.attributes.position.setXYZ(i, point.x * (1 - up * .3), point.y * 1.15, point.z * (1 - up * .3))
  }
  dropShape.computeVertexNormals()
  const dropGlass = new T.MeshPhysicalMaterial({ color: 0xf2f8ff, roughness: .02, clearcoat: 1, transparent: true, opacity: .55, envMapIntensity: 3, depthWrite: false })
  const drops = []

  // A cut piece: an icosahedron with small random dents. Melted metals become a ball.
  const rough = new T.IcosahedronGeometry(1, 2), ball = new T.SphereGeometry(1, 32, 20)
  for (let i = 0; i < rough.attributes.position.count; i++) {
    point.fromBufferAttribute(rough.attributes.position, i)
    point.multiplyScalar(.86 + .22 * Math.sin(point.x * 5 + 1) * Math.cos(point.y * 6 + point.z * 4))
    rough.attributes.position.setXYZ(i, point.x * 1.1, point.y * .8, point.z)
  }
  rough.computeVertexNormals()

  let level = 0, dye = 0, time = 0, run = null, clearing = 0
  function wash() {
    pen.globalCompositeOperation = 'source-over'
    pen.globalAlpha = 1
    pen.fillStyle = '#000'
    pen.fillRect(0, 0, SIZE, SIZE)
    map.needsUpdate = true
    dye = 0
  }
  wash()
  function stain(x, z, strength) {
    const u = (x / R / 2 + .5) * SIZE, v = (z / R / 2 + .5) * SIZE, size = SIZE * .13, spot = pen.createRadialGradient(u, v, 0, u, v, size)
    spot.addColorStop(0, `rgba(255,255,255,${strength})`)
    spot.addColorStop(1, 'rgba(255,255,255,0)')
    pen.fillStyle = spot
    pen.fillRect(u - size, v - size, size * 2, size * 2)
  }
  const any = size => (Math.random() - .5) * size

  return {
    group,
    get level() { return level },
    /** 0 empty to 1 full. */
    set level(value) { level = value },
    get busy() { return run !== null },
    createPiece(id) {
      const metal = METALS[id]
      return new T.Mesh(rough, new T.MeshPhysicalMaterial({ color: metal.color, metalness: .85, roughness: metal.shine, clearcoat: .3 }))
    },
    /** Drops of indicator or poured water. */
    /** One drop from the tip at local x, y, z: swells for .35 s, falls, rings the water. Resolves when it lands. */
    drop(x, y, z) {
      const mesh = new T.Mesh(dropShape, dropGlass)
      mesh.position.set(x, y, z)
      mesh.scale.setScalar(.0001)
      mesh.renderOrder = 5
      group.add(mesh)
      return new Promise(done => drops.push({ mesh, age: 0, vy: 0, done }))
    },
    drip(x, y, z, color, amount = 1) {
      for (let i = 0; i < amount; i++) matter.add({ x: x + any(.012), y: y - Math.random() * .05, z: z + any(.012), vy: -.5, pull: 5, life: .5, size: .017, color, alpha: .8, floor: LEVEL * level })
    },
    /** Splash where the jet meets the water. Local x and z. */
    splash(x, z) {
      uniforms.at.value.set(x, z)
      uniforms.stir.value = .5
      for (let i = 0; i < 2; i++) matter.add({ x: x + any(.03), y: LEVEL * level + .004, z: z + any(.03), vx: any(.5), vy: .35 + Math.random() * .5, vz: any(.5), pull: 6, life: .3, size: .005 + Math.random() * .006, color: [.9, .97, 1], alpha: .8, floor: LEVEL * level })
      matter.add({ x: x + any(.05), y: LEVEL * level * Math.random(), z: z + any(.05), vy: .05, life: .5, size: .01, color: [.95, 1, 1], alpha: .5 })
    },
    ripple(strength) { uniforms.stir.value = strength },
    clean() { clearing = 1.4 },
    reset() {
      run = null
      for (const d of drops.splice(0)) group.remove(d.mesh)
      level = 0
      flash.intensity = 0
      matter.clear()
      light.clear()
      wash()
    },
    /** The piece floats, gets smaller and disappears. Resolves at the end. onTick gets the real seconds. */
    react(id, piece, onTick) {
      const metal = METALS[id]
      group.attach(piece)
      piece.position.set(0, LEVEL + .006, .02)
      const angle = .6
      return new Promise(resolve => { run = { metal, piece, onTick, resolve, time: 0, vx: Math.cos(angle) * metal.speed, vz: Math.sin(angle) * metal.speed, size: piece.scale.x, owed: 0 } })
    },
    /** Forgets a running reaction. */
    stop() { run = null },
    update(dt) {
      time += dt
      for (const d of [...drops]) {
        d.age += dt
        const r = .0045
        if (d.age < .35) {
          // Hangs and swells on the tip, a little longer each moment.
          const t = d.age / .35
          d.mesh.scale.set(r * t, r * t * (1 + .5 * t), r * t)
          continue
        }
        d.vy -= 9.8 * dt
        d.mesh.position.y += d.vy * dt
        d.mesh.scale.set(r * .92, r * 1.25, r * .92)
        const top = LEVEL * level
        if (d.mesh.position.y > top) continue
        const { x, z } = d.mesh.position
        uniforms.ring.value.set(x, z, time)
        for (let i = 0; i < 7; i++) {
          const a = i / 7 * Math.PI * 2
          matter.add({ x, y: top + .002, z, vx: Math.cos(a) * .25, vy: .45 + Math.random() * .25, vz: Math.sin(a) * .25, pull: 6, life: .28, size: .0035, color: [.92, .97, 1], alpha: .85, floor: top })
        }
        group.remove(d.mesh)
        drops.splice(drops.indexOf(d), 1)
        d.done()
      }
      uniforms.time.value = time
      uniforms.stir.value = run ? T.MathUtils.lerp(.12, .55, Math.min(1, run.metal.speed * 2)) : T.MathUtils.damp(uniforms.stir.value, 0, 1.6, dt)
      surface.position.y = body.position.y + Math.max(.001, (LEVEL - .012) * level)
      body.scale.y = Math.max(.001, (LEVEL - .012) * level)
      surface.visible = body.visible = level > .01
      if (clearing > 0) {
        clearing -= dt
        pen.globalAlpha = Math.min(1, dt * 4)
        pen.fillStyle = '#000'
        pen.fillRect(0, 0, SIZE, SIZE)
        pen.globalAlpha = 1
        dye *= Math.exp(-4 * dt)
        map.needsUpdate = true
        if (clearing <= 0) wash()
      } else if (dye > 0) { // The dye spreads slowly.
        pen.globalAlpha = .32
        const grow = SIZE * .006
        pen.drawImage(canvas, -grow, -grow, SIZE + grow * 2, SIZE + grow * 2)
        pen.globalAlpha = 1
        map.needsUpdate = true
      }
      const deep = Math.min(1, dye)
      bodyTint.color.setRGB(.36 + deep * .5, .66 - deep * .6, .78 - deep * .42)
      bodyTint.opacity = .26 + deep * .55

      if (run) {
        const { metal, piece } = run, t = run.time / metal.show
        run.time += dt
        // Skates over the water and turns back at the glass.
        const lift = Math.sin(time * 9) * .0015, reach = R - .05
        run.vx += any(metal.speed * 9) * dt
        run.vz += any(metal.speed * 9) * dt
        const pace = Math.hypot(run.vx, run.vz) || 1, want = metal.speed * (.75 + .45 * Math.sin(run.time * 2.3))
        run.vx *= want / pace
        run.vz *= want / pace
        piece.position.x += run.vx * dt
        piece.position.z += run.vz * dt
        const out = Math.hypot(piece.position.x, piece.position.z)
        if (out > reach) {
          const nx = piece.position.x / out, nz = piece.position.z / out, push = run.vx * nx + run.vz * nz
          piece.position.x = nx * reach
          piece.position.z = nz * reach
          if (push > 0) {
            run.vx -= 2 * push * nx
            run.vz -= 2 * push * nz
          }
        }
        piece.position.y = LEVEL + .006 + lift
        piece.rotation.y += dt * metal.speed * 14
        if (metal.melts && t > .07) piece.geometry = ball
        const size = run.size * Math.cbrt(Math.max(.004, 1 - t))
        piece.scale.setScalar(size)
        const { x, y, z } = piece.position
        uniforms.at.value.set(x, z)
        stain(x, z, Math.min(1, dt * (metal.burns ? 7 : metal.melts ? 5 : 3.4)))
        dye = Math.min(1, dye + dt / metal.show * 1.1)
        run.owed += dt
        while (run.owed > 0) {
          run.owed -= 1 / (metal.fizz + metal.steam)
          if (Math.random() * (metal.fizz + metal.steam) < metal.fizz) {
            const a = Math.random() * 7, d = size * (.8 + Math.random() * .9)
            matter.add({ x: x + Math.cos(a) * d, y: LEVEL + .003, z: z + Math.sin(a) * d, vx: Math.cos(a) * .05, vz: Math.sin(a) * .05, life: .35 + Math.random() * .5, size: .006 + Math.random() * .011, color: [.95, .98, 1], alpha: .8 })
          } else matter.add({ x: x + any(.02), y: y + .02, z: z + any(.02), vx: any(.05), vy: .12 + Math.random() * .12, vz: any(.05), drag: .5, life: 1.3 + Math.random(), size: .05, grow: .13, color: [.86, .88, .92], alpha: .1 })
          if (Math.random() < .25) matter.add({ x: x + any(.04), y: LEVEL - .008, z: z + any(.04), vy: -.035 - Math.random() * .03, drag: .6, life: 1.6, size: .02, grow: .016, color: [.82, .05, .4], alpha: .3, floor: .02 })
          if (metal.burns) {
            for (let i = 0; i < 2; i++) light.add({ x: x + any(size * 1.6), y: y + size * .6, z: z + any(size * 1.6), vx: any(.09), vy: .3 + Math.random() * .35, vz: any(.09), drag: 1.2, life: .25 + Math.random() * .3, size: .06 + Math.random() * .04, grow: -.07, color: i ? [.75, .22, 1.5] : [1.2, .75, 1.5], alpha: .34 })
            if (Math.random() < .16) light.add({ x, y: y + .02, z, vx: any(1.7), vy: .5 + Math.random() * 1.1, vz: any(1.7), pull: 3.4, life: .5 + Math.random() * .5, size: .012, color: [5, 3, 5], floor: LEVEL })
          }
        }
        flash.position.set(x, y + .12, z)
        flash.intensity = metal.burns ? .16 + Math.random() * .1 : 0
        uniforms.flare.value.setRGB(.9, .35, 1.5).multiplyScalar(metal.burns ? .5 + Math.random() * .25 : 0)
        run.onTick(Math.min(1, t) * metal.seconds)
        if (run.time >= metal.show) {
          if (metal.burns) {
            for (let i = 0; i < 90; i++) light.add({ x, y: y + .02, z, vx: any(2.8), vy: .4 + Math.random() * 1.9, vz: any(2.8), pull: 4, life: .5 + Math.random() * .8, size: .015, color: [5, 3.2, 4.6], floor: LEVEL })
            light.add({ x, y: y + .05, z, life: .28, size: .6, color: [1.4, .8, 2], alpha: .6 })
          }
          piece.removeFromParent()
          const { resolve } = run
          run = null
          resolve()
        }
      } else {
        flash.intensity = T.MathUtils.damp(flash.intensity, 0, 6, dt)
        uniforms.flare.value.multiplyScalar(Math.exp(-7 * dt))
      }
      matter.update(dt)
      light.update(dt)
    }
  }
}
