import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

const FINGERS = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']
const THUMB = ['phalanx-proximal', 'phalanx-distal', 'tip'], FINGER = ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip']
/** Curl of every joint in radians. */
const POSES = {
  relaxed: { thumb: [.15, .2], 'index-finger': [.25, .35, .2], 'middle-finger': [.4, .45, .25], 'ring-finger': [.5, .5, .3], 'pinky-finger': [.55, .5, .3] },
  flat: { thumb: [.1, .1], 'index-finger': [.08, .12, .08], 'middle-finger': [.08, .12, .08], 'ring-finger': [.1, .14, .1], 'pinky-finger': [.14, .16, .1] },
  grasp: { thumb: [.35, .3], 'index-finger': [.55, .7, .4], 'middle-finger': [.6, .75, .4], 'ring-finger': [.65, .8, .4], 'pinky-finger': [.7, .85, .4] },
  pinch: { thumb: [.3, .35], 'index-finger': [.72, .85, .35], 'middle-finger': [.85, .95, .4], 'ring-finger': [1, 1.05, .5], 'pinky-finger': [1.05, 1.05, .5] }
}
/** Twill weave, drawn once: height for the bump map, and a faint shade of the threads. */
function weave(low, color) {
  const size = 64, thread = 8, data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const over = (Math.floor(x / thread) + Math.floor(y / thread)) % 4 < 2
    const round = Math.sin(((over ? x : y) % thread + .5) / thread * Math.PI), value = low + (255 - low) * round * (over ? 1 : .8)
    data.set([value, value, value, 255], (y * size + x) * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(36, 36)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  if (color) map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  return map
}
const cloth = { bumpMap: weave(0), bumpScale: .9, map: weave(205, true) }
// Nitrile: matt, a little darker than the buttons, only a soft wide highlight.
const glove = new T.MeshPhysicalMaterial({ color: 0x33659c, roughness: .68, sheen: .25, sheenRoughness: .6, sheenColor: new T.Color(0x9fc0dc) })
const skin = new T.MeshPhysicalMaterial({ color: 0xdb9f7c, roughness: .55, sheen: .35, sheenColor: new T.Color(0xffb9a0) })
const coat = new T.MeshStandardMaterial({ color: 0xf1f3f5, roughness: .92, ...cloth }), sweater = new T.MeshStandardMaterial({ color: 0x27354d, roughness: .95, ...cloth })
const WRIST = new T.Vector3(.029, .03, .15), foam = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .35, emissive: 0xbfd8ea, emissiveIntensity: .25 })

/** Copy of a material in which a second colour covers everything nearer (or farther) than the edge, seen from the wrist. */
function pulled(base, color, nearer, wrist) {
  const material = base.clone(), edge = { value: 0 }
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { uWrist: { value: wrist }, uEdge: edge, uOver: { value: color } })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;').replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.)).xyz;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace; uniform vec3 uWrist, uOver; uniform float uEdge;')
      .replace('#include <color_fragment>', `#include <color_fragment>\nif (distance(vPlace, uWrist) ${nearer ? '<' : '>'} uEdge) diffuseColor.rgb = uOver;`)
  }
  material.customProgramCacheKey = () => 'pulled' + nearer
  return Object.assign(material, { edge })
}

/** Sleeve from z 0 to z 1 with folds; the ends close so that no hole shows. */
function tube(from, to, folds) {
  const rings = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24
    return new T.Vector2(T.MathUtils.lerp(from, to, t) + Math.sin(t * folds + Math.sin(t * 9) * 1.4) * .0022, t)
  })
  return new T.LatheGeometry([new T.Vector2(from * .86, .004), ...rings, new T.Vector2(.0001, 1.001)], 28).rotateX(Math.PI / 2)
}

/**
 * One arm of the student: hand, forearm and upper arm. It always comes from the shoulder, so the elbow bends by itself.
 * The origin of the hand is between thumb and index finger; the fingers point to -Z, the palm down.
 * @param {1|-1} side 1 right, -1 left
 */
