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
assert.deepEqual(covers('alkali', 'Potasyumun son elektronu çekirdekten daha uzakta, bu yüzden kolay kopuyor ve suyla daha şiddetli tepkimeye giriyor'), [0, 1, 2])
assert.deepEqual(covers('alkali', 'Çünkü potasyum daha ağır bir metal'), [])
assert.deepEqual(covers('alkali', 'elektronu zor kopuyor da ondan'), [])
assert.match(judge(PROOFS.world.ideas, 'bilmiyorum ki ben bunu').reply, /Hadi tekrar dene/)

const theory = '400 km’de yerçekimi yerdekinin %89’u.\nIşık suda yavaşlar.'
assert.match(answerFromTheory('yerçekimi var mı orada', theory).reply, /%89/)
assert(answerFromTheory('en sevdiğin yemek ne', theory).unknown)
// With a key the model judges; the request and the answer go through the same path as in the real server.
process.env.TEACHER_API_KEY = 'test'
let sent
globalThis.fetch = async (url, options) => {
  sent = JSON.parse(options.body)
  return new Response(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ covered: [1, 7], reply: 'Doğru! Peki neden?' }) }] }))
}
const { handleAsk } = await import('../teacher/server/ask.mjs')
const { stem, ideas } = PROOFS.world
assert.deepEqual(await handleAsk({ question: 'hava ısıyı tutar', history: [], prove: { stem, ideas: ideas.map(idea => idea.text), covered: [0] } }), { reply: 'Doğru! Peki neden?', covered: [0, 1] })
assert(sent.system.includes(ideas[2].text))
await assert.rejects(handleAsk({ question: ' ' }), { status: 400 })
globalThis.fetch = async (url, options) => {
  sent = JSON.parse(options.body)
  return new Response(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{"reply":"Işık yavaşlar.","understood":"none"}' }] }))
}
await handleAsk({ question: 'neden', history: [], theory: 'Işık suda yavaşlar.' })
assert(sent.system.includes('Işık suda yavaşlar.') && !sent.system.includes('fenolftalein'), 'Other experiments do not get the facts of the metals')
await handleAsk({ question: 'Konuyu özetle.', sum: { known: ['Bilinen'], missed: [{ stem: 'Soru', recap: 'Asıl neden' }] } })
assert(sent.system.includes('Asıl neden') && sent.system.includes('Bilinen'))
// Gemini gets the same prompt in its own format.
process.env.TEACHER_MODEL = 'gemini-3.5-flash-lite'
let address
globalThis.fetch = async (url, options) => {
  address = url
  sent = JSON.parse(options.body)
  return new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'plan', thought: true }, { text: '{"reply":"Işık yavaşlar.","understood":"none"}' }] } }] }))
}
assert.equal((await handleAsk({ question: 'neden', history: [], theory: 'Işık suda yavaşlar.' })).reply, 'Işık yavaşlar.')
assert(address.endsWith('/gemini-3.5-flash-lite:generateContent') && sent.systemInstruction.parts[0].text.includes('Işık suda yavaşlar.'))
console.log('Convince checks passed.')
