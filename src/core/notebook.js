// The pages of "Defterim": a paper notebook that lies open in front of the student. desk-book.js brings it from the bench.
import { openReport, plain } from '../chem/report.js'
import { STUDY } from '../chem/study-data.js'
import { noteOf, openPlan, openTest, studentSummary, testOf, writeNote } from '../chem/study.js'
import { desk, entries, entry } from './journal.js'
import { createSheet } from './page-turn.js'
import { sfx } from './sfx.js'
import './notebook.css'

const LINES = 24, RATIO = .72 // Ruled lines on a page; width / height, as an A5 school notebook
const TURN = 780, NARROW = 820 // ms for one sheet; px under which one page is shown at a time
const escape = text => plain(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const node = (tag, className = '', html = '') => Object.assign(document.createElement(tag), { className, innerHTML: html })
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const titleOf = (id, page) => STUDY[id]?.title ?? page?.title ?? (id === desk.id ? desk.title : id)

/** Place and size of the open book in pixels. */
export function measure() {
  const single = innerWidth < NARROW
  const height = Math.min(innerHeight - (single ? 150 : 96), 900, (single ? innerWidth - 24 : (innerWidth - 150) / 2) / RATIO)
  const lines = Math.max(12, Math.min(LINES, Math.floor(height / 23))), line = Math.floor(height / lines), tall = line * lines, width = Math.round(tall * RATIO)
  return { single, line, height: tall, width, spine: innerWidth / 2 - (single ? width / 2 : 0), top: (innerHeight - tall) / 2 + (single ? 12 : 6) }
}

/**
 * @param {(id: string) => void} go Opens an experiment
 * @param {() => string} name The student
 */
export function createNotebook(go, name) {
  const dialog = node('dialog', 'journal', `<div class="nb-book" tabindex="-1" autofocus>
      <div class="nb-cover"></div><div class="nb-side left"></div><div class="nb-side right"></div>
      <nav class="nb-tabs" aria-label="Defterin bölümleri"></nav>
      <button type="button" class="nb-turn back" aria-label="Önceki sayfa"></button><button type="button" class="nb-turn next" aria-label="Sonraki sayfa"></button>
    </div>
    <p class="nb-place" role="status"></p><button type="button" class="nb-close">Kapat</button>`)
  dialog.setAttribute('aria-label', 'Defterim')
  const $ = selector => dialog.querySelector(selector)
  const book = $('.nb-book'), left = $('.nb-side.left'), right = $('.nb-side.right'), back = $('.nb-turn.back'), next = $('.nb-turn.next')
  let size = measure(), pages = [], at = 0, active = null, turning = null, drawn = ''

  // ---- Writing the pages ----------------------------------------------------------------------
  const button = (label, action, main) => Object.assign(node('button', 'nb-btn' + (main ? ' main' : '')), { type: 'button', textContent: label, onclick: action })
  /** A new page. Returns the part of it that is written on. */
  function sheet(section, label) {
    const page = node('section', 'nb-page', '<div class="nb-text"></div>')
    pages.push(Object.assign(page, { section, label }))
    right.replaceChildren(page) // In the book, so that write() can measure it.
    return page.firstChild
  }
  /**
   * Writes the blocks one under the other and takes a new page when one is full.
   * A block is an element, or { head, row } for one row of a table. A heading (`more`) stays with the block after it.
   */
  function write(section, label, blocks) {
    let text = sheet(section, label), body = null, heading = null
    const full = () => text.scrollHeight > text.clientHeight + 1
    const table = head => (body = text.appendChild(node('table', '', `<thead>${head}</thead><tbody></tbody>`)).tBodies[0])
    for (const block of blocks.filter(Boolean)) {
      const row = block.row && node('tr', '', block.row), added = row ? body ?? table(block.head) : text
      added.append(row || block)
      if (full() && (row ? added.rows.length > 1 || heading : text.childElementCount > (heading ? 2 : 1))) {
        row ? row.remove() : block.remove()
        if (row && !added.rows.length) added.parentNode.remove()
        text = sheet(section, label)
        if (heading) text.append(heading)
        row ? table(block.head).append(row) : text.append(block)
      }
      if (!row) body = null
      heading = block.more ? block : null
    }
  }
  const heading = text => Object.assign(node('h3', '', escape(text)), { more: true })
  /** The next page is on the left, as at the start of a chapter. */
  function chapter() { if (!size.single && pages.length % 2) sheet(pages.at(-1).section, '') }

  function contents(all) {
    const list = node('ol', 'nb-list')
    for (const [id, page] of all) {
      const state = page.done ? `%${page.score ?? 0}` : page.stages ? 'sürüyor' : 'yeni', row = node('li')
      row.append(Object.assign(node('button', page.done ? 'done' : '', `<span>${escape(titleOf(id, page))}</span><i></i><b>${state}</b>`), { type: 'button', onclick: () => turnTo(place(id)) }))
      list.append(row)
    }
    write('start', 'İçindekiler', [
      node('h2', '', 'Defterim'), node('p', 'nb-soft', `${escape(name() || 'Öğrenci')} · Fen laboratuvarı`), heading('İçindekiler'),
      all.length ? list : node('p', '', 'Defterin boş. Bir deney yap; ölçümlerin, cevapların ve evde gözlemin buraya yazılır.')])
  }
  function plan() {
    const { levels, plan: steps } = studentSummary(), list = node('ol', 'nb-list plan'), row = node('p', 'nb-row')
    for (const [i, step] of steps.entries()) list.append(node('li', step.done ? 'done' : '', `<b>${i + 1}. gün</b><span>${escape(step.title)}</span>`))
    row.append(button(levels ? 'Çalışma planımı aç' : 'Seviyemi bul', () => openPlan(travel), true))
    row.firstChild.classList.add('jr-plan')
    write('start', 'Çalışma planım', [node('h2', '', 'Çalışma planım'),
      levels ? heading('Sana göre sıra') : node('p', '', 'On kısa soruyla seviyeni bul. Sonunda hangi deneyle başlayacağını gösteren bir plan çıkar. Bu bir sınav değil, not yok.'),
      levels && list, row])
  }
  function record(id, page) {
    const here = id === active, head = `<tr>${(page?.columns ?? []).map(cell => `<th>${escape(cell)}</th>`).join('')}</tr>`
    const state = !page ? '<b class="nb-open">Bu deneyi şimdi yapıyorsun</b>'
      : page.done ? `<b class="nb-done">Tamamlandı · Puan %${page.score ?? 0}${page.time ? ' · ' + escape(page.time) : ''}</b>`
        : `<b class="nb-open">${escape(page.stages?.[page.stage] ?? 'Başladın')} ${here ? 'adımındasın' : 'adımında kaldın'}</b>`
    const date = page && new Date(page.date).toLocaleDateString('tr', { day: 'numeric', month: 'long' }), actions = node('p', 'nb-row')
    if (here) actions.append(button('Deneye dön', close, true))
    if (!here || page?.done) actions.append(button(page?.done ? 'Yeniden yap' : 'Kaldığın yerden devam et', () => travel(id), !here))
    if (page) actions.append(button('Deney raporu (PDF)', () => openReport(id, entry(id), name())))
    write(id, 'Deney kaydı', [
      node('header', '', `<h2>${escape(titleOf(id, page))}</h2>${date ? `<time>${date}</time>` : ''}`), node('p', '', state),
      page?.hypothesis && node('p', '', `<u>Tahminim:</u> ${escape(page.hypothesis)}`),
      ...page?.rows?.length ? [heading('Ölçümlerim'), ...page.rows.map(row => ({ head, row: row.map(cell => `<td>${escape(cell)}</td>`).join('') }))] : [node('p', 'nb-soft', 'Henüz ölçüm yok. Ölçtükçe buraya yazılır.')],
      ...page?.learned?.length ? [heading('Kanıtladıkların'), ...page.learned.map(line => node('p', 'nb-dot', escape(line)))] : [],
      ...page?.summary ? [heading('Can’ın özeti'), ...String(page.summary).split(/\n+/).map(line => node('p', 'nb-can', escape(line)))] : [],
      ...page?.note ? [heading('Evde gözlemin'), node('p', '', escape(page.note))] : [],
      actions])
  }
  function notes(id) {
    const field = Object.assign(node('textarea'), { maxLength: 4000, spellcheck: false, value: noteOf(id), placeholder: 'Aklında kalsın istediğin her şeyi buraya yaz. Kendiliğinden kaydedilir.' })
    field.setAttribute('aria-label', 'Notlarım')
    field.oninput = () => writeNote(id, field.value)
    // Whole lines only, so the writing stays on the ruled lines.
    field.onscroll = () => { field.scrollTop = Math.round(field.scrollTop / size.line) * size.line }
    sheet(id, 'Notlarım').append(node('h2', '', 'Notlarım'), field)
  }
  function formulas(id) {
    const topic = STUDY[id], done = testOf(id), row = node('p', 'nb-row')
    row.append(button(done ? 'Testi yeniden çöz' : 'Testi çöz', () => openTest(id), true))
    write(id, 'Formüller', [node('h2', '', 'Formüller'),
      ...topic.formulas.map(([formula, text]) => node('div', 'nb-formula', `<b>${escape(formula)}</b><span>${escape(text)}</span>`)),
      heading('Magenta testi'), node('p', '', `${topic.questions.length} soru · ${escape(topic.topic)}${done ? ` · Son sonucun ${done.right}/${done.total}` : ''}`), row,
      heading('Kullandığın beceriler'), node('p', '', topic.skills.map(escape).join(', '))])
  }

  /** First page of an experiment, or of one of its parts. */
  const place = (id, label) => Math.max(0, pages.findIndex(page => page.section === id && (!label || page.label === label)))
  function build() {
    size = measure()
    drawn = innerWidth + 'x' + innerHeight
    for (const key of ['line', 'height', 'width']) dialog.style.setProperty('--' + key, size[key] + 'px')
    dialog.classList.toggle('single', size.single)
    Object.assign(book.style, { left: size.spine - (size.single ? 0 : size.width) + 'px', top: size.top + 'px' })
    pages = []
    let all = entries()
    if (active) all = [[active, entry(active) ?? {}], ...all.filter(([id]) => id !== active)]
    contents(all)
    plan()
    for (const [id] of all) {
      chapter()
      record(id, entry(id))
      notes(id)
      if (STUDY[id]) formulas(id)
    }
    chapter()
    pages.forEach((page, i) => {
      if (!size.single && i % 2 === 0) page.classList.add('left')
      page.append(node('footer', '', String(i + 1)))
    })
  }

  // ---- Turning --------------------------------------------------------------------------------
  const step = () => size.single ? 1 : 2
  const spread = i => size.single ? i : i - i % 2
  /** The left and the right page of the book when it is open at `i`. */
  const sides = i => size.single ? [null, pages[i]] : [pages[i], pages[i + 1]]
  const lay = (page, side) => side.replaceChildren(...page ? [page] : [])
  function draw() {
    const [first, second] = sides(at), shown = [first, second].filter(Boolean)
    lay(first, left)
    lay(second, right)
    back.hidden = at === 0
    next.hidden = at + step() >= pages.length
    // Paper flags on the edge: the parts of the experiment on the open page, or of the one on the bench.
    const id = pages[at].section === 'start' ? active : pages[at].section, focused = $('.nb-tabs').contains(document.activeElement) && document.activeElement.textContent
    const flags = [['start', '', 'İçindekiler'], ...['Deney kaydı', 'Notlarım', 'Formüller'].filter(label => pages.some(page => page.section === id && page.label === label)).map(label => [id, label, label])]
    $('.nb-tabs').replaceChildren(...flags.map(([part, label, text]) => {
      const flag = Object.assign(node('button', '', `<span>${text}</span>`), { type: 'button', onclick: () => turnTo(place(part, label)) })
      if (shown.some(page => page.section === part && (!label || page.label === label))) flag.setAttribute('aria-current', 'page')
      return flag
    }))
    if (focused) [...$('.nb-tabs').children].find(flag => flag.textContent === focused)?.focus()
    $('.nb-place').textContent = `Sayfa ${size.single ? at + 1 : `${at + 1}–${at + 2}`} / ${pages.length}`
  }
  /** Lifts the sheet between the open pages and those at `to`. */
  function lift(to) {
    const forward = to > at, low = sides(Math.min(at, to)), high = sides(Math.max(at, to))
    const paper = createSheet(book, { front: low[1], back: high[0] ?? node('section', 'nb-page left'), width: size.width, height: size.height, spine: size.single ? 0 : size.width })
    lay(low[0], left)
    lay(high[1], right)
    book.classList.add('turning')
    turning = { to, forward, paper, t: forward ? 0 : 1 }
    paper.set(turning.t)
    return turning
  }
  /** Lets the lifted sheet fall: on the new side, or back. */
  function settle(done) {
    const mine = turning, { to, paper, forward, t: from } = mine, end = done === forward ? 1 : 0, start = performance.now(), time = Math.max(180, TURN * Math.abs(end - from))
    sfx('page')
    const frame = now => {
      if (turning !== mine) return
      const k = Math.min(1, Math.max(0, (now - start) / time)), e = from > 0 && from < 1 ? 1 - (1 - k) ** 2 : k * k * (3 - 2 * k)
      paper.set(from + (end - from) * e)
      if (k < 1) return requestAnimationFrame(frame)
      drop()
      if (done) at = to
      draw()
    }
    requestAnimationFrame(frame)
  }
  function drop() {
    turning?.paper.remove()
    turning = null
    book.classList.remove('turning')
  }
  function turnTo(index) {
    const to = spread(index)
    if (turning || to === at || to < 0 || to >= pages.length) return
    if (calm()) { at = to; return draw() }
    lift(to)
    settle(true)
  }

  // A corner can be clicked or pulled: the sheet follows the hand, and falls to the nearer side when it is let go.
  for (const [corner, way] of [[back, -1], [next, 1]]) {
    let drag = null, pulled = false
    corner.onpointerdown = event => {
      pulled = false
      if (turning || event.button) return
      drag = { x: event.clientX, sheet: null }
      corner.setPointerCapture(event.pointerId)
    }
    corner.onpointermove = event => {
      if (!drag || calm() || (!pulled && Math.abs(event.clientX - drag.x) < 6)) return
      pulled = true
      drag.sheet ??= lift(at + way * step())
      if (turning !== drag.sheet) return
      turning.t = Math.acos(Math.max(-1, Math.min(1, (event.clientX - size.spine) / size.width))) / Math.PI
      turning.paper.set(turning.t)
    }
    corner.onpointerup = corner.onpointercancel = event => {
      const held = drag?.sheet
      drag = null
      if (held && turning === held) settle(event.type === 'pointerup' && (held.forward ? held.t > .3 : held.t < .7))
    }
    corner.onclick = () => { if (!pulled) turnTo(at + way * step()); pulled = false }
  }

  // ---- Opening and closing --------------------------------------------------------------------
  const close = () => dialog.close()
  function travel(id) {
    dialog.close()
    go(id)
  }
  $('.nb-close').onclick = close
  // A click beside the book puts it back.
  dialog.addEventListener('click', event => { if (event.target === dialog) close() })
  dialog.addEventListener('close', drop)
  dialog.addEventListener('keydown', event => {
    event.stopPropagation() // Letters in the notes are not keys of the laboratory.
    if (event.target.tagName === 'TEXTAREA') return
    const way = { ArrowLeft: -1, ArrowRight: 1, PageUp: -1, PageDown: 1 }[event.code]
    if (!way) return
    event.preventDefault()
    turnTo(at + way * step())
  })
  /** Writes the book again and stays at the same place. */
  function again() {
    const { section, label } = pages[at]
    drop()
    build()
    at = spread(place(section, label))
    draw()
  }
  window.addEventListener('resize', () => {
    // The keyboard of a phone changes the height while the student writes: the page must not jump then.
    if (dialog.open && drawn !== innerWidth + 'x' + innerHeight && document.activeElement?.tagName !== 'TEXTAREA') again()
  })
  // A test or the plan was open over the book: its result belongs on the page.
  document.addEventListener('close', event => { if (dialog.open && event.target.matches?.('dialog.study')) again() }, true)

  return {
    dialog,
    /**
     * @param {string|null} id Experiment on the bench
     * @param {boolean} carried true when the book of the room has just come to this place
     */
    open(id, carried) {
      if (dialog.open) return
      active = id
      if (!dialog.isConnected) document.body.append(dialog)
      dialog.classList.toggle('carried', carried)
      dialog.showModal()
      build()
      at = active ? spread(place(active)) : 0
      draw()
      book.focus({ preventScroll: true })
    }
  }
}
