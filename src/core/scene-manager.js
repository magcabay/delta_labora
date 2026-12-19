import { SCENE_TITLES } from './contracts.js'
import { hud } from './hud.js'
import { getOutfit } from './outfit.js'
import { getPlayer } from './player.js'

const LABS = ['physics-lab', 'bio-lab']

/**
 * Switches scenes on scene:goto and opens overlays on their own event.
 * @param {import('./contracts.js').SceneContext} ctx
 * @param {object} options
 * @param {Partial<Record<import('./contracts.js').SceneId, () => import('./contracts.js').LabScene>>} options.scenes
 * @param {Record<string, () => import('./contracts.js').LabScene>} [options.overlays] Bus event -> factory
 */
export function createSceneManager(ctx, { scenes, overlays = {} }) {
  const ready = new Map()
  const openOverlays = new Map()
  const subscriptions = []
  let current = null, busy = false, queued = null

  function load(key, factory) {
    if (!ready.has(key)) {
      const pending = (async () => {
        const scene = factory()
        await scene.init(ctx)
        return scene
      })()
      pending.catch(() => ready.delete(key)) // Allow another try.
      ready.set(key, pending)
    }
    return ready.get(key)
  }
  function leave() {
    const scene = current
    current = null
    try {
      scene?.exit()
    } catch (error) {
      console.error('[scenes] exit failed for ' + scene.id, error)
    }
    // Sky and fog belong to one scene only.
    ctx.scene.background = ctx.scene.fog = null
  }

  async function goto({ to, params } = {}) {
    if (!Object.hasOwn(scenes, to)) return console.error('[scenes] Unknown scene: ' + to)
    if (busy) {
      queued = { to, params }
      return
    }
    busy = true
    ctx.input.enabled = false
    const teleport = hud.teleport(SCENE_TITLES[to], current !== null)
    await teleport.covered
    leave()
    hud.steps()
    let failed = false
    try {
      const scene = await load(to, scenes[to])
      // Nobody works in a laboratory without safety gear, also on the dev pages.
      if (LABS.includes(to)) getOutfit(getPlayer(ctx)).wearAll()
      await scene.enter(params)
      // Prepare shaders behind the teleport screen to avoid a stutter on arrival.
      ctx.renderer.compile(ctx.scene, ctx.camera)
      current = scene
      hud.title(SCENE_TITLES[to])
      document.body.dataset.scene = to
    } catch (error) {
      failed = true
      console.error('[scenes] Could not enter ' + to, error)
      hud.toast('Bu laboratuvar açılamadı.')
    }
    await teleport.finish()
    ctx.input.enabled = true
    busy = false
    const next = queued ?? (failed && to !== 'hub' ? { to: 'hub' } : null)
    queued = null
    if (next) await goto(next)
  }

  async function openOverlay(event, params) {
    try {
      const overlay = await load(event, overlays[event])
      if (openOverlays.has(event)) overlay.exit()
      openOverlays.set(event, overlay)
      await overlay.enter(params)
    } catch (error) {
      console.error('[scenes] Could not open ' + event, error)
      hud.toast('Bu bölüm açılamadı.')
    }
  }

  subscriptions.push(ctx.bus.on('scene:goto', goto))
  for (const event of Object.keys(overlays)) {
    subscriptions.push(ctx.bus.on(event, params => openOverlay(event, params)))
  }

  return {
    goto,
    /** True while the current scene is a page that hides the 3D view. */
    get covered() { return current?.covered === true },
    update(dt) {
      current?.update(dt)
      for (const overlay of openOverlays.values()) overlay.update(dt)
    },
    async dispose() {
      for (const unsubscribe of subscriptions) unsubscribe()
      leave()
      for (const overlay of openOverlays.values()) overlay.exit()
      for (const scene of await Promise.allSettled(ready.values())) scene.value?.dispose()
      ready.clear()
      openOverlays.clear()
    }
  }
}
