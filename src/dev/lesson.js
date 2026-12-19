// Working example of createLesson(). Copy the steps() idea into your own scene.
import { createCan } from '../core/can.js'
import { hud } from '../core/hud.js'
import { createInteractions } from '../core/interactions.js'
import { createLesson } from '../core/lesson.js'
import { getPlayer } from '../core/player.js'
import { createBall, createFeather, createPump } from '../core/props.js'
import { createRoom } from '../core/room.js'
import { createDevApp } from './dev-app.js'

const TABLE = { x: 0, z: -2.6 }, TOP = .98

function createExampleScene() {
  let ctx, player, spots, room, can, lesson
  async function steps() {
    const place = x => ({ x: TABLE.x + x, y: TOP, z: TABLE.z })
    await lesson.say('feather-start', 'feather-bring-ball')
    await lesson.bring('ball', place(-.5))
    await lesson.say('feather-bring-feather')
    await lesson.bring('feather', place(0))
    await lesson.say('feather-bring-pump')
    await lesson.bring('pump', place(.6))
    await lesson.say('feather-vacuum')
    await lesson.use({ ...place(0), label: 'Bırak düğmesine bas' })
    hud.toast('Örnek bitti. Düşüş animasyonu ve ölçüm burada başlar.', 6)
    await lesson.say({ id: 'feather-vacuum-result', mood: 'surprised' }, { id: 'feather-explain', mood: 'thinking' })
  }
  return {
    id: 'physics-lab',
    init(context) {
      ctx = context
      player = getPlayer(ctx)
      spots = createInteractions(ctx, player.position)
      room = createRoom({ width: 14, depth: 11 })
      room.addBench({ ...TABLE, w: 2.6 })
      room.addBench({ x: 5.2, z: 0, w: .9, d: 4 })
      can = createCan()
      can.root.position.set(-2.2, 1.35, -2.4)
      room.group.add(can.root)
      lesson = createLesson({ player, spots, can, group: room.group })
      const shelf = [['ball', createBall(), 'Demir topu', -1.3], ['feather', createFeather(), 'Tüyü', 0], ['pump', createPump(), 'Vakum pompasını', 1.3]]
      for (const [id, mesh, label, z] of shelf) {
        mesh.position.set(5.1, TOP, z)
        room.group.add(mesh)
        lesson.addItem(id, { mesh, label })
      }
      spots.add(lesson.spot)
    },
    enter() {
      ctx.scene.add(room.group)
      player.enter({ bounds: room.bounds, colliders: room.colliders, spawn: { x: 0, z: 2 } })
      lesson.start(steps)
    },
    update(dt) {
      player.update(dt)
      spots.update()
      lesson.update(dt)
      room.update(dt)
      can.update(dt, ctx.camera.position)
    },
    exit() {
      lesson.stop()
      spots.clear()
      player.exit()
      room.group.removeFromParent()
    },
    dispose: () => room.dispose()
  }
}

createDevApp({ start: 'physics-lab', scenes: { 'physics-lab': createExampleScene } })
