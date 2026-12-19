// npm run images            Makes every missing reference image with the Gemini API.
// npm run images -- bulb    Makes this one again.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { root } from './pages.mjs'

const folder = root + 'docs/design/models/'
const jobs = JSON.parse(readFileSync(root + 'scripts/images.json', 'utf8'))
if (existsSync(root + '.env')) process.loadEnvFile(root + '.env')
const key = process.env.GEMINI_API_KEY, model = process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image-preview'

const OBJECT = 'Premium animated film quality, single object, full view, centered, plain light gray background, soft even studio lighting, no text, no logo, suitable for image-to-3D conversion.'
const VIEW = 'Premium animated film quality, horizon in the lower third, no people, no text, highly detailed.'

const wanted = process.argv.slice(2)
for (const id of wanted) if (!Object.hasOwn(jobs, id)) throw Error(`Bilinmeyen resim: ${id}. Seçenekler: ${Object.keys(jobs).join(', ')}`)
const list = wanted.length ? wanted : Object.keys(jobs).filter(id => !existsSync(`${folder}${id}.png`))
console.log(`${list.length} resim üretilecek: ${list.join(', ') || 'yok'}`)
if (list.length && !key) {
  console.log('.env dosyasına GEMINI_API_KEY yazın (aistudio.google.com/apikey).')
  process.exit(1)
}

async function generate({ reference, subject, scene, aspect = '1:1' }) {
  const parts = [{ text: scene ? `${scene}. ${VIEW}` : `Match the colours, materials and style of the attached image. New object: ${subject}. ${OBJECT}` }]
  if (reference) {
    const mimeType = reference.endsWith('.webp') ? 'image/webp' : 'image/png'
    parts.unshift({ inlineData: { mimeType, data: readFileSync(folder + reference).toString('base64') } })
  }
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    signal: AbortSignal.timeout(120000),
    body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: aspect } } })
  })
  const body = await response.json()
  if (!response.ok) throw Error(`${response.status} ${body.error?.message}`)
  const image = body.candidates?.[0]?.content?.parts?.find(part => part.inlineData)
  if (!image) throw Error('Yanıtta resim yok: ' + (body.candidates?.[0]?.finishReason ?? 'bilinmeyen neden'))
  return Buffer.from(image.inlineData.data, 'base64')
}

for (const id of list) {
  try {
    writeFileSync(`${folder}${id}.png`, await generate(jobs[id]))
    console.log('✓ ' + id)
  } catch (error) {
    // A wrong key or an empty quota stops every other image too.
    console.error(`✗ ${id}: ${error.message}`)
    process.exit(1)
  }
}
