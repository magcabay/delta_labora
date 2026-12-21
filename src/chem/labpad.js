import { sfx } from '../core/sfx.js'
import './labpad.css'
import { listenButton } from '../core/ease.js'
import { desk, entry, save } from '../core/journal.js'
import { openReport } from './report.js'
import { openStudy } from './study.js'
import { medal, openCertificate } from './certificate.js'
import { safetyCard } from './safety.js'

const NOTE = 'sanal-laboratuvar:evde-dene'
const POINTS = [10, 8, 6, 4] // For the first, second … try; every later one gets 2.
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.9 6.1 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.500 9.600l6.600-.9z"/></svg>'

/**
 * Tablet of the student: mission, theory and data, questions with points, pause and the final report.
 * It stays open for the whole experiment; the laboratory behind it can be clicked.
 * journal: { id, title } keeps every step, row, answer and note in "Defterim".
 */
/** Only for the report of the student on this computer. */
const studentName = () => document.querySelector('.hud-name')?.textContent.trim() ?? ''

const HOWTO = 'labora-howto'
/** The first visit to a laboratory shows how to move: once, until the student drags or closes it. */
function howTo(root) {
  if (localStorage.getItem(HOWTO) || root.querySelector('.pd-howto')) return
  const card = document.createElement('aside')
  card.className = 'pd-howto'
  card.setAttribute('role', 'note')
  card.innerHTML = '<strong>Laboratuvarda nasıl gezilir?</strong><ul><li><b>Sürükle:</b> etrafına bak</li><li><b>Tıkla:</b> aleti al, zemine tıklayınca yürü</li><li><b>Tekerlek:</b> yaklaş, uzaklaş</li><li><b>Görev kartı</b> sıradaki adımı söyler</li></ul><button type="button">Anladım</button>'
  const done = () => {
    localStorage.setItem(HOWTO, '1')
    card.remove()
    window.removeEventListener('pointermove', drag)
  }
  const drag = event => { if (event.buttons && !event.target.closest?.('.labpad, .pd-howto')) setTimeout(done, 1200) }
  card.querySelector('button').onclick = done
  window.addEventListener('pointermove', drag)
  root.append(card)
}

const NUMBER = /[-−]?\d+(?:[.,]\d+)?/
const read = cell => { const found = String(cell).match(NUMBER); return found ? Number(found[0].replace('−', '-').replace(',', '.')) : NaN }
const COLORS = ['#0b63c5', '#e0702a', '#1f9d63', '#8b5cf6']

/**
 * A small graph under the data table. plot: { y, title, unit?, label? } draws a bar for each row,
 * { x, y, title, series? } draws dots joined by a line, one line for each value of column series.
 */
