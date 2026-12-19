import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import burnerFile from '../assets/lab/bunsen_burner.glb'
import setFile from '../assets/lab/chemistry_set.glb'
import handFile from '../assets/lab/hand.glb'
import microscopeFile from '../assets/lab/industrial_microscope.glb'

/** Real glass: clear where you look straight through it, bright and dense at the rim and the silhouette. */
export function glassy(material, edge = .75) {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `float rimView = 1. - abs(dot(normalize(vViewPosition), normal));
      diffuseColor.a = mix(diffuseColor.a, ${edge.toFixed(2)}, pow(clamp(rimView, 0., 1.), 3.));
      diffuseColor.a = max(diffuseColor.a, min(.9, dot(outgoingLight - totalDiffuse, vec3(.2126, .7152, .0722)) * .45));
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => 'glassy' + edge
  return material
}

/** Laboratory ware: Poly Haven models (CC0) and the WebXR hand (MIT). See CREDITS.md. Loaded once for all scenes. */
let kit
export const loadKit = () => kit ??= load()

async function load() {
  const loader = new GLTFLoader()
  const [set, burner, microscope, hand] = await Promise.all([setFile, burnerFile, microscopeFile, handFile].map(async file => (await loader.loadAsync(file)).scene))
  // The files carry no transparency, so the glass gets its own materials.
  const glass = (color, opacity) => new T.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: .05, clearcoat: 1, envMapIntensity: 2.4, side: T.DoubleSide, depthWrite: false })
  const clear = glassy(glass(0xa9c4d0, .1)), amber = glass(0x6b2c08, .82), fluids = [0x2fa8d8, 0x8a4fd0, 0xe0a030, 0x32b27a, 0xe0568a, 0x3f6fe0].map(color => new T.MeshPhysicalMaterial({ color, transparent: true, opacity: .8, roughness: .12, depthWrite: false }))
  for (const model of [set, burner, microscope]) model.traverse(node => {
    if (!node.isMesh) return
    const solid = node.material.name !== 'chemistry_set_glass', content = node.name.match(/content_([a-f])/)
    node.castShadow = solid && !content
    node.receiveShadow = true
    if (content) node.material = fluids['abcdef'.indexOf(content[1])]
    else if (!solid) node.material = /lid|label/.test(node.name) ? new T.MeshStandardMaterial({ color: 0x23282e, roughness: .5 }) : node.name.includes('dark') ? amber : clear
    node.renderOrder = content ? 2 : solid ? 0 : 3
  })
  return {
    burner, microscope, hand,
    /** Copies pieces of the chemistry set onto one origin. */
    piece(scale, ...names) {
      const group = new T.Group()
      for (const name of names) {
        const mesh = set.getObjectByName('chemistry_set_' + name).clone()
        mesh.position.set(0, 0, 0)
        mesh.name = name
        group.add(mesh)
      }
      group.scale.setScalar(scale)
      return group
    }
  }
}

/** Rejection value of every step that was still running when the student left. */
export const STOP = Symbol('stop')
const smooth = t => t * t * (3 - 2 * t)

/** Waits and movements in scene time, so a pause really stops everything. */
export function createTimeline() {
  let jobs = []
  const tween = (seconds, step = () => {}, ease = smooth) => new Promise((resolve, reject) => jobs.push({ time: 0, seconds, step, ease, resolve, reject }))
  return {
    tween, wait: seconds => tween(seconds),
    update(dt) {
      for (const job of [...jobs]) {
        job.time += dt
        const t = Math.min(1, job.time / job.seconds)
        job.step(job.ease(t))
        if (t < 1) continue
        jobs = jobs.filter(other => other !== job)
        job.resolve()
      }
    },
    clear() {
      const old = jobs
      jobs = []
      for (const { reject } of old) reject(STOP)
    }
  }
}

/** Resolves when the journey to the laboratory has ended and the student sees the room: the opening must not start in the dark. */
export const inView = () => new Promise(resolve => {
  const check = () => document.querySelector('.hud-fade.on') ? setTimeout(check, 60) : resolve()
  check()
})
