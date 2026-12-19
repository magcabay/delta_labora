import { sfx } from '../core/sfx.js'
import './labpad.css'

const POINTS = [10, 8, 6, 4] // For the first, second … try; every later one gets 2.
const ring = (name, label) => `<div class="lp-ring" data-ring="${name}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="15" pathLength="100"/></svg><span>${label}<b>0</b></span></div>`

/**
 * Tablet of the student: mission, theory and data, questions with points, pause and the final report.
 * It stays open for the whole experiment; the laboratory behind it can be clicked.
 */
export function createLabPad({ theory, onSelect, onStep, onPause, onHome }) {
  const root = document.createElement('dialog')
  root.className = 'lab'
  root.setAttribute('aria-label', 'Laboratuvar tableti')
  root.innerHTML = `
    <section class="labpad">
      <header>${ring('time', 'Süre')}${ring('progress', 'İlerleme')}${ring('score', 'Puan')}</header>
      <nav role="tablist"><button type="button" data-tab="mission" class="on">Görev</button><button type="button" data-tab="theory">Teori</button><button type="button" data-tab="data">Veri</button></nav>
      <div class="lp-page" data-page="mission" role="status"></div>
      <div class="lp-page" data-page="theory" hidden>${theory}</div>
      <div class="lp-page" data-page="data" hidden></div>
      <button type="button" class="lp-lift" aria-label="Tableti indir veya kaldır"><span></span></button>
    </section>
    <div class="lp-tag" hidden><span></span><kbd>Enter</kbd></div>
    <p class="lp-held" hidden></p>
    <div class="lp-tools"><button type="button" class="lp-help" title="İpucu">!</button><button type="button" class="lp-stop" title="Duraklat (Esc)"><i></i><i></i></button></div>
    <section class="lp-sheet" hidden></section>`
  const $ = selector => root.querySelector(selector), page = name => $(`[data-page="${name}"]`)
  const sheet = $('.lp-sheet'), tag = $('.lp-tag'), held = $('.lp-held')
  let score = 0, possible = 0, hint = '', paused = false, seconds = 0
  const rows = new Map()

  function show(name) {
    for (const button of root.querySelectorAll('nav button')) button.classList.toggle('on', button.dataset.tab === name)
    for (const item of root.querySelectorAll('.lp-page')) item.hidden = item.dataset.page !== name
    root.classList.remove('down')
  }
  function dial(name, text, share) {
    const item = $(`[data-ring="${name}"]`)
    item.querySelector('b').textContent = text
    item.querySelector('circle:last-child').style.strokeDasharray = `${Math.max(0, Math.min(1, share)) * 100} 100`
  }
  const points = () => possible ? Math.round(score / possible * 100) : 0
  function drawData() {
    page('data').innerHTML = rows.size
      ? `<table><thead><tr><th>Metal</th><th>Süre</th><th>Gözlem</th></tr></thead><tbody>${[...rows.values()].map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="lp-small">Pirinç tanesi kadar parça için yaklaşık süreler.</p>`
      : '<p>Henüz ölçüm yok. Deneyi yaptıkça burası kendiliğinden dolar.</p>'
  }
  function pause(value = !paused) {
    if (paused === value || (value && !sheet.hidden)) return
    paused = value
    sheet.hidden = !value
    onPause(value)
    if (!value) return
    sheet.innerHTML = `<h2>Duraklatıldı</h2><p>Süre ${clock()} · Puan %${points()}</p><div class="lp-actions"><button type="button" class="lp-main">Devam et</button><button type="button">Ana salon</button></div>`
    const [go, home] = sheet.querySelectorAll('button')
    go.onclick = () => pause(false)
    home.onclick = onHome
    go.focus()
  }
  const clock = () => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
  $('nav').onclick = event => event.target.dataset.tab && show(event.target.dataset.tab)
  $('.lp-lift').onclick = () => root.classList.toggle('down')
  $('.lp-stop').onclick = () => pause()
  $('.lp-help').onclick = () => {
    show('mission')
    const box = page('mission').querySelector('.lp-hint')
    if (box) box.hidden = false
  }
  root.addEventListener('cancel', event => event.preventDefault())
  function keydown(event) {
    if (!root.open || document.querySelector('dialog:modal')) return
    const button = event.target.closest?.('button')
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
    } else if (/^Digit[1-5]$/.test(event.code)) page('mission').querySelectorAll('.lp-options button:not(:disabled)')[event.code.at(-1) - 1]?.click()
  }
  window.addEventListener('keydown', keydown)

  return {
    root,
    get paused() { return paused },
    get score() { return points() },
    open() {
      if (!root.isConnected) document.body.append(root)
      score = possible = seconds = 0
      rows.clear()
      drawData()
      paused = false
      sheet.hidden = true
      root.classList.remove('down')
      dial('progress', '%0', 0)
      dial('score', '%0', 0)
      root.show()
      document.activeElement?.blur()
    },
    close() {
      paused = false
      root.close()
    },
    update(dt) {
      seconds += dt
      dial('time', clock(), seconds % 60 / 60)
    },
    progress(share) { dial('progress', '%' + Math.round(share * 100), share) },
    /** Next mission. text tells what to do, help is the hint behind "!". */
    mission(title, text, help = '') {
      hint = help
      page('mission').innerHTML = `<h2>${title}</h2><p>${text}</p>${help ? '<p class="lp-hint" hidden></p>' : ''}`
      if (help) page('mission').querySelector('.lp-hint').textContent = hint
      show('mission')
    },
    /** Runs until the right answer. Resolves with the first chosen index. open: every answer is fine (a prediction). */
    ask({ title = 'Soru', stem, options, correct, why, open = false }) {
      page('mission').innerHTML = `<h2>${title}</h2><p>${stem}</p><div class="lp-options">${options.map((text, i) => `<button type="button"><kbd>${i + 1}</kbd>${text}</button>`).join('')}</div><p class="lp-why" hidden></p>`
      show('mission')
      root.classList.add('asking')
      const buttons = [...page('mission').querySelectorAll('.lp-options button')], note = page('mission').querySelector('.lp-why')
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
            return
          }
          for (const other of buttons) {
            other.disabled = true
            other.hidden = other !== button
          }
          root.classList.remove('asking')
          if (open) {
            button.classList.add('picked')
            return resolve(first)
          }
          score += POINTS[tries] ?? 2
          possible += 10
          dial('score', '%' + points(), points() / 100)
          const next = Object.assign(document.createElement('button'), { type: 'button', className: 'lp-main', textContent: `Devam · +${POINTS[tries] ?? 2} puan` })
          next.onclick = () => resolve(first)
          page('mission').append(next)
          next.focus()
        }
      }))
    },
    /** Adds or replaces one row of the data table. */
    record(key, ...cells) {
      rows.set(key, cells)
      drawData()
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
    /** Large sheet in the middle. buttons: [label, action] */
    sheet(html, buttons) {
      sheet.hidden = false
      sheet.innerHTML = html + '<div class="lp-actions"></div>'
      sheet.lastElementChild.append(...buttons.map(([label, action], i) => Object.assign(document.createElement('button'), { type: 'button', className: i ? '' : 'lp-main', textContent: label, onclick: action })))
      sheet.querySelector('button').focus()
    },
    closeSheet() { sheet.hidden = true },
    dispose() {
      window.removeEventListener('keydown', keydown)
      root.remove()
    }
  }
}