export function chart(plot, table) {
  if (!plot) return ''
  const rows = table.filter(row => Number.isFinite(read(row[plot.y])) && (!plot.unit || String(row[plot.y]).endsWith(plot.unit)) && (plot.x === undefined || Number.isFinite(read(row[plot.x]))))
  if (rows.length < 1) return ''
  const W = 300, H = 150, L = 34, B = 22, T = 10, R = 8
  const ys = rows.map(row => read(row[plot.y])), low = Math.min(0, ...ys), high = Math.max(...ys, low + 1)
  const toY = value => T + (H - T - B) * (1 - (value - low) / (high - low))
  const axis = `<line x1="${L}" y1="${toY(low)}" x2="${W - R}" y2="${toY(low)}"/><line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"/><text x="${L - 4}" y="${T + 4}" text-anchor="end">${Math.round(high)}</text>${low < 0 ? `${toY(low) - toY(0) > 14 ? `<text x="${L - 4}" y="${H - B}" text-anchor="end">${Math.round(low)}</text>` : ''}<line class="zero" x1="${L}" y1="${toY(0)}" x2="${W - R}" y2="${toY(0)}"/><text x="${L - 4}" y="${toY(0) + 4}" text-anchor="end">0</text>` : `<text x="${L - 4}" y="${H - B + 4}" text-anchor="end">0</text>`}`
  let marks = ''
  if (plot.x === undefined) {
    const step = (W - L - R) / rows.length, width = Math.min(46, step * .6)
    marks = rows.map((row, i) => { const cx = L + step * (i + .5), y = toY(ys[i]), zero = toY(Math.max(0, low)); return `<rect x="${cx - width / 2}" y="${Math.min(y, zero)}" width="${width}" height="${Math.max(2, Math.abs(zero - y))}" rx="3" fill="${COLORS[i % COLORS.length]}"/><text x="${cx}" y="${H - 6}" text-anchor="middle">${String(row[plot.label ?? 0]).slice(0, 10)}</text><text class="v" x="${cx}" y="${Math.min(y, zero) - 3}" text-anchor="middle">${row[plot.y]}</text>` }).join('')
  } else {
    const xs = rows.map(row => read(row[plot.x])), xHigh = Math.max(90, ...xs)
    const toX = value => L + (W - L - R) * value / xHigh
    const groups = [...new Set(rows.map(row => row[plot.series ?? 0]))]
    marks = groups.map((group, g) => {
      const points = rows.map((row, i) => [xs[i], ys[i], row]).filter(([, , row]) => row[plot.series ?? 0] === group).sort((a, b) => a[0] - b[0])
      const color = COLORS[g % COLORS.length]
      return `<polyline fill="none" stroke="${color}" stroke-width="2" points="${points.map(([x, y]) => `${toX(x)},${toY(y)}`).join(' ')}"/>${points.map(([x, y]) => `<circle cx="${toX(x)}" cy="${toY(y)}" r="4" fill="${color}"/>`).join('')}`
    }).join('') + `<text x="${L}" y="${H - 8}" text-anchor="middle">0°</text><text x="${W - R}" y="${H - 8}" text-anchor="end">${Math.round(xHigh)}°</text><text x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle">${plot.xTitle ?? ''} →</text>`
    if (groups.length > 1) marks += groups.map((group, g) => `<text x="${L + 6}" y="${T + 12 + g * 14}" class="v" style="fill:${COLORS[g % COLORS.length]}">● ${group}</text>`).join('')
  }
  return `<figure class="pd-chart"><figcaption>${plot.title}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${plot.title}">${axis}${marks}</svg></figure>`
}

