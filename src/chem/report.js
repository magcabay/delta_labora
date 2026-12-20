// Lab report like at university: aim, hypothesis, data, a graph on millimetre paper, result. Filled from "Defterim",
// saved as a PDF or printed. The same drawing is used for the screen, the PDF and the printer, so it works offline.
import { REPORTS, graphOf, pdfOf, scaleOf } from './report-data.js'
import './report.css'

const MM = 8, W = 210 * MM, H = 297 * MM, LEFT = 18, RIGHT = 192 // All places are in millimetres on A4.
const INK = '#0b1e3a', SOFT = '#4a5b70', PEN = '#0070d1'
const tr = value => value.toLocaleString('tr-TR', { maximumFractionDigits: 3 })

/**
 * @param {string} id page in the notebook, like 'orbit-lab'
 * @param {object} page what the notebook saved
 * @param {{ name?: string, byHand?: boolean }} student byHand leaves the graph and the result empty for a pencil
 * @returns {HTMLCanvasElement[]}
 */
// Lines learned in the lab may carry <sub>/<sup> and other tags: the canvas writes them as plain text.
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋', a: 'ₐ', e: 'ₑ', o: 'ₒ', x: 'ₓ', h: 'ₕ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', p: 'ₚ', s: 'ₛ', t: 'ₜ' }
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻' }
const shift = (text, map) => [...text].every(char => map[char.toLowerCase()]) ? [...text].map(char => map[char.toLowerCase()]).join('') : `_${text}`
export const plain = text => String(text)
  .replace(/<sub>(.*?)<\/sub>/gi, (_, inner) => shift(inner, SUB))
  .replace(/<sup>(.*?)<\/sup>/gi, (_, inner) => shift(inner, SUP).replace(/^_/, '^'))
  .replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

