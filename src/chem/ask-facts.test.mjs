import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FACTS, answerFromFacts } from './ask-facts.js'

test('Can explains, asks back and recognises a correct answer', () => {
  const first = answerFromFacts('Neden karbondioksit çıkmıyor?', null, -1)
  assert.match(first.reply, /karbon yok/)
  assert.equal(answerFromFacts('hidrojen çıkar', null, first.asked).understood, 'yes')
  const wrong = answerFromFacts('oksijen', null, first.asked)
  assert.equal(wrong.understood, 'no')
  assert.match(wrong.reply, /tekrar dene/)
  assert.equal(wrong.asked, first.asked)
})
test('the usual questions find their reason', () => {
  for (const [question, word] of [['neden baz oldu', 'OH⁻'], ['niye pembe oldu', 'Fenolftalein'], ['alev neden mor', 'mor'], ['neden batmadı', 'yoğun'], ['hangi gaz çıktı', 'hidrojen'], ['potasyum neden daha şiddetli', 'elektron'], ['neden eldiven takıyoruz', 'baz']]) {
    assert.match(answerFromFacts(question, null, -1).reply, new RegExp(word), question)
  }
})
test('Can never gives an option away', () => {
  assert.match(answerFromFacts('cevap hangisi', { recap: 'Yüzmek yoğunluk işidir.' }, -1).reply, /Şıkkı söylemem/)
  for (const { back, yes, no } of FACTS) assert.ok(back && yes && no)
})
