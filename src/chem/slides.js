import * as T from 'three'

const W = 1216, H = 640, FONT = 'Inter, sans-serif'
const METALS = [['Li', 'Lityum', [2, 1], 60], ['Na', 'Sodyum', [2, 8, 1], 78], ['K', 'Potasyum', [2, 8, 8, 1], 96]]

/** What Can explains before the experiment. say: his words; draw: the picture on the wall screen. */
export const SLIDES = [
  {
    title: 'Görev: etiketsiz kavanozlar', say: 'Depoda üç kavanozun etiketi düşmüş: lityum, sodyum ve potasyum. Hangisi hangisi? Suya atarak bulacağız!',
    draw(pen, text) {
      METALS.forEach(([symbol, name], i) => {
        const x = 130 + i * 340
        pen.fillStyle = '#ff9d2e'
        pen.beginPath()
        pen.roundRect(x, 190, 280, 320, 28)
        pen.fill()
        text(symbol, x + 140, 385, 150, '#23130a')
        text(name, x + 140, 460, 42, '#23130a', 600)
      })
    }
  }, {
    title: 'Aynı aile: 1A grubu', say: 'Üçü de aynı ailede. En dış katmanlarında tek bir elektron var.',
    draw(pen, text) {
      METALS.forEach(([symbol, , shells, size], i) => {
        const x = 220 + i * 385, y = 350
        shells.forEach((count, k) => {
          const r = 34 + (size + 60) * (k + 1) / shells.length * .85, last = k === shells.length - 1
          pen.strokeStyle = last ? '#ffc45a' : '#4f8fc4'
          pen.lineWidth = 4
          pen.beginPath()
          pen.arc(x, y, r, 0, 7)
          pen.stroke()
          for (let e = 0; e < count; e++) {
            const a = e / count * Math.PI * 2 - .8
            pen.fillStyle = last ? '#ffb52e' : '#7cc4ff'
            pen.beginPath()
            pen.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, last ? 15 : 8, 0, 7)
            pen.fill()
          }
        })
        text(symbol, x, y + 14, 40, '#ffffff')
        text('son katmanda 1', x, 600, 32, '#ffc45a', 600)
      })
    }
  }, {
    title: 'Belirteç: fenolftalein', say: 'Fenolftalein bir belirteçtir. Asitte ve saf suda renksiz kalır, bazda pembe olur.',
    draw(pen, text) {
      [['Asit', '#cfe6f2'], ['Saf su', '#cfe6f2'], ['Baz', '#f0338f']].forEach(([name, color], i) => {
        const x = 170 + i * 320
        pen.fillStyle = color
        pen.fillRect(x + 8, 320, 214, 192)
        pen.strokeStyle = '#ffffff'
        pen.lineWidth = 8
        pen.beginPath()
        pen.moveTo(x, 210)
        pen.lineTo(x, 500)
        pen.quadraticCurveTo(x, 520, x + 20, 520)
        pen.lineTo(x + 210, 520)
        pen.quadraticCurveTo(x + 230, 520, x + 230, 500)
        pen.lineTo(x + 230, 210)
        pen.stroke()
        text(name, x + 115, 590, 42, '#ffffff', 600)
      })
    }
  }, {
    title: 'Planımız', say: 'Potasyum yanar ve sıçrar, bu yüzden okulda yapılmaz. Burada güvendeyiz ama yine de hazırlanacağız.',
    draw(pen, text) {
      ['Önlük, temiz eller, gözlük, eldiven', 'Suyu doldur, belirteci damlat', 'Üç metali tek tek bırak ve karşılaştır', 'Atomun içine bakıp nedenini bul'].forEach((line, i) => {
        const y = 215 + i * 102
        pen.fillStyle = '#0070d1'
        pen.beginPath()
        pen.arc(150, y, 34, 0, 7)
        pen.fill()
        text(String(i + 1), 150, y + 14, 40, '#ffffff')
        text(line, 215, y + 15, 44, '#e8f2fc', 600, 'left')
      })
    }
  }
]

/** Canvas texture of the wall screen. */
export function createSlides() {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), pen = canvas.getContext('2d'), map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const text = (line, x, y, size, color, weight = 750, align = 'center') => {
    pen.font = `${weight} ${size}px ${FONT}`
    pen.textAlign = align
    pen.fillStyle = color
    pen.fillText(line, x, y)
  }
  return {
    map,
    draw(index) {
      pen.fillStyle = '#0d2644'
      pen.fillRect(0, 0, W, H)
      text(SLIDES[index].title, 70, 110, 62, '#ffffff', 750, 'left')
      SLIDES[index].draw(pen, text)
      map.needsUpdate = true
    }
  }
}
