import * as T from 'three'

const FINGERS = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']
const THUMB = ['phalanx-proximal', 'phalanx-distal', 'tip'], FINGER = ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip']
/** Curl of every joint in radians. */
const POSES = {
  relaxed: { thumb: [.15, .2], 'index-finger': [.25, .35, .2], 'middle-finger': [.4, .45, .25], 'ring-finger': [.5, .5, .3], 'pinky-finger': [.55, .5, .3] },
  pinch: { thumb: [.3, .35], 'index-finger': [.72, .85, .35], 'middle-finger': [.85, .95, .4], 'ring-finger': [1, 1.05, .5], 'pinky-finger': [1.05, 1.05, .5] }
}

/** Right hand in a blue glove with a coat sleeve. Its origin is between thumb and index finger; the fingers point to -Z. */
export function createHand(model) {
  const root = new T.Group(), turn = new T.Group(), bones = {}
  const glove = new T.MeshPhysicalMaterial({ color: 0x3f9fea, roughness: .42, clearcoat: .35, clearcoatRoughness: .4, sheen: .4, sheenColor: new T.Color(0xbfe4ff) })
  model.traverse(node => {
    if (FINGERS.some(name => node.name.startsWith(name))) bones[node.name] = node
    if (!node.isMesh) return
    node.material = glove
    node.frustumCulled = false
    node.castShadow = true
  })
  // The bones have no hierarchy: every joint stands in the space of the model.
  const rest = Object.fromEntries(Object.entries(bones).map(([name, bone]) => [name, { at: bone.position.clone(), turn: bone.quaternion.clone() }]))
  const curl = new T.Vector3(0, 0, -1), thumbCurl = new T.Vector3(.55, .1, -.8).normalize(), q = new T.Quaternion(), step = new T.Quaternion(), pivot = new T.Vector3(), bone = new T.Vector3()
  const now = structuredClone(POSES.relaxed)
  let goal = POSES.relaxed
  function apply() {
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
  turn.add(model)
  const skin = new T.MeshStandardMaterial({ color: 0xe0a583, roughness: .62 })
  const cloth = new T.MeshStandardMaterial({ color: 0xe9eef4, roughness: .8, side: T.DoubleSide })
  const cuff = new T.Mesh(new T.CylinderGeometry(.036, .031, .05, 28, 1, true).rotateX(Math.PI / 2), glove)
  const sleeve = new T.Mesh(new T.LatheGeometry([[.037, 0], [.041, .004], [.042, .03], [.044, .12], [.05, .45], [.056, 1.3]].map(([r, y]) => new T.Vector2(r, y)), 36).rotateX(Math.PI / 2), cloth)
  cuff.position.set(.009, .04, .088)
  sleeve.position.set(.009, .04, .1)
  const arm = new T.Group()
  arm.add(turn, cuff, sleeve)
  arm.position.set(.02, -.005, .075)
  root.add(arm)
  apply()
  return {
    root, arm,
    /** Bare skin or the glove, bare arm or the sleeve of the coat. */
    wear({ gloves, coat }) {
      model.traverse(node => { if (node.isMesh) node.material = gloves ? glove : skin })
      cuff.material = gloves ? glove : skin
      sleeve.material = coat ? cloth : skin
      sleeve.scale.set(coat ? 1 : .78, coat ? 1 : .78, 1)
    },
    /** @param {'relaxed'|'pinch'} name */
    pose(name) { goal = POSES[name] },
    update(dt) {
      for (const finger of FINGERS) now[finger].forEach((value, i) => { now[finger][i] = T.MathUtils.damp(value, goal[finger][i], 9, dt) })
      apply()
    }
  }
}
