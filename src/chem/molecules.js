// "Mikro dünya": a hologram bubble over the glass that shows what the molecules do.
import * as T from 'three'

const R = .13 // Radius of the bubble.
const ATOM = {
  H: [0xffffff, .011], O: [0xff4a4a, .017], C: [0x3a3f47, .018], Na: [0xa678ff, .021], Cl: [0x48d17a, .024],
  dye: [0x8e44c9, .026], N: [0x5b8cff, .017]
}
const SHAPE = {
  water: [['O', 0, 0], ['H', .018, .013], ['H', -.018, .013]],
  co2: [['O', -.03, 0], ['C', 0, 0], ['O', .03, 0]],
  h: [['H', 0, 0]],
  oh: [['O', 0, 0], ['H', .019, .011]],
  na: [['Na', 0, 0]],
  cl: [['Cl', 0, 0]],
  dye: [['dye', 0, 0], ['dye', .03, .012], ['dye', -.03, .012]],
  oil: [['C', -.05, 0], ['C', -.025, .012], ['C', 0, 0], ['C', .025, .012], ['C', .05, 0]],
  h2: [['H', -.011, 0], ['H', .011, 0]],
  hco3: [['C', 0, 0], ['O', .028, 0], ['O', -.016, .024], ['O', -.016, -.024], ['H', .045, .01]]
}
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
const ring = (n, r, y = 0) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * r, y + Math.sin(i * 2.4) * .02, Math.sin(i / n * 6.283) * r * .6])

/**
 * Each script: molecules with a start, an end, when they move, and when they show.
 * from/to are in bubble space (about -R..R); tint turns the molecule to a color at a time.
 */
