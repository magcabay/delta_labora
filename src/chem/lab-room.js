import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import campus from '../assets/window-campus.webp'
import space from '../assets/window-space.webp'

/** Middle of the wash basin. */
export const SINK = { x: -3.22, z: 1.3 }
const BENCH = .92, BACK = -2.6, WIDE = 3.6, TALL = 3
const ELEMENTS = `1H,18He/1Li,2Be,13B,14C,15N,16O,17F,18Ne/1Na,2Mg,13Al,14Si,15P,16S,17Cl,18Ar/1K,2Ca,3Sc,4Ti,5V,6Cr,7Mn,8Fe,9Co,10Ni,11Cu,12Zn,13Ga,14Ge,15As,16Se,17Br,18Kr/1Rb,2Sr,3Y,4Zr,5Nb,6Mo,7Tc,8Ru,9Rh,10Pd,11Ag,12Cd,13In,14Sn,15Sb,16Te,17I,18Xe/1Cs,2Ba,4Hf,5Ta,6W,7Re,8Os,9Ir,10Pt,11Au,12Hg,13Tl,14Pb,15Bi,16Po,17At,18Rn`

function periodicTable() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1216, height: 640 }), pen = canvas.getContext('2d')
  pen.fillStyle = '#0d1d33'
  pen.fillRect(0, 0, 1216, 640)
  pen.fillStyle = '#ffffff'
  pen.font = '700 40px Inter, sans-serif'
  pen.fillText('Periyodik tablo', 200, 74)
  pen.fillStyle = '#ffb347'
  pen.font = '600 28px Inter, sans-serif'
  pen.fillText('1A: alkali metaller', 200, 118)
  pen.textAlign = 'center'
  let number = 0
  ELEMENTS.split('/').forEach((row, y) => row.split(',').forEach(cell => {
    const [, column, symbol] = /^(\d+)(\w+)$/.exec(cell), x = 28 + (column - 1) * 65, top = 30 + y * 98, alkali = column === '1' && y > 0
    number = symbol === 'Hf' ? 72 : number + 1
    pen.fillStyle = alkali ? '#ff9d2e' : column < 3 ? '#2f6f9e' : column < 13 ? '#31507a' : '#2c6b74'
    pen.beginPath()
    pen.roundRect(x, top, 58, 88, 9)
    pen.fill()
    pen.fillStyle = alkali ? '#23130a' : '#dcebfb'
    pen.font = '700 30px Inter, sans-serif'
    pen.fillText(symbol, x + 29, top + 62)
    pen.font = '500 17px Inter, sans-serif'
    pen.fillText(number, x + 29, top + 26)
  }))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

// Pictures for the big window, by view name. A view without a picture is drawn.
const VIEWS = { campus, space }

