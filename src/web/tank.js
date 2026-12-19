// The water tank of the first page: a glass box, living water and one beam of light. The angle is real (Snell).
import * as T from 'three'
import { cross } from '../physics/optics.js'
import { still } from './dom.js'
import { createStage } from './stage.js'

const RAD = Math.PI / 180
const W = 5.2, H = 2.5, D = 1.5, LEVEL = .42 // Half of the numbers is on each side of the middle; LEVEL is the surface.
const HIT = new T.Vector3(-.55, LEVEL, 0), FLOOR = -H / 2
const LINE = 0x9fe8ff, BEAM = 0xd9fbff, HALO = 0x22b8ee

// Our own web of light: the borders between slowly moving cells.
const webOfLight = `
  vec2 spot(vec2 c) { return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }
  float cells(vec2 p, float t) {
    vec2 base = floor(p), f = fract(p); float a = 9., b = 9.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y)), o = spot(base + g);
      float d = length(g + .5 + .42 * sin(t + 6.283 * o) - f);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return b - a;
  }
  float web(vec2 p, float t) {
    for (float i = 1.; i < 4.; i++) p += .32 / i * vec2(sin(p.y * 1.9 * i + t * .9 + i), cos(p.x * 1.7 * i - t * .7 + i * 2.));
    float a = cells(p, t), b = cells(p * 1.35 + 7., t * 1.2);
    float patchy = .35 + .65 * smoothstep(-.6, 1., sin(p.x * .9 + t * .5) * cos(p.y * 1.3 - t * .4));
    return (exp(-a * 13.) + .55 * exp(-b * 17.) + .22 * exp(-a * 4.)) * patchy;
  }`
const uvShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }'

const light = (color, opacity) => new T.MeshBasicMaterial({ color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false })

/** A beam is three tubes inside each other: a white core and two soft halos. */
function createBeam(color = BEAM, halo = HALO) {
  const group = new T.Group(), shape = new T.CylinderGeometry(1, 1, 1, 12, 1, true).translate(0, .5, 0)
  const parts = [[.011, color, 1], [.03, halo, .42], [.075, halo, .13]].map(([r, tone, opacity]) => {
    const tube = new T.Mesh(shape, light(tone, opacity))
    tube.userData = { r, opacity }
    group.add(tube)
    return tube
  })
  const up = new T.Vector3(0, 1, 0), along = new T.Vector3()
  return {
    group,
    /** From a point along an angle in the picture plane. share: how strong the light is. */
    set(from, to, share = 1) {
      along.subVectors(to, from)
      const length = along.length()
      group.visible = length > .001 && share > .01
      group.position.copy(from)
      group.quaternion.setFromUnitVectors(up, along.normalize())
      for (const tube of parts) {
        tube.scale.set(tube.userData.r, length, tube.userData.r)
        tube.material.opacity = tube.userData.opacity * share
      }
    }
  }
}

function softDot() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), pen = canvas.getContext('2d'), g = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#fff'); g.addColorStop(.12, '#d9fbffdd'); g.addColorStop(.35, '#22b8ee55'); g.addColorStop(1, '#22b8ee00')
  pen.fillStyle = g
  pen.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}

/**
 * @param {HTMLElement} host
 * @param {{ onLabels?: (points: object) => void }} options onLabels gets the places of the angle texts in the host (px)
 */
