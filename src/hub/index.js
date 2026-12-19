import { createInteractions } from '../core/interactions.js'
import { getPlayer } from '../core/player.js'
import { createRoom } from '../core/room.js'

/**
 * Module A. Stub: room, doors and the empty safety area.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createHubScene() {
  let ctx, player, room, spots
  return {
    id: 'hub',
    init(context) {
      ctx = context
      player = getPlayer(ctx)
      spots = createInteractions(ctx, player.position)
      room = createRoom({ width: 16, depth: 13 })
      const doors = [
        { to: 'chem-lab', label: 'Kimya Laboratuvarı', x: -5, z: -6.45, color: 0xd9843b },
        { to: 'physics-lab', label: 'Fizik Laboratuvarı', x: 0, z: -6.45, color: 0x2f8fd0 },
        { to: 'bio-lab', label: 'Biyoloji Laboratuvarı', x: 5, z: -6.45, color: 0x4fa854 },
        { to: 'planet-lab', label: 'Gezegen Laboratuvarı', x: 7.95, z: 0, turn: -Math.PI / 2, color: 0x8a63c9 }
      ]
      for (const { to, ...door } of doors) {
        spots.add({ ...room.addDoor(door), label: door.label, use: () => ctx.bus.emit('scene:goto', { to }) })
      }
      // TODO(A): name entry, coat, goggles and gloves go here.
      room.addSign({ text: 'Laboratuvar Kuralları', x: -7.95, z: 0, turn: Math.PI / 2 })
      room.addBench({ x: -7.3, z: 0, w: .9, d: 3 })
    },
    enter() {
      ctx.scene.add(room.group)
      player.enter({ bounds: room.bounds, colliders: room.colliders, spawn: { x: 0, z: 3 } })
    },
    update(dt) {
      player.update(dt)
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
