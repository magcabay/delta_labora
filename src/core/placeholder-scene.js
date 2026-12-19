import { SCENE_TITLES } from './contracts.js'
import { createInteractions } from './interactions.js'
import { getPlayer } from './player.js'
import { createRoom } from './room.js'

const THEMES = { 'chem-lab': 'chemistry', 'bio-lab': 'biology' }

/**
 * Walkable "Yakında" room. Stands in for laboratories that are not built yet
 * and for the other modules on the dev pages.
 * @returns {import('./contracts.js').LabScene}
 */
export function createPlaceholderScene(id) {
  let ctx, player, room, spots
  return {
    id,
    init(context) {
      ctx = context
      player = getPlayer(ctx)
      spots = createInteractions(ctx, player.position)
      room = createRoom({ width: 12, depth: 9, theme: THEMES[id] ?? 'physics', furnish: ['left'] })
      room.addSign({ text: SCENE_TITLES[id], x: 0, y: 2.5, z: -4.4, height: .5 })
      room.addSign({ text: 'Yakında', x: 0, y: 1.75, z: -4.4 })
      if (id !== 'hub') {
        const door = room.addDoor({ x: 6, z: 0, turn: -Math.PI / 2, label: 'Ana Laboratuvar' })
        spots.add({ ...door, label: 'Ana laboratuvara dön', use: () => ctx.bus.emit('scene:goto', { to: 'hub' }) })
      }
    },
    enter() {
      ctx.scene.add(room.group)
      player.enter({ bounds: room.bounds, colliders: room.colliders, spawn: { x: 0, z: 2 } })
    },
    update(dt) {
      player.update(dt)
      room.update(dt)
      spots.update()
    },
    exit() {
      spots.clear()
      player.exit()
      room.group.removeFromParent()
    },
    dispose: () => room.dispose()
  }
}
