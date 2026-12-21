import * as T from 'three'
import { createDeskBook } from './desk-book.js'
import { onTravel } from '../chem/study.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { setBakeRenderer } from './bake.js'
import { createBus } from './bus.js'
import { hud } from './hud.js'
import { lookOf } from './looks.js'
import { createInput } from './input.js'
import { openProfile } from './profile.js'
import { createSceneManager } from './scene-manager.js'
import { confetti } from './confetti.js'
import { sfx, startSfx } from './sfx.js'
import { createStore } from './store.js'
import { createView } from './view.js'

function profileStorage() {
  try { return window.localStorage } catch { return null }
}

/**
 * Starts the renderer, the loop and the first scene.
 * @param {object} options See createSceneManager for scenes and overlays
 * @param {import('./contracts.js').SceneId} options.start
 * @param {object} [options.params] Passed to the first scene
 * @param {object} [options.bus] Shared with the site around the laboratory, like the store
 */
export async function createApp({ scenes, overlays, start, params, bus = createBus(), store = createStore(profileStorage()) }) {
  hud.mount()
  startSfx()
  const canvas = document.getElementById('view')
  let renderer
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  } catch (error) {
    hud.toast('3B görüntü açılamadı. Tarayıcıda WebGL 2 desteğini kontrol edin.', 3600)
    throw error
  }
  setBakeRenderer(renderer)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(62, 1, .05, 1000)
  const view = createView(renderer, scene, camera)
  const studio = new T.PMREMGenerator(renderer)
  scene.environment = studio.fromScene(new RoomEnvironment(), .04).texture
  scene.environmentIntensity = .35
  studio.dispose()
  // Canvas signs need the font before the scenes are built.
  await document.fonts.load('600 60px Inter', 'Laboratuvarı ğşİ')

  const input = createInput(canvas, { onFree: () => hud.toast('Fare serbest: düğmelere basabilirsin. Devam etmek için sahneye tıkla.', 4) })
  /** @type {import('./contracts.js').SceneContext} */
  const ctx = { renderer, scene, camera, input, bus, store }

  // The core is the only writer of progress. Modules just emit the events.
  bus.on('experiment:done', ({ experimentId }) => store.set({ completedExperiments: [...store.completedExperiments, experimentId] }))
  bus.on('card:unlocked', ({ cardId }) => store.set({ cards: [...store.cards, cardId] }))
  bus.on('card:unlocked', () => {
    confetti()
    sfx('win')
  })
  const showName = ({ name, look }) => hud.name(name, lookOf(look).portrait)
  store.subscribe(showName)
  showName(store)
  // The way back is always there: the button in the top bar or the H key.
  const goHome = () => { if (document.body.dataset.scene !== 'hub' && !document.querySelector('.hud-fade.on')) bus.emit('scene:goto', { to: 'hub' }) }
  hud.onHome(goHome)
  // A game has its own window, which holds back the normal keys.
  window.addEventListener('keydown', ({ code, target }) => { if (code === 'KeyH' && !target.closest?.('input, textarea, [contenteditable]') && document.querySelector('dialog.target[open], dialog.lab[open]') && !document.querySelector('dialog:modal:not(.ls)')) goHome() })
  const profile = () => openProfile(ctx)
  hud.onProfile(profile)
  // Defterim: the page of each ready experiment; its button opens that experiment again.
  const openExperiment = id => bus.emit('scene:goto', ['circuit', 'spring', 'faraday'].includes(id) ? { to: 'physics-lab', params: { play: id } } : { to: id })
  onTravel(openExperiment)
  const deskBook = createDeskBook(ctx, openExperiment)
  hud.onJournal(deskBook.open)

  const manager = createSceneManager(ctx, { scenes, overlays })
  let last = performance.now()
  renderer.setAnimationLoop(now => {
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000))
    last = now
    input.beginFrame(dt)
    if (input.pressed('KeyH')) goHome()
    if (input.pressed('KeyP')) profile()
    manager.update(dt)
    deskBook.update(dt) // After the scene: it needs the camera of this frame.
    // A page, the report, the certificate or the formulas hide the room: drawing it behind them only makes them stutter.
    if (!manager.covered && !document.querySelector('dialog.rp[open], dialog.study[open]')) view.render(dt)
    input.endFrame()
  })
  await manager.goto({ to: start, params })
  return ctx
}
