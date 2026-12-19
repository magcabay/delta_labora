import assert from 'node:assert/strict'
import { TESTS } from './exam.js'

for (const [name, list] of Object.entries(TESTS)) for (const { stem, options, why, recap } of list) {
  assert(stem && recap && options.length === 5 && new Set(options).size === 5, `${name}: five different options`)
  assert.equal(why.length, options.length, `${name}: every option is explained: ${stem.slice(0, 40)}`)
  assert(why[0].startsWith('Doğru'), `${name}: the first option is the right one: ${stem.slice(0, 40)}`)
}
console.log('Exam checks passed.')
