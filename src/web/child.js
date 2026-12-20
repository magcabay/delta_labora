// One student as an adult sees them: the printable summary, and the same facts in short pages.
import { STUDY } from '../chem/study-data.js'
import { AREAS, LEVELS } from '../chem/study-plan.js'
import { escape, icon } from './dom.js'
import { studyOf } from './learning.js'
import { day, spent, summary } from './report.js'
import { href } from './router.js'
import { levelList, MAARIF, skillList } from './student.js'
import { empty, folder, pill, table, tag, thing } from './workspace.js'

const status = page => page.done ? `<span class="lb-state done">${icon('done', 16)}Tamamlandı</span>` : `<span class="lb-state">${escape(page.stages[page.stage] ?? 'Başlangıç')} adımında</span>`

/** What an adult can do next, written from the student's real answers. */
function advice({ stuck, done, next, pages, data }, name) {
  const list = [], weak = AREAS.find(({ name }) => data.study.levels[name] === 0), hard = stuck.find(page => page.stuck)
  if (hard) list.push(`“${hard.stuck.stem}” sorusunu ${hard.stuck.tries} kez denedi. Cevabı söylemeden, nedenini kendi cümlesiyle anlatmasını isteyin.`)
  const half = stuck.find(page => !page.done)
  if (half) list.push(`“${half.choice?.title ?? half.title}” deneyi yarım kaldı. Birlikte açıp kaldığı adımdan devam edebilirsiniz.`)
  if (weak) list.push(`Seviye testinde “${weak.name}” alanı “${LEVELS[0]}” çıktı. Bu alandan kısa bir deney iyi gelir.`)
  if (done.length && !pages.some(({ note }) => note)) list.push('Her deneyin sonunda evde güvenle yapılacak küçük bir görev var. Henüz gözlem yazmadı; birlikte deneyip defterine yazabilirsiniz.')
  if (data.ideas.length) list.push(`Kendi deney fikrini yazdı: “${data.ideas.at(-1).name}”. Neden merak ettiğini sorun.`)
  if (next[0]) list.push(`Sıradaki deney için önerimiz: “${next[0].title}” (${next[0].minutes} dakika, ${next[0].difficulty.toLocaleLowerCase('tr')}).`)
  return list.slice(0, 3)
}

