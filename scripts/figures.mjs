// Turns the Gemini drawings into the pictures that src/core/figure.js inflates:
//   node scripts/figures.mjs        (macOS 14 or newer, Chrome, and: brew install webp)
// docs/design/models/<id>.* (front) and <id>-back.* become src/assets/figure-<id>.webp
// with three panels side by side: front, back, outline.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = fileURLToPath(new URL('../', import.meta.url)), work = mkdtempSync(join(tmpdir(), 'figures-'))
const drawing = name => ['.jpg', '.png'].map(ext => root + 'docs/design/models/' + name + ext).find(existsSync)
function cut(name) {
  const out = join(work, name + '.png')
  execFileSync('swift', [root + 'scripts/cutout.swift', drawing(name), out], { stdio: ['ignore', 'ignore', 'inherit'] })
  return 'data:image/png;base64,' + readFileSync(out, 'base64')
}
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const page = await browser.newPage()
for (const id of ['student', 'student-2', 'student-3', 'student-4', 'student-lab']) {
  if (!drawing(id) || !drawing(id + '-back')) { console.log('– ' + id + ': çizim eksik'); continue }
  const png = await page.evaluate(async sources => {
    // Panel: 240 x 372 units of a 300 x 400 drawing, 3 pixels per unit, from (30, 14). Feet at 380, hands at 36 and 263.
    const W = 720, H = 1116, sheet = new OffscreenCanvas(W * 3, H), out = sheet.getContext('2d')
    for (const [panel, src] of sources.entries()) {
      const image = new Image()
      image.src = src
      await image.decode()
      const small = new OffscreenCanvas(600, 800), look = small.getContext('2d')
      look.drawImage(image, 0, 0, 600, 800)
      const alpha = look.getImageData(0, 0, 600, 800).data
      let left = 600, right = 0, bottom = 0
      for (let y = 0; y < 800; y++) for (let x = 0; x < 600; x++) if (alpha[(y * 600 + x) * 4 + 3] > 128) {
        left = Math.min(left, x); right = Math.max(right, x); bottom = Math.max(bottom, y)
      }
      const scale = 454 / (right - left), w = 900 * scale, h = 1200 * scale
      const canvas = new OffscreenCanvas(W, H), pen = canvas.getContext('2d', { willReadFrequently: true })
      pen.imageSmoothingQuality = 'high'
      pen.drawImage(image, (36 - 30) * 3 - left * 1.5 * scale, (380 - 14) * 3 - bottom * 1.5 * scale, w, h)
      const picture = pen.getImageData(0, 0, W, H), d = picture.data, solid = new Uint8Array(W * H)
      if (panel === 0) {
        const mask = new ImageData(W, H)
        for (let i = 0; i < W * H; i++) { mask.data.fill(d[i * 4 + 3], i * 4, i * 4 + 3); mask.data[i * 4 + 3] = 255 }
        out.putImageData(mask, W * 2, 0)
      }
      // A few pixels of the rim are skipped: they carry the light halo of the drawing.
      const RIM = 5
      for (let y = RIM; y < H - RIM; y++) for (let x = RIM; x < W - RIM; x++) {
        const i = y * W + x
        solid[i] = [i, i - RIM, i + RIM, i - RIM * W, i + RIM * W].every(j => d[j * 4 + 3] > 250) ? 1 : 0
      }
      // The colour of the edge grows outwards, so the sides never show the background.
      let edge = []
      for (let i = 0; i < W * H; i++) if (solid[i]) edge.push(i)
      while (edge.length) {
        const next = []
        for (const i of edge) {
          const x = i % W
          for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
            if (j < 0 || j >= W * H || solid[j]) continue
            solid[j] = 1
            d[j * 4] = d[i * 4]; d[j * 4 + 1] = d[i * 4 + 1]; d[j * 4 + 2] = d[i * 4 + 2]
            next.push(j)
          }
        }
        edge = next
      }
      for (let i = 0; i < W * H; i++) d[i * 4 + 3] = 255
      out.putImageData(picture, panel * W, 0)
    }
    const bytes = new Uint8Array(await (await sheet.convertToBlob()).arrayBuffer())
    let text = ''
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
    return btoa(text)
  }, [cut(id), cut(id + '-back')])
  const file = join(work, id + '-sheet.png')
  writeFileSync(file, Buffer.from(png, 'base64'))
  execFileSync('cwebp', ['-quiet', '-q', '84', '-sharp_yuv', file, '-o', root + `src/assets/figure-${id}.webp`])
  console.log('✓ ' + id)
}
await browser.close()
