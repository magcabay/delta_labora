// A hologram bar chart standing on the bench: each measurement rises as a glowing bar.
import * as T from 'three'

const W = .5, H = .3

/**
 * @param {{ title: string, unit: string, bars: Array<{ id: string, label: string, color: number }>, max: number }} options
 */
export function createChart3d({ title, unit, bars, max }) {
  const group = new T.Group()
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 640 })
  const panel = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }))
  panel.position.y = H / 2
  const base = new T.Mesh(new T.CylinderGeometry(W * .56, W * .6, .012, 48, 1), new T.MeshStandardMaterial({ color: 0x2a3d55, roughness: .4, metalness: .6 }))
  base.scale.z = .3
  const beam = new T.Mesh(new T.PlaneGeometry(W, .02), new T.MeshBasicMaterial({ color: 0x6ab8ff, transparent: true, opacity: .8, toneMapped: false }))
  beam.position.set(0, .008, .001)
  group.add(base, panel, beam)
  const values = new Map(), shown = new Map()
  const left = 140, right = 980, bottom = 520, top = 150

  function draw() {
    const g = canvas.getContext('2d')
    g.clearRect(0, 0, 1024, 640)
    const fill = g.createLinearGradient(0, 0, 0, 640)
    fill.addColorStop(0, '#0d3b8af2')
    fill.addColorStop(1, '#0b1e3ae6')
    g.fillStyle = fill
    g.beginPath()
    g.roundRect(6, 6, 1012, 628, 36)
    g.fill()
    g.strokeStyle = '#8fc8ff'
    g.lineWidth = 4
    g.stroke()
    g.fillStyle = '#fff'
    g.font = '700 46px Inter, sans-serif'
    g.fillText(title, 50, 82)
    g.fillStyle = '#9cc7ff'
    g.font = '500 30px Inter, sans-serif'
    g.fillText(unit, 50, 124)
    // Axis and grid.
    g.strokeStyle = '#ffffff33'
    g.lineWidth = 2
    for (let k = 0; k <= 4; k++) {
      const y = bottom - (bottom - top) * k / 4
      g.beginPath(); g.moveTo(left, y); g.lineTo(right, y); g.stroke()
      g.fillStyle = '#cfe3f8'
      g.font = '500 26px Inter, sans-serif'
      g.textAlign = 'right'
      g.fillText(Math.round(max * k / 4), left - 14, y + 9)
      g.textAlign = 'left'
    }
    const slot = (right - left) / bars.length
    bars.forEach(({ id, label, color }, i) => {
      const x = left + slot * i + slot * .22, width = slot * .56, value = shown.get(id) ?? 0
      const height = (bottom - top) * Math.min(1, value / max)
      const hex = '#' + color.toString(16).padStart(6, '0')
      g.shadowColor = hex
      g.shadowBlur = 30
      g.fillStyle = hex
      g.fillRect(x, bottom - height, width, height)
      g.shadowBlur = 0
      g.fillStyle = '#fff'
      g.textAlign = 'center'
      g.font = '700 34px Inter, sans-serif'
      g.fillText(label, x + width / 2, bottom + 48)
      if (values.has(id)) g.fillText(`${Math.round(value)} s`, x + width / 2, bottom - height - 16)
      g.textAlign = 'left'
    })
    panel.material.map.needsUpdate = true
  }
  draw()

  return {
    group,
    /** Adds a measurement; its bar grows over a second. */
    set(id, value) {
      values.set(id, value)
    },
    reset() {
      values.clear()
      shown.clear()
      draw()
    },
    update(dt, camera) {
      let moved = false
      for (const [id, value] of values) {
        const now = shown.get(id) ?? 0
        if (Math.abs(now - value) > .05) {
          shown.set(id, now + (value - now) * Math.min(1, dt * 2.5))
          moved = true
        }
      }
      if (moved) draw()
      beam.material.opacity = .6 + Math.sin(performance.now() / 300) * .2
      // Turn gently toward the student, around the upright only.
      group.rotation.y = Math.atan2(camera.position.x - group.position.x, camera.position.z - group.position.z)
    },
    dispose() {
      group.traverse(part => { part.geometry?.dispose(); part.material?.map?.dispose(); part.material?.dispose() })
    }
  }
}