export function createHand(source, side = 1) {
  const group = new T.Group(), root = new T.Group(), turn = new T.Group(), model = clone(source), bones = {}, meshes = []
  model.traverse(node => {
    if (FINGERS.some(name => node.name.startsWith(name))) bones[node.name] = node
    if (!node.isMesh) return
    node.frustumCulled = false
    node.castShadow = true
    meshes.push(node)
  })
  // The bones have no hierarchy: every joint stands in the space of the model.
  const rest = Object.fromEntries(Object.entries(bones).map(([name, bone]) => [name, { at: bone.position.clone(), turn: bone.quaternion.clone() }]))
  const curl = new T.Vector3(0, 0, -1), thumbCurl = new T.Vector3(.55, .1, -.8).normalize(), q = new T.Quaternion(), step = new T.Quaternion(), pivot = new T.Vector3(), bone = new T.Vector3()
  const now = structuredClone(POSES.relaxed)
  let pose = POSES.relaxed, opened = null
  function bend() {
    for (const finger of FINGERS) {
      const thumb = finger === 'thumb', chain = (thumb ? THUMB : FINGER).map(part => finger + '-' + part)
      q.identity()
      pivot.copy(rest[chain[0]].at)
      chain.forEach((name, i) => {
        const { at, turn: start } = rest[name]
        if (i) pivot.add(bone.subVectors(at, rest[chain[i - 1]].at).applyQuaternion(q))
        bones[name].position.copy(pivot)
        q.multiply(step.setFromAxisAngle(thumb ? thumbCurl : curl, now[finger][i] ?? 0))
        bones[name].quaternion.copy(q).multiply(start)
      })
    }
  }
  // Model: fingers -Y, palm -X, thumb -Z. Here: fingers -Z, palm down, thumb to the left.
  turn.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0)))
  turn.position.set(.02, -.005, .075)
  turn.add(model)
  const mirror = new T.Group()
  mirror.scale.x = side
  mirror.add(turn)
  root.add(mirror)
  const fore = new T.Mesh(tube(.037, .05, 17), sweater), upper = new T.Mesh(tube(.052, .066, 12), sweater), elbow = new T.Mesh(new T.SphereGeometry(.051, 24, 18), sweater)
  const band = new T.Mesh(new T.CylinderGeometry(.0405, .0395, .016, 28, 1, true).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0x2f5f92, roughness: .85 }))
  const neck = new T.Mesh(tube(.0285, .0295, 0), skin) // Closes the gap between the hand and the sleeve.
  const wristBall = new T.Mesh(new T.SphereGeometry(.0325, 24, 18), skin)
  wristBall.position.set(WRIST.x, WRIST.y, WRIST.z - .012)
  wristBall.scale.set(1.04, .86, 1)
  wristBall.castShadow = true
  mirror.add(wristBall)
  meshes.push(neck, wristBall)
  // The open end of the sleeve or the glove while the student pulls it on.
  const opening = new T.Mesh(new T.CylinderGeometry(.056, .05, .17, 32, 1, true).rotateX(Math.PI / 2), coat.clone())
  opening.material.side = T.DoubleSide
  opening.visible = false
  for (const mesh of [fore, upper, elbow, band, opening, neck]) {
    mesh.castShadow = true
    mesh.frustumCulled = false
  }
  // Soap bubbles on the palm and the back of the hand.
  const soap = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), foam, 90), spots = Array.from({ length: 90 }, (_, i) => {
    const a = i * 2.4, up = Math.sin(i * 5.1)
    return { x: .02 + Math.cos(a) * .042, y: .004 + up * .024, z: -.03 + (i % 30) / 30 * .13, size: .006 + (i * 7 % 10) * .0011 }
  }), matrix = new T.Matrix4()
  soap.frustumCulled = false
  soap.visible = false
  mirror.add(soap)
  group.add(root, fore, upper, elbow, band, opening, neck)
  bend()

  const at = new T.Vector3(), neckAt = new T.Vector3(), facing = new T.Quaternion(), goalFacing = new T.Quaternion(), euler = new T.Euler(0, 0, 0, 'YXZ')
  const shoulder = new T.Vector3(), wrist = new T.Vector3(), half = pulled(sweater, coat.color, true, wrist), gloved = pulled(skin, glove.color, false, wrist), line = new T.Vector3(), joint = new T.Vector3(), down = new T.Vector3(), yaw = new T.Vector3()
  function limb(mesh, from, to) {
    mesh.position.copy(from)
    mesh.lookAt(to)
    mesh.scale.z = from.distanceTo(to)
  }
  return {
    group, root,
    /** World position, and [pitch, yaw, roll] on top of the natural direction of the arm. */
    goal: { at: new T.Vector3(), turn: [0, 0, 0] },
    /** @param {keyof POSES} name */
    pose(name) { pose = POSES[name] },
    /** Bare skin or the glove, the sweater or the coat. */
    wear(gloves, white) {
      for (const mesh of meshes) mesh.material = gloves ? glove : skin
      for (const mesh of [fore, upper, elbow]) mesh.material = white ? coat : sweater
      band.visible = Boolean(white)
      opening.visible = false
      opened = null
    },
    /** Pulls the sleeve of the coat or the glove over the hand; share 0 to 1, then call wear(). */
    pull(what, share) {
      opened = { what, share }
      const sleeve = what === 'coat'
      for (const mesh of sleeve ? [fore, upper, elbow] : meshes) mesh.material = sleeve ? half : gloved
      half.edge.value = Math.max(0, share - .4) / .6 * .8
      gloved.edge.value = (1 - share) * .24
      opening.visible = sleeve // The glove shows its own edge.
      opening.material.color.copy(sleeve ? coat.color : glove.color)
    },
    /** 0 clean to 1 full of soap. */
    soap(amount) {
      soap.visible = amount > .01
      spots.forEach(({ x, y, z, size }, i) => soap.setMatrixAt(i, matrix.makeScale(...Array(3).fill(size * Math.min(1, Math.max(.001, amount * 2.2 - i / 75)))).setPosition(x, y, z)))
      soap.instanceMatrix.needsUpdate = true
    },
    jump() { at.copy(this.goal.at) },
    /** @param {T.Camera} camera Eyes of the student; the shoulder hangs below them. */
    update(dt, camera) {
      const ease = 1 - Math.exp(-10 * dt)
      for (const finger of FINGERS) now[finger].forEach((value, i) => { now[finger][i] = T.MathUtils.damp(value, pose[finger][i], 10, dt) })
      bend()
      at.lerp(this.goal.at, ease)
      camera.getWorldDirection(line).setY(0).normalize()
      yaw.set(-line.z, 0, line.x) // To the right
      shoulder.copy(camera.position).addScaledVector(yaw, side * .25).addScaledVector(line, -.06)
      shoulder.y -= .36
      line.subVectors(at, shoulder).normalize()
      const [pitch, turned, roll] = this.goal.turn
      euler.set(Math.asin(line.y) * .7 + pitch, Math.atan2(-line.x, -line.z) + turned * side, roll * side)
      facing.slerp(goalFacing.setFromEuler(euler), ease)
      root.position.copy(at)
      root.quaternion.copy(facing)
      root.updateMatrixWorld()
      wrist.set(WRIST.x * side, WRIST.y, WRIST.z).applyMatrix4(root.matrixWorld)
      // Two bones of equal length; the elbow falls down and out.
      line.subVectors(shoulder, wrist)
      const far = line.length(), size = Math.max(.31, far / 2 * 1.015), drop = Math.sqrt(Math.max(0, size * size - far * far / 4))
      line.normalize()
      down.set(0, -1, 0).addScaledVector(yaw, side * .55)
      down.addScaledVector(line, -down.dot(line)).normalize()
      joint.copy(wrist).addScaledVector(line, far / 2).addScaledVector(down, drop)
      limb(fore, wrist, joint)
      limb(neck, neckAt.set(WRIST.x * side, WRIST.y, WRIST.z - .05).applyMatrix4(root.matrixWorld), down.subVectors(joint, wrist).setLength(.07).add(wrist))
      limb(upper, joint, shoulder)
      elbow.position.copy(joint)
      band.position.copy(wrist).addScaledVector(down.subVectors(joint, wrist).normalize(), .03)
      band.lookAt(joint)
      if (opened) {
        const { share } = opened
        down.subVectors(joint, wrist).normalize()
        opening.position.copy(wrist).addScaledVector(down, T.MathUtils.lerp(-.27, .06, Math.min(1, share / .4)) + Math.max(0, share - .4) * .3)
        opening.lookAt(joint)
      }
    }
  }
}
