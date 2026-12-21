// The notebook on the bench, right of the student. A click lifts it in front of the eyes and opens it; then notebook.js shows its pages at the same place.
import * as T from 'three'
import { desk } from './journal.js'
import { createNotebook, measure } from './notebook.js'
import { sfx } from './sfx.js'

const H = .21, W = H * .72, BLOCK = .0055, COVER = .002, EDGE = .004 // metres; BLOCK: half of the sheets
const TIME = 1.25, FRONT = 900 // seconds of the flight; draw order of the book in the air
/** Where the notebook lies in each laboratory: x, z of the spine and its turn. */
const TOP = .9225, PLACES = {
  default: [.66, -.03, -.16], 'chem-lab': [1.05, 0, -.16], circuit: [.17, .05, -.1], 'field-lab': [.71, -.2, -.16], 'piano-lab': [.6, -.06, -.16], 'guitar-lab': [.56, -.04, -.16], spring: [.7, 0, -.16]
}
const clamp = value => Math.min(1, Math.max(0, value)), ease = t => t * t * (3 - 2 * t)
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function picture(draw, ...rest) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 712 }), map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  draw(canvas.getContext('2d'), canvas.width, canvas.height, ...rest)
  return map
}
/** Dark blue cloth with a yellow spine and a label. */
function drawCover(pen, w, h, name) {
  pen.fillStyle = '#1b3768'
  pen.fillRect(0, 0, w, h)
  for (let i = 0; i < 9000; i++) {
    pen.fillStyle = i % 2 ? '#ffffff0b' : '#00000016'
    pen.fillRect(Math.random() * w, Math.random() * h, i % 4 < 2 ? 7 : 1, i % 4 < 2 ? 1 : 7)
  }
  pen.fillStyle = '#f2b632'
  pen.fillRect(0, 0, w * .11, h)
  pen.fillStyle = '#0003'
  pen.fillRect(w * .11, 0, 3, h)
  pen.fillStyle = '#f8f3e4'
  pen.beginPath()
  pen.roundRect(w * .2, h * .18, w * .71, h * .34, 12)
  pen.fill()
  pen.strokeStyle = '#b0302b'
  pen.lineWidth = 3
  pen.strokeRect(w * .23, h * .2, w * .65, h * .3)
  pen.textAlign = 'center'
  pen.fillStyle = '#b0302b'
  pen.font = `${w * .18}px "Patrick Hand", Inter`
  pen.fillText('Defterim', w * .555, h * .345, w * .6)
  pen.fillStyle = '#22357c'
  pen.font = `${w * .1}px "Patrick Hand", Inter`
  pen.fillText(name || 'Fen laboratuvarı', w * .555, h * .445, w * .58)
}
/** The same ruled paper as on the pages of notebook.css. */
function drawPaper(pen, w, h) {
  const line = h / 24
  pen.fillStyle = '#f8f3e4'
  pen.fillRect(0, 0, w, h)
  pen.fillStyle = '#c3d1dc'
  for (let i = 1; i <= 24; i++) pen.fillRect(0, (i - .16) * line, w, 1.5)
  pen.fillStyle = '#e6aaa8'
  pen.fillRect(line * 1.85, 0, 2, h)
}
/** A sheet or a board from the spine (x = 0) to the right, with round outer corners. mirror: its picture is seen from below. */
function plate(width, height, depth, z, mirror) {
  const r = .006, y = height / 2, shape = new T.Shape()
  shape.moveTo(0, -y)
  shape.lineTo(width - r, -y)
  shape.quadraticCurveTo(width, -y, width, -y + r)
  shape.lineTo(width, y - r)
  shape.quadraticCurveTo(width, y, width - r, y)
  shape.lineTo(0, y)
  const geometry = depth ? new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 5 }) : new T.ShapeGeometry(shape, 5)
  const at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, mirror ? 1 - at.getX(i) / width : at.getX(i) / width, at.getY(i) / height + .5)
  return geometry.translate(0, 0, z)
}

