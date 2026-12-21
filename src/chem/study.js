// "Formüller ve test" of one experiment, and "Çalışma planım": a level test that leads to one experiment a day.
import { listenButton } from '../core/ease.js'
import bank from '../assets/magenta.json'
import { entry } from '../core/journal.js'
import { STUDY, TRY } from './study-data.js'
import { AREAS, LEVELS, levelOf, nextOf, planOf, skillsOf } from './study-plan.js'
import './study.css'

const KEY = 'labora-study'
const escape = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function load() {
  try { return { notes: {}, tests: {}, levels: null, wrong: [], ...JSON.parse(localStorage.getItem(KEY)) } } catch { return { notes: {}, tests: {}, levels: null, wrong: [] } }
}
function keep(patch) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...load(), ...patch })) } catch { /* Private mode: nothing is kept. */ }
}

let travel = null, waiting = null
/** Who opens an experiment: travel(id). Set once by the app. */
export function onTravel(open) { travel = open }

/** Closes the windows and opens the experiment. A button stays on the screen that leads back to the question. */
function solveInLab(page, id, back) {
  document.querySelectorAll('dialog.journal[open], dialog.study[open]').forEach(box => box.close())
  waiting?.remove()
  waiting = Object.assign(document.createElement('aside'), { className: 'st-waiting' })
  waiting.innerHTML = `<p><b>Sorunun cevabını ara</b>${escape(TRY[id])}</p>`
  const mine = waiting, drop = () => { mine.remove(); watch.disconnect(); if (waiting === mine) waiting = null }
  const shut = Object.assign(button('×', drop), { className: 'st-shut', title: 'Kapat' })
  shut.setAttribute('aria-label', 'Uyarıyı kapat')
  waiting.append(button('Soruya dön', () => { drop(); back() }, true), shut)
  waiting.addEventListener('keydown', event => event.stopPropagation())
  document.body.append(waiting)
  // The note belongs to the laboratory: once the student has been there and leaves, it goes too.
  let arrived = false
  const watch = new MutationObserver(() => {
    const inLab = document.querySelector('dialog.lab[open]') !== null
    if (inLab) arrived = true
    else if (arrived) drop()
  })
  watch.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open', 'data-scene'] })
  travel(page)
}

let dialog = null
/** Opens the window with a title and returns its body. */
function open(title, close = 'Kapat') {
  if (!dialog) {
    dialog = Object.assign(document.createElement('dialog'), { className: 'study' })
    dialog.addEventListener('keydown', event => event.stopPropagation()) // Letters in the notes are not keys of the laboratory.
    document.body.append(dialog)
  }
  dialog.innerHTML = `<header><h2>${escape(title)}</h2><form method="dialog"><button>${close}</button></form></header><div class="st-body"></div>`
  dialog.querySelector('header form').before(listenButton(() => dialog.querySelector('.st-body')))
  if (!dialog.open) dialog.showModal()
  return dialog.querySelector('.st-body')
}
const button = (label, action, main) => Object.assign(document.createElement('button'), { type: 'button', textContent: label, className: main ? 'st-main' : '', onclick: action })