export function createLabPad({ stages, theory, columns, empty, plot, onSelect, onStep, onPause, onHome, journal }) {
  const root = document.createElement('dialog')
  root.className = 'lab'
  root.setAttribute('aria-label', 'Laboratuvar tableti')
  root.innerHTML = `
    <header class="pd-bar"><ol>${stages.map((name, i) => `<li title="${name}"><b>${i + 1}</b><span>${name}</span></li>`).join('')}</ol><span class="pd-share"><i></i><b>%0</b></span><span class="pd-stars" aria-label="Puan">${STAR.repeat(3)}</span></header>
    <div class="pd-goggles"></div>
    <section class="labpad">
      <nav role="tablist"><button type="button" data-tab="mission" class="on">Görev</button><button type="button" data-tab="theory">Teori</button><button type="button" data-tab="data">Veri</button></nav>
      <div class="pd-page" data-page="mission" role="status"></div>
      <div class="pd-page" data-page="theory" hidden>${theory}</div>
      <div class="pd-page" data-page="data" hidden></div>
      <button type="button" class="pd-lift" aria-label="Tableti indir veya kaldır"><span></span></button>
    </section>
    <div class="pd-tag" hidden><span></span><kbd>Enter</kbd></div>
    <p class="pd-held" hidden></p>
    <div class="pd-tools"><button type="button" class="pd-help" title="İpucu">!</button><button type="button" class="pd-stop" title="Duraklat (Esc)"><i></i><i></i></button></div>
    <section class="pd-sheet" hidden></section>`
  let guessed = false, ended = false // The first prediction is the hypothesis of the lab report.
  const $ = selector => root.querySelector(selector), page = name => $(`[data-page="${name}"]`)
  const sheet = $('.pd-sheet'), tag = $('.pd-tag'), held = $('.pd-held')
  $('.labpad').prepend(listenButton(() => {
    if (!sheet.hidden) return sheet
    root.classList.remove('down')
    return root.querySelector('.pd-page:not([hidden])')
  }))
  let tasks = [], finished = 0, score = 0, possible = 0, hint = '', paused = false, seconds = 0
  const rows = new Map(), born = performance.now()
  let freshTimer
  /** A new measurement: a dot on the Veri tab and a short note, unless the student is looking at it. */
  function fresh(cells) {
    if (!page('data').hidden) return
    $('[data-tab="data"]').classList.add('pd-fresh')
    const note = $('.pd-new') ?? root.querySelector('.labpad').appendChild(Object.assign(document.createElement('button'), { type: 'button', className: 'pd-new' }))
    note.innerHTML = `<b>Yeni ölçüm</b><i>${cells.slice(0, 2).join(' · ')}</i><span>Veri’de gör →</span>`
    note.onclick = () => { $('[data-tab="data"]').click(); note.remove() }
    clearTimeout(freshTimer)
    freshTimer = setTimeout(() => note.remove(), 4000)
  }
  let learned = [], reached = 0, wrong = 0, stuck = null // stuck: the question that took the most tries
  // A page is written only once there is something in it, so opening an experiment never wipes the old one.
  // keys: the key of each row, so resume() gives a new reading the same row as before.
  const keep = (patch = {}) => journal && (reached || rows.size || learned.length || Object.keys(patch).length) && save(journal.id, { title: journal.title, stages, columns, stage: reached, score, possible, seconds, rows: [...rows.values()], keys: [...rows.keys()], learned, wrong, stuck, done: false, ...patch })

  function show(name) {
    for (const button of root.querySelectorAll('nav button')) button.classList.toggle('on', button.dataset.tab === name)
    for (const item of root.querySelectorAll('.pd-page')) item.hidden = item.dataset.page !== name
    if (name === 'data') { $('[data-tab="data"]').classList.remove('pd-fresh'); $('.pd-new')?.remove() }
    const shown = page(name)
    if (shown) shown.scrollTop = 0 // New text starts at its title, not where the long question before it was scrolled to.
    root.classList.remove('down')
  }
  function drawStars() {
    const count = [40, 70, 90].filter(limit => points() >= limit).length
    root.querySelectorAll('.pd-stars svg').forEach((star, i) => star.classList.toggle('on', i < count))
  }
  function progress(share) {
    $('.pd-share i').style.width = share * 100 + '%'
    $('.pd-share b').textContent = '%' + Math.round(share * 100)
  }
  function drawTasks() {
    const list = page('mission').querySelector('.pd-tasks')
    if (list) list.innerHTML = tasks.map((text, i) => `<li class="${i < finished ? 'done' : i === finished ? 'now' : ''}">${text}</li>`).join('')
  }
  const points = () => possible ? Math.round(score / possible * 100) : 0
  function drawData() {
    if (columns) {
      page('data').innerHTML = rows.size ? `<table><thead><tr>${columns.map(name => `<th>${name}</th>`).join('')}</tr></thead><tbody>${[...rows.values()].map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>${chart(plot, [...rows.values()])}` : `<p>${empty}</p>`
      return
    }
    page('data').innerHTML = rows.size
      ? `<table><thead><tr><th>Metal</th><th>Süre</th><th>Gözlem</th></tr></thead><tbody>${[...rows.values()].map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="pd-small">Pirinç tanesi kadar parça için yaklaşık süreler.</p>${chart(plot ?? { label: 0, y: 1, unit: ' s', title: 'Suyla tepkime süresi (saniye)' }, [...rows.values()])}`
      : '<p>Henüz ölçüm yok. Deneyi yaptıkça burası kendiliğinden dolar.</p>'
  }
  function pause(value = !paused) {
    if (paused === value || (value && !sheet.hidden)) return
    paused = value
    sheet.hidden = !value
    onPause(value)
    if (!value) return
    sheet.innerHTML = `<h2>Duraklatıldı</h2><p>Süre ${clock()} · Puan %${points()}</p><div class="pd-actions"><button type="button" class="pd-main">Devam et</button><button type="button">Deneylere dön</button></div>`
    const [go, home] = sheet.querySelectorAll('button')
    go.onclick = () => pause(false)
    home.onclick = onHome
    go.focus()
  }
  const clock = () => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
  $('nav').onclick = event => event.target.dataset.tab && show(event.target.dataset.tab)
  $('.pd-lift').onclick = () => root.classList.toggle('down')
  $('.pd-stop').onclick = () => pause()
  $('.pd-help').onclick = () => {
    show('mission')
    const box = page('mission').querySelector('.pd-hint')
    if (box) box.hidden = false
  }
  root.addEventListener('cancel', event => event.preventDefault())
  function keydown(event) {
    if (!root.open || /TEXTAREA|INPUT/.test(event.target.tagName) || document.querySelector('dialog:modal')) return
    const button = event.target.closest?.('button')
    // While the safety card stands, keys reach only the card: Enter agrees, nothing starts behind it.
    if (!sheet.hidden && sheet.querySelector('.pd-safety')) {
      if (event.code === 'Enter' || event.code === 'NumpadEnter' || event.code === 'Escape') event.preventDefault()
      if (/Enter$/.test(event.code) && !event.repeat) sheet.querySelector('.pd-actions button')?.click()
      return
    }
    if (event.code === 'Escape') {
      event.preventDefault()
      pause()
    } else if (paused) return
    else if (event.code === 'ArrowRight' || event.code === 'ArrowLeft') {
      event.preventDefault()
      onStep(event.code === 'ArrowRight' ? 1 : -1)
    } else if (event.code === 'Enter' && !button && !event.repeat) onSelect()
    else if (event.code === 'Space' && !button) {
      event.preventDefault()
      root.classList.toggle('down')
    } else if (/^Digit[1-5]$/.test(event.code)) page('mission').querySelectorAll('.pd-options button:not(:disabled)')[event.code.at(-1) - 1]?.click()
  }
  window.addEventListener('keydown', keydown)

  return {
    root,
    get paused() { return paused },
    get score() { return points() },
    open() {
      if (!root.isConnected) document.body.append(root)
      Object.assign(desk, journal ?? { id: 'free-lab', title: 'Serbest laboratuvar' })
      howTo(root)
      score = possible = seconds = reached = wrong = 0
      learned = []
      stuck = null
      rows.clear()
      drawData()
      paused = false
      sheet.hidden = true
      root.classList.remove('down')
      guessed = ended = false
      progress(0)
      drawStars()
      root.show()
      document.activeElement?.blur()
      if (journal) safetyCard(this, journal.id)
    },
    close() {
      paused = false
      desk.id = null
      root.close()
    },
    update(dt) { seconds += dt },
    get time() { return clock() },
    progress,
    /** Marks the running stage in the bar; everything before it is done. */
    stage(current) {
      reached = current
      keep()
      root.querySelectorAll('.pd-bar li').forEach((item, i) => {
        item.className = i < current ? 'done' : i === current ? 'now' : ''
        item.firstElementChild.textContent = i < current ? '✓' : i + 1
      })
    },
    /** Puts the safety goggles in front of the eyes. */
    goggles(on) { root.classList.toggle('goggled', on) },
    /** Checklist of the stage under every mission. tick() marks the next line. */
    tasks(list) {
      tasks = list
      finished = 0
      drawTasks()
    },
    tick() {
      finished++
      drawTasks()
    },
    /** Waits for the button under the mission. Resolves with the number of the pressed one. */
    choose(...labels) {
      const row = Object.assign(document.createElement('div'), { className: 'pd-row' })
      page('mission').querySelector('.pd-tasks').before(row)
      return new Promise(resolve => {
        row.append(...labels.map((label, i) => Object.assign(document.createElement('button'), { type: 'button', className: i ? 'pd-quiet' : 'pd-main', textContent: label, onclick: () => resolve(i) })))
        row.firstElementChild.focus()
      })
    },
    /** Next mission. text tells what to do, help is the hint behind "!". */
    mission(title, text, help = '') {
      hint = help
      page('mission').innerHTML = `<h2>${title}</h2><p>${text}</p>${help ? '<p class="pd-hint" hidden></p>' : ''}<ol class="pd-tasks"></ol>`
      drawTasks()
      if (help) page('mission').querySelector('.pd-hint').textContent = hint
      show('mission')
    },
    /** Runs until the right answer. Resolves with the first chosen index. open: every answer is fine (a prediction). */
    ask({ title = 'Soru', stem, options, correct, why, open = false, onWrong }) {
      page('mission').innerHTML = `<h2>${title}</h2><p>${stem}</p><div class="pd-options">${options.map((text, i) => `<button type="button"><kbd>${i + 1}</kbd>${text}</button>`).join('')}</div><p class="pd-why" hidden></p>`
      show('mission')
      root.classList.add('asking')
      const buttons = [...page('mission').querySelectorAll('.pd-options button')], note = page('mission').querySelector('.pd-why')
      let first = -1, tries = 0
      return new Promise(resolve => buttons.forEach((button, i) => {
        button.onclick = () => {
          if (first < 0) first = i
          const right = open || i === correct
          if (!open) {
            button.classList.add(right ? 'right' : 'wrong')
            note.textContent = right ? why[i] ?? why : `${why[i] ?? ''} Bir daha dene.`.trim()
            note.hidden = false
          }
          sfx(right ? 'take' : 'land')
          if (!right) {
            button.disabled = true
            tries++
            wrong++
            if (tries >= (stuck?.tries ?? 1)) stuck = { stem, tries }
            keep()
            onWrong?.()
            return
          }
          for (const other of buttons) {
            other.disabled = true
            other.hidden = other !== button
          }
          root.classList.remove('asking')
          if (open) {
            button.classList.add('picked')
            if (!guessed && /tahmin/i.test(title)) {
              guessed = true
              keep({ hypothesis: options[first], proof: '', exam: '', summary: '' })
            }
            return resolve(first)
          }
          score += POINTS[tries] ?? 2
          possible += 10
          drawStars()
          if (!learned.includes(options[correct])) learned.push(options[correct])
          keep()
          const next = Object.assign(document.createElement('button'), { type: 'button', className: 'pd-main', textContent: `Devam · +${POINTS[tries] ?? 2} puan` })
          next.onclick = () => resolve(first)
          page('mission').append(next)
          next.focus()
        }
      }))
    },
    /** Adds or replaces one row of the data table. */
    record(key, ...cells) {
      const changed = rows.get(key)?.join('|') !== cells.join('|')
      rows.set(key, cells)
      drawData()
      keep()
      if (changed && performance.now() - born > 2500) fresh(cells)
    },
    get table() { return page('data').innerHTML },
    /** Label over an object of the laboratory. x, y in pixels; null hides it. */
    tag(text, x, y, goal) {
      tag.hidden = !text
      if (!text) return
      tag.firstElementChild.textContent = text
      tag.classList.toggle('goal', goal)
      tag.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`
    },
    held(text) {
      held.hidden = !text
      held.textContent = text ? 'Elinde: ' + text : ''
    },
    /** A safe test at home. The student writes what happened now or later; the note stays on this computer. */
    home({ title, safe, steps, ask }) {
      const saved = (journal && entry(journal.id)?.note) || (() => { try { return localStorage.getItem(NOTE) ?? '' } catch { return '' } })()
      sheet.hidden = false
      sheet.innerHTML = `<h2>${title}</h2><p class="pd-safe">${safe}</p><ol>${steps.map(text => `<li>${text}</li>`).join('')}</ol><label>${ask}<textarea rows="3" maxlength="600"></textarea></label><div class="pd-actions"><button type="button" class="pd-main">Gözlemimi kaydet</button><button type="button">Sonra deneyeceğim</button></div>`
      const field = sheet.querySelector('textarea'), [save, later] = sheet.querySelectorAll('button')
      field.value = saved
      // The sheet starts at its title, also when the browser moves the focus into the field.
      sheet.scrollTop = 0
      requestAnimationFrame(() => { sheet.scrollTop = 0 })
      return new Promise(resolve => {
        save.onclick = () => {
          if (!field.value.trim()) return field.focus()
          if (journal) keep({ note: field.value.trim() })
          else try { localStorage.setItem(NOTE, field.value.trim()) } catch { /* Private mode: the note is not kept. */ }
          resolve(true)
        }
        later.onclick = () => resolve(false)
      })
    },
    /** Large sheet in the middle. buttons: [label, action] */
    sheet(html, buttons) {
      if (ended && journal) buttons = [...buttons.slice(0, 1), ['Başarı belgesi', () => openCertificate({ name: studentName(), title: journal.title, score: points(), time: clock() })], ['Deney raporu (PDF)', () => openReport(journal.id, entry(journal.id), studentName())], ['Formüller ve test', () => openStudy(journal.id)], ['Test çöz', () => location.assign('/test?deney=' + encodeURIComponent(journal.id))], ...buttons.slice(1)]
      sheet.hidden = false
      // A finished lab opens with the medal: the moment the student earned something.
      const won = ended && journal ? `<div class="pd-medal">${medal(72)}<span><b>Deney tamamlandı!</b><small>Başarı belgen hazır. İndir ya da yazdır.</small></span></div>` : ''
      sheet.innerHTML = won + html + '<div class="pd-actions"></div>'
      sheet.lastElementChild.append(...buttons.map(([label, action], i) => Object.assign(document.createElement('button'), { type: 'button', className: i ? '' : 'pd-main', textContent: label, onclick: action })))
      // The button gets the keys, but the sheet starts at its title: on a short screen focus would scroll it down.
      sheet.querySelector('button').focus({ preventScroll: true })
      sheet.scrollTop = 0
    },
    closeSheet() { sheet.hidden = true },
    /** The saved page of this experiment, to go on from where the student left. */
    get saved() { return journal ? entry(journal.id) : null },
    /** Brings back points, time, the table and the answers of a saved page. */
    resume(page) {
      ({ score = 0, possible = 0, seconds = 0, learned = [], wrong = 0, stuck = null } = page)
      reached = page.stage ?? 0
      // The first prediction of the saved page stays the hypothesis of the report.
      guessed = Boolean(page.hypothesis)
      rows.clear()
      // Pages saved before keys were kept fall back to the first cell.
      const keys = Array.isArray(page.keys) && page.keys.length === page.rows?.length ? page.keys : []
      for (const [i, row] of (page.rows ?? []).entries()) rows.set(keys[i] ?? row[0], row)
      drawData()
      drawStars()
    },
    /** Adds anything else to the page of this experiment, for example the exam result. */
    remember(patch) { keep(patch) },
    /** The end: the notebook marks the experiment as done. */
    finish() { ended = true; keep({ done: true, score: points(), time: clock() }) },
    dispose() {
      window.removeEventListener('keydown', keydown)
      root.remove()
    }
  }
}
