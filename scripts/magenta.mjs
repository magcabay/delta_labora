// node scripts/magenta.mjs <magenta_tyt folder>   copies the questions named in src/chem/study-data.js into src/assets/magenta.json.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { root } from './pages.mjs'
import { STUDY } from '../src/chem/study-data.js'

const wanted = new Set(Object.values(STUDY).flatMap(topic => topic.questions)), found = {}
for (const subject of ['fizik', 'kimya', 'biyoloji']) {
  const folder = join(process.argv[2], subject, 'sorular')
  for (const file of readdirSync(folder).filter(name => name.endsWith('.json'))) {
    for (const q of JSON.parse(readFileSync(join(folder, file), 'utf8'))) {
      const id = q.id.replace('MC-TYT-', '')
      if (!wanted.has(id)) continue
      found[id] = {
        level: q.zorluk, stem: q.govde ?? '', items: q.onculler ?? [], ask: q.soru_koku,
        table: q.tablo?.basliklar ? { head: q.tablo.basliklar, rows: q.tablo.satirlar ?? [] } : null,
        picture: q.gorsel.var ? readFileSync(join(folder, q.gorsel.dosya), 'utf8') : null, alt: q.gorsel.aciklama ?? '',
        options: Object.values(q.secenekler), answer: Object.keys(q.secenekler).indexOf(q.dogru_cevap), solution: q.cozum
      }
    }
  }
}
const missing = [...wanted].filter(id => !found[id])
if (missing.length) throw Error('Not found: ' + missing.join(', '))
writeFileSync(root + 'src/assets/magenta.json', JSON.stringify(found, null, 1) + '\n')
console.log(Object.keys(found).length + ' questions')
