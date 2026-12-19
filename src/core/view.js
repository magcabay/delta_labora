import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

/** Draws with bloom. Colours brighter than 1 glow. Quality drops by itself on slow machines. */
export function createView(renderer, scene, camera) {
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 })
  const composer = new EffectComposer(renderer, target)
  const bloom = new UnrealBloomPass(new T.Vector2(1, 1), .3, .4, 1.25)
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  const ratios = [1.5, 1, .75]
  let level = 0, slow = 0
  function resize() {
    const ratio = Math.min(ratios[level], devicePixelRatio)
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth, innerHeight, false)
    composer.setPixelRatio(ratio)
    composer.setSize(innerWidth, innerHeight)
    bloom.resolution.set(innerWidth * ratio / 2, innerHeight * ratio / 2)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  return {
    render(dt) {
      composer.render(dt)
      // About 90 slow frames in a row (under 33 fps) lower the resolution one step.
      slow = dt > .03 ? slow + 1 : Math.max(0, slow - 2)
      if (slow > 90 && level < ratios.length - 1) {
        slow = 0
        level++
        resize()
      }
    }
  }
}
