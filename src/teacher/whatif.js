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

function readMolecule(text, said) {
  if (/ (metan|ch[4₄])/.test(said)) return { facts: 'Metanda (CH₄) bağ açısı 109,5 derecedir. Dört hidrojen düzgün dörtyüzlü biçiminde dizilir, bağların etkisi birbirini götürür ve molekül apolar olur.' }
  if (/ (amonyak|nh[3₃])/.test(said)) return { facts: 'Amonyakta (NH₃) bağ açısı yaklaşık 107 derecedir. Molekül üçgen piramit biçimindedir ve su gibi polardır.' }
  if (/ su\S* .*(duz|dogrusal) olsa/.test(said)) return { facts: 'Su doğrusal olsaydı iki bağın etkisi birbirini götürürdü ve su apolar olurdu. O zaman tuzu bugünkü gibi çözemezdi.' }
  return null
}

function readPlant(text, said) {
  if (/ (karanli|isiksiz|isi[kg]\S* (kapat|olmasa|olmazsa|yok|kes))/.test(said)) return { facts: 'Işık olmayınca bitki fotosentez yapamaz ve yeni besin üretemez. Bir süre depoladığı besinle yaşar, sonra solar.' }
  if (/ (susuz|su\S* (vermes|vermez|olmasa|olmazsa|kes))/.test(said)) return { facts: 'Su, fotosentezin ham maddelerinden biridir. Susuz kalan bitki gözeneklerini kapatır, fotosentezi yavaşlar ve sonunda solar.' }
  if (/ (isik|isig)/.test(said) && / (artir|fazla|iki kat|2 kat|cok)/.test(said)) return { facts: 'Işık artınca fotosentez önce hızlanır. Bir noktadan sonra karbondioksit veya sıcaklık sınır olur ve hız artık değişmez.' }
  return null
}

const READERS = { [EXPERIMENTS.circuit]: readCircuit, [TOPICS.molecule]: readMolecule, [TOPICS.photosynthesis]: readPlant }
const EXAMPLES = { [EXPERIMENTS.circuit]: 'İki ampul bağlasak ne olur?', [TOPICS.molecule]: 'Metan molekülü nasıl olur?', [TOPICS.photosynthesis]: 'Işığı iki kat artırsak ne olur?' }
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

export const UNSAFE = 'Dur, {ad}! Prizle ve yüksek gerilimle asla deney yapılmaz, çok tehlikelidir. Biz yalnızca küçük pillerle çalışırız. Başka bir şey soralım mı?'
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
