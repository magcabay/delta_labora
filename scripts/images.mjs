// npm run images            Makes every missing reference image with the Antigravity CLI (your Google plan, no API key).
// npm run images -- bulb    Makes this one again.
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, globSync, mkdtempSync, readFileSync, statSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { root } from './pages.mjs'

const folder = root + 'docs/design/models/'
const jobs = JSON.parse(readFileSync(root + 'scripts/images.json', 'utf8'))
const OBJECT = 'Premium animated film quality, single object, full view, centered, plain light gray background, soft even studio lighting, no text, no logo, suitable for image-to-3D conversion.'
const VIEW = 'Premium animated film quality, horizon in the lower third, no people, no text, highly detailed, wide 16:9 landscape.'

const wanted = process.argv.slice(2)
for (const id of wanted) if (!Object.hasOwn(jobs, id)) throw Error(`Bilinmeyen resim: ${id}. Seçenekler: ${Object.keys(jobs).join(', ')}`)
const list = wanted.length ? wanted : Object.keys(jobs).filter(id => !existsSync(`${folder}${id}.jpg`))
console.log(`${list.length} resim üretilecek: ${list.join(', ') || 'yok'}`)

/** The CLI keeps its pictures in its own folder, named after ImageName plus a number. */
function newest(name, since) {
  return globSync(join(homedir(), `.gemini/antigravity-cli/brain/*/${name}_*.{jpg,png}`))
    .map(file => ({ file, time: statSync(file).mtimeMs })).filter(({ time }) => time > since)
    .sort((a, b) => b.time - a.time)[0]?.file
}
const wait = seconds => new Promise(resolve => setTimeout(resolve, seconds * 1000))

let failed = 0
for (const id of list) {
  const { reference, subject, scene, edit } = jobs[id], name = id.replaceAll('-', '_'), since = Date.now()
  const work = mkdtempSync(join(tmpdir(), 'kanitla-')) // The agent never sees the project.
  if (reference) copyFileSync(folder + reference, join(work, reference))
  const what = edit ? `Edit ${reference} from this folder: ${edit}.`
    : scene ? `${scene}. ${VIEW}`
      : `Match the colours, materials and style of ${reference} from this folder. New object: ${subject}. ${OBJECT}`
  const { stdout, stderr, error } = spawnSync('agy', ['--mode', 'accept-edits', '--print-timeout', '300s', '-p',
    `Use your image generation tool once, with the image name ${name}. ${what} Do not run or change anything else.`],
  { cwd: work, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  if (error) throw Error('agy bulunamadı. Kurulum: brew install --cask antigravity-cli')
  // The picture can arrive shortly after the answer.
  let file = newest(name, since)
  for (let i = 0; i < 12 && !file; i++) {
    await wait(5)
    file = newest(name, since)
  }
  if (file) {
    copyFileSync(file, `${folder}${id}.jpg`)
    console.log('✓ ' + id)
  } else {
    failed++
    console.error(`✗ ${id}: ${(stdout + stderr).trim().slice(-300)}`)
  }
}
process.exitCode = failed ? 1 : 0
