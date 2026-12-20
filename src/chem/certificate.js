// The certificate a student gets at the end of an experiment: one A4 page, drawn on a canvas so the screen, the
// PDF and the printer show the same thing offline.
import { pdfOf } from './report-data.js'
import './report.css'
import './certificate.css'

const W = 1240, H = 1754, NAVY = '#013d70', BLUE = '#0b6fd0', GOLD = '#d9a520'

/** A round gold medal; the same drawing is shown on the end sheet. */
export const medal = (size = 96) => `<svg class="pd-medal-icon" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
  <path d="M30 4h14l10 30H40zM56 4h14L60 34H46z" fill="${BLUE}"/><circle cx="50" cy="62" r="34" fill="${GOLD}"/><circle cx="50" cy="62" r="26" fill="none" stroke="#fff6" stroke-width="3"/>
  <path d="M50 44l5.6 11.4 12.6 1.8-9.1 8.9 2.1 12.5L50 72.7 38.8 78.6l2.1-12.5-9.1-8.9 12.6-1.8z" fill="#fff"/></svg>`

function wrap(context, text, x, y, width, line) {
  let row = ''
  for (const word of text.split(' ')) {
    if (context.measureText(row + word).width > width && row) { context.fillText(row.trim(), x, y); y += line; row = '' }
    row += word + ' '
  }
  context.fillText(row.trim(), x, y)
  return y
}

/** @param {{ name: string, title: string, score: number, time: string }} info */
export function drawCertificate({ name, title, score, time }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = canvas.getContext('2d')
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H)
  c.strokeStyle = NAVY; c.lineWidth = 14; c.strokeRect(60, 60, W - 120, H - 120)
  c.strokeStyle = GOLD; c.lineWidth = 4; c.strokeRect(92, 92, W - 184, H - 184)
  c.textAlign = 'center'; c.fillStyle = BLUE; c.font = '700 44px Inter, sans-serif'; c.fillText('LABORA · SANAL FEN LABORATUVARI', W / 2, 250)
  c.fillStyle = NAVY; c.font = '800 112px Inter, sans-serif'; c.fillText('Başarı Belgesi', W / 2, 400)
  // The medal, drawn again on the canvas.
  c.fillStyle = BLUE; c.beginPath(); c.moveTo(560, 470); c.lineTo(600, 470); c.lineTo(630, 560); c.lineTo(590, 560); c.fill()
  c.beginPath(); c.moveTo(680, 470); c.lineTo(640, 470); c.lineTo(610, 560); c.lineTo(650, 560); c.fill()
  c.fillStyle = GOLD; c.beginPath(); c.arc(W / 2, 640, 100, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#fff'; c.font = '800 110px Inter, sans-serif'; c.fillText('★', W / 2, 680)
  c.fillStyle = '#5b6b7d'; c.font = '400 42px Inter, sans-serif'; c.fillText('Bu belge', W / 2, 860)
  c.fillStyle = NAVY; c.font = '800 88px Inter, sans-serif'; c.fillText(name || 'Genç bilim insanı', W / 2, 980)
  c.fillStyle = '#5b6b7d'; c.font = '400 42px Inter, sans-serif'; c.fillText('adlı öğrenciye,', W / 2, 1060)
  c.fillStyle = NAVY; c.font = '700 60px Inter, sans-serif'; let y = wrap(c, `“${title}”`, W / 2, 1150, W - 300, 74)
  c.fillStyle = '#5b6b7d'; c.font = '400 42px Inter, sans-serif'; y = wrap(c, 'deneyini tahmin, ölçüm ve kanıtla tamamladığı için verilmiştir.', W / 2, y + 90, W - 360, 54)
  c.fillStyle = NAVY; c.font = '700 48px Inter, sans-serif'; c.fillText(`Puan %${score}${time ? '   ·   Süre ' + time : ''}`, W / 2, y + 95)
  c.fillStyle = '#5b6b7d'; c.font = '400 36px Inter, sans-serif'
  c.fillText(new Date().toLocaleDateString('tr', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, Math.max(1520, y + 185))
  c.fillText('Can, laboratuvar asistanı', W / 2, Math.max(1580, y + 242))
  return canvas
}

const jpegOf = canvas => new Promise(resolve => canvas.toBlob(async blob => resolve({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height }), 'image/jpeg', .9))

/** Opens the certificate with "PDF indir", "Yazdır" and "Kapat". */
export async function openCertificate(info) {
  await document.fonts.load('800 20px Inter').catch(() => {})
  const dialog = Object.assign(document.createElement('dialog'), { className: 'rp cert' })
  dialog.setAttribute('aria-label', 'Başarı belgesi')
  dialog.innerHTML = `<header><h2>Başarı belgesi</h2><button type="button" class="rp-main">PDF indir</button><button type="button" class="rp-print">Yazdır</button><button type="button" class="rp-close">Kapat</button></header><div class="rp-sheets"></div>`
  const canvas = drawCertificate(info), $ = selector => dialog.querySelector(selector)
  $('.rp-sheets').append(canvas)
  $('.rp-main').onclick = async () => {
    const url = URL.createObjectURL(pdfOf([await jpegOf(canvas)]))
    Object.assign(document.createElement('a'), { href: url, download: 'labora-basari-belgesi.pdf' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  $('.rp-print').onclick = () => window.print()
  $('.rp-close').onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
}
