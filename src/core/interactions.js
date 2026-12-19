import { hud } from './hud.js'

/**
 * "Press E" spots. Create once per scene, call update() from scene.update()
 * and clear() from scene.exit().
 * @param {import('./contracts.js').SceneContext} ctx
 * @param {{x:number, z:number}} position Usually player.position
 */
export function createInteractions({ input }, position) {
  /** @type {Array<{x:number, z:number, radius?:number, label:string, use:() => void, touch?:boolean}>} */
  const spots = []
  return {
    add: spot => { spots.push(spot) },
    update() {
      if (input.blocked) return hud.prompt('')
      // Touch spots work by walking in, without a key.
      const entered = spots.find(spot => spot.touch && Math.hypot(spot.x - position.x, spot.z - position.z) <= (spot.radius ?? .8))
      if (entered) return entered.use()
      let nearest = null, best = Infinity
      for (const spot of spots) {
        if (spot.touch) continue
        const distance = Math.hypot(spot.x - position.x, spot.z - position.z)
        if (distance <= (spot.radius ?? 1.3) && distance < best) {
          nearest = spot
          best = distance
        }
      }
      hud.prompt(nearest?.label ?? '', () => input.press('KeyE'))
      if (nearest && input.pressed('KeyE')) nearest.use()
    },
    clear: () => hud.prompt('')
  }
}
