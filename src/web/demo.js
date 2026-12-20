// Example people for the demo buttons of the sign-in page. Everything here is invented and every page says so.
// Nothing is sent to the server, so the demo also works when the page is opened as a file.
const DAY = 24 * 3600 * 1000
const STAGES = {
  circuit: ['Tanıtım', 'Devre kur', 'Ölç', 'Pil değiştir', 'Kısa devre', 'Evde dene'],
  spring: ['Tanıtım', 'Kütle as', 'Karşılaştır', 'Daha çok çek', 'Ay', 'Evde dene'],
  faraday: ['Tanıtım', 'Plastik', 'Lastikli kafes', 'Lastiksiz', 'Araba', 'Evde dene'],
  'optics-lab': ['Tahmin', 'Işığı tut', 'Ölç', 'Hapset', 'Kanıtla', 'Evde dene'],
  'chem-lab': ['Tanıtım', 'Hazırlık', 'Su', 'Lityum', 'Sodyum', 'Potasyum', 'Atomun içi', 'Evde dene'],
  'bio-lab': ['Tahmin', 'Hazırla', 'Bul', 'Say', 'İlaç', 'Karşılaştır'],
  'field-lab': ['Tahmin', 'Kur', 'Tanı', 'Say', 'Hesapla', 'Sorgula'],
  'orbit-lab': ['Görev', 'Fırlat', 'Tam daire', 'Yerçekimi', 'Kanıtla', 'Evde dene'],
  'world-lab': ['Tahmin', 'Şekillendir', 'Karşılaştır', 'Kanıtla', 'Evde dene']
}
const TITLES = {
  circuit: 'Elektrik devresi', spring: 'Yay ve kütle', faraday: 'Yıldırım kafesi', 'optics-lab': 'Işığın kırılması', 'chem-lab': 'Suya atılan metaller',
  'bio-lab': 'Hücre bölünmesini yakala', 'field-lab': 'Gizli canlıları say', 'orbit-lab': 'Uyduyu yörüngeye oturt', 'world-lab': 'Gezegenini şekillendir'
}
// Real questions of the experiments.
const ASKS = {
  circuit: 'Akım azalmıyorsa ampul ışığını nereden alıyor?', 'optics-lab': 'Eğik gelen ışık suya girince neden büküldü?', 'bio-lab': 'Bu hücrenin metafazda olduğunu hangi özellik gösterdi?',
  'world-lab': 'Merkür yıldıza daha yakın. Venüs neden ondan daha sıcak?', 'orbit-lab': 'Uydu artık neden yere düşmüyor?', spring: 'Ağır kütle neden daha yavaş sallandı?'
}

/** A finished page: [days ago, score, minutes, wrong answers, stuck?]. An unfinished one has a step: { step, ago, wrong, stuck }. */
function journal(pages, now) {
  return Object.fromEntries(Object.entries(pages).map(([id, page]) => {
    const [ago, score, minutes, wrong = 0, stuck = false] = Array.isArray(page) ? page : [page.ago, undefined, page.minutes ?? 4, page.wrong, page.stuck]
    return [id, {
      title: TITLES[id], stages: STAGES[id], stage: Array.isArray(page) ? STAGES[id].length - 1 : page.step, date: now - ago * DAY, seconds: minutes * 60, wrong,
      ...(Array.isArray(page) ? { done: true, score, time: `${minutes}:00` } : {}), ...(stuck ? { stuck: { stem: ASKS[id], tries: 3 } } : {})
    }]
  }))
}

