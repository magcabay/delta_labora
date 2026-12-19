// Draws the new characters with Gemini through the Antigravity CLI (no API key):
//   node docs/design/characters-v2/draw.mjs <id> [<id> ...]     ids: see recipes.json
// Jobs run side by side; a job whose reference is missing is refused.
import { spawn } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('./', import.meta.url)), out = join(here, 'drawings')
const { style, jobs } = JSON.parse(readFileSync(join(here, 'recipes.json'), 'utf8'))
const brain = join(homedir(), '.gemini/antigravity-cli/brain')
mkdirSync(out, { recursive: true })

/** The CLI keeps pictures in <brain>/<conversation>/<name>_<number>.<ext>. */
function newest(name, since) {
  if (!existsSync(brain)) return
  return readdirSync(brain, { recursive: true }).filter(file => /\.(jpe?g|png)$/i.test(file) && file.split(/[\\/]/).pop().startsWith(name + '_'))
    .map(file => join(brain, file)).map(file => ({ file, time: statSync(file).mtimeMs })).filter(({ time }) => time > since)
    .sort((a, b) => b.time - a.time)[0]?.file
}
async function draw(id) {
  const { from = [], prompt } = jobs[id], name = 'v2_' + id.replaceAll('-', '_'), since = Date.now()
  const work = mkdtempSync(join(tmpdir(), 'draw-')) // The agent never sees the project.
  for (const ref of from) copyFileSync(join(out, ref + '.jpg'), join(work, ref + '.jpg'))
  const refs = from.length ? `Give it these reference pictures from this folder: ${from.map(ref => ref + '.jpg').join(', ')}. ` : ''
  const text = `Use your image generation tool exactly once, image name ${name}, portrait 3:4. ${refs}Pass this prompt on unchanged: "${prompt} ${style}" Do not run or change anything else.`
  const log = await new Promise(resolve => {
    const run = spawn('agy', ['--mode', 'accept-edits', '--print-timeout', '300s', '-p', text], { cwd: work, stdio: ['ignore', 'pipe', 'pipe'] })
    let all = ''
    run.stdout.on('data', data => { all += data })
    run.stderr.on('data', data => { all += data })
    run.on('error', error => resolve(String(error)))
    run.on('close', () => resolve(all))
  })
  let file = newest(name, since)
  for (let i = 0; i < 10 && !file; i++) { await new Promise(done => setTimeout(done, 2000)); file = newest(name, since) }
  if (!file) { process.exitCode = 1; return console.log(`x ${id}: ${log.trim().slice(-400)}`) }
  copyFileSync(file, join(out, id + '.jpg'))
  console.log(`ok ${id} ${Math.round((Date.now() - since) / 1000)} s`)
}
await Promise.all(process.argv.slice(2).map(draw))
