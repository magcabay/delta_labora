import { EXPERIMENTS } from '../core/contracts.js'
import { TOPICS, fold } from './concepts.js'

/**
 * "Kendi deneyin": the student asks what would happen, Can wants a prediction first and
 * explains after it. It uses the same API as the chat: question.id is OWN_EXPERIMENT and
 * "covered" lists the finished steps.
 */
export const OWN_EXPERIMENT = 'own-experiment'
export const STEPS = [{ id: 'question' }, { id: 'prediction' }]

const number = (value, digits = 2) => value.toLocaleString('tr-TR', { maximumFractionDigits: digits })

/** Surface gravity in m/s² (cloud tops for the giants). "airless" places let a feather fall freely. */
const BODIES = [
  { word: 'ay', name: 'Ay', at: 'Ay\'da', g: 1.62, airless: true },
  { word: 'merkur', name: 'Merkür', at: 'Merkür\'de', g: 3.7, airless: true },
  { word: 'venus', name: 'Venüs', at: 'Venüs\'te', g: 8.87 },
  { word: 'dunya', name: 'Dünya', at: 'Dünya\'da', g: 9.8 },
  { word: 'mars', name: 'Mars', at: 'Mars\'ta', g: 3.7 },
  { word: 'jupiter', name: 'Jüpiter', at: 'Jüpiter\'de', g: 24.8, giant: true },
  { word: 'saturn', name: 'Satürn', at: 'Satürn\'de', g: 10.4, giant: true },
  { word: 'uranus', name: 'Uranüs', at: 'Uranüs\'te', g: 8.9, giant: true },
  { word: 'neptun', name: 'Neptün', at: 'Neptün\'de', g: 11.2, giant: true }
]
const ENDINGS = '(da|de|ta|te|daki|deki|taki|teki|a|e|i|u|in|un|nin|nun|ya|yi|yu)?'
const SOCKET = / (priz|sehir elektri|sebeke|220|230|yuksek gerilim)/

function readFall(text, said, result) {
  const { height: measured, fallTime, ballTime } = result.measurements ?? {}
  const ownHeight = measured > 0 ? measured : 2, own = fallTime ?? ballTime
  if (/ (uzay|yercekimsiz|agirliksiz|yercekimi (olmasa|yok))/.test(said)) {
    return { facts: 'Yerçekimini hissetmediğin bir yerde bıraktığın cisim düşmez, bıraktığın yerde süzülür. Düşme süresi diye bir şey kalmaz!' }
  }
  const body = BODIES.find(({ word }) => new RegExp(` ${word}${ENDINGS} `).test(said))
  const meters = text.match(/(\d+(?:[.,]\d+)?)\s*(?:m|metre\p{L}*)(?!\p{L})/iu)
  let height = meters ? Number(meters[1].replace(',', '.')) : ownHeight
  if (!meters && / (iki|2) kat/.test(said) && / yukse/.test(said)) height = ownHeight * 2
  if (!(height > 0 && height <= 1000)) return null
  const g = body?.g ?? result.g, time = Math.sqrt(2 * height / g)
  const lane = (name, g, height) => ({ name: `${name} · g = ${number(g)}`, height, items: [{ name: 'Bilye', shape: 'ball', g }] })
  const before = own > 0 ? ` Senin deneyinde ${number(own)} saniyeydi.` : ''

  if (!body && height === ownHeight) {
    if (!/ (agir|hafif|kutle)/.test(said)) return null
    return {
      facts: `Hava direnci önemsizse kütle düşme süresini değiştirmez: ikisi de ${number(time)} saniyede düşer. Ağır cismi yer daha çok çeker ama onu hızlandırmak da o kadar zordur.`,
      lanes: ['Hafif bilye', 'Ağır bilye'].map(name => lane(name, g, height))
    }
  }
  const lanes = [lane('Senin deneyin', result.g, ownHeight), lane(body?.name ?? number(height) + ' m', g, height)]
  if (result.experimentId === EXPERIMENTS.featherBall && body) {
    if (!body.airless) {
      return { facts: `${body.at} g yaklaşık ${number(g)} m/s². Hava direncini saymazsak gülle ${number(height)} metreden ${number(time)} saniyede düşer. Ama orada gaz var, o yüzden tüy geride kalır.` }
    }
    const pair = g => [{ name: 'Gülle', shape: 'ball', g }, { name: 'Tüy', shape: 'feather', g }]
    return {
      facts: `${body.at} hava yok denecek kadar azdır, bu yüzden tüy ile gülle aynı anda düşer. g yaklaşık ${number(g)} m/s², süre ${number(height)} metreden ${number(time)} saniye.${before}`,
      lanes: lanes.map((lane, i) => ({ ...lane, items: pair(i ? g : result.g) }))
    }
  }
  const where = body ? `${body.at} g yaklaşık ${number(g)} m/s²${body.giant ? ' (katı yüzeyi yok, bu değer bulutların üstü için)' : ''}. ` : ''
  return { facts: `${where}Hava direncini saymazsak ${number(height)} metreden düşme ${number(time)} saniye sürer.${before}`, lanes }
}

