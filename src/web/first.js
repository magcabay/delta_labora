// "Önce ve şimdi": the first guess of the student beside the explanation that convinced Can.
import { escape, icon } from './dom.js'
import { FIRST } from './first-questions.js'
import { href } from './router.js'
import { empty } from './workspace.js'

const LONG = 400
const short = words => words.length > LONG ? words.slice(0, LONG).trimEnd() + '…' : words

/** @param {{ key: string, title: string, choice?: object, done: boolean, hypothesis: string, proof: string }[]} pages from summary() */
export function firstAndNow(pages) {
  const told = pages.filter(({ hypothesis }) => hypothesis).sort((a, b) => Boolean(b.proof) - Boolean(a.proof))
  return `<section class="then" id="once-simdi"><h2>Önce ve şimdi</h2>${told.length ? `<ul>${told.map(({ key, title, choice, done, hypothesis, proof }) => `<li>
    <h3>${escape(choice?.title ?? title)}</h3>${FIRST[key] ? `<p class="then-ask">${FIRST[key]}</p>` : ''}
    <div><div><small>İlk cevabım</small><p>${escape(hypothesis)}</p></div>${icon('right', 20)}
      <div class="${proof ? 'told' : 'wait'}"><small>Şimdiki açıklamam</small><p>${proof ? `“${escape(short(proof))}”` : done ? 'Can’ı ikna edince kendi cümlen buraya yazılır.' : 'Deneyi bitirip Can’ı ikna edince kendi cümlen buraya yazılır.'}</p></div></div></li>`).join('')}</ul>`
    : empty('idea', 'Henüz tahminin yok', 'Bir deneyin başında tahmin yap. Sonundaki açıklamanla yan yana görürsün.', `<a class="lb-btn small" href="${href('/deneyler')}">Deney bul</a>`)}</section>`
}
