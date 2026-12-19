import assert from 'node:assert/strict'
import { answerFromTheory } from './ask-facts.js'
import { PROOFS, judge } from './convince-rules.js'

const covers = (name, text, before) => judge(PROOFS[name].ideas, text, before).covered
assert.deepEqual(covers('orbit', 'Yerçekimi uyduyu çekiyor ama uydu çok hızlı gittiği için sürekli düşüyor ve yere yetişemiyor'), [0, 1, 2])
assert.deepEqual(covers('orbit', 'Orada yerçekimi yok o yüzden'), [])
assert.deepEqual(covers('orbit', 'hızlı'), [], 'One word is not an explanation')
assert.deepEqual(covers('orbit', 'çünkü uydu çok hızlı gidiyor'), [1])
assert.deepEqual(covers('orbit', 'sürekli Dünya’ya düşüyor aslında', [1]), [1, 2])
assert.deepEqual(covers('world', 'Merkür daha yakın ama Venüs’ün kalın atmosferi ısıyı tutuyor'), [0, 1, 2])
assert.deepEqual(covers('world', 'Venüs daha büyük bir gezegen'), [])
assert.match(judge(PROOFS.world.ideas, 'bilmiyorum ki ben bunu').reply, /Hadi tekrar dene/)

const theory = '400 km’de yerçekimi yerdekinin %89’u.\nIşık suda yavaşlar.'
assert.match(answerFromTheory('yerçekimi var mı orada', theory).reply, /%89/)
assert(answerFromTheory('en sevdiğin yemek ne', theory).unknown)
console.log('Convince checks passed.')