function readCircuit(text, said, result) {
  const { voltage = 3, resistance = 10 } = result.measurements ?? {}, current = voltage / resistance
  const two = / (iki|2|ikinci|daha|ekle\S*|cift)/.test(said)
  if (/ (ampul|lamba)/.test(said) && two) {
    const series = `Arka arkaya (seri) bağlarsan akım ${number(current / 2)} A olur ve iki ampul de sönük yanar.`
    const parallel = `Yan yana (paralel) bağlarsan her ampulden yine ${number(current)} A geçer, ama pil daha çabuk biter.`
    return { facts: / paralel| yan yana/.test(said) ? parallel : / seri| arka arkaya/.test(said) ? series : series + ' ' + parallel }
  }
  const volts = text.match(/(\d+(?:[.,]\d+)?)\s*(?:v|volt\p{L}*)(?!\p{L})/iu)
  const next = volts ? Number(volts[1].replace(',', '.')) : / (pil|gerilim|volt)/.test(said) && two ? voltage * 2 : 0
  if (!(next > 0)) return null
  if (next > 12) return { unsafe: true }
  return {
    facts: `Ampulün direncini sabit sayarsak I = V / R: ${number(next)} V ile akım ${number(next / resistance)} A olur. Senin devrende ${number(current)} A idi. Akım ${next > voltage ? 'arttıkça ampul daha parlak' : 'azaldıkça ampul daha sönük'} yanar.`
  }
}

function readCage(text, said) {
  if (/ (agac|agacin|semsiye)/.test(said)) return { facts: 'Ağacın altı tehlikelidir: yıldırım yüksek şeylere daha kolay düşer ve yük ağaçtan yere, çevreye yayılır. Fırtınada kapalı bir binaya ya da metal gövdeli bir arabaya girilir.' }
  if (/ (ucak|ucag)/.test(said)) return { facts: 'Uçağın metal gövdesi de bir kafes gibidir. Yük gövdenin dış yüzeyinden akıp gider, yolculara ulaşmaz.' }
  if (/ (cam|pencere|kapi|delik)/.test(said)) return { facts: 'Küçük bir açıklık korumayı bozmaz, yük yine metalin dışından akar. Ama kolunu dışarı çıkarmak tehlikelidir. Fırtınada camlar kapalı tutulur ve metal kısımlara dokunulmaz.' }
  if (/ (plastik|tahta|ahsap|ustu acik)/.test(said)) return { facts: 'Çevreni saran metal olmayınca yük dışarıda tutulamaz. Plastik, ahşap ya da üstü açık bir araç yıldırımdan korumaz.' }
  return null
}

function readOrbit(text, said) {
  const speed = text.match(/(\d+(?:[.,]\d+)?)\s*(?:km|kilometre)/iu), kms = speed ? Number(speed[1].replace(',', '.')) : 0
  const at = kms ? `Saniyede ${number(kms)} km: ` : ''
  if (kms >= 11.2 || / (cok daha hizli|iki kat)/.test(said)) return { facts: at + 'Saniyede yaklaşık 11,2 km\'yi geçen uydu Dünya\'ya geri dönmez, uzaklaşıp gider. Buna kaçış hızı denir.' }
  if (kms >= 7.9 || (!kms && / (hizli|hizlan)/.test(said))) return { facts: at + 'Yörünge hızından, yani yaklaşık 7,9 km/s\'den biraz hızlı giden uydu çember yerine uzamış bir yörünge çizer. Yaklaşık 11,2 km/s\'de ise Dünya\'dan kaçar.' }
  if (kms || / (yavas|dur(sa|ursa|dur))/.test(said)) return { facts: at + 'Hızı yörüngede kalmaya yetmeyen uydunun yolu Dünya\'ya doğru kıvrılır ve yere ulaşır. Gerçekte atmosfere girince ısınır, çoğu parçası yanar.' }
  if (/ yercekimi/.test(said) && / (yok|olmasa|kapat|kalksa)/.test(said)) return { facts: 'Yerçekimi bir anda yok olsaydı uydu dönmeyi bırakır, o anki yönünde dümdüz uzaklaşırdı.' }
  return null
}

