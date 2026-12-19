import { EXPERIMENTS } from '../core/contracts.js'
import { TOPICS, fold } from './concepts.js'

/** Short questions during an experiment. "words" recognise a spoken answer on folded text. */
export const QUICK = [
  {
    id: 'gravity-mars-time', experimentId: EXPERIMENTS.gravity, correct: 1,
    stem: 'Topu Mars\'ta aynı yükseklikten bıraksak sence ne olur?',
    options: ['Daha çabuk düşer', 'Daha geç düşer'],
    words: [/ (cabuk|hizli|erken|once|kisa)/, / (gec|yavas|uzun)/]
  },
  {
    id: 'gravity-mass', experimentId: EXPERIMENTS.gravity, correct: 0,
    stem: 'Daha ağır bir top bıraksak düşme süresi değişir mi?',
    options: ['Aynı kalır', 'Kısalır'],
    words: [/ (ayni|degismez|esit|hayir)/, / (kisal|cabuk|hizli|evet)/]
  },
  {
    id: 'feather-air', experimentId: EXPERIMENTS.featherBall, correct: 0,
    stem: 'Tüpün içi hava dolu. Sence hangisi önce düşecek?',
    options: ['Demir top', 'İkisi aynı anda'],
    words: [/ (top|demir|gulle|agir)/, / (ikisi|ayni|beraber|birlikte)/]
  },
  {
    id: 'feather-vacuum', experimentId: EXPERIMENTS.featherBall, correct: 1,
    stem: 'Havayı boşalttık. Sence şimdi hangisi önce düşecek?',
    options: ['Demir top', 'İkisi aynı anda'],
    words: [/ (top|demir|gulle|agir)/, / (ikisi|ayni|beraber|birlikte)/]
  },
  {
    id: 'circuit-after-bulb', experimentId: EXPERIMENTS.circuit, correct: 1,
    stem: 'Akımı bir de ampulden sonra ölçsek sence kaç çıkar?',
    options: ['Öncekinden az', 'Öncekiyle aynı'],
    words: [/ (az |azal|dusuk|kucuk|daha az)/, / (ayni|esit|degismez)/]
  },
  {
    id: 'circuit-open', experimentId: EXPERIMENTS.circuit, correct: 0,
    stem: 'Anahtarı açıp devreyi kesersem sence ampule ne olur?',
    options: ['Söner', 'Yanmaya devam eder'],
    words: [/ (son|yanmaz|kapan)/, / (devam|yanar|yanmaya|sonmez)/]
  },
  {
    id: 'molecule-water', experimentId: TOPICS.molecule, correct: 1,
    stem: 'Suyun üç atomu sence nasıl dizilir?',
    options: ['Dümdüz', 'Kırık doğru'],
    words: [/ (duz|dumduz|dogrusal)/, / (kirik|acisal|bukuk)/]
  },
  {
    id: 'photosynthesis-light', experimentId: TOPICS.photosynthesis, correct: 0,
    stem: 'Bitkiyi karanlıkta bıraksak sence besin üretebilir mi?',
    options: ['Üretemez', 'Üretir'],
    words: [/ (uretemez|uretmez|yapamaz|hayir)/, / (uretir|uretebilir|yapar|evet)/]
  }
]

export const quickQuestion = (experimentId, questionId) =>
  QUICK.find(question => question.experimentId === experimentId && (!questionId || question.id === questionId))

/** The option that was said, or null when none or both fit. */
export function heardOption({ words }, text) {
  const said = fold(text)
  const named = [/^ (a|a sikki|birinci\S*|ilki) $/, /^ (b|be|b sikki|ikinci\S*) $/].findIndex(rule => rule.test(said))
  if (named >= 0) return named
  const fits = words.map(rule => rule.test(said))
  return fits[0] === fits[1] ? null : fits.indexOf(true)
}
