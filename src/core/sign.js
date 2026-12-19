import * as T from 'three'

/** Glass label with Turkish text, drawn with the embedded UI font. Use \n for lines. */
export function createSign(text, { height = .34, color = '#10233a', background = '#f7fbffee', border = '#2f8fd0aa' } = {}) {
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')
  const font = '600 60px Inter, sans-serif', lines = text.split('\n')
  pen.font = font
  canvas.width = Math.ceil(Math.max(...lines.map(line => pen.measureText(line).width))) + 100
  canvas.height = 52 + lines.length * 76
  pen.beginPath()
  pen.roundRect(4, 4, canvas.width - 8, canvas.height - 8, 30)
  pen.fillStyle = background
  pen.fill()
  pen.strokeStyle = border
  pen.lineWidth = 4
  pen.stroke()
  pen.font = font
  pen.fillStyle = color
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  lines.forEach((line, i) => pen.fillText(line, canvas.width / 2, 66 + i * 76))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const size = height / 128 // Text keeps its size however many lines there are.
  const mesh = new T.Mesh(
    new T.PlaneGeometry(canvas.width * size, canvas.height * size),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  )
  mesh.renderOrder = 2
  return mesh
}
