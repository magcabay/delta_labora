import * as T from 'three'
import files from 'models'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const HEIGHT = 1.65
/** Files in src/assets/models/: <look>.glb, <look>-lab.glb with safety gear, and student-walk.glb etc. shared by all. */
const GAITS = { idle: /idle|stand|breath/i, walk: /walk/i, run: /run|jog|sprint/i }

/** @returns {Promise<null | ReturnType<typeof wrap>>} null when the file is missing or broken */
export async function loadStudentModel(id) {
  if (!files[id]) return null
  const loader = new GLTFLoader()
  try {
    const [main, ...extra] = await Promise.all([id, 'student-idle', 'student-walk', 'student-run']
      .filter(name => files[name]).map(async name => {
        const gltf = await loader.loadAsync(files[name])
        // Single-animation files are named after the file, whatever the tool called the clip.
        const gait = name.match(/-(idle|walk|run)$/)?.[1]
        if (gait && gltf.animations[0]) gltf.animations[0].name = gait
        return gltf
      }))
    return wrap(main.scene, [...main.animations, ...extra.flatMap(gltf => gltf.animations)])
  } catch (error) {
    console.error('[models] Could not load ' + id, error)
    return null
  }
}

function wrap(model, clips) {
  const root = new T.Group(), box = new T.Box3().setFromObject(model, true), size = box.getSize(new T.Vector3())
  const scale = HEIGHT / size.y
  model.scale.multiplyScalar(scale)
  model.position.set(-(box.min.x + box.max.x) / 2 * scale, -box.min.y * scale, -(box.min.z + box.max.z) / 2 * scale)
  // glTF characters face +Z, the student faces -Z.
  root.rotation.y = Math.PI
  root.add(model)
  const bones = {}
  model.traverse(node => {
    if (node.isMesh) {
      node.castShadow = true
      node.frustumCulled = false
    }
    const name = node.name.replace(/[^a-z]/gi, '').toLowerCase()
    for (const side of ['left', 'right']) {
      if (name.endsWith(side + 'arm')) bones[side + 'Arm'] = node
      if (name.endsWith(side + 'forearm')) bones[side + 'Fore'] = node
    }
  })
  const mixer = new T.AnimationMixer(model), actions = {}
  for (const [gait, pattern] of Object.entries(GAITS)) {
    const clip = clips.find(({ name }) => pattern.test(name))
    if (!clip) continue
    // The game moves the student, so the clip must not.
    clip.tracks = clip.tracks.filter(track => !/hips\.position$/i.test(track.name))
    actions[gait] = mixer.clipAction(clip)
    actions[gait].play().setEffectiveWeight(gait === 'idle' ? 1 : 0)
  }
  const from = new T.Vector3(), to = new T.Vector3(), turn = new T.Quaternion(), parent = new T.Quaternion(), world = new T.Quaternion()
  /** Turns a bone so that its child lies in the given world direction. */
  function aim(bone, child, direction, amount) {
    bone.getWorldPosition(from)
    child.getWorldPosition(to).sub(from).normalize()
    turn.setFromUnitVectors(to, direction)
    bone.getWorldQuaternion(world)
    bone.parent.getWorldQuaternion(parent).invert()
    bone.quaternion.slerp(parent.multiply(turn.multiply(world)), amount)
    bone.updateMatrixWorld(true)
  }
  const ahead = new T.Vector3(), weight = { idle: 1, walk: 0, run: 0 }
  return {
    root,
    /** @param {number} hold 0 to 1, arms stretched forward */
    update(dt, speed, hold) {
      const run = actions.run ? T.MathUtils.smoothstep(speed, 4.4, 6.2) : 0, move = T.MathUtils.smoothstep(speed, .15, 1.6)
      const goal = { idle: 1 - move, walk: move * (1 - run), run: move * run }
      for (const gait of Object.keys(weight)) {
        weight[gait] = T.MathUtils.damp(weight[gait], goal[gait], 10, dt)
        actions[gait]?.setEffectiveWeight(weight[gait])
      }
      actions.walk?.setEffectiveTimeScale(Math.max(.6, speed / 1.9))
      actions.run?.setEffectiveTimeScale(Math.max(.7, speed / 5))
      mixer.update(dt)
      if (hold < .01) return
      root.updateWorldMatrix(true, true)
      ahead.set(0, -.35, 1).normalize().applyQuaternion(root.getWorldQuaternion(world))
      for (const side of ['left', 'right']) {
        const arm = bones[side + 'Arm'], fore = bones[side + 'Fore']
        if (arm && fore) aim(arm, fore, ahead, hold)
      }
    }
  }
}