const SCRIPTS = {
  gas: {
    label: 'H⁺ + HCO₃⁻ → H₂O + CO₂↑',
    list: [
      ...ring(5, .085).map(p => ({ kind: 'water', from: p, to: p })),
      ...[[-.09, .05, 0], [.09, -.03, .02], [0, .08, -.02]].map((p, i) => ({ kind: 'h', from: p, to: [i * .02 - .02, -.02, 0], move: [.4, 2] })),
      ...[0, 1, 2].map(i => ({ kind: 'hco3', from: [i * .04 - .04, -.06, 0], to: [i * .04 - .04, -.03, 0], hide: 2.2 })),
      ...[0, 1, 2].map(i => ({ kind: 'co2', from: [i * .05 - .05, -.03, 0], to: [i * .05 - .05, .2, .02], show: 2.2, move: [2.4, 5] }))
    ]
  },
  red: {
    label: 'H⁺ boya molekülünü kırmızıya çevirir',
    list: [
      ...ring(4, .09).map(p => ({ kind: 'water', from: p, to: p })),
      { kind: 'dye', from: [0, 0, 0], to: [0, 0, 0], tint: [2, 0xe0194a] },
      ...ring(4, .12, .04).map(p => ({ kind: 'h', from: p, to: [p[0] * .25, .02, p[2] * .25], move: [.4, 2] }))
    ]
  },
  blue: {
    label: 'OH⁻ boya molekülünü maviye çevirir',
    list: [
      ...ring(4, .09).map(p => ({ kind: 'water', from: p, to: p })),
      { kind: 'dye', from: [0, 0, 0], to: [0, 0, 0], tint: [2, 0x14a3a8] },
      ...ring(3, .12, .04).map(p => ({ kind: 'oh', from: p, to: [p[0] * .3, .025, p[2] * .3], move: [.4, 2] }))
    ]
  },
  dissolves: {
    label: 'NaCl → Na⁺ + Cl⁻: tuz iyonlarına ayrılır',
    list: [
      ...[0, 1, 2, 3].map(i => ({ kind: i % 2 ? 'cl' : 'na', from: [(i % 2) * .045 - .022, Math.floor(i / 2) * .045 - .022, 0], to: ring(4, .08)[i], move: [.6, 3] })),
      ...ring(6, .11, .03).map(p => ({ kind: 'water', from: p, to: [p[0] * .8, p[1], p[2]] }))
    ]
  },
  layers: {
    label: 'Yağ suyla karışmaz: az yoğun olan üstte kalır',
    list: [
      ...[0, 1, 2].map(i => ({ kind: 'oil', from: [i * .05 - .05, -.04 + i * .03, 0], to: [0, .055 + i * .02 - .02, i * .02 - .02], move: [.3, 2.6] })),
      ...ring(5, .08).map((p, i) => ({ kind: 'water', from: [p[0], .05 - i * .02, p[2]], to: [p[0], -.06, p[2]], move: [.3, 2.6] }))
    ]
  },
  sinks: {
    label: 'Yağ iyonları ayıramaz: toz dibe çöker',
    list: [
      ...[0, 1, 2].map(i => ({ kind: 'oil', from: [0, .06 - i * .03, i * .02], to: [0, .06 - i * .03, i * .02] })),
      ...[0, 1, 2, 3].map(i => ({ kind: i % 2 ? 'cl' : 'na', from: [(i % 2) * .045 - .022, .06 + Math.floor(i / 2) * .045, 0], to: [(i % 2) * .045 - .022, -.09 + Math.floor(i / 2) * .045, 0], move: [.3, 2.6] }))
    ]
  },
  powders: {
    label: 'Kuru tozlar tepkimeye girmez: yeni madde yok',
    list: [...[0, 1, 2, 3].map(i => ({ kind: 'hco3', from: [i * .05 - .075, -.03, 0], to: [i * .05 - .075, -.03, 0] })), ...[0, 1, 2, 3].map(i => ({ kind: i % 2 ? 'cl' : 'na', from: [i * .045 - .07, .05, 0], to: [i * .045 - .07, .05, 0] }))]
  },
  alkali: {
    label: '2Na + 2H₂O → 2Na⁺ + 2OH⁻ + H₂↑',
    list: [
      { kind: 'na', from: [-.03, .06, 0], to: [-.06, -.02, 0], move: [.2, 1.6] },
      { kind: 'na', from: [.03, .06, 0], to: [.06, -.02, 0], move: [.2, 1.6] },
      ...ring(4, .07, -.03).map((p, i) => ({ kind: 'water', from: p, to: p, hide: 1.8 + i * .1 })),
      ...ring(2, .05, -.04).map((p, i) => ({ kind: 'oh', from: p, to: [p[0] * 1.6, -.07, p[2]], show: 1.9 + i * .1, move: [2, 3.5] })),
      { kind: 'h2', from: [0, -.02, 0], to: [0, .2, 0], show: 2, move: [2.2, 5] }
    ]
  },
  dilute: {
    label: 'Moleküller birbirine dağılır, yeni madde oluşmaz',
    list: ring(8, .08).map((p, i) => ({ kind: 'water', from: [i < 4 ? -.07 : .07, (i % 4) * .04 - .06, 0], to: p, move: [.3, 2.6] }))
  }
}

