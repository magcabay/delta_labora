// npm run voice            records the missing lines of src/assets/voice/lines.json
// npm run voice -- gear-coat welcome-1   records these lines again
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { root } from './pages.mjs'
import { synthesize, voiceReady } from './voice.mjs'

if (existsSync(root + '.env')) process.loadEnvFile(root + '.env')
const folder = root + 'src/assets/voice/'
const lines = JSON.parse(readFileSync(folder + 'lines.json', 'utf8'))
const chosen = process.argv.slice(2)
for (const id of chosen) if (!Object.hasOwn(lines, id)) throw Error('lines.json içinde yok: ' + id)
const todo = Object.keys(lines).filter(id => chosen.length ? chosen.includes(id) : !existsSync(folder + id + '.mp3'))
console.log(todo.length + ' cümle, ' + todo.reduce((sum, id) => sum + lines[id].length, 0) + ' karakter')
if (todo.length && !voiceReady()) {
  console.error('.env dosyasına ELEVENLABS_API_KEY ve ELEVENLABS_VOICE_ID yazın.')
  process.exit(1)
}
for (const id of todo) {
  writeFileSync(folder + id + '.mp3', await synthesize(lines[id]))
  console.log('✓ ' + id)
}