export function drawReport(id, page, { name = '', byHand = false } = {}) {
  const info = REPORTS[id] ?? {}, sheets = []
  let g, y
  const font = (size, weight = 450) => { g.font = `${weight} ${size * MM}px Inter, sans-serif` }
  const text = (words, x, at, size = 3.6, weight, color = INK, align = 'left') => {
    font(size, weight)
    g.fillStyle = color
    g.textAlign = align
    g.fillText(words, x * MM, at * MM)
  }
  const line = (x1, y1, x2, y2, color = INK, width = .25) => {
    g.strokeStyle = color
    g.lineWidth = width * MM
    g.beginPath()
    g.moveTo(x1 * MM, y1 * MM)
    g.lineTo(x2 * MM, y2 * MM)
    g.stroke()
  }
  function sheet() {
    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H })
    g = canvas.getContext('2d')
    g.fillStyle = '#fff'
    g.fillRect(0, 0, W, H)
    sheets.push(canvas)
    text('Labora · Deney Raporu', LEFT, 13, 3.2, 700, PEN)
    text(`Sayfa ${sheets.length}`, RIGHT, 13, 3.2, 500, SOFT, 'right')
    line(LEFT, 15.5, RIGHT, 15.5, PEN, .4)
    y = 25
  }
  const room = need => { if (y + need > 282) sheet() }
  function lines(words, width, size, weight) {
    font(size, weight)
    const rows = []
    let row = ''
    for (const word of String(words).split(/\s+/)) {
      if (row && g.measureText(row + ' ' + word).width > width * MM) { rows.push(row); row = word } else row = row ? row + ' ' + word : word
    }
    return row ? [...rows, row] : rows
  }
  function heading(words) {
    room(16)
    y += 3
    text(words, LEFT, y, 4.4, 750)
    y += 6
  }
  function paragraph(words, x = LEFT, size = 3.6) {
    for (const row of lines(plain(words), RIGHT - x, size)) {
      room(6)
      text(row, x, y, size)
      y += 5.2
    }
  }
  const blank = count => { for (let i = 0; i < count; i++) { room(9); y += 3; line(LEFT, y, RIGHT, y, '#9fb0c3', .2); y += 5 } }

  sheet()
  for (const row of lines(page.title ?? 'Deney', RIGHT - LEFT, 8, 800)) { text(row, LEFT, y + 3, 8, 800); y += 10 }
  y += 3
  const date = new Date(page.date ?? Date.now()).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
  for (const [i, [label, value]] of [['Ad Soyad', name], ['Tarih', date], ['Sınıf / No', ''], ['Ders', info.subject ?? '']].entries()) {
    const x = LEFT + i % 2 * 90, at = y + Math.floor(i / 2) * 9
    text(label, x, at, 3.2, 650, SOFT)
    text(value, x + 22, at, 3.8, 600)
    line(x + 21, at + 1.4, x + 82, at + 1.4, '#9fb0c3', .2)
  }
  y += 18
  let part = 0
  const section = words => heading(`${++part}. ${words}`)
  if (info.aim) { section('Amaç'); paragraph(info.aim) }
  section('Hipotez')
  if (page.hypothesis) paragraph('Deneyden önceki tahminim: ' + page.hypothesis)
  else blank(2)
  if (info.tools) { section('Araçlar'); paragraph(info.tools + (info.controlled ? `. Sabit tutulan: ${info.controlled}.` : '.')) }
  if (page.stages?.length) { section('Yapılış'); paragraph(page.stages.map((stage, i) => `${i + 1}) ${stage}`).join('   ')) }

  if (page.rows?.length) {
    section('Ölçümler')
    const columns = page.columns ?? [], count = Math.max(columns.length, ...page.rows.map(row => row.length)), wide = (RIGHT - LEFT) / count
    for (const [i, cells] of [columns, ...page.rows].entries()) {
      const wrapped = Array.from({ length: count }, (_, k) => lines(cells[k] ?? '', wide - 3, 3.3, i ? 500 : 700)), tall = Math.max(1, ...wrapped.map(rows => rows.length)) * 4.4 + 2.6
      room(tall + 2)
      if (!i) { g.fillStyle = '#eaf2fb'; g.fillRect(LEFT * MM, (y - 4) * MM, (RIGHT - LEFT) * MM, tall * MM) }
      wrapped.forEach((rows, k) => {
        rows.forEach((row, n) => text(row, LEFT + k * wide + 1.5, y + .4 + n * 4.4, 3.3, i ? 500 : 700))
        g.strokeStyle = '#8fa2b7'
        g.lineWidth = .2 * MM
        g.strokeRect((LEFT + k * wide) * MM, (y - 4) * MM, wide * MM, tall * MM)
      })
      y += tall
    }
    y += 3
  }

  const graph = graphOf(id, page)
  if (graph || byHand || page.rows?.length) {
    const tall = 110, wide = 160
    room(tall + 34)
    section('Grafik')
    if (!graph) text('Bu ölçümler sayı olarak çizilmiyor; milimetrik kâğıdı kendi grafiğin ya da çizimin için kullan.', LEFT, y, 3.2, 450, SOFT)
    else if (byHand) text('Ölçümlerini kurşun kalemle işaretle, noktalara en yakın düzgün çizgiyi çiz.', LEFT, y, 3.2, 450, SOFT)
    y += 4
    const x0 = LEFT + 14, y0 = y + tall
    // Real millimetres when printed at 100 %: thin every 1 mm, stronger every 5 and 10 mm.
    for (let i = 0; i <= wide; i++) line(x0 + i, y, x0 + i, y0, i % 10 ? i % 5 ? '#f6d2c2' : '#efb39a' : '#e08a66', i % 10 ? .08 : .18)
    for (let i = 0; i <= tall; i++) line(x0, y0 - i, x0 + wide, y0 - i, i % 10 ? i % 5 ? '#f6d2c2' : '#efb39a' : '#e08a66', i % 10 ? .08 : .18)
    if (graph) {
      const up = scaleOf(graph.points.map(point => point.y), 10), across = graph.bars ? null : scaleOf(graph.points.map(point => point.x), 15)
      const placeY = value => y0 - (value - up.from) / up.step * 10, placeX = value => graph.bars ? x0 + (value - .5) * wide / graph.points.length : x0 + (value - across.from) / across.step * 10
      const floor = placeY(Math.max(0, up.from))
      line(x0, y0, x0, y - 2, INK, .45)
      line(x0, floor, x0 + wide + 2, floor, INK, .45)
      for (let i = 0; i <= 11; i++) text(tr(up.from + i * up.step), x0 - 1.5, y0 - i * 10 + 1.1, 2.7, 500, INK, 'right')
      if (across) for (let i = 0; i <= 16; i += 2) text(tr(across.from + i * across.step), x0 + i * 10, y0 + 4, 2.7, 500, INK, 'center')
      else for (const { x, name: label } of graph.points) lines(label, wide / graph.points.length - 2, 2.8).slice(0, 2).forEach((row, n) => text(row, placeX(x), y0 + 4 + n * 3.4, 2.8, 600, INK, 'center'))
      text(graph.y, x0 + 2, y - 2.5 + 5, 3.2, 700)
      text(graph.x, x0 + wide, y0 + (across ? 8.6 : 11), 3.2, 700, INK, 'right')
      if (!byHand) for (const { x, y: value, name: label } of graph.points) {
        const px = placeX(x), py = placeY(value)
        if (graph.bars) {
          g.fillStyle = '#0070d1aa'
          g.fillRect((px - 5) * MM, Math.min(py, floor) * MM, 10 * MM, Math.abs(floor - py) * MM)
        } else {
          line(px - 1.6, py - 1.6, px + 1.6, py + 1.6, PEN, .45)
          line(px - 1.6, py + 1.6, px + 1.6, py - 1.6, PEN, .45)
          if (label) {
            // A label that would run off the paper goes on the left of its point.
            font(2.9, 650)
            const off = px + 2.4 + g.measureText(label).width / MM > RIGHT + 8
            text(label, off ? px - 2.4 : px + 2.4, py - 1.6, 2.9, 650, PEN, off ? 'right' : 'left')
          }
        }
        if (graph.bars) text(tr(value), px, (value < 0 ? py + 4 : py - 1.2), 2.9, 700, PEN, 'center')
      }
    }
    y = y0 + 16
  }

  section('Sonuç ve yorum')
  if (!byHand && page.learned?.length) for (const item of page.learned) paragraph('• ' + item, LEFT + 2)
  if (!byHand && page.proof) { y += 1; paragraph(`Kendi cümlemle: “${page.proof}”`) }
  text('Ölçümlerim hipotezimi destekledi mi? Neden?', LEFT, y + 2, 3.4, 650, SOFT)
  y += 5
  blank(byHand ? 6 : 3)
  section('Hata kaynakları')
  text('Gerçek laboratuvarda bu ölçümü ne bozabilirdi? En az iki şey yaz.', LEFT, y, 3.4, 450, SOFT)
  y += 4
  blank(2)
  if (page.note) { section('Evde gözlemim'); paragraph(page.note) }
  if (page.exam || page.done) {
    section('Değerlendirme')
    paragraph([page.done && `Deney puanı: %${page.score ?? 0}`, page.exam && `Sınav: ${page.exam}`, page.time && `Süre: ${page.time}`].filter(Boolean).join('   ·   '))
    if (page.summary) paragraph('Can’ın özeti: ' + page.summary)
  }
  room(16)
  y += 8
  text('Öğretmenin notu ve imzası:', LEFT, y, 3.4, 650, SOFT)
  line(LEFT + 46, y + 1, RIGHT, y + 1, '#9fb0c3', .2)
  return sheets
}