/** The printable summary of one student. */
export function sheet(raw, name, { seen, grade } = {}) {
  const report = summary(raw), { list, done, pages, average, seconds, wrong, stuck, data, courses, skills } = report, { levels, tests } = data.study, results = Object.entries(tests).filter(([id]) => STUDY[id]), used = skills.filter(({ done }) => done)
  const facts = [[`${done.length}/${list.length}`, 'tamamlanan deney'], [average === null ? '–' : `%${average}`, 'ortalama puan'], [spent(seconds), 'deneyde geçen süre'], [wrong, 'yanlış deneme'], [data.profile.cards.length, 'kanıt kartı']]
  const missing = done.filter(item => !pages.some(page => page.choice?.id === item.id))
  return `<article class="report"><header><div><h2>${escape(name)}</h2><p>${[grade && `${escape(grade)}. sınıf`, report.last ? `Son çalışma: ${day(report.last)}` : seen ? `Son giriş: ${day(seen)}` : ''].filter(Boolean).join(' · ')}</p></div><button type="button" class="lb-btn ghost" data-print>${icon('print')}Özeti yazdır</button></header>
    ${pages.length || done.length || data.finds.length ? `<dl class="facts five">${facts.map(([value, text]) => `<div><dd>${value}</dd><dt>${text}</dt></div>`).join('')}</dl>
      ${stuck.length ? `<section class="stuck"><h3>${icon('target')}Takıldığı yer</h3><ul>${stuck.slice(0, 3).map(page => `<li><strong>${escape(page.choice?.title ?? page.title)}</strong><span>${page.done ? 'Deneyi bitirdi' : `${escape(page.stages[page.stage] ?? 'Başlangıç')} adımında kaldı`}${page.stuck ? `. En çok “${escape(page.stuck.stem)}” sorusunda zorlandı (${page.stuck.tries} deneme)` : ''}.</span></li>`).join('')}</ul></section>` : ''}
      <div class="two"><section><h3>Dersler</h3>${skillList(courses)}
          ${Object.keys(levels).length ? `<h3>Seviye testi</h3>${levelList(levels)}` : ''}</section>
        <section><h3>Kullandığı bilimsel beceriler</h3>${used.length ? skillList(used.slice(0, 8)) : '<p class="quiet">İlk deneyi bitirince burada görünür.</p>'}${MAARIF}
          ${results.length ? `<h3>Test sonuçları</h3><ul class="results">${results.map(([id, { right, total }]) => `<li><span>${escape(STUDY[id].title)}</span><b>${right}/${total}</b></li>`).join('')}</ul>` : ''}</section></div>
      <section><h3>Deneyler</h3><div class="scroll"><table><thead><tr><th>Deney</th><th>Durum</th><th>Puan</th><th>Sınav</th><th>Süre</th><th>Yanlış</th><th>Tarih</th></tr></thead><tbody>
        ${pages.map(page => `<tr><td>${escape(page.choice?.title ?? page.title)}</td><td>${status(page)}</td><td>${page.score === undefined || !page.done ? '–' : `%${page.score}`}</td><td>${escape(page.exam) || '–'}</td><td>${escape(page.time) || (page.seconds ? spent(page.seconds) : '–')}</td><td>${page.wrong}</td><td>${day(page.date)}</td></tr>`).join('')}
        ${missing.map(item => `<tr><td>${escape(item.title)}</td><td>${status({ done: true })}</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td></tr>`).join('')}</tbody></table></div></section>
      ${pages.some(({ note }) => note) ? `<section><h3>Evde gözlemleri</h3><ul class="notes">${pages.filter(({ note }) => note).map(page => `<li><strong>${escape(page.choice?.title ?? page.title)}</strong><p>${escape(page.note)}</p></li>`).join('')}</ul></section>` : ''}
      ${data.ideas.length ? `<section><h3>Kendi deney önerileri</h3><ul class="notes">${data.ideas.slice().reverse().map(({ name, question, how }) => `<li><strong>${escape(name)}</strong><p>${escape(question)}${how ? ` <em>Nasıl: ${escape(how)}</em>` : ''}</p></li>`).join('')}</ul></section>` : ''}
      <section><h3>Sonraki adım</h3><ul class="ticks">${advice(report, name).map(line => `<li>${icon('right', 18)}<span>${escape(line)}</span></li>`).join('')}</ul></section>`
      : empty('flask', 'Henüz deney yapmadı', 'İlk deneyden sonra özet burada görünür.', `<a class="lb-btn ghost" href="${href('/deneyler')}">Deneylere göz at</a>`)}
    <footer class="print-only">Labora · ${new Date().toLocaleDateString('tr', { day: 'numeric', month: 'long', year: 'numeric' })}</footer></article>`
}

// ——— The same student in short pages: for the parent in the side bar, for the teacher behind tabs ———
const minutesOf = page => page.seconds ? spent(page.seconds) : escape(page.time) || '–'
const stateOf = page => pill({ status: page.done ? 'done' : 'open', note: `${page.stages[page.stage] ?? 'Başlangıç'} adımında` })
const nameOf = page => page.choice ? thing('/deney/' + page.choice.id, page.choice.image, page.choice.title) : `<span class="thing"><strong>${escape(page.title)}</strong></span>`
const work = pages => table(['Deney', 'Ders', 'Durum', 'Puan', 'Süre', 'Yanlış', 'Tarih'], pages.map(page => [nameOf(page), page.choice ? tag(page.choice.subject) : '–', stateOf(page), page.done && page.score !== undefined ? `%${page.score}` : '–', minutesOf(page), page.wrong, day(page.date)]))
/** Finished experiments without a page in the notebook (old work) still belong in the list. */
const pagesOf = ({ pages, done }) => [...pages, ...done.filter(item => !pages.some(page => page.choice?.id === item.id)).map(choice => ({ choice, done: true, stages: [], wrong: '–', date: 0 }))]

const head = ({ name, grade, seen }, { list, done, average, seconds, last }) => `<header class="me"><b class="face" aria-hidden="true">${escape(name.trim()[0]?.toLocaleUpperCase('tr') ?? '')}</b><div><h1>${escape(name)}</h1><p>${[grade && `${escape(grade)}. sınıf`, last ? `Son çalışma: ${day(last)}` : seen ? `Son giriş: ${day(seen)}` : ''].filter(Boolean).join(' · ')}</p></div>
  <dl>${[[`${done.length}/${list.length}`, 'Deney'], [average === null ? '–' : `%${average}`, 'Ortalama'], [spent(seconds), 'Süre']].map(([value, text]) => `<div><dd>${value}</dd><dt>${text}</dt></div>`).join('')}</dl></header>`

