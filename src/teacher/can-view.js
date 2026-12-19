import * as T from 'three'
import { createCan } from '../core/can.js'
import { disposeTree } from '../core/room.js'

/** Can in a small canvas of his own, because a dialog covers the main scene. */
export function createCanView(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, .1, 10)
  camera.position.set(0, .05, 3.3)
  const key = new T.DirectionalLight(0xe3efff, 3)
  key.position.set(1.5, 2, 3)
  const can = createCan()
  scene.add(new T.HemisphereLight(0xa9c8ff, 0x223048, 2.4), key, can.root)
  let width = 0, height = 0
  return {
    can,
    update(dt) {
      if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
        width = canvas.clientWidth
        height = canvas.clientHeight
        if (!width || !height) return
        renderer.setSize(width, height, false)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
      }
      can.update(dt)
      renderer.render(scene, camera)
    },
    dispose() {
      disposeTree(scene)
      renderer.dispose()
    }
  }
}
