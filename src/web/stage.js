import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { still } from './dom.js'

const RATIOS = [1.75, 1.25, 1, .75]
/** A small or weak device gets fewer particles, no shadows and no parallax. */
export const light = () => matchMedia('(max-width: 760px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4

/**
 * One 3D picture inside `host`. It only draws while it can be seen, lowers its own resolution when
 * frames are slow, and gives all graphics memory back in dispose(). Returns null without WebGL; the
 * host then keeps its still picture.
 * @param {HTMLElement} host
 * @param {(stage: object) => Promise<{ update(dt: number, pointer: {x:number,y:number}): void, resize?(aspect: number): void }>} build
 */
export function createStage(host, build, { fov = 30 } = {}) {
  let renderer
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    host.classList.add('no-gl')
    return null
  }
  const canvas = renderer.domElement, scene = new T.Scene(), camera = new T.PerspectiveCamera(fov, 1, .1, 60)
  canvas.setAttribute('aria-hidden', 'true')
  renderer.toneMapping = T.ACESFilmicToneMapping
  const studio = new T.PMREMGenerator(renderer), room = new RoomEnvironment()
  scene.environment = studio.fromScene(room, .04).texture
  room.dispose()
  studio.dispose()
  host.prepend(canvas)

  const pointer = { x: 0, y: 0 }
  let content = null, seen = true, frame = 0, last = 0, level = 0, slow = 0, dead = false, dirty = true
  const stage = { renderer, scene, camera, host, light: light(), get size() { return { width: host.clientWidth, height: host.clientHeight } } }

  function resize() {
    const { width, height } = stage.size
    if (!width || !height) return
    renderer.setPixelRatio(Math.min(RATIOS[level], devicePixelRatio))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    content?.resize?.(camera.aspect)
    camera.updateProjectionMatrix()
    dirty = true
    if (host.classList.contains('ready')) run()
  }
  function draw(now) {
    frame = 0
    const passed = (now - last) / 1000, dt = Math.min(.05, Math.max(0, passed))
    last = now
    const quiet = still()
    // Without motion the picture is drawn once and again only after a change.
    if (quiet && !dirty) return
    if (!quiet) frame = requestAnimationFrame(draw)
    dirty = false
    content.update(quiet ? 0 : dt, quiet ? { x: 0, y: 0 } : pointer)
    renderer.render(scene, camera)
    slow = passed > .026 && passed < .5 ? slow + 1 : Math.max(0, slow - 2)
    if (slow > 50 && level < RATIOS.length - 1) {
      slow = 0
      level++
      resize()
    }
  }
  function run() {
    const wanted = content && seen && !document.hidden && !dead && host.classList.contains('ready')
    if (!wanted) cancelAnimationFrame(frame), frame = 0
    else if (!frame) {
      last = performance.now()
      dirty = true
      frame = requestAnimationFrame(draw)
    }
  }
  const move = event => {
    const box = host.getBoundingClientRect()
    pointer.x = Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1))
    pointer.y = Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1))
  }
  const sizes = new ResizeObserver(resize), sight = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run() }, { rootMargin: '80px' })
  sizes.observe(host)
  sight.observe(host)
  if (!stage.light) window.addEventListener('pointermove', move, { passive: true })
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  preference.addEventListener('change', run)
  window.addEventListener('labora:motion', run)
  document.addEventListener('visibilitychange', run)
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); host.classList.add('no-gl') })

  const ready = build(stage).then(async made => {
    if (dead) return
    content = made
    resize()
    content.update(0, pointer)
    await renderer.compileAsync(scene, camera).catch(() => {})
    if (dead) return
    host.classList.add('ready')
    run()
  }).catch(error => {
    console.error('[stage]', error)
    if (!dead) host.classList.add('no-gl')
  })

  return {
    ready,
    /** Draws once more while motion is off. */
    poke() { dirty = true; run() },
    dispose() {
      dead = true
      run()
      sizes.disconnect()
      sight.disconnect()
      window.removeEventListener('pointermove', move)
      preference.removeEventListener('change', run)
      window.removeEventListener('labora:motion', run)
      document.removeEventListener('visibilitychange', run)
      scene.environment?.dispose()
      scene.traverse(node => {
        node.geometry?.dispose()
        for (const material of [node.material].flat()) {
          if (!material) continue
          for (const value of Object.values(material)) if (value?.isTexture) value.dispose()
          for (const { value } of Object.values(material.uniforms ?? {})) if (value?.isTexture) value.dispose()
          material.dispose()
        }
      })
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
      host.classList.remove('ready')
    }
  }
}