const jpegOf = canvas => new Promise(resolve => canvas.toBlob(async blob => resolve({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height }), 'image/jpeg', .9))

/** Opens the report with "PDF indir" and "Yazdır". */
export async function openReport(id, page, name) {
  await document.fonts.load('700 20px Inter').catch(() => {})
  const dialog = Object.assign(document.createElement('dialog'), { className: 'rp' })
  dialog.setAttribute('aria-label', 'Deney raporu')
  dialog.innerHTML = `<header><h2>Deney raporu</h2><label><input type="checkbox"> Grafiği ve sonucu elle dolduracağım</label>
    <button type="button" class="rp-main">PDF indir</button><button type="button" class="rp-print">Yazdır</button><button type="button" class="rp-close">Kapat</button></header><div class="rp-sheets"></div>`
  const $ = selector => dialog.querySelector(selector)
  let sheets = []
  function draw() {
    sheets = drawReport(id, page, { name, byHand: $('input').checked })
    $('.rp-sheets').replaceChildren(...sheets)
  }
  $('input').onchange = draw
  $('.rp-main').onclick = async () => {
    const url = URL.createObjectURL(pdfOf(await Promise.all(sheets.map(jpegOf))))
    Object.assign(document.createElement('a'), { href: url, download: `deney-raporu-${id.replace('-lab', '')}.pdf` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  $('.rp-print').onclick = () => window.print()
  $('.rp-close').onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()
  draw()
  document.body.append(dialog)
  dialog.showModal()
}
