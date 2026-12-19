import { fold } from '../teacher/concepts.js'

/**
 * What Can knows without a model. when: words in the question; say: the reason in short sentences;
 * back: his question to the student, right: a correct answer to it, yes / no: his reaction.
 */
export const FACTS = [
  {
    when: / (karbondioksit\w*|co2|karbon\w*)/, say: 'Karbondioksit, içinde karbon olan bir madde tepkimeye girerse çıkar. Sirke ile karbonat gibi: karbon, karbonattan gelir. Bizde yalnız metal ve su var, karbon yok.',
    back: 'O zaman sence sudan hangi gaz çıkabilir?', right: / (hidrojen\w*|h2) /, yes: 'Evet, hidrojen! Suyun içinde zaten vardı.', no: 'Suyun formülüne bak: H₂O. Metal bunun hangi parçasını serbest bırakıyor?'
  }, {
    when: / (asit\w*|baz|bazlar\w*|bazi\w*|hidroksit\w*|ph) /, say: 'Asit suya H⁺ verir, baz OH⁻ verir. Metal sudan hidrojeni koparınca geriye OH⁻ kalır. Bu yüzden su bazik olur.',
    back: 'Limon suyu H⁺ verir. Sence asit mi, baz mı?', right: / asit\w* /, yes: 'Aynen, asit. Nedenini de biliyorsun artık.', no: 'H⁺ veren hangisiydi? Cümlemin başına bir daha bak.'
  }, {
    when: / (pembe\w*|renk\w*|reng\w*|fenolftalein\w*|belirtec\w*) /, say: 'Fenolftaleinin molekülü bazda biçim değiştirir ve pembe görünür. Asitte ve saf suda renksizdir. Yani renk bize ortamı söyler.',
    back: 'Pembe suya bolca sirke eklesek renge ne olur?', right: / (kaybol\w*|renksiz\w*|gider|soner|solar|acilir|seffaf\w*|yok olur) /, yes: 'Doğru! Asit, bazı nötrler ve pembe kaybolur.', no: 'Sirke bir asittir. Fenolftalein asitte nasıl görünüyordu?'
  }, {
    when: / (alev\w*|mor|yan(ar|di|iyor|masi\w*)|ates\w*|patla\w*) /, say: 'Tepkime ısı verir. Potasyumda bu ısı, çıkan hidrojeni tutuşturmaya yeter. Alevi mor yapan, ısınan potasyum atomlarıdır.',
    back: 'Lityumda alev görmedik. Sence neden?', right: / (yavas\w*|az isi|isi\w* az|daha az|yetme\w*|zayif\w*) /, yes: 'Evet! Lityum yavaş tepkir, ısı suya dağılır ve gaz tutuşmaz.', no: 'İki tepkimenin hızını karşılaştır. Hangisi ısıyı daha kısa sürede verdi?'
  }, {
    when: / (bat(ar|ma\w*|ti|iyor)|yuzer|yuzuyor|yuzme\w*|yuzdu|yogunlu\w*|ustunde) /, say: 'Suyun yoğunluğu 1 g/cm³. Lityum 0,53, potasyum 0,86, sodyum 0,97. Üçü de sudan az yoğun, o yüzden yüzer.',
    back: 'Demirin yoğunluğu 7,9. Suda ne yapar?', right: / bat\w* /, yes: 'Batar, doğru. Yoğunluğu karşılaştırman yetti.', no: '7,9 ile 1’i karşılaştır. Hangisi daha yoğun?'
  }, {
    when: / (gaz\w*|hidrojen\w*|kabarcik\w*|koptu\w*) /, say: 'Metal, suya elektron verir. Elektronu alan su parçalanır ve hidrojen gazı çıkar. Gördüğün kabarcıklar bu.',
    back: 'Daha büyük metal parçası atsak gaz artar mı, azalır mı?', right: / (artar|artiyor|fazla\w*|cogalir|daha cok) /, yes: 'Artar, doğru. Daha çok atom, daha çok elektron demek.', no: 'Her metal atomu bir elektron veriyor. Atom sayısı artarsa ne olur?'
  }, {
    when: / (eri(r|di|yor|me\w*)|top|kure\w*|yuvarlak) /, say: 'Sodyum 98 derecede erir. Tepkimenin ısısı bunu geçer. Eriyen damla da su damlası gibi toplanıp küre olur.',
    back: 'Lityum 180 derecede erir. Neden küre olmadı?', right: / (erime\w*|yetme\w*|ulasa\w*|isi\w*|sicak\w*) /, yes: 'Evet, suyun üstünde o sıcaklığa ulaşamadı.', no: '98 ile 180’i karşılaştır. Hangisine ulaşmak daha zor?'
  }, {
    when: / (kavanoz\w*|yag\w*|sakla\w*) /, say: 'Bu metaller havadaki nem ve oksijenle bile tepkir. Bu yüzden yağın içinde, kapalı kavanozda saklanır.',
    back: 'Yağ metali neyden ayırıyor?', right: / (hava\w*|nem\w*|su\w*|oksijen\w*) /, yes: 'Doğru, havadan ve nemden ayırıyor.', no: 'Kavanozun dışında ne var, düşün: metal onunla buluşmamalı.'
  }, {
    when: / (gozlu\w*|eldiven\w*|onlu\w*|guven\w*|tehlike\w*|evde|yika\w*) /, say: 'Tepkimede oluşan baz deriyi ve gözü yakar, potasyum da sıçrar. Gözlük, eldiven ve önlük bu yüzden var. Bu metaller evde asla denenmez.',
    back: 'Eldiven takmasak elimize en çok ne zarar verirdi?', right: / (baz\w*|hidroksit\w*|metal\w*|yan\w*) /, yes: 'Evet. Artık kuralın nedenini biliyorsun.', no: 'Suda ne oluşuyordu? Pembe renk bize onu söylemişti.'
  }, {
    when: / (sezyum\w*|rubidyum\w*|daha buyuk) /, say: 'Rubidyum ve sezyum aynı ailede, daha aşağıda. Son elektronları çekirdekten daha da uzakta, bu yüzden potasyumdan bile şiddetli tepkirler.',
    back: 'Ailede aşağı indikçe tepkime neden şiddetlenir?', right: / (uzak\w*|kolay\w*|zayif\w*|katman\w*) /, yes: 'İşte bu! Uzaklık arttı, çekim zayıfladı.', no: 'Son elektron çekirdeğe yaklaşıyor mu, uzaklaşıyor mu?'
  }, {
    when: / (demir\w*|altin\w*|bakir\w*|gumus\w*|baska metal\w*) /, say: 'Demir, bakır ve altın elektronlarını kolay vermez. Soğuk suda böyle köpürmezler; demir ancak günlerce bekleyince paslanır.',
    back: 'Lityumla demirin farkı ne: hangisi elektronunu kolay verir?', right: / lityum\w* /, yes: 'Doğru, lityum. Tepkimenin anahtarı bu.', no: 'Hangisi suda hemen tepkidi? Elektronunu veren odur.'
  }, {
    when: / (elektron\w*|potasyum\w*|siddet\w*|atom\w*|neden ayni|aile\w*|grup\w*|denklem\w*|lityum\w*|sodyum\w*) /, say: 'Üçünün de son katmanında tek elektron var ve bunu suya verirler: 2K + 2H₂O → 2KOH + H₂. Atom büyüdükçe bu elektron çekirdekten uzaklaşır ve daha kolay kopar.',
    back: 'Üçünden hangisinin elektronu çekirdekten en uzakta?', right: / potasyum\w* /, yes: 'Evet, potasyum. En şiddetlisi de o!', no: 'Katmanları say: lityumda 2, sodyumda 3, potasyumda 4.'
  }
]