export function createMicroView() {
  const group = new T.Group(), atoms = new T.Group(), geometry = new T.SphereGeometry(1, 18, 12)
  const shell = new T.Mesh(new T.SphereGeometry(R, 40, 24), new T.MeshBasicMaterial({ color: 0x6ab8ff, transparent: true, opacity: .1, depthWrite: false }))
  const edge = new T.Mesh(new T.TorusGeometry(R, .0025, 8, 80), new T.MeshBasicMaterial({ color: 0x9fd4ff, toneMapped: false }))
  const glow = new T.Mesh(new T.RingGeometry(R, R * 1.18, 64), new T.MeshBasicMaterial({ color: 0x6ab8ff, transparent: true, opacity: .25, depthWrite: false, side: T.DoubleSide }))
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 128 })
  const label = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthTest: false }))
  label.scale.set(.34, .0425, 1)
  label.position.y = R + .035
  label.renderOrder = 3
  const stem = new T.Mesh(new T.CylinderGeometry(.0015, .0015, 1, 6), new T.MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: .6 }))
  group.add(shell, edge, glow, atoms, label, stem)
  group.visible = false
  let script = null, time = 0, grow = 0, size = 1, molecules = []
  const color = new T.Color()

  function write(text) {
    const g = canvas.getContext('2d')
    g.clearRect(0, 0, 1024, 128)
    g.font = '600 46px Inter, sans-serif'
    const width = Math.min(1000, g.measureText(text).width + 60)
    g.fillStyle = '#0b2a52e6'
    g.beginPath()
    g.roundRect((1024 - width) / 2, 18, width, 92, 46)
    g.fill()
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, 512, 66, 960)
    label.material.map.needsUpdate = true
  }
  function build(item) {
    const molecule = new T.Group()
    for (const [element, x, y] of SHAPE[item.kind]) {
      const [tint, size] = ATOM[element]
      const atom = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: tint, roughness: .35, emissive: tint, emissiveIntensity: .25 }))
      atom.scale.setScalar(size)
      atom.position.set(x, y, 0)
      molecule.add(atom)
    }
    molecule.userData = { ...item, spin: Math.random() * 6, wobble: Math.random() * 6 }
    atoms.add(molecule)
    return molecule
  }
  function clear() {
    for (const molecule of molecules) molecule.traverse(part => part.material?.dispose())
    atoms.clear()
    molecules = []
  }

  return {
    group,
    /** Opens the bubble at `at`, linked by a thin line down to `base` (the top of the glass). */
    play(kind, at, base, scale = 1, text) {
      size = scale
      clear()
      script = SCRIPTS[kind]
      if (!script) return this.hide()
      group.position.copy(at)
      // A thin line down to the glass.
      const gap = Math.max(.01, (at.y - base.y) / scale - R)
      stem.scale.y = gap
      stem.position.y = -R - gap / 2
      write(text ?? script.label)
      molecules = script.list.map(build)
      time = 0
      grow = 0
      group.visible = true
    },
    hide() {
      script = null
      group.visible = false
      clear()
    },
    update(dt, camera) {
      if (!script) return
      time += dt
      grow = Math.min(1, grow + dt * 1.6)
      const pop = ease(grow)
      group.scale.setScalar(size * (.2 + .8 * pop) * (1 + Math.sin(time * 1.4) * .01))
      glow.material.opacity = .18 + Math.sin(time * 2) * .07
      // The bubble always faces the student.
      group.quaternion.copy(camera.quaternion)
      for (const molecule of molecules) {
        const { from, to, move = [0, 0], show = 0, hide = 1e9, tint, spin, wobble } = molecule.userData
        const t = move[1] > move[0] ? ease((time - move[0]) / (move[1] - move[0])) : 1
        const shake = .006
        molecule.position.set(
          from[0] + (to[0] - from[0]) * t + Math.sin(time * 2.3 + wobble) * shake,
          from[1] + (to[1] - from[1]) * t + Math.cos(time * 1.9 + wobble) * shake,
          from[2] + (to[2] - from[2]) * t)
        molecule.rotation.set(Math.sin(time * .7 + spin) * .5, 0, time * .6 + spin)
        const seen = time >= show && time < hide
        const fade = seen ? Math.min(1, (time - show) * 3) : 0
        molecule.visible = fade > 0 && molecule.position.length() < R * 1.6
        molecule.scale.setScalar(fade)
        if (tint && time > tint[0]) molecule.children.forEach(atom => {
          atom.material.color.lerp(color.set(tint[1]), Math.min(1, dt * 2))
          atom.material.emissive.copy(atom.material.color)
        })
      }
      // Gas leaves the top of the bubble and starts again, so the picture keeps playing.
      if (time > 7.5) time = 0, molecules.forEach(molecule => molecule.userData.tint && molecule.children.forEach(atom => { const c = ATOM.dye[0]; atom.material.color.set(c); atom.material.emissive.set(c) }))
    },
    dispose() {
      clear()
      geometry.dispose()
      group.traverse(part => { part.geometry?.dispose(); part.material?.map?.dispose(); part.material?.dispose() })
    }
  }
}