/** A drawn view for when there is no picture: a sky over hills, or Earth seen from orbit. */
function drawnView(view) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1500, height: 500 }), g = canvas.getContext('2d')
  if (view === 'space') {
    g.fillStyle = '#02040d'
    g.fillRect(0, 0, 1500, 500)
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(255,255,255,${.3 + (i % 7) / 10})`
      g.fillRect((i * 389) % 1500, (i * 151) % 330, i % 9 ? 1.5 : 3, i % 9 ? 1.5 : 3)
    }
    const air = g.createRadialGradient(750, 1650, 1250, 750, 1650, 1330)
    air.addColorStop(0, '#5fb4ff')
    air.addColorStop(.5, '#2a6fd0aa')
    air.addColorStop(1, '#2a6fd000')
    g.fillStyle = air
    g.fillRect(0, 0, 1500, 500)
    const earth = g.createRadialGradient(600, 1500, 900, 750, 1650, 1260)
    earth.addColorStop(0, '#0b2c66')
    earth.addColorStop(.85, '#1f66b8')
    earth.addColorStop(1, '#8fd0ff')
    g.fillStyle = earth
    g.beginPath()
    g.arc(750, 1650, 1250, 0, 7)
    g.fill()
    const sun = g.createRadialGradient(1180, 395, 0, 1180, 395, 260)
    sun.addColorStop(0, '#fff8e0')
    sun.addColorStop(.15, '#ffd27a99')
    sun.addColorStop(1, '#ffd27a00')
    g.fillStyle = sun
    g.fillRect(0, 0, 1500, 500)
  } else {
    const sky = g.createLinearGradient(0, 0, 0, 500)
    sky.addColorStop(0, '#7db7ee')
    sky.addColorStop(.6, '#cfe6f7')
    sky.addColorStop(1, '#eef6fb')
    g.fillStyle = sky
    g.fillRect(0, 0, 1500, 500)
    for (const [y, color, wave] of [[300, '#8fb79a', 60], [350, '#6f9f7d', 40], [400, '#5b8a69', 30]]) {
      g.fillStyle = color
      g.beginPath()
      g.moveTo(0, 500)
      for (let x = 0; x <= 1500; x += 30) g.lineTo(x, y - Math.sin(x / 210 + y) * wave)
      g.lineTo(1500, 500)
      g.fill()
    }
    g.fillStyle = '#9fcbe8'
    g.fillRect(0, 440, 1500, 60)
  }
  return new T.CanvasTexture(canvas)
}

// ---- Surfaces drawn here, so the room stays offline ------------------------------------------
function painted(size, draw, repeat = [1, 1], color = true) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size })
  draw(canvas.getContext('2d'), size)
  const texture = new T.CanvasTexture(canvas)
  if (color) texture.colorSpace = T.SRGBColorSpace
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(...repeat)
  texture.anisotropy = 8
  return texture
}
/** Fine grain like vinyl or paint: a few thousand faint dots. */
function grain(g, size, count, colors, alpha) {
  let seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  g.globalAlpha = alpha
  for (let i = 0; i < count; i++) {
    g.fillStyle = colors[i % colors.length]
    const r = .6 + random() * 1.8
    g.fillRect(random() * size, random() * size, r, r)
  }
  g.globalAlpha = 1
}
/** Light grey vinyl tiles, 60 cm, with thin seams. */
const floorMaps = () => [
  painted(512, (g, n) => {
    g.fillStyle = '#a9b1b9'
    g.fillRect(0, 0, n, n)
    grain(g, n, 9000, ['#8f98a1', '#c3c9cf', '#9aa3ac', '#b7bec5'], .5)
    g.fillStyle = '#7e8790'
    g.fillRect(0, 0, n, 3)
    g.fillRect(0, 0, 3, n)
  }, [12, 12]),
  painted(512, (g, n) => {
    g.fillStyle = '#5a5a5a'
    g.fillRect(0, 0, n, n)
    grain(g, n, 6000, ['#808080', '#3c3c3c'], .6)
    g.fillStyle = '#c8c8c8'
    g.fillRect(0, 0, 3, n)
    g.fillRect(0, 0, n, 3)
  }, [12, 12], false)
]
/** Painted wall panels, 1.2 m wide, a little darker near the floor. */
const wallMap = () => painted(512, (g, n) => {
  const shade = g.createLinearGradient(0, 0, 0, n)
  shade.addColorStop(0, '#d7dbdf')
  shade.addColorStop(1, '#c4c9ce')
  g.fillStyle = shade
  g.fillRect(0, 0, n, n)
  grain(g, n, 5000, ['#b9bec3', '#e2e5e8'], .35)
  g.fillStyle = '#b3b9bf'
  g.fillRect(0, 0, 2, n)
}, [6, 1])
/** Ceiling tiles of 60 cm. */
const ceilingMap = () => painted(256, (g, n) => {
  g.fillStyle = '#e4e7ea'
  g.fillRect(0, 0, n, n)
  grain(g, n, 2500, ['#cfd3d7', '#f2f4f6'], .5)
  g.fillStyle = '#b8bec4'
  g.fillRect(0, 0, n, 4)
  g.fillRect(0, 0, 4, n)
}, [12, 12])
/** Soft dark edge for corners and under furniture: ambient occlusion drawn by hand. */
const shadeMap = () => painted(64, (g, n) => {
  const fade = g.createLinearGradient(0, 0, 0, n)
  fade.addColorStop(0, 'rgba(20,28,36,.42)')
  fade.addColorStop(1, 'rgba(20,28,36,0)')
  g.fillStyle = fade
  g.fillRect(0, 0, n, n)
}, [1, 1])
const blobMap = () => painted(128, (g, n) => {
  const fade = g.createRadialGradient(n / 2, n / 2, n * .18, n / 2, n / 2, n / 2)
  fade.addColorStop(0, 'rgba(20,28,36,.5)')
  fade.addColorStop(1, 'rgba(20,28,36,0)')
  g.fillStyle = fade
  g.fillRect(0, 0, n, n)
}, [1, 1])

/**
 * Clean grey and white laboratory with an orange line around the room.
 * @param {object} kit
 * @param {{ view?: 'campus' | 'space' }} [options] What the big window on the right wall looks out on.
 */
export function createLabRoom(kit, { view = 'campus' } = {}) {
  const group = new T.Group()
  const standard = (color, roughness = .6, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
  const wall = new T.MeshStandardMaterial({ map: wallMap(), roughness: .85 }), white = standard(0xe8ebee, .35), dark = standard(0x2b343f, .5, .2), drawer = standard(0x4a5563, .55), steel = standard(0xb9c3cd, .25, .9), orange = new T.MeshStandardMaterial({ color: 0xe8762c, roughness: .5, emissive: 0xe8762c, emissiveIntensity: .25 })
  const strip = new T.MeshBasicMaterial({ color: new T.Color(1.25, 1.28, 1.32) }), teal = new T.MeshStandardMaterial({ color: 0x6fb5b2, roughness: .5, emissive: 0x4fa8a6, emissiveIntensity: .55 })
  const put = (geometry, material, x, y, z, shadow = false) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  const box = (w, h, d, material, x, y, z, round = 0, shadow = false) => put(round ? new RoundedBoxGeometry(w, h, d, 4, round) : new T.BoxGeometry(w, h, d), material, x, y, z, shadow)

  const [floorColor, floorRough] = floorMaps()
  put(new T.PlaneGeometry(WIDE * 2, 7).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: floorColor, roughnessMap: floorRough, roughness: 1, metalness: 0, envMapIntensity: 1.6 }), 0, 0, .9)
  box(WIDE * 2, TALL, .1, wall, 0, TALL / 2, BACK - .05)
  for (const side of [-1, 1]) {
    box(.1, TALL, 7, wall, side * (WIDE + .05), TALL / 2, .9)
    box(.02, .045, 7, orange, side * (WIDE - .01), 2.42, .9)
    box(.5, .9, 6, white, side * (WIDE - .25), .45, .9, .03)
    box(.56, .05, 6, white, side * (WIDE - .27), .925, .9, .02)
  }
  box(WIDE * 2, .045, .02, orange, 0, 2.42, BACK + .01)
  box(WIDE * 2, .34, .3, white, 0, 2.66, BACK + .15, .04)
  box(WIDE * 2, .03, .03, strip, 0, 2.5, BACK + .28)
  put(new T.PlaneGeometry(WIDE * 2, 7).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ map: ceilingMap(), roughness: .9 }), 0, TALL, .9)
  // Recessed light panels in the ceiling grid.
  for (const x of [-2.4, 2.4]) for (const z of [-1.5, .3, 2.1]) {
    box(.62, .02, 1.22, dark, x, TALL - .005, z)
    box(.58, .02, 1.18, strip, x, TALL - .012, z)
  }
  // Dark skirting and soft shade where walls meet the floor and the ceiling.
  const skirt = standard(0x3b444f, .6), shade = new T.MeshBasicMaterial({ map: shadeMap(), transparent: true, depthWrite: false })
  const edge = (w, x, z, turn) => {
    for (const [y, tilt, flip] of [[.005, -Math.PI / 2, 0], [TALL - .005, Math.PI / 2, 1]]) {
      const plane = new T.Mesh(new T.PlaneGeometry(w, .45), shade)
      plane.rotation.set(tilt, turn, 0, 'YXZ')
      plane.position.set(x, y, z)
      plane.translateY(flip ? .225 : -.225)
      group.add(plane)
    }
  }
  box(WIDE * 2, .1, .02, skirt, 0, .05, BACK + .005)
  box(WIDE * 2, .1, .02, skirt, 0, .05, 4.395)
  for (const side of [-1, 1]) box(.02, .1, 7, skirt, side * (WIDE - .005), .05, .9)
  edge(WIDE * 2, 0, BACK, 0)
  edge(WIDE * 2, 0, 4.4, Math.PI)
  edge(7, -WIDE, .9, -Math.PI / 2)
  edge(7, WIDE, .9, Math.PI / 2)

  // Big window on the right wall, like the research stations of Labster.
  const picture = VIEWS[view]
  const outside = picture ? new T.TextureLoader().load(picture) : drawnView(view)
  outside.colorSpace = T.SRGBColorSpace
  const WZ = .3, WW = 3.9, WH = 1.3, WY = 1.72
  box(.08, WH + .12, WW + .12, dark, WIDE - .02, WY, WZ, .03)
  put(new T.PlaneGeometry(WW, WH).rotateY(-Math.PI / 2), new T.MeshBasicMaterial({ map: outside, toneMapped: false }), WIDE - .065, WY, WZ)
  for (const z of [-.5, .5]) box(.05, WH, .04, white, WIDE - .08, WY, WZ + z * WW / 3, .01)
  // Glass: a faint reflection of the room over the view.
  put(new T.PlaneGeometry(WW, WH).rotateY(-Math.PI / 2), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .08, roughness: .05, metalness: 0, envMapIntensity: 2.5, depthWrite: false }), WIDE - .09, WY, WZ)
  box(.12, .04, WW, white, WIDE - .1, WY - WH / 2 - .01, WZ, .01)

  // Counter along the back wall.
  box(WIDE * 2, .06, .72, white, 0, .9, BACK + .36, .02, true)
  box(WIDE * 2, .78, .62, drawer, 0, .48, BACK + .31)
  for (let x = -3.2; x < 3.4; x += .8) {
    box(.012, .74, .01, dark, x, .48, BACK + .625)
    box(.26, .02, .03, steel, x + .4, .76, BACK + .64, .008)
  }
  // Changing corner on the left wall: a white basin with a tap, a hook for the coat, a mirror-like panel.
  const basin = new T.LatheGeometry([[0, .012], [.12, .014], [.19, .05], [.215, .12], [.225, .125], [.232, .118], [.2, .03], [.13, 0], [0, 0]].map(([x, y]) => new T.Vector2(x, y)), 64)
  put(basin, new T.MeshPhysicalMaterial({ color: 0xf4f7fa, roughness: .12, clearcoat: 1, side: T.DoubleSide }), SINK.x, .95, SINK.z, true)
  put(new T.CylinderGeometry(.022, .022, .004, 24), steel, SINK.x, .966, SINK.z)
  const tap = new T.CatmullRomCurve3([[0, 0, 0], [0, .3, 0], [.03, .38, 0], [.12, .39, 0], [.17, .34, 0]].map(p => new T.Vector3(...p)))
  const faucet = new T.Group()
  faucet.add(new T.Mesh(new T.TubeGeometry(tap, 40, .015, 14), steel), new T.Mesh(new T.CylinderGeometry(.03, .034, .02, 24), steel), new T.Mesh(new T.CapsuleGeometry(.008, .07, 6, 12).rotateX(Math.PI / 2).translate(0, .2, .05), steel))
  faucet.position.set(SINK.x - .17, .95, SINK.z)
  group.add(faucet)
  box(.03, .74, 1.5, dark, -WIDE + .03, 1.66, SINK.z, .012)
  box(.02, .66, 1.42, teal, -WIDE + .045, 1.66, SINK.z, .008)
  box(.14, .1, .1, white, SINK.x - .12, 1.03, SINK.z - .31, .02)
  // Front wall with the door, behind the student.
  box(WIDE * 2, TALL, .1, wall, 0, TALL / 2, 4.45)
  box(WIDE * 2, .045, .02, orange, 0, 2.42, 4.39)
  box(1.1, 2.2, .06, dark, 0, 1.1, 4.39, .03)
  box(.96, 2.1, .05, white, 0, 1.06, 4.37, .03)
  box(.4, .5, .05, teal, 0, 1.55, 4.35, .04)

  // Wall niche with lit shelves and glassware.
  const NX = 1.35, NW = 2.5
  box(NW + .12, 1.14, .05, dark, NX, 1.76, BACK + .02, .05)
  box(NW, 1.02, .03, teal, NX, 1.76, BACK + .04, .05)
  for (const y of [1.28, 1.76]) box(NW, .022, .26, steel, NX, y, BACK + .17)
  const ware = [['bottle_clear_a', 'bottle_content_a', 'bottle_clear_lid'], ['beaker_med'], ['bottle_dark_c', 'bottle_dark_c_lid'], ['bottle_clear_c', 'bottle_content_d', 'bottle_clear_c_lid'], ['beaker_small'], ['bottle_dark_a', 'bottle_dark_a_lid'], ['bottle_clear_b', 'bottle_content_c', 'bottle_clear_b_cork'], ['bottle_clear_d', 'bottle_content_e', 'bottle_clear_d_cork'], ['bottle_dark_b', 'bottle_dark_b_cork']]
  ware.concat(ware).forEach((names, i) => {
    const item = kit.piece(2.5, ...names), row = i % 2
    item.position.set(NX - NW / 2 + .18 + (i >> 1) * .27, row ? 1.29 : 1.77, BACK + .18)
    group.add(item)
  })

  // Screen with the periodic table.
  const table = periodicTable()
  const screen = new T.MeshBasicMaterial({ map: table })
  box(1.94, 1.06, .05, dark, -1.35, 1.78, BACK + .06, .03)
  put(new T.PlaneGeometry(1.86, .98), screen, -1.35, 1.78, BACK + .09)

  // Ring lamp above the bench.
  const ring = new T.Group()
  ring.add(new T.Mesh(new T.TorusGeometry(.82, .07, 20, 90), white), new T.Mesh(new T.TorusGeometry(.8, .035, 12, 90).translate(0, 0, .055), strip))
  ring.rotation.x = Math.PI / 2
  ring.position.set(.1, 2.62, -.5)
  group.add(ring)

  // The student's bench.
  box(3.3, .06, 1.32, white, 0, BENCH - .03, -.3, .025, true)
  box(3.3, .05, .03, dark, 0, BENCH - .09, .34)
  box(3.1, .8, 1.1, drawer, 0, .45, -.34)
  box(3.3, .03, .03, steel, 0, BENCH + .012, -.95)
  const blob = new T.MeshBasicMaterial({ map: blobMap(), transparent: true, depthWrite: false })
  for (const [w, d, x, z] of [[3.9, 1.8, 0, -.34], [WIDE * 2 + .4, 1.3, 0, BACK + .35]]) {
    const under = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), blob)
    under.position.set(x, .004, z)
    group.add(under)
  }
  const mat = box(.86, .008, .74, standard(0x3a4552, .8), .16, BENCH + .004, -.04, .003)
  mat.castShadow = false

  // Things that make it a working laboratory.
  const scope = kit.microscope.clone(), burner = kit.burner.clone()
  scope.traverse(node => { if (node.name.includes('cable')) node.visible = false })
  scope.position.set(-1.12, BENCH, -.62)
  scope.rotation.y = .55
  burner.position.set(1.28, BENCH, -.62)
  const tubes = kit.piece(1.7, 'test_tube_stand_a')
  tubes.position.set(.62, BENCH, -.74)
  group.add(scope, burner, tubes)
  for (const [names, x, z, turn] of [[['beaker_med'], 1.02, -.72, 2], [['beaker_small'], -.62, -.72, 0], [['bottle_dark_c', 'bottle_dark_c_lid'], -.46, -.76, 0]]) {
    const item = kit.piece(1.7, ...names)
    item.position.set(x, BENCH, z)
    item.rotation.y = turn
    group.add(item)
  }

  const sun = new T.DirectionalLight(0xfff6ea, 2.1)
  sun.position.set(-1.6, 4, 1.6)
  sun.target.position.set(.1, .9, -.3)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = .01
  sun.shadow.bias = -.0005
  sun.shadow.radius = 5
  Object.assign(sun.shadow.camera, { left: -1.9, right: 1.9, top: 1.6, bottom: -1.6, near: .5, far: 7 })
  const air = new T.HemisphereLight(0xf2f7ff, 0x8d949c, 1.15)
  // Daylight from the window: cool and soft, from the right.
  const day = new T.DirectionalLight(view === 'space' ? 0xdfe8ff : 0xfff1dc, .7)
  day.position.set(WIDE - .2, 2.2, WZ)
  day.target.position.set(0, .6, -.2)
  group.add(sun, sun.target, air, day, day.target)
  const lamps = [[sun, 2.1], [air, 1.15], [day, .7]], glows = [[strip, strip.color.clone()], [teal, null]]
  return {
    group, faucet,
    /** Shows another picture on the wall screen; null brings the periodic table back. */
    show(map) {
      screen.map = map ?? table
      screen.needsUpdate = true
    },
    /** Dims the room for flames and for the atoms. 1 bright, 0 dark. */
    set light(value) {
      for (const [lamp, full] of lamps) lamp.intensity = full * value
      strip.color.copy(glows[0][1]).multiplyScalar(.15 + .85 * value)
      screen.color.setScalar(.12 + .88 * value)
      teal.emissiveIntensity = .55 * value + .05
    }
  }
}