function createBook() {
  const root = new T.Group(), front = new T.Group(), leaves = []
  const matt = options => new T.MeshStandardMaterial({ roughness: .85, ...options })
  const cloth = matt({ color: 0x1b3768, roughness: .7 }), cover = matt({ roughness: .7 }), edge = matt({ color: 0xe9dfc6 }), yellow = matt({ color: 0xf2b632, roughness: .7 })
  const paper = picture(drawPaper), sheet = matt({ map: paper, emissiveMap: paper, side: T.DoubleSide })
  function add(parent, geometry, material) {
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  root.name = 'desk-book'
  // The open book looks along +z. Its right half stays, the left half lies on it and swings over the spine.
  add(root, plate(W, H, BLOCK, -BLOCK), [sheet, edge])
  add(root, plate(W + EDGE, H + EDGE * 2, COVER, -BLOCK - COVER), cloth)
  add(front, plate(W, H, BLOCK, 0, true), [sheet, edge])
  add(front, plate(W + EDGE, H + EDGE * 2, COVER, BLOCK), [cover, cloth])
  const spine = add(root, new T.BoxGeometry(.0022, H + EDGE * 2, (BLOCK + COVER) * 2).translate(-.001, 0, 0), yellow)
  for (let i = 0; i < 4; i++) leaves.push(add(root, plate(W, H, 0, 0), sheet))
  root.add(front)
  const materials = [cloth, cover, edge, yellow, sheet], tints = materials.map(({ color }) => color.clone())
  return {
    root,
    label(name) {
      cover.map?.dispose()
      cover.map = cover.emissiveMap = picture(drawCover, name)
      cover.needsUpdate = true
    },
    /** 0 closed, 1 lies open. Some sheets come a little later than the cover. */
    open(t) {
      front.rotation.y = -Math.PI * t
      spine.rotation.y = -Math.PI / 2 * t
      leaves.forEach((leaf, i) => {
        const late = ease(clamp(t * 1.5 - .12 * (i + 1)))
        leaf.visible = late > 0 && late < 1
        leaf.rotation.y = -Math.PI * Math.min(t, late)
      })
    },
    /** 0 lit by the room, 1 mostly by itself: white paper that turns through the sun of the window would dazzle. */
    calm(t) {
      materials.forEach((material, i) => {
        material.color.copy(tints[i]).multiplyScalar(1 - .82 * t)
        material.emissive.copy(tints[i]).multiplyScalar(.75 * t)
      })
    },
    /** In the air it is drawn over everything else. */
    lifted(on) {
      for (const material of materials) material.transparent = on
      root.traverse(mesh => {
        mesh.renderOrder = on ? FRONT + 1 : 0
        if (mesh.isMesh) mesh.receiveShadow = !on
      })
    }
  }
}

/**
 * @param {import('./contracts.js').SceneContext} ctx
 * @param {(id: string) => void} go Opens an experiment
 */
export function createDeskBook({ scene, camera, renderer, store }, go) {
  const canvas = renderer.domElement, notebook = createNotebook(go, () => store.name), book = createBook()
  const ray = new T.Raycaster(), mouse = new T.Vector2(9, 9), box = new T.Box3(), spot = new T.Vector3(), goal = new T.Vector3()
  const home = { at: new T.Vector3(), turn: new T.Quaternion() }, from = { at: new T.Vector3(), turn: new T.Quaternion() }
  const tag = Object.assign(document.createElement('span'), { className: 'nb-tag', textContent: 'Defterim · aç', hidden: true })
  // A dark sheet of glass behind the lifted book. It forgets the depth, so nothing of the bench cuts through the book.
  const veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { dark: { value: 0 } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform float dark; void main() { gl_FragColor = vec4(.008, .014, .03, dark); }'
  }))
  veil.frustumCulled = false
  veil.renderOrder = FRONT
  veil.onAfterRender = () => renderer.clearDepth()
  // state: rest on the bench, up, open (the pages are shown), down. time: seconds of the flight.
  const seen = { at: 0, free: true }
  let placed = null, state = 'rest', time = 0, hover = 0, over = false, press = false, name = null
  document.body.append(tag)
  // The pages are measured and the cover is drawn with the handwriting.
  const font = document.fonts.load('20px "Patrick Hand"', 'Aağşİ').catch(() => {}).then(() => { name = null })

  function put(id) {
    placed = id
    const [x, z, turn] = PLACES[id] ?? PLACES.default
    home.at.set(x, TOP + BLOCK + COVER, z)
    home.turn.setFromEuler(new T.Euler(-Math.PI / 2, 0, turn))
    scene.add(book.root)
    rest()
  }
  function rest() {
    state = 'rest'
    time = 0
    book.lifted(false)
    book.calm(0)
    book.open(0)
    veil.removeFromParent()
  }
  function open() {
    if (state !== 'rest' || notebook.dialog.open) return
    if (!placed) return font.then(() => notebook.open(null, false))
    state = 'up'
    time = calm() ? TIME : 0
    book.lifted(true)
    book.root.visible = true
    scene.add(veil)
    sfx('book')
  }
  notebook.dialog.addEventListener('close', () => {
    if (state !== 'open') return
    state = 'down'
    time = calm() ? 0 : TIME
    book.root.visible = true
    sfx('book')
  })

  // ---- Mouse: these listeners come before those of the laboratory, which must not use the same click. ---
  const point = event => mouse.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2)
  function under(exact) {
    if (!placed || state !== 'rest' || !book.root.visible || document.querySelector('dialog:modal')) return false
    ray.setFromCamera(mouse, camera)
    if (!ray.ray.intersectBox(box.setFromObject(book.root).expandByScalar(.006), spot)) return false
    // A thing of the experiment that stands before the book keeps its click. Looking for it is slow: a click always asks, the hovering mouse only now and then.
    const now = performance.now()
    if (exact || now - seen.at > 300) Object.assign(seen, { at: now, free: !covered(spot.distanceTo(camera.position)) })
    return seen.free
  }
  function covered(distance) {
    const solid = ({ material }) => [material].flat().some(({ visible, opacity }) => visible && opacity > .05)
    ray.far = distance - .004
    const things = []
    scene.traverseVisible(item => { if (item.isMesh && item !== veil && solid(item)) things.push(item) })
    const hit = ray.intersectObjects(things, false).some(({ object }) => { for (let node = object; node; node = node.parent) if (node === book.root) return false; return true })
    ray.far = Infinity
    return hit
  }
  for (const type of ['pointerdown', 'pointerup', 'click', 'dblclick', 'wheel']) {
    window.addEventListener(type, event => {
      if (event.target !== canvas) return void (press = false)
      const flying = state === 'up' || state === 'down'
      if (type === 'wheel') return void (flying && event.stopImmediatePropagation())
      point(event)
      if (type === 'pointerdown') press = under(true)
      if (!press && !flying) return
      event.stopImmediatePropagation()
      if (type === 'pointerup' && under(true)) open()
      if (type === 'click') press = false
    }, true)
  }
  window.addEventListener('pointermove', event => {
    point(event)
    over = event.target === canvas && event.pointerType !== 'touch' && !event.buttons
  })
  // While the book is on its way the keys do not reach the experiment.
  window.addEventListener('keydown', event => {
    if (state !== 'up' && state !== 'down') return
    event.stopImmediatePropagation()
    event.preventDefault()
  }, true)

  // ---- Flight ---------------------------------------------------------------------------------
  /** False when the bench is out of the picture, or this is another place (space). */
  function inPicture() {
    if (camera.position.distanceTo(home.at) > 4) return false
    spot.copy(home.at).project(camera)
    return Math.abs(spot.x) < 1.15 && Math.abs(spot.y) < 1.15 && spot.z < 1
  }
  /** Puts the book between the bench (0) and the place of the open pages (1). */
  function pose(t) {
    const fly = ease(clamp(t / .8)), opened = ease(clamp((t - .3) / .7)), { spine, top, height } = measure()
    if (inPicture()) {
      from.at.copy(home.at)
      from.turn.copy(home.turn)
    } else {
      // Then it comes from below.
      from.at.set(.08, -.32, -.4).applyMatrix4(camera.matrixWorld)
      from.turn.copy(camera.quaternion)
    }
    const metre = H / height
    // It keeps away while the cover swings, or the cover would fill the picture.
    const far = metre * innerHeight / 2 / Math.tan(T.MathUtils.degToRad(camera.fov) / 2) * (1 + .75 * Math.sin(Math.PI * opened))
    // Closed, only the right half is there: its middle flies on the middle line of the picture.
    goal.set((spine - innerWidth / 2) * metre - (1 - opened) * W / 2, (innerHeight / 2 - top - height / 2) * metre, -far).applyMatrix4(camera.matrixWorld)
    book.root.position.lerpVectors(from.at, goal, fly)
    book.root.position.y += Math.sin(Math.PI * fly) * .05
    book.root.quaternion.slerpQuaternions(from.turn, camera.quaternion, fly)
    book.open(opened)
    book.calm(clamp(fly * 1.6))
    veil.material.uniforms.dark.value = fly * .82
  }
  function lie(dt) {
    book.root.visible = camera.position.distanceTo(home.at) < 6 // In space there is no bench.
    const hot = over && under()
    hover += ((hot ? 1 : 0) - hover) * (1 - Math.exp(-12 * dt))
    book.root.position.copy(home.at)
    book.root.position.y += hover * .012
    book.root.quaternion.copy(home.turn)
    tag.hidden = !hot
    if (!hot) return
    canvas.style.cursor = 'pointer'
    box.setFromObject(book.root).getCenter(spot)
    spot.set(spot.x, box.max.y, box.min.z).project(camera)
    tag.style.transform = `translate(${Math.round((spot.x + 1) / 2 * innerWidth)}px, ${Math.round((1 - spot.y) / 2 * innerHeight)}px) translate(-50%, -110%)`
  }

  return {
    open,
    /** Once a frame, after the scene has placed the camera. */
    update(dt) {
      if (desk.id !== placed) {
        if (desk.id) put(desk.id)
        else {
          rest()
          placed = null
          book.root.removeFromParent()
        }
      }
      tag.hidden = true
      if (!placed) return
      if (name !== store.name) book.label(name = store.name)
      camera.updateMatrixWorld()
      if (state === 'rest') return lie(dt)
      if (state === 'up') {
        time += dt
        pose(clamp(time / TIME))
        if (time < TIME) return
        state = 'open'
        time = .25 // The pages fade in over the book, then it is not needed.
        notebook.open(placed, true)
      } else if (state === 'open') {
        pose(1)
        time -= dt
        book.root.visible = time > 0
      } else {
        time -= dt * 1.25
        pose(clamp(time / TIME))
        if (time <= 0) rest()
      }
    }
  }
}
