import { hud } from './hud.js'
import { sfx } from './sfx.js'

const DWELL = 600 // Milliseconds of standing at a spot before it works by itself.

/**
 * Places that react to the student. Standing there is enough; E, a click or the
 * on-screen button are faster. Create once per scene, call update() from
 * scene.update() and clear() from scene.exit().
 *
 * Spot: auto false waits for a click or E (use it for buttons the student must
 * decide to press), touch true works at once, enabled() false hides the spot.
 * @param {import('./contracts.js').SceneContext} ctx
 * @param {{x:number, z:number}} position Usually player.position
 */
export function createInteractions({ input }, position) {
  /** @type {Array<{x:number, z:number, radius?:number, label:string, use:() => void, auto?:boolean, touch?:boolean, enabled?:() => boolean}>} */
  const spots = []
  const spent = new Set() // Used already; the student has to step away first.
  let current = null, since = 0, arriving = true
  const distance = spot => Math.hypot(spot.x - position.x, spot.z - position.z)
  const near = spot => (spot.enabled?.() ?? true) && distance(spot) <= (spot.radius ?? (spot.touch ? .8 : 1.3))

  function use(spot) {
    spent.add(spot)
    current = null
    hud.prompt('')
    if (!spot.touch) sfx('take')
    spot.use()
  }
  return {
    add: spot => { spots.push(spot) },
    update() {
      if (input.blocked) return hud.prompt('')
      for (const spot of spots) {
        if (!near(spot)) spent.delete(spot)
        else if (arriving) spent.add(spot) // Never trigger what is next to the spawn.
      }
      arriving = false
      const inside = spots.filter(near)
      const entered = inside.find(spot => spot.touch && !spent.has(spot))
      if (entered) return use(entered)
      const nearest = inside.filter(spot => !spot.touch).sort((a, b) => distance(a) - distance(b))[0] ?? null
      if (nearest !== current) {
        current = nearest
        since = performance.now()
      }
      if (!nearest) return hud.prompt('')
      const waits = nearest.auto !== false && !spent.has(nearest)
      const progress = waits ? Math.min(1, (performance.now() - since) / DWELL) : 0
      hud.prompt(nearest.label, () => input.press('KeyE'), progress)
      if (progress === 1 || input.pressed('KeyE') || input.pressed('Click')) use(nearest)
    },
    clear() {
      hud.prompt('')
      spent.clear()
      current = null
      arriving = true
    }
  }
}
