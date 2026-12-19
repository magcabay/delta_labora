// Which questions the level test asks, and the study plan made from the answers and the notebook. No screen here.
import { STUDY } from './study-data.js'

/** Five areas. Everyone starts with `first`; a right answer leads to `up`, a wrong one to `down`. pages: easiest first. */
export const AREAS = [
  { name: 'Elektrik ve kuvvet', first: 'FIZ-U07-K02-0007', up: 'FIZ-U07-K02-0008', down: 'FIZ-U06-K02-0011', pages: ['circuit', 'faraday', 'spring'] },
  { name: 'Kimya', first: 'KIM-U08-K01-0003', up: 'KIM-U02-K03-0018', down: 'KIM-U08-K01-0001', pages: ['chem-lab'] },
  { name: 'Biyoloji', first: 'BIY-U04-K01-0010', up: 'BIY-U04-K01-0018', down: 'BIY-U03-K01-0001', pages: ['bio-lab', 'field-lab'] },
  { name: 'Dünya ve uzay', first: 'KIM-U05-K02-0010', up: 'FIZ-U03-K02-0006', down: 'FIZ-U03-K03-0001', pages: ['world-lab', 'orbit-lab'] },
  { name: 'Işık ve ses', first: 'FIZ-U10-K05-0011', up: 'FIZ-U10-K05-0020', down: 'FIZ-U09-K01-0014', pages: ['optics-lab', 'piano-lab', 'guitar-lab'] }
]
export const LEVELS = ['Temel', 'Orta', 'İleri']
const HOW = [
  'Önce formül kartını oku, sonra deneyi yap. Testi en sona bırak.',
  'Deneyi yap ve nedenini Can’a kendi cümlenle anlat. Sonra testi çöz.',
  'Önce testi çöz. Yanlış çıkan sorunun cevabını deneyde kendin ölç.'
]
const PASS = .6

/** The second question of an area. */
export const nextOf = (area, right) => right ? area.up : area.down
/** 0 to 2: from the answers to the two questions. */
export const levelOf = (first, second) => first && second ? 2 : first || second ? 1 : 0

/**
 * One experiment a day, the weakest area first.
 * @param {Record<string, number>} levels area name → 0 to 2
 * @param {Record<string, { right: number, total: number }>} tests results of the Magenta tests
 * @param {(id: string) => ({ done?: boolean } | null)} page page of the notebook
 */
export function planOf(levels, tests = {}, page = () => null) {
  const weak = id => tests[id] && tests[id].right / tests[id].total < PASS
  const ready = id => Boolean(page(id)?.done) && Boolean(tests[id]) && !weak(id)
  return AREAS.filter(area => area.name in levels).map((area, order) => ({ area, order, level: levels[area.name] }))
    .sort((a, b) => a.level - b.level || a.order - b.order)
    .map(({ area, level }) => {
      const id = area.pages.find(weak) ?? area.pages.find(id => !ready(id)) ?? area.pages[0]
      const why = ready(id) ? 'Bu alanı bitirdin. Bir hafta sonra testi yeniden çöz; unutmadığını gör.'
        : weak(id) ? `Testte ${tests[id].total} sorudan ${tests[id].right} doğru yaptın. Deneye dönüp ${STUDY[id].topic} konusunu pekiştir.`
          : page(id)?.done ? 'Deneyi bitirdin, sıra testte.' : HOW[level]
      return { id, area: area.name, level, why, done: ready(id) }
    })
}

/** Skills of the finished experiments, with how often each was used. */
export function skillsOf(page) {
  const count = {}
  for (const [id, { skills }] of Object.entries(STUDY)) if (page(id)?.done) for (const skill of skills) count[skill] = (count[skill] ?? 0) + 1
  return Object.entries(count).sort((a, b) => b[1] - a[1])
}
