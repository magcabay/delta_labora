import * as T from 'three'
import cloudsUrl from '../assets/clouds.jpg'
import { createBus } from './bus.js'
import { hud } from './hud.js'
import { createInput } from './input.js'
import { createSceneManager } from './scene-manager.js'
import { createStore } from './store.js'

function profileStorage() {
  try { return window.localStorage } catch { return null }
}

/**
 * Starts the renderer, the loop and the first scene.
 * @param {object} options See createSceneManager for scenes and overlays
 * @param {import('./contracts.js').SceneId} options.start
 */
export async function createApp({ scenes, overlays, start }) {
  hud.mount()
  const canvas = document.getElementById('view')
  let renderer
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  } catch (error) {
    hud.toast('3B görüntü açılamadı. Tarayıcıda WebGL 2 desteğini kontrol edin.', 3600)
    throw error
  }
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(62, 1, .05, 1000)
  function resize() {
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  const [sky] = await Promise.all([
    new T.TextureLoader().loadAsync(cloudsUrl),
    // Canvas signs need the font before the scenes are built.
    document.fonts.load('600 72px Oxanium', 'Laboratuvarı ğşİ')
  ])
  sky.mapping = T.EquirectangularReflectionMapping
  sky.colorSpace = T.SRGBColorSpace
  scene.environment = sky
  scene.environmentIntensity = .35

  const input = createInput(canvas), bus = createBus(), store = createStore(profileStorage())
  /** @type {import('./contracts.js').SceneContext} */
  const ctx = { renderer, scene, camera, input, bus, store }

  // The core is the only writer of progress. Modules just emit the events.
  bus.on('experiment:done', ({ experimentId }) => store.set({ completedExperiments: [...store.completedExperiments, experimentId] }))
  bus.on('card:unlocked', ({ cardId }) => store.set({ cards: [...store.cards, cardId] }))
  store.subscribe(profile => hud.name(profile.name))
  hud.name(store.name)

  const manager = createSceneManager(ctx, { scenes, overlays })
  let last = performance.now()
  renderer.setAnimationLoop(now => {
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000))
    last = now
    input.beginFrame()
    manager.update(dt)
    renderer.render(scene, camera)
    input.endFrame()
  })
  await manager.goto({ to: start })
  return ctx
}