const GREETING = / (merhaba|selam|nasilsin|naber) /

/**
 * Written answer of Can.
 * @param {string} text
 * @param {{ recap?: string }|null} quiz The open question with options: Can gives the idea, never the option.
 * @param {number} asked Index of the fact whose question is open, or -1
 * @returns {{ reply: string, asked: number, understood: 'yes'|'no'|'none', unknown?: boolean }}
 */
export function answerFromFacts(text, quiz, asked) {
  const words = fold(text).replaceAll(' ', '  '), fact = FACTS[asked]
  const has = pattern => pattern.test(words.replace(/ +/g, ' ')) || pattern.test(words)
  if (quiz) return { reply: quiz.recap ? `Şıkkı söylemem ama düşünelim. ${quiz.recap} Sence hangisi?` : 'Bu bir tahmin, yanlışı yok. İçinden geçeni seç, deney bize gösterecek.', asked: -1, understood: 'none' }
  const asks = / (neden|niye|nasil|ne|nedir|hangi|kim|mi|mu) /.test(fold(text)) || text.includes('?')
  if (fact && !asks) return has(fact.right) ? { reply: fact.yes, asked: -1, understood: 'yes' } : { reply: fact.no + ' Hadi tekrar dene!', asked, understood: 'no' }
  if (has(GREETING)) return { reply: 'Merhaba! Deneyle ilgili her şeyi sorabilirsin: renk, gaz, asit ve baz, alev, elektron.', asked: -1, understood: 'none' }
  const index = FACTS.findIndex(({ when }) => has(when))
  if (index < 0) return { reply: 'Bunu emin olmadan söylemem. Bana renk, gaz, asit ve baz, alev ya da elektron hakkında sor.', asked: -1, understood: 'none', unknown: true }
  return { reply: `${FACTS[index].say} ${FACTS[index].back}`, asked: index, understood: 'none' }
}

const COMMON = / (neden|niye|nasil|nedir|hangi|olur|oldu|icin|daha|cok|gibi|kadar|olan|bana|anlat\S*|sence) /
/** Word beginnings, so that "yerçekimini" finds "yerçekimi". */
const stems = text => fold(text).trim().split(/\s+/).filter(word => word.length > 3 && !COMMON.test(` ${word} `)).map(word => word.slice(0, 5))

/**
 * For an experiment without written facts: the lines of its theory page that fit the question best.
 * @param {string} text
 * @param {string} theory One statement per line
 */
export function answerFromTheory(text, theory) {
  const asked = new Set(stems(text))
  const lines = theory.split('\n').filter(line => line && !line.includes(' = ')).map(line => ({ line, hits: new Set(stems(line).filter(stem => asked.has(stem))).size }))
  const best = lines.filter(({ hits }) => hits).sort((a, b) => b.hits - a.hits).slice(0, 2)
  if (GREETING.test(fold(text) + ' ')) return { reply: 'Merhaba! Bu deneyle ilgili merak ettiğini sor, birlikte bakalım.', asked: -1, understood: 'none' }
  if (!best.length) return { reply: 'Bunu emin olmadan söylemem. Tabletteki “Teori” sayfasına birlikte bakalım ya da soruyu başka kelimelerle sor.', asked: -1, understood: 'none', unknown: true }
  return { reply: best.map(({ line }) => line).join(' ') + ' Sence bu, gördüğün şeyi nasıl açıklıyor?', asked: -1, understood: 'none' }
}
