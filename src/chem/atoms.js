import * as T from 'three'
import { createSign } from '../core/sign.js'

/** radius in pm, energy: first ionisation energy in kJ/mol, hold: seconds to pull on the screen (exaggerated on purpose). */
export const ATOMS = {
  lithium: { name: 'Lityum', shells: [2, 1], protons: 3, radius: 152, energy: 520, hold: 2.6, x: -.56 },
  sodium: { name: 'Sodyum', shells: [2, 8, 1], protons: 11, radius: 186, energy: 496, hold: 1.5, x: .06 },
  potassium: { name: 'Potasyum', shells: [2, 8, 8, 1], protons: 19, radius: 227, energy: 419, hold: .6, x: .82 }
}

/** Three atoms of glowing glass. Sizes of the atoms are to scale, the nucleus is not. */
export function createAtoms() {
  const group = new T.Group(), atoms = {}
  group.position.set(.14, 1.52, -.35)
  const glow = (color, power) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) })
  const gold = glow(0xffb52e, 2.4), blue = glow(0x56b8ff, 1.5), path = new T.MeshBasicMaterial({ color: new T.Color(0x64b5ff), transparent: true, opacity: .42 }), last = new T.MeshBasicMaterial({ color: new T.Color(0xffc45a), transparent: true, opacity: .8 })
  const proton = new T.MeshStandardMaterial({ color: 0xf0563f, emissive: 0xb02a18, emissiveIntensity: .8, roughness: .35 }), neutron = new T.MeshStandardMaterial({ color: 0xc8d4e2, emissive: 0x49596c, emissiveIntensity: .6, roughness: .35 })
  for (const [id, { name, shells, protons, radius, x }] of Object.entries(ATOMS)) {
    const root = new T.Group(), tilt = new T.Group(), size = radius / 227 * .34, rings = []
    root.position.x = x
    tilt.rotation.x = 1.02
    root.add(tilt)
    const core = new T.Group()
    for (let i = 0; i < Math.min(protons * 2, 30); i++) {
      const ball = new T.Mesh(new T.SphereGeometry(.013, 14, 10), i % 2 ? neutron : proton)
      ball.position.randomDirection().multiplyScalar(.011 * Math.cbrt(i))
      core.add(ball)
    }
    root.add(core)
    shells.forEach((count, i) => {
      const outer = i === shells.length - 1, r = .075 + (size - .075) * (i + 1) / shells.length, shell = new T.Group()
      shell.add(new T.Mesh(new T.TorusGeometry(r, outer ? .0024 : .0016, 8, 120).rotateX(Math.PI / 2), outer ? last : path))
      const electrons = Array.from({ length: count }, (_, k) => {
        const ball = new T.Mesh(new T.SphereGeometry(outer ? .021 : .0105, 20, 14), outer ? gold : blue), a = k / count * Math.PI * 2
        ball.position.set(Math.cos(a) * r, 0, Math.sin(a) * r)
        shell.add(ball)
        return ball
      })
      tilt.add(shell)
      rings.push({ shell, electrons, r, speed: 1.5 / (i + 1) })
    })
    const sign = createSign(`${name} · ${radius} pm`, { height: .085 })
    sign.position.y = size + .12
    root.add(sign)
    group.add(root)
    atoms[id] = { root, core, rings, sign, electron: rings.at(-1).electrons[0], pull: 0, gone: 0 }
  }
  group.visible = false
  const spot = new T.Vector3()
  return {
    group, atoms,
    reset() {
      for (const atom of Object.values(atoms)) {
        atom.pull = atom.gone = 0
        atom.electron.visible = true
        atom.electron.scale.setScalar(1)
      }
    },
    /** World position of the outermost electron. */
    electronAt: id => atoms[id].electron.getWorldPosition(spot),
    update(dt) {
      if (!group.visible) return
      for (const atom of Object.values(atoms)) {
        atom.core.rotation.y += dt * .7
        atom.rings.forEach(({ shell, speed }, i) => { if (!atom.pull || i < atom.rings.length - 1) shell.rotation.y += dt * speed })
        const { electron, pull } = atom, r = atom.rings.at(-1).r
        if (atom.gone) {
          atom.gone += dt
          electron.position.x += dt * 1.6
          electron.scale.setScalar(Math.max(.01, 1 - atom.gone * 1.3))
          electron.visible = atom.gone < .75
        } else electron.position.x = r + pull * .07 + (pull ? Math.sin(performance.now() / 14) * .003 * pull : 0)
      }
    }
  }
}