function readAlkali(text, said) {
  if (/ (evde|mutfak|lavabo|kendim|biz denesek)/.test(said)) return { unsafe: true }
  if (/ (rubidyum|sezyum)/.test(said)) return { facts: 'Rubidyum ve sezyum aynı grupta potasyumun altındadır. Son elektronları daha da uzakta olduğu için suyla potasyumdan bile şiddetli tepkimeye girerler.' }
  if (/ (demir|civi|bakir|altin|gumus)/.test(said)) return { facts: 'Demir, bakır, gümüş ve altın oda sıcaklığındaki suda böyle kabarcık çıkarıp alev almaz. Demir yalnızca hava ve suyla yavaşça paslanır.' }
  if (/ (buyuk|iki kat|daha cok|fazla)/.test(said)) return { facts: 'Daha büyük parça daha çok hidrojen gazı ve ısı çıkarır, tepkime tehlikeli olur. Bu yüzden laboratuvarda bile yalnızca minik parçalar kullanılır.' }
  return null
}

function readDivision(text, said) {
  if (/ (ilac|paklitaksel)\S* /.test(said)) return { facts: 'Paklitaksel iğ ipliklerini dondurur. İplikler kısalamayınca kardeş kromatitler ayrılamaz ve hücre metafazda bekler. İlaç kullanmaya yalnız doktor karar verir.' }
  if (/ (sac|deri|tirnak)\S* /.test(said)) return { facts: 'Saç kökü ve deri hücreleri sık bölünür. Bu yüzden bölünmeyi durduran kanser ilaçları saçı da dökebilir.' }
  if (/ (yaprak|yaprag|govde)\S* /.test(said)) return { facts: 'Olgun yaprakta bölünen hücre azdır. Bu yüzden mikroskopta neredeyse hep interfaz görürsün; kök ucu bunun için seçilir.' }
  if (/ (mayoz|yumurta|sperm|polen)\S* /.test(said)) return { facts: 'Mayozda hücre iki kez bölünür: 8 kromozomlu bir hücreden, her birinde 4 kromozom olan dört hücre çıkar.' }
  return null
}

function readSurvey(text, said) {
  if (/ (kapan|kamera|gece|uzun sure)\S* /.test(said)) return { facts: 'Daha çok kapan ve daha çok gece, az rastlanan türleri görme şansını artırır. Ama her bölgeye aynı sayıda koymak gerekir, yoksa karşılaştırma adil olmaz.' }
  if (/ (yeni tur|bir tur|dorduncu)/.test(said)) return { facts: 'Yeni bir tür gelirse tür zenginliği bir artar. Yeni tür ötekiler kadar kalabalık olursa indeks de belirgin artar.' }
  if (/ ova\S* /.test(said) && / tombik\S* /.test(said) && / (artsa|cogalsa|fazla|daha cok|iki kat)/.test(said)) return { facts: 'Ova’da Tombik zaten çoğunlukta. Daha da artarsa toplam büyür ama denge bozulur: çeşitlilik indeksi düşer.' }
  return null
}

function readSpring(text, said) {
  if (/ (ayda|aya|ay )/.test(said)) return { facts: 'Ay’da ağırlık azaldığı için denge uzaması azalır. Aynı kütle ve ideal yay için periyot değişmez.' }
  if (/ kutle\S* (dort|4) kat/.test(said)) return { facts: 'Aynı ideal yayda kütle dört katına çıkarsa denge uzaması dört katına, periyot iki katına çıkar.' }
  return null
}

