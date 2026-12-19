import { hud } from './hud.js'

/**
 * "Press E" spots. Create once per scene, call update() from scene.update()
 * and clear() from scene.exit().
 * @param {import('./contracts.js').SceneContext} ctx
 * @param {{x:number, z:number}} position Usually player.position
 */
export function createInteractions({ input }, position) {
  /** @type {Array<{x:number, z:number, radius?:number, label:string, use:() => void}>} */
  const spots = []
  return {
    add: spot => { spots.push(spot) },
    update() {
      let nearest = null, best = Infinity
      for (const spot of spots) {
        const distance = Math.hypot(spot.x - position.x, spot.z - position.z)
        if (distance <= (spot.radius ?? 1.3) && distance < best) {
          nearest = spot
          best = distance
        }
      }
      if (input.blocked) nearest = null
      hud.prompt(nearest?.label ?? '', () => input.press('KeyE'))
      if (nearest && input.pressed('KeyE')) nearest.use()
    },
    clear: () => hud.prompt('')
  }
}
