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
  // Steps down on a slow machine: sharpness first, then the glow and moving shadows.
  const ratios = [1.5, 1, .75, .75]
  // Phones, tablets and small machines start one step lower.
  const weak = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4
  let level = weak ? 1 : 0, slow = 0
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
  function lower() {
    level++
    if (level >= 2 && target.samples) {
      target.samples = 0
      target.dispose()
    }
    // The last step keeps the shadows that are drawn and stops drawing new ones.
    if (level === ratios.length - 1) renderer.shadowMap.autoUpdate = false
    resize()
  }
  resize()
  window.addEventListener('resize', resize)
  return {
    render(dt) {
      if (level === ratios.length - 1) renderer.render(scene, camera)
      else composer.render(dt)
      // About 60 slow frames in a row (under 33 fps) lower the quality one step.
      slow = dt > .03 ? slow + 1 : Math.max(0, slow - 2)
      if (slow > 60 && level < ratios.length - 1) {
        slow = 0
        lower()
      }
    }
  }
}