export function mountTank(host, { onLabels = () => {} } = {}) {
  const state = { angle: 58, fired: 0, want: 0, shown: 58, measure: 0, wantMeasure: 0 }
  let content = null
  const stage = createStage(host, async ({ scene, camera, light: small }) => {
    const time = { value: 0 }, tank = new T.Group()
    scene.add(tank)

    // Water: a dark body, the web of light on the back wall and on the floor.
    const wall = new T.ShaderMaterial({
      uniforms: { time }, transparent: true, depthWrite: false, vertexShader: uvShader,
      fragmentShader: `varying vec2 vUv; uniform float time; ${webOfLight}
        void main() {
          float depth = 1. - vUv.y, edge = smoothstep(0., .14, vUv.x) * smoothstep(1., .86, vUv.x);
          vec3 body = mix(vec3(.012, .16, .27), vec3(.004, .045, .1), depth);
          float w = web(vUv * vec2(6.5, 2.4), time * .5) * (.06 + .42 * depth * depth);
          gl_FragColor = vec4(body + w * vec3(.05, .5, .72) + vec3(.0, .12, .18) * pow(vUv.y, 6.), .9 * mix(.75, 1., edge));
          #include <colorspace_fragment>
        }`
    })
    const water = LEVEL - FLOOR
    const back = new T.Mesh(new T.PlaneGeometry(W, water), wall)
    back.position.set(0, FLOOR + water / 2, -D / 2)
    const floor = new T.Mesh(new T.PlaneGeometry(W, D), new T.ShaderMaterial({
      uniforms: { time }, transparent: true, depthWrite: false, vertexShader: uvShader,
      fragmentShader: `varying vec2 vUv; uniform float time; ${webOfLight}
        void main() {
          float w = web(vUv * vec2(6.5, 2.), time * .5);
          gl_FragColor = vec4(vec3(.005, .07, .13) + w * vec3(.1, .75, 1.) * .85, .95);
          #include <colorspace_fragment>
        }`
    }))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = FLOOR + .002

    const surface = new T.Mesh(new T.PlaneGeometry(W, D, small ? 70 : 140, small ? 16 : 30).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      uniforms: { time, ring: { value: 0 }, hit: { value: new T.Vector2(HIT.x, HIT.z) } }, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: `varying vec3 world, bend; uniform float time, ring; uniform vec2 hit;
        float wave(vec2 p) {
          float d = length(p - hit);
          return .022 * sin(p.x * 3.1 + time * 1.2) + .016 * sin(p.x * 5.3 - p.y * 4. - time * 1.6) + .012 * sin(p.y * 7. + time * 1.9)
            + ring * .02 * sin(d * 16. - time * 6.) * exp(-d * 2.2);
        }
        void main() {
          vec3 p = position; p.y += wave(p.xz);
          bend = normalize(vec3(wave(position.xz) - wave(position.xz + vec2(.02, 0.)), .02, wave(position.xz) - wave(position.xz + vec2(0., .02))));
          world = (modelMatrix * vec4(p, 1.)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
        }`,
      fragmentShader: `varying vec3 world, bend; uniform vec2 hit;
        void main() {
          vec3 eye = normalize(cameraPosition - world), n = normalize(bend);
          float rim = pow(1. - abs(dot(n, eye)), 3.), shine = pow(max(0., dot(reflect(-normalize(vec3(-.5, .8, .35)), n), eye)), 40.);
          float near = exp(-length(world.xz - hit) * 1.5);
          gl_FragColor = vec4(vec3(.02, .3, .45) + rim * vec3(.16, .62, .82) + shine * 1.2 + near * vec3(.1, .5, .62), .34 + .4 * rim + shine + near * .3);
          #include <colorspace_fragment>
        }`
    }))
    surface.position.y = LEVEL

    // Thin bright edges make the glass; the faces stay almost invisible.
    const edges = new T.Group(), bar = new T.BoxGeometry(1, 1, 1)
    const addEdge = (x, y, z, sx, sy, sz, opacity) => {
      const mesh = new T.Mesh(bar, light(LINE, opacity))
      mesh.position.set(x, y, z)
      mesh.scale.set(sx, sy, sz)
      edges.add(mesh)
    }
    const t = .012
    for (const z of [-D / 2, D / 2]) {
      const near = z > 0 ? .62 : .28
      for (const y of [-H / 2, H / 2]) addEdge(0, y, z, W, t, t, near)
      for (const x of [-W / 2, W / 2]) addEdge(x, 0, z, t, H, t, near)
    }
    for (const x of [-W / 2, W / 2]) for (const y of [-H / 2, H / 2]) addEdge(x, y, 0, t, t, D, .4)
    addEdge(0, LEVEL, D / 2, W, .014, t, .85)
    const face = new T.Mesh(new T.PlaneGeometry(W, H), new T.ShaderMaterial({
      transparent: true, depthWrite: false, vertexShader: uvShader,
      fragmentShader: `varying vec2 vUv; void main() {
        float streak = smoothstep(.05, 0., abs(vUv.x - .1 - vUv.y * .06)) + .6 * smoothstep(.02, 0., abs(vUv.x - .93 - vUv.y * .05));
        gl_FragColor = vec4(vec3(.6, .9, 1.), .02 + .05 * streak); }`
    }))
    face.position.z = D / 2

    // The water also fills the space up to the glass.
    const body = new T.Group(), tint = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: uvShader,
      fragmentShader: `varying vec2 vUv; void main() {
        gl_FragColor = vec4(mix(vec3(.003, .05, .1), vec3(.01, .2, .32), pow(vUv.y, 2.)), .5);
        #include <colorspace_fragment>
      }`
    })
    for (const x of [-W / 2, W / 2]) {
      const side = new T.Mesh(new T.PlaneGeometry(D, water), tint)
      side.rotation.y = Math.PI / 2
      side.position.set(x, FLOOR + water / 2, 0)
      body.add(side)
    }
    const front = new T.Mesh(new T.PlaneGeometry(W, water), tint)
    front.position.set(0, FLOOR + water / 2, D / 2)
    body.add(front)

    const count = small ? 24 : 60, places = new Float32Array(count * 3), bubbles = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ map: softDot(), color: 0xaeeeff, size: .05, transparent: true, opacity: .75, depthWrite: false, blending: T.AdditiveBlending }))
    for (let i = 0; i < count; i++) places.set([(Math.random() - .5) * 1.5 + HIT.x + .5, FLOOR + Math.random() * water, (Math.random() - .5) * D * .8], i * 3)
    bubbles.geometry.setAttribute('position', new T.BufferAttribute(places, 3))

    const incoming = createBeam(), through = createBeam(), mirror = createBeam(0x9fe8ff, 0x1a86b8)
    const spark = new T.Sprite(new T.SpriteMaterial({ map: softDot(), blending: T.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false }))
    spark.position.copy(HIT)
    const normal = new T.LineSegments(new T.BufferGeometry().setFromPoints(Array.from({ length: 22 }, (_, i) => new T.Vector3(HIT.x, FLOOR + .06 + i * (H - .1) / 21, 0))), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4, depthTest: false }))
    const arcOf = () => new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(33 * 3), 3)), new T.LineBasicMaterial({ color: 0x22d3ee, transparent: true, depthTest: false }))
    const arcIn = arcOf(), arcOut = arcOf()
    const bend = (arc, from, to, r) => {
      const spot = arc.geometry.attributes.position
      for (let i = 0; i <= 32; i++) { const a = from + (to - from) * i / 32; spot.setXYZ(i, HIT.x + Math.sin(a) * r, HIT.y + Math.cos(a) * r, 0) }
      spot.needsUpdate = true
      arc.geometry.computeBoundingSphere()
    }
    const order = [back, floor, body, surface, bubbles, normal, mirror.group, through.group, incoming.group, spark, arcIn, arcOut, face, edges]
    order.forEach((item, i) => { item.renderOrder = i; item.traverse(child => { child.renderOrder = i }) })
    tank.add(...order)

    const from = new T.Vector3(), to = new T.Vector3(), label = new T.Vector3()
    let distance = 7
    content = {
      resize(aspect) {
        // The whole tank always fits, with air above it for the beam.
        distance = Math.max(5.5 / aspect, 3.75) / (2 * Math.tan(15 * RAD)) + D / 2
      },
      update(dt, pointer) {
        const quick = still()
        time.value += dt
        const follow = (now, goal, speed) => quick ? goal : now + (goal - now) * (1 - Math.exp(-speed * dt))
        state.shown = follow(state.shown, state.angle, 9)
        state.measure = follow(state.measure, state.wantMeasure, 4)
        state.fired = quick ? state.want : Math.min(state.want, state.fired + dt / 1.1)
        camera.position.set(pointer.x * .35, .62 - pointer.y * .12, distance)
        camera.lookAt(0, .3, 0)
        const a = state.shown * RAD, { angle: refracted, reflect } = cross(state.shown, 1, 1.33), b = refracted * RAD
        from.set(HIT.x - Math.sin(a) * 9, HIT.y + Math.cos(a) * 9, 0)
        incoming.set(from, HIT)
        const reach = Math.min((HIT.y - FLOOR) / Math.cos(b), (W / 2 - HIT.x) / Math.max(.001, Math.sin(b))), go = 1 - (1 - state.fired) ** 2
        to.set(HIT.x + Math.sin(b) * reach * go, HIT.y - Math.cos(b) * reach * go, 0)
        through.set(HIT, to, .92)
        to.set(HIT.x + Math.sin(a) * 2.2 * go, HIT.y + Math.cos(a) * 2.2 * go, 0)
        mirror.set(HIT, to, (.1 + .9 * reflect) * state.fired)
        spark.scale.setScalar(.62 + .05 * Math.sin(time.value * 3) + .25 * Math.sin(Math.PI * state.fired))
        surface.material.uniforms.ring.value = state.fired
        normal.material.opacity = .22 + .3 * state.measure
        arcIn.material.opacity = arcOut.material.opacity = state.measure
        bend(arcIn, 0, -a, .5)
        bend(arcOut, Math.PI, Math.PI - b, .5)
        const spot = bubbles.geometry.attributes.position
        for (let i = 0; i < count; i++) {
          let y = spot.getY(i) + dt * (.08 + i % 7 * .02)
          if (y > LEVEL - .03) y = FLOOR
          spot.setY(i, y)
        }
        spot.needsUpdate = true
        camera.updateMatrixWorld()
        const place = (angle, r) => {
          label.set(HIT.x + Math.sin(angle) * r, HIT.y + Math.cos(angle) * r, 0).project(camera)
          return [(label.x + 1) / 2 * host.clientWidth, (1 - label.y) / 2 * host.clientHeight]
        }
        onLabels({ show: state.measure, in: place(-a / 2 - .04, .78), out: place(Math.PI - b / 2 - .06, .8), normal: place(0, .98) })
      }
    }
    return content
  }, { fov: 30 })
  return {
    stage,
    /** angle in degrees · fire: light enters the water · measure: arcs and numbers are visible */
    set({ angle, fire, measure }) {
      if (angle !== undefined) state.angle = angle
      if (fire !== undefined) { state.want = fire ? 1 : 0; if (!fire) state.fired = 0 }
      if (measure !== undefined) state.wantMeasure = measure ? 1 : 0
      stage?.poke()
    },
    dispose: () => stage?.dispose()
  }
}
