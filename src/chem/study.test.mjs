import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { STUDY, TRY } from './study-data.js'
import { AREAS, levelOf, nextOf, planOf, skillsOf } from './study-plan.js'

const bank = JSON.parse(readFileSync(new URL('../assets/magenta.json', import.meta.url), 'utf8'))
// The 13 names of "Fen Bilimleri Alan Becerileri", tymm.meb.gov.tr.
const SKILLS = ['Bilimsel gözlem', 'Sınıflandırma', 'Bilimsel gözleme dayalı tahmin', 'Bilimsel veriye dayalı tahmin', 'Operasyonel tanımlama', 'Hipotez oluşturma', 'Deney yapma', 'Bilimsel çıkarım yapma', 'Bilimsel model oluşturma', 'Tümevarımsal akıl yürütme', 'Tümdengelimsel akıl yürütme', 'Kanıt kullanma', 'Bilimsel sorgulama']
for (const [id, topic] of Object.entries(STUDY)) {
  assert(topic.questions.length >= 3 && topic.questions.length <= 5, id + ': three to five questions')
  for (const question of topic.questions) {
    const q = bank[question]
    assert(q && q.options.length === 5 && q.answer >= 0 && q.solution.length, question)
    const letter = /Cevap:? ([A-E])\.?$/.exec(q.solution.at(-1))?.[1]
    if (letter) assert.equal('ABCDE'[q.answer], letter, question + ': the solution names the same option')
  }
  for (const skill of topic.skills) assert(SKILLS.includes(skill), skill)
}
for (const area of AREAS) {
  for (const id of [area.first, area.up, area.down]) assert(bank[id], id)
  assert(bank[area.up].level >= bank[area.first].level && bank[area.down].level <= bank[area.first].level, area.name)
  for (const id of area.pages) assert(STUDY[id], id)
}
assert.equal(new Set(AREAS.flatMap(area => area.pages)).size, Object.keys(STUDY).length, 'Every experiment can be recommended')
for (const id of Object.keys(TRY)) assert(Object.values(STUDY).some(topic => topic.questions.includes(id)), id + ': belongs to a test')
assert.equal(nextOf(AREAS[0], true), AREAS[0].up)
assert.deepEqual([levelOf(true, true), levelOf(true, false), levelOf(false, true), levelOf(false, false)], [2, 1, 1, 0])
const levels = Object.fromEntries(AREAS.map((area, i) => [area.name, [2, 0, 1, 1, 2][i]]))
assert.equal(planOf(levels)[0].id, 'chem-lab', 'The weakest area comes first')
const done = id => id === 'circuit' ? { done: true } : null
assert.equal(planOf(levels, { circuit: { right: 4, total: 5 } }, done).find(step => step.level === 2).id, 'faraday', 'A finished experiment makes room for the next one')
assert.equal(planOf(levels, { circuit: { right: 1, total: 5 } }, done).find(step => step.level === 2).id, 'circuit', 'A weak test brings the experiment back')
assert.deepEqual(skillsOf(done).map(([name]) => name), STUDY.circuit.skills)
console.log('Study checks passed.')
