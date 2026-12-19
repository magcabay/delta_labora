import { createGear } from './gear.js'

const outfits = new WeakMap()

/**
 * The student's safety gear. One set per player, so it stays on in every scene.
 * @param {ReturnType<typeof import('./player.js').getPlayer>} player
 */
export function getOutfit(player) {
  if (!outfits.has(player)) {
    const gear = createGear(), worn = new Set()
    outfits.set(player, {
      gear, worn,
      get complete() { return worn.size === Object.keys(gear).length },
      /** Puts everything on at once, without the dressing scene. */
      wearAll() {
        for (const [id, pieces] of Object.entries(gear)) {
          if (worn.has(id)) continue
          worn.add(id)
          for (const { anchor, mesh } of pieces) {
            player.character.anchors[anchor].add(mesh)
            mesh.position.set(0, 0, 0)
            mesh.quaternion.identity()
            mesh.scale.setScalar(1)
          }
        }
        player.character.dress()
      }
    })
  }
  return outfits.get(player)
}
