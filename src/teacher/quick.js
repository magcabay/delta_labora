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
    id: 'spring-mass', experimentId: EXPERIMENTS.spring, correct: 1,
    stem: 'Aynı yayda kütleyi dört katına çıkarırsak periyot kaç katına çıkar?',
    options: ['Dört katına', 'İki katına'], words: [/ (dort|4) /, / (iki|2) /]
  },
  {
    id: 'faraday-no-tyres', experimentId: TOPICS.faraday, correct: 0,
    stem: 'Metal kafesin lastiklerini söksek sence içerisi yine güvenli olur mu?',
    options: ['Güvenli kalır', 'Yıldırım içeri girer'],
    words: [/ (guvenli|korur|evet|ayni|yesil)/, / (gir|girer|korumaz|hayir|kirmizi)/]
  },
  {
    id: 'orbit-faster', experimentId: TOPICS.orbit, correct: 1,
    stem: 'Uyduyu yana doğru çok hızlı fırlatırsak sence ne olur?',
    options: ['Yine yere düşer', 'Dünya\'nın çevresinde döner'],
    words: [/ (yere|carpar)/, / (doner|donmeye|cevre|etraf|yorunge)/]
  },
  {
    id: 'alkali-potassium', experimentId: TOPICS.alkali, correct: 1,
    stem: 'Lityumdan sonra potasyumu suya atacağız. Sence tepkime nasıl olur?',
    options: ['Aynı olur', 'Daha şiddetli olur'],
    words: [/ (ayni|degismez|esit)/, / (siddet|hizli|guclu|patla|alev)/]
  },
  {
    id: 'division-drug', experimentId: TOPICS.division, correct: 1,
    stem: 'İlaç iğ ipliklerini dondurursa sence metafazdaki hücre sayısı nasıl değişir?',
    options: ['Azalır', 'Artar'],
    words: [/ (azal|duser|dusuk)/, / (artar|cogal|fazla|birik)/]
  },
  {
    id: 'biodiversity-total', experimentId: TOPICS.biodiversity, correct: 1,
    stem: 'İki bölgede de 20 canlı saydık. Sence çeşitlilikleri kesin eşit midir?',
    options: ['Evet, eşittir', 'Hayır, türlere bakmak gerekir'],
    words: [/ (evet|esittir|aynidir)/, / (hayir|tur|bakmak|degil)/]
  },
  {
    id: 'photosynthesis-closer', experimentId: TOPICS.photosynthesis, correct: 1,
    stem: 'Lambayı durmadan yaklaştırsak kabarcıklar hep artar mı?',
    options: ['Evet, hep artar', 'Hayır, bir yerde durur'],
    words: [/ (evet|hep|artar)/, / (hayir|durur|sinir|artmaz)/]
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