/** One question. With `exam` the answer is not shown and "Bilmiyorum" is allowed. done(right) goes on. */
function ask(body, id, head, exam, done) {
  const q = bank[id], { table } = q
  const rows = table?.rows.length
    ? `<table><thead><tr>${table.head.map(cell => `<th>${escape(cell)}</th>`).join('')}</tr></thead><tbody>${table.rows.map(row => `<tr>${row.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''
  const order = table && !table.rows.length ? table.head.filter(Boolean).join(' — ') : ''
  body.innerHTML = `<p class="st-head">${head}<span>Magenta TYT</span></p>
    ${q.stem ? `<p class="st-stem">${escape(q.stem)}</p>` : ''}
    ${q.picture ? `<img class="st-picture" src="data:image/svg+xml,${encodeURIComponent(q.picture)}" alt="${escape(q.alt)}">` : ''}${rows}
    ${q.items.length ? `<ul class="st-items">${q.items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>` : ''}
    <p class="st-ask">${escape(q.ask)}</p>${order ? `<p class="st-order">Seçeneklerin sırası: ${escape(order)}</p>` : ''}
    <div class="st-options">${q.options.map((text, i) => `<button type="button"><b>${'ABCDE'[i]}</b><span>${escape(text)}</span></button>`).join('')}</div><div class="st-after" role="status"></div>`
  body.scrollTop = 0
  const options = [...body.querySelectorAll('.st-options button')], after = body.querySelector('.st-after')
  options.forEach((option, i) => {
    option.onclick = () => {
      const right = i === q.answer
      if (exam) return done(right)
      for (const other of options) other.disabled = true
      options[q.answer].classList.add('right')
      if (!right) option.classList.add('wrong')
      const { wrong } = load()
      keep({ wrong: right ? wrong.filter(other => other !== id) : [...new Set([...wrong, id])] })
      after.innerHTML = `<h4>${right ? 'Doğru!' : `Doğru cevap ${'ABCDE'[q.answer]}`}</h4>${q.solution.map(line => `<p>${escape(line)}</p>`).join('')}`
      after.append(button('Devam et', () => done(right), true))
      after.lastElementChild.focus()
      after.scrollIntoView({ block: 'nearest' })
    }
  })
  if (exam) return after.append(button('Bilmiyorum', () => done(false)))
  const page = Object.keys(STUDY).find(key => STUDY[key].questions.includes(id))
  if (!TRY[id] || !travel) return
  const title = dialog.querySelector('h2').textContent
  after.append(button('Deneyde bul', () => solveInLab(page, id, () => ask(open(title), id, head, exam, done))))
  after.append(Object.assign(document.createElement('p'), { className: 'st-small', textContent: 'Emin değilsen deneye git, kendin gör. Soru seni bekler.' }))
}

/** Asks the questions one after the other; end(number of right answers). */
function quiz(ids, end) {
  let right = 0
  // The window may be built anew while the student is in the laboratory: always take the current body.
  const next = i => i === ids.length ? end(right, dialog.querySelector('.st-body')) : ask(dialog.querySelector('.st-body'), ids[i], `Soru ${i + 1} / ${ids.length}`, false, ok => { right += ok; next(i + 1) })
  next(0)
}

/** The student's own notes of one experiment. */
export const noteOf = id => load().notes[id] ?? ''
export const writeNote = (id, text) => keep({ notes: { ...load().notes, [id]: text } })
/** The last test of one experiment: { right, total }, or undefined. */
export const testOf = id => load().tests[id]

/** The test alone, for the notebook that already shows the formulas. */
export function openTest(id) {
  open(STUDY[id].title)
  test(id)
}
function test(id) {
  const { questions } = STUDY[id]
  quiz(questions, (right, body) => {
    const total = questions.length
    keep({ tests: { ...load().tests, [id]: { right, total, date: Date.now() } } })
    body.innerHTML = `<div class="st-end"><b>${right}/${total}</b><p>${right === total ? 'Hepsi doğru! Bu konu tamam.' : right / total >= .6 ? 'İyi gidiyorsun. Yanlışlarını çalışma planında yeniden çözebilirsin.' : 'Bu konu biraz daha ister. Formül kartına bak ve deneyi bir kez daha yap.'}</p></div>`
    body.append(button('Formüllere dön', () => openStudy(id), true))
  })
}

/** Formulas, own notes and the test of one experiment. */
export function openStudy(id) {
  const topic = STUDY[id]
  if (!topic) return
  const body = open(topic.title), result = load().tests[id]
  body.innerHTML = `<h3>Formüller</h3><dl>${topic.formulas.map(([formula, text]) => `<div><dt>${escape(formula)}</dt><dd>${escape(text)}</dd></div>`).join('')}</dl>
    <h3><label for="st-notes">Notlarım</label></h3><textarea id="st-notes" rows="4" maxlength="4000" placeholder="Aklında kalsın istediğin her şeyi yaz. Kendiliğinden kaydedilir."></textarea>
    <section class="st-test"><div><h3>Magenta testi</h3><p>${topic.questions.length} soru · ${escape(topic.topic)}${result ? ` · Son sonucun ${result.right}/${result.total}` : ''}</p></div></section>
    <h3>Bu deneyde kullandığın beceriler</h3><p class="st-skills">${topic.skills.map(skill => `<span>${escape(skill)}</span>`).join('')}</p>
    <p class="st-small">Türkiye Yüzyılı Maarif Modeli, Fen Bilimleri Alan Becerileri</p>`
  const notes = body.querySelector('textarea')
  notes.value = noteOf(id)
  notes.oninput = () => writeNote(id, notes.value)
  body.querySelector('.st-test').append(button(result ? 'Yeniden çöz' : 'Testi çöz', () => test(id), true))
}

/** The plan, or the invitation to the level test. go(id) opens an experiment. */
export function openPlan(go) {
  const { levels, tests, wrong } = load()
  const body = open('Çalışma planım')
  if (!levels) {
    body.innerHTML = '<div class="st-end"><h3>Önce seviyeni bulalım</h3><p>Beş alandan ikişer soru. Cevabına göre sonraki soru zorlaşır ya da kolaylaşır. Sonunda hangi deneyle başlayacağını gösteren bir plan çıkar.</p><p>Bu bir sınav değil, not yok. Bilmediğin soruda “Bilmiyorum” de.</p></div>'
    return void body.append(button('Seviye testine başla', () => levelTest(body, go), true))
  }
  const steps = planOf(levels, tests, entry), skills = skillsOf(entry), again = wrong.filter(id => bank[id])
  body.innerHTML = `<ul class="st-levels">${AREAS.map(({ name }) => `<li><span>${name}</span><i data-level="${levels[name]}"><u></u><u></u><u></u></i><b>${LEVELS[levels[name]]}</b></li>`).join('')}</ul>
    <h3>Sana göre sıra</h3><ol class="st-plan">${steps.map((step, i) => `<li${step.done ? ' class="done"' : ''}><b>${i + 1}. gün</b><div><h4>${escape(STUDY[step.id].title)}</h4><p>${escape(step.why)}</p><p class="st-go"></p></div></li>`).join('')}</ol>
    ${skills.length ? `<h3>Kullandığın bilimsel beceriler</h3><p class="st-skills">${skills.map(([name, count]) => `<span>${escape(name)}${count > 1 ? ` · ${count} deney` : ''}</span>`).join('')}</p><p class="st-small">Türkiye Yüzyılı Maarif Modeli, Fen Bilimleri Alan Becerileri</p>` : ''}<p class="st-foot"></p>`
  body.querySelectorAll('.st-go').forEach((place, i) => {
    const { id } = steps[i]
    place.append(button(entry(id)?.done ? 'Deneyi yeniden yap' : 'Deneye git', () => { document.querySelectorAll('dialog.journal[open], dialog.study[open]').forEach(box => box.close()); go(id) }, !i), button('Formüller ve test', () => openStudy(id)))
  })
  const foot = body.querySelector('.st-foot')
  if (again.length) foot.append(button(`Yanlışlarımı çöz (${again.length})`, () => quiz(again, () => openPlan(go)), true))
  foot.append(button('Seviye testini yenile', () => levelTest(body, go)))
}

function levelTest(body, go) {
  const levels = {}
  const next = i => {
    if (i === AREAS.length) {
      keep({ levels })
      return openPlan(go)
    }
    const area = AREAS[i], head = n => `${area.name} · ${i * 2 + n} / ${AREAS.length * 2}`
    ask(body, area.first, head(1), true, first => ask(body, nextOf(area, first), head(2), true, second => {
      levels[area.name] = levelOf(first, second)
      next(i + 1)
    }))
  }
  next(0)
}

/**
 * Everything a student's own page needs, read from this computer. Draw it anywhere; openPlan(go) and openStudy(id) open the windows.
 * @returns {{ levels: Record<string, number> | null, plan: Array<{ id: string, title: string, area: string, level: number, why: string, done: boolean }>, tests: Array<{ id: string, title: string, right: number, total: number }>, wrong: number, notes: Array<{ id: string, title: string, text: string }>, skills: Array<[string, number]> }}
 */
export function studentSummary() {
  const { levels, tests, wrong, notes } = load()
  return {
    levels,
    plan: levels ? planOf(levels, tests, entry).map(step => ({ ...step, title: STUDY[step.id].title })) : [],
    tests: Object.entries(tests).filter(([id]) => STUDY[id]).map(([id, { right, total }]) => ({ id, title: STUDY[id].title, right, total })),
    wrong: wrong.filter(id => bank[id]).length,
    notes: Object.entries(notes).filter(([id, text]) => STUDY[id] && text.trim()).map(([id, text]) => ({ id, title: STUDY[id].title, text })),
    skills: skillsOf(entry)
  }
}