const PARTS = {
  ozet(report) {
    const { stuck } = report
    return `<div class="tiles"><section class="tile help"><h2>Takıldığı yer</h2>${stuck.length ? `<ul>${stuck.slice(0, 3).map(page => `<li>${icon('target', 18)}<div><strong>${escape(page.choice?.title ?? page.title)}</strong>${page.stuck ? `<p>${escape(page.stuck.stem)}</p>` : ''}<small>${page.stuck ? `${page.stuck.tries} deneme` : `${escape(page.stages[page.stage] ?? 'Başlangıç')} adımında`}</small></div></li>`).join('')}</ul>` : '<p class="quiet">Takıldığı bir soru yok.</p>'}</section>
        <section class="tile"><h2>Sonraki adım</h2><ul class="ticks">${advice(report).map(line => `<li>${icon('right', 18)}<span>${escape(line)}</span></li>`).join('')}</ul></section></div>
      <section><h2>Son deneyler</h2>${work(pagesOf(report).slice(0, 4))}</section>`
  },
  deneyler(report) {
    const { pages, data } = report, notes = pages.filter(({ note }) => note)
    return `<section>${work(pagesOf(report))}</section>
      ${notes.length || data.ideas.length ? `<div class="tiles">${notes.length ? `<section class="tile"><h2>Evde gözlemleri</h2><ul class="notes">${notes.map(page => `<li><strong>${escape(page.choice?.title ?? page.title)}</strong><p>${escape(page.note)}</p></li>`).join('')}</ul></section>` : ''}${data.ideas.length ? `<section class="tile"><h2>Kendi fikirleri</h2><ul class="notes">${data.ideas.slice().reverse().map(({ name, question }) => `<li><strong>${escape(name)}</strong><p>${escape(question)}</p></li>`).join('')}</ul></section>` : ''}</div>` : ''}`
  },
  gelisim({ data, courses, skills }) {
    const { levels, tests } = data.study, used = skills.filter(({ done }) => done), results = Object.entries(tests).filter(([id]) => STUDY[id])
    return `<div class="tiles"><section class="tile"><h2>Dersler</h2>${skillList(courses)}</section>
      <section class="tile"><h2>Seviye testi</h2>${Object.keys(levels).length ? levelList(levels) : '<p class="quiet">Henüz çözmedi.</p>'}</section>
      <section class="tile"><h2>Maarif becerileri</h2>${used.length ? skillList(used.slice(0, 8)) : '<p class="quiet">İlk deneyden sonra görünür.</p>'}${MAARIF}</section>
      <section class="tile"><h2>Testler</h2>${results.length ? `<ul class="results">${results.map(([id, { right, total }]) => `<li><span>${escape(STUDY[id].title)}</span><b>${right}/${total}</b></li>`).join('')}</ul>` : '<p class="quiet">Henüz test çözmedi.</p>'}</section></div>`
  }
}

/** part: ozet, deneyler, gelisim or rapor (the printable sheet). tabs: what stands between the name and the part. */
export function childPage(student, part, tabs = '') {
  const report = summary(student.progress)
  if (part === 'rapor') return `${tabs ? head(student, report) + tabs : '<h1 class="lb-sr">Rapor</h1>'}${sheet(student.progress, student.name, student)}`
  return head(student, report) + tabs + (report.pages.length || report.done.length ? PARTS[part](report) : empty('flask', 'Henüz deney yapmadı', 'İlk deneyden sonra burası dolar.'))
}
/** The courses of one student as folders, or the experiments of the open folder. */
export function childCourses(student, subject, path) {
  const { courses, pages } = summary(student.progress), course = courses.find(course => course.subject === subject)
  if (!course) return `<div class="page-head"><h1>Kursları</h1></div><div class="folders big">${courses.map(course => folder({ ...course, path: path(course) })).join('')}</div>`
  return `<div class="page-head"><h1>${escape(course.name)}</h1><b class="count">${course.done}/${course.items.length}</b></div>${table(['Deney', 'Konu', 'Durum', 'Puan', 'Tarih'], course.items.map(item => [
    thing('/deney/' + item.id, item.image, item.title), escape(studyOf(item)?.topic ?? '–'), pill(item.state), item.state.status === 'done' && item.state.score !== undefined ? `%${item.state.score}` : '–', day(pages.find(page => page.choice?.id === item.id)?.date)]))}`
}