/** The work of the example student, in the shape of progress.js. */
export function demoProgress(now = Date.now()) {
  const pages = journal({ 'orbit-lab': [9, 92, 6, 1], 'optics-lab': [6, 84, 8, 2, true], 'world-lab': [3, 88, 9, 1], circuit: { step: 2, ago: 1, wrong: 2, stuck: true, minutes: 5 } }, now)
  pages['optics-lab'].note = 'Bardağa su koyunca dipteki para yeniden göründü. Suyu yavaş dökünce para kaymadı.'
  pages['optics-lab'].learned = ['Işık suda yavaşladığı için yolu bükülür.']
  Object.assign(pages['orbit-lab'], { hypothesis: 'Yok, uzayda yerçekimi yoktur', proof: 'Yukarıda da yerçekimi var. Uydu hep düşüyor ama yana çok hızlı gittiği için yere yetişemiyor.' })
  Object.assign(pages['world-lab'], { hypothesis: 'Evet, yakın olan hep daha sıcaktır', proof: 'Venüs daha uzakta ama kalın atmosferi ısıyı tutuyor. O yüzden Merkür’den daha sıcak.' })
  pages['optics-lab'].hypothesis = 'Dümdüz devam eder'
  return {
    profile: { name: 'Elif', completedExperiments: ['orbit', 'refraction', 'world'], cards: [] }, journal: pages, finds: [], favorites: ['alkali'], notebook: {},
    ideas: [{ id: 'demo-1', name: 'Gölge saati', question: 'Gölgenin boyu gün içinde nasıl değişir?', how: 'Her saat başı bir çubuğun gölgesini ölçerim.', date: now - 4 * DAY }],
    study: {
      notes: {}, wrong: ['FIZ-U10-K05-0018'], tests: { 'optics-lab': { right: 4, total: 5, date: now - 5 * DAY }, 'world-lab': { right: 4, total: 5, date: now - 2 * DAY } },
      levels: { 'Elektrik ve kuvvet': 0, Kimya: 1, Biyoloji: 1, 'Dünya ve uzay': 2, 'Işık ve ses': 1 }
    }
  }
}
const CLASS = [
  ['Ahmet Can', 9, { circuit: [2, 71, 9, 5, true], 'optics-lab': { step: 2, ago: 1, wrong: 4, stuck: true } }],
  ['Berra', 9, { 'orbit-lab': [8, 95, 6], circuit: [5, 90, 7, 1], 'chem-lab': [2, 86, 10, 2], 'optics-lab': [1, 91, 7, 1] }],
  ['Deniz', 9, { 'optics-lab': [4, 64, 11, 6, true], 'bio-lab': { step: 2, ago: 2, wrong: 3, stuck: true } }],
  ['Kerem', 9, { circuit: [7, 82, 8, 2], spring: [3, 78, 9, 3, true] }],
  ['Mina', 9, { 'world-lab': [6, 89, 8, 1], 'field-lab': [4, 93, 8], 'bio-lab': [1, 85, 9, 2] }],
  ['Yusuf', 9, {}]
]
const PAGE_TO_CHOICE = { 'orbit-lab': 'orbit', 'optics-lab': 'refraction', 'world-lab': 'world', 'chem-lab': 'alkali', 'bio-lab': 'division', 'field-lab': 'biodiversity' }

/** What the server would answer to GET students. */
export function demoStudents(role, now = Date.now()) {
  const elif = { id: 'demo-elif', name: 'Elif', grade: 9, seen: now - DAY, progress: demoProgress(now) }
  if (role === 'parent') return [elif]
  return [...CLASS.map(([name, grade, pages], i) => {
    const work = journal(pages, now)
    return { id: 'demo-' + i, name, grade, seen: now - DAY, progress: { profile: { completedExperiments: Object.keys(work).filter(id => work[id].done).map(id => PAGE_TO_CHOICE[id] ?? id), cards: [] }, journal: work, finds: [], ideas: [] } }
  }), elif].sort((a, b) => a.name.localeCompare(b.name, 'tr'))
}

const TASKS = [{ id: 'circuit', date: 0 }, { id: 'refraction', date: 0 }]
export const demoUser = role => ({
  student: { id: 'demo', demo: true, role, name: 'Elif', email: 'Örnek öğrenci', grade: 9, watchers: [{ id: 'demo-t', name: 'Selin Öğretmen', role: 'teacher', tasks: TASKS }, { id: 'demo-p', name: 'Derya', role: 'parent' }] },
  teacher: { id: 'demo', demo: true, role, name: 'Selin', email: 'Örnek öğretmen', code: 'DEMO24', tasks: TASKS },
  parent: { id: 'demo', demo: true, role, name: 'Derya', email: 'Örnek veli', code: 'DEMO42' }
})[role]
