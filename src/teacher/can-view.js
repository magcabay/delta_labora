import * as T from 'three'
import { createCan } from '../core/can.js'
import { disposeTree } from '../core/room.js'

/** Our own moods on top of the shared robot: the shared mood to start from. */
const EXTRA = { suspicious: 'stubborn', shy: 'thinking' }
const CONFETTI = 36, PARTY = 2.6, SPIN = 1
const FREEZE = .55, RISE = 1.3, FADE = .7 // Seconds of the moment when Can is convinced.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Paints Can orange and lets green rise through him. Works on top of the shared materials. */
function createWave(root) {
  const level = { value: -1 }, tint = { value: 0 }, seen = new Set()
  root.traverse(({ material }) => {
    if (!material || seen.has(material)) return
    seen.add(material)
    // Lights change colour completely, the white shell partly, dark parts only show the bright edge.
    const share = { value: material.isMeshBasicMaterial ? 1 : material.color.getHex() === 0xd5dde7 ? .8 : 0 }
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { waveLevel: level, waveTint: tint, waveShare: share })
      shader.vertexShader = 'varying float vWaveY;\n' + shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nvWaveY = (modelMatrix * vec4(transformed, 1.)).y;')
      shader.fragmentShader = 'varying float vWaveY; uniform float waveLevel, waveTint, waveShare;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
        float waveEdge = smoothstep(waveLevel - .1, waveLevel + .1, vWaveY), waveBand = (vWaveY - waveLevel) / .07;
        vec3 waveColor = mix(vec3(.1, 1., .35), vec3(1., .36, .03), waveEdge);
        outgoingLight = mix(outgoingLight, waveColor * 1.3, waveTint * waveShare) + waveTint * exp(-waveBand * waveBand) * vec3(.5, 1.4, .8);
        #include <opaque_fragment>`)
    }
  })
  return { level, tint }
}

/** Adds eyelids, red cheeks and a folding antenna to Can's head. */
function dressHead(can) {
  const head = can.root.children[0].children[0]
  const flat = (color, opacity = 1) => new T.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false })
  const add = (geometry, material, x, y) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, .293)
    mesh.renderOrder = 2
    mesh.visible = false
    head.add(mesh)
    return mesh
  }
  const lid = new T.PlaneGeometry(.1, .034), cheek = new T.CircleGeometry(.032, 24)
  const black = flat(0x04070d), pink = flat(0xff6f91, .75)
  const lids = [], cheeks = []
  for (const side of [-1, 1]) {
    lids.push(add(lid, black, side * .105, .034), add(lid, black, side * .105, -.026))
    cheeks.push(add(cheek, pink, side * .17, -.06))
  }
  const antenna = new T.Group()
  antenna.position.y = .25
  const parts = head.children.filter(({ geometry }) =>
    geometry?.parameters.radiusTop === .01 || geometry?.parameters.radius === .036)
  for (const part of parts) {
    part.position.y -= antenna.position.y
    antenna.add(part)
  }
  head.add(antenna)
  return { head, lids, cheeks, antenna }
}

function createConfetti() {
  const group = new T.Group(), shape = new T.PlaneGeometry(.06, .1)
  const colors = [0x0a74c4, 0x0f8059, 0xffad33].map(color => new T.MeshBasicMaterial({ color, side: T.DoubleSide }))
  for (let i = 0; i < CONFETTI; i++) group.add(new T.Mesh(shape, colors[i % colors.length]))
  group.visible = false
  return {
    group,
    draw(t) {
      group.children.forEach((piece, i) => {
        const angle = i * 2.4, speed = .35 + (i % 7) * .07
        piece.position.set(Math.cos(angle) * speed * t * 1.2, .1 + (1.1 + (i % 5) * .22) * t - 1.1 * t * t, Math.sin(angle) * speed * t * .6 + .3)
        piece.rotation.set(t * (3 + i % 4), t * (2 + i % 3), i)
      })
    }
  }
}

/** Can on a stage of his own, because a dialog covers the main scene. */
export function createCanView(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, .1, 10)
  camera.position.set(0, .05, 3.3)
  const key = new T.DirectionalLight(0xfff4e2, 2.6)
  key.position.set(1.5, 2, 3)
  const can = createCan(), wave = createWave(can.root), { head, lids, cheeks, antenna } = dressHead(can), confetti = createConfetti()
  scene.add(new T.HemisphereLight(0xdcebff, 0x5d7490, 1.8), key, can.root, confetti.group)
  let width = 0, height = 0, mood = 'happy', party = PARTY, talking = false, moment = null
  return {
    set talking(value) { can.talking = talking = value },
    /** Can's shared moods, and also suspicious (narrow eyes) and shy (red cheeks, antenna down). */
    setMood(next) {
      mood = next
      can.setMood(EXTRA[next] ?? next)
      for (const mesh of lids) mesh.visible = next === 'suspicious'
      for (const mesh of cheeks) mesh.visible = next === 'shy'
    },
    /** One turn around and confetti. */
    celebrate() { if (!calm()) party = 0 },
    /** Time stops, then Can turns from orange to green, from bottom to top. */
    convince(done) {
      if (calm()) return done()
      moment = { time: 0, done }
    },
    cancel() {
      moment = null
      wave.tint.value = 0
    },
    update(dt) {
      if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
        width = canvas.clientWidth
        height = canvas.clientHeight
        if (!width || !height) return
        renderer.setSize(width, height, false)
        camera.aspect = width / height
        camera.setViewOffset(width, height, width * -.1, 0, width, height) // Room for the badges on the left.
        camera.updateProjectionMatrix()
      }
      head.rotation.x = T.MathUtils.damp(head.rotation.x, mood === 'shy' ? .3 : 0, 6, dt)
      antenna.rotation.z = T.MathUtils.damp(antenna.rotation.z, mood === 'shy' ? 1.9 : 0, 5, dt)
      // He leans towards the student while he talks.
      can.root.rotation.x = T.MathUtils.damp(can.root.rotation.x, talking ? .15 : 0, 4, dt)
      can.root.position.z = T.MathUtils.damp(can.root.position.z, talking ? .32 : 0, 4, dt)
      party = Math.min(PARTY, party + dt)
      can.root.rotation.y = T.MathUtils.smootherstep(party, 0, SPIN) * Math.PI * 2
      confetti.group.visible = party < PARTY
      if (confetti.group.visible) confetti.draw(party)
      let frozen = false
      if (moment) {
        const { done } = moment, time = moment.time += dt, green = FREEZE + RISE
        frozen = time < FREEZE
        wave.level.value = T.MathUtils.lerp(-.85, .9, T.MathUtils.smootherstep(time, FREEZE, green))
        wave.tint.value = Math.min(1, time / .2, Math.max(0, 1 - (time - green) / FADE))
        if (time >= green + FADE) moment = null
        else if (time >= green) moment.done = null
        if (time >= green) done?.()
      }
      can.update(frozen ? 0 : dt)
      renderer.render(scene, camera)
    },
    dispose() {
      disposeTree(scene)
      renderer.dispose()
    }
  }
}
