// Mission briefing for the wall screen of the lab, drawn here so it works offline.
import * as T from 'three'

/**
 * @param {{ from: string, title: string, goal: string, facts: string[], accent?: string }} mission
 * @returns {T.CanvasTexture} for room.show()
 */
export function drawBriefing({ from, title, goal, facts, accent = '#ffc845' }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1860, height: 980 })
  const g = canvas.getContext('2d')
  const sky = g.createLinearGradient(0, 0, 1860, 980)
  sky.addColorStop(0, '#071f4d')
  sky.addColorStop(1, '#0d3b8a')
  g.fillStyle = sky
  g.fillRect(0, 0, 1860, 980)
  // Rings like a radar, for the feel of a control room.
  g.strokeStyle = '#ffffff14'
  g.lineWidth = 3
  for (let r = 160; r < 900; r += 140) { g.beginPath(); g.arc(1560, 300, r, 0, 7); g.stroke() }
  g.fillStyle = accent
  g.font = '800 54px Inter, sans-serif'
  g.fillText('GÖREV', 110, 170)
  g.fillStyle = '#9cc7ff'
  g.font = '600 46px Inter, sans-serif'
  g.fillText(from, 330, 170)
  g.fillStyle = '#fff'
  g.font = '800 112px Inter, sans-serif'
  g.fillText(title, 110, 320, 1640)
  g.fillStyle = '#dbe7f7'
  g.font = '500 56px Inter, sans-serif'
  wrap(g, goal, 110, 430, 1500, 72)
  facts.forEach((fact, i) => {
    const x = 110 + i * 560
    g.fillStyle = '#ffffff1a'
    g.beginPath()
    g.roundRect(x, 690, 520, 170, 28)
    g.fill()
    g.fillStyle = accent
    g.fillRect(x, 690, 10, 170)
    g.fillStyle = '#fff'
    g.font = '700 52px Inter, sans-serif'
    wrap(g, fact, x + 44, 762, 450, 62)
  })
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

function wrap(g, text, x, y, width, line) {
  let row = ''
  for (const word of text.split(' ')) {
    if (g.measureText(row + word).width > width && row) {
      g.fillText(row.trim(), x, y)
      y += line
      row = ''
    }
    row += word + ' '
  }
  g.fillText(row.trim(), x, y)
}