function readLeaf(text, said) {
  if (/ (sicak|sicaklik|soguk|isit|buz)\S* /.test(said)) return { facts: 'Sıcaklık da bir sınırdır. Soğukta fotosentez yavaşlar, ılıkta hızlanır; çok sıcakta enzimler bozulur ve hız yeniden düşer.' }
  if (/ (yesil|kirmizi|mavi|renk)\S* /.test(said)) return { facts: 'Yapraklar en çok kırmızı ve mavi ışığı kullanır. Yeşil ışığın bir bölümünü yansıttıkları için bize yeşil görünürler; yeşil lambada kabarcık azalır.' }
  if (/ (karanlik|karanlig|gece|sondur)\S* /.test(said)) return { facts: 'Karanlıkta fotosentez durur, kabarcık çıkmaz. Solunum ise sürer: bitki oksijen alır, karbondioksit verir.' }
  if (/ (karbonat|karbondioksi|co2|gazoz|soda)\S* /.test(said)) return { facts: 'Işık bolken karbondioksiti artırmak kabarcığı artırır. Ama bunun da bir sınırı vardır; ayrıca çok karbonat suyu bitkiye zararlı yapar.' }
  return null
}

const READERS = { [EXPERIMENTS.spring]: readSpring, [EXPERIMENTS.circuit]: readCircuit, [TOPICS.faraday]: readCage, [TOPICS.orbit]: readOrbit, [TOPICS.alkali]: readAlkali, [TOPICS.division]: readDivision, [TOPICS.biodiversity]: readSurvey, [TOPICS.photosynthesis]: readLeaf }
const EXAMPLES = {
  [EXPERIMENTS.spring]: "Ay’da denesek ne olur?",
  [EXPERIMENTS.circuit]: 'İki ampul bağlasak ne olur?', [TOPICS.faraday]: 'Yıldırım uçağa düşse ne olur?',
  [TOPICS.orbit]: 'Uydu yavaşlasa ne olur?', [TOPICS.alkali]: 'Sezyum atsak ne olur?', [TOPICS.division]: 'Yaprağa baksak ne olur?', [TOPICS.biodiversity]: 'Daha çok kapan koysak ne olur?', [TOPICS.photosynthesis]: 'Suyu ısıtsak ne olur?'
}
/** A question that Can can always answer. */
export const ownExample = ({ experimentId }) => EXAMPLES[experimentId] ?? 'Ay\'da denesek ne olur?'

/**
 * Reads a "what if" question and calculates its outcome.
 * @returns {{ facts?: string, lanes?: object[], unsafe?: boolean }|null} null when we cannot calculate it
 */
export function readScenario(text, result) {
  const said = fold(text)
  if (SOCKET.test(said)) return { unsafe: true }
  return (READERS[result.experimentId] ?? readFall)(text, said, result)
}

/** The question that still waits for a prediction, or null. */
export function openQuestion(history) {
  let open = null, last = null
  for (const turn of history) {
    if (turn?.role === 'student') last = String(turn.text ?? '')
    else if (Array.isArray(turn?.covered)) {
      if (turn.covered.includes('question') && !turn.covered.includes('prediction')) open ??= last
      else open = null
    }
  }
  return open
}

export const UNSAFE = 'Dur, {ad}! Prizle, yüksek gerilimle ya da suyla tepkiyen metallerle kendi başına asla deney yapılmaz, çok tehlikelidir. Başka bir şey soralım mı?'
const NUDGE = 'Tahminin yanlış çıkması sorun değil, {ad}. Bilim böyle ilerler! Sence artar mı, azalır mı, yoksa aynı mı kalır?'

/** The own experiment without the model. Returns the reply and the finished steps. */
export function answerOwnLocally({ experimentResult, studentMessage, history }) {
  const open = openQuestion(history)
  if (open === null) {
    const scenario = readScenario(studentMessage, experimentResult)
    if (scenario?.unsafe) return { reply: UNSAFE, covered: [] }
    if (scenario) return { reply: 'Güzel soru, {ad}! Ama önce sen söyle: sence ne olur, neden?', covered: ['question'] }
    return { reply: `Bunu internetsiz hesaplayamıyorum, {ad}. Şöyle bir şey sorabilirsin: "${ownExample(experimentResult)}"`, covered: [] }
  }
  const nudged = history.findLast(turn => turn?.role === 'can')?.text === NUDGE
  if (!nudged && / (bilmiyorum|bilmem|bilemem|fikrim yok|sen soyle)/.test(fold(studentMessage))) return { reply: NUDGE, covered: ['question'] }
  const facts = readScenario(open, experimentResult)?.facts ?? 'Bunun sonucunu internetsiz hesaplayamıyorum.'
  return { reply: 'Tahminini aldım, {ad}. Hesaba bakalım! ' + facts, covered: ['question', 'prediction'] }
}
