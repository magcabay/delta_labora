// Pages of the student. Every number is counted from saved work; without work the page says so.
import { openPlan, openStudy, studentSummary } from '../chem/study.js'
import { LEVELS } from '../chem/study-plan.js'
import { openReport } from '../chem/report.js'
import { entry, save } from '../core/journal.js'
import { CARDS } from '../teacher/questions.js'
import { card, liveCards } from './cards.js'
import { READY, findPage } from './catalog-data.js'
import { darkTheme, escape, icon, modal, motionOff, setMotion, setTheme, toast } from './dom.js'
import { firstAndNow } from './first.js'
import { studyOf } from './learning.js'
import { addIdea, badges, clear, ideas, pageId, removeIdea, snapshot } from './progress.js'
import { day, spent, summary } from './report.js'
import { href } from './router.js'
import { empty, folder, folderPath, frame, pagePath, pill, table, tag, thing, views } from './workspace.js'

/** Adults have their own panel. */
const elsewhere = ({ account: { user } }) => user?.role === 'teacher' ? { redirect: '/ogretmen' } : user?.role === 'parent' ? { redirect: '/veli' } : null

const badgeRow = badge => `<li class="badge${badge.won ? ' won' : ''}"><span class="badge-icon">${icon(badge.icon, 24)}</span><div><h3>${badge.title}</h3><p>${badge.text}</p>${badge.won ? `<span class="lb-state done">${icon('done', 16)}Kazanıldı</span>` : `<i class="lb-bar"><i style="--share:${badge.have / badge.need}"></i></i><small>${badge.have}/${badge.need}</small>`}</div></li>`

/** Opens a page of the notebook (src/chem/study.js) in the laboratory. */
const visit = app => page => { const choice = findPage(page); if (choice) app.start(choice.id) }
/** Level test, study plan and formula windows. The page is drawn again when the window closes. */
function study(app, open) {
  open()
  document.querySelector('dialog.study')?.addEventListener('close', () => { app.account.push(); if (document.body.classList.contains('on-site')) app.refresh() }, { once: true })
}
/** Returns the cleanup: root is the page box that every page shares, so its listener has to go when the page goes. */
function live(root, app) {
  // Taking a heart off removes the card from Favorilerim.
  const stop = liveCards(root, app, (id, on) => { if (!on) root.querySelector(`.lb-grid [data-id="${id}"]`)?.remove() })
  for (const row of root.querySelectorAll('a[data-start]')) row.addEventListener('click', event => event.preventDefault())
  for (const button of root.querySelectorAll('[data-plan]')) button.onclick = () => study(app, () => openPlan(visit(app)))
  for (const button of root.querySelectorAll('[data-study]')) button.onclick = () => study(app, () => openStudy(button.dataset.study))
  return stop
}

/** Skills or courses with a bar: how many of their experiments are finished. */
export const skillList = skills => `<ul class="skills">${skills.map(({ name, items, done, share = done / items.length }) => `<li><span>${escape(name)}</span><i class="lb-bar"><i style="--share:${share}"></i></i><small>${done}/${items.length}</small></li>`).join('')}</ul>`
export const MAARIF = '<p class="source">Beceri adları Maarif Modeli listesinden. Eşleştirme Labora ekibinin, Bakanlık onayı değildir.</p>'
export const levelList = levels => `<ul class="levels">${Object.entries(levels).map(([name, level]) => `<li><span>${escape(name)}</span><i data-level="${level}" aria-hidden="true"><u></u><u></u><u></u></i><b>${LEVELS[level]}</b></li>`).join('')}</ul>`

/** Experiments that the student's teachers gave to the class. */
const tasksOf = (user, list) => (user?.watchers ?? []).flatMap(({ name, tasks = [] }) => tasks.map(({ id }) => ({ teacher: name, item: list.find(item => item.id === id) }))).filter(({ item }) => item)

export const factRow = facts => `<dl class="facts no-print">${facts.map(([image, value, text]) => `<div>${icon(image, 20)}<dt>${text}</dt><dd>${value}</dd></div>`).join('')}</dl>`
const GO = { open: 'Devam et', done: 'Yeniden yap', new: 'Başla' }
const startButton = item => `<button type="button" class="lb-btn small ghost" data-start="${item.id}" aria-label="${escape(item.title)}: ${GO[item.state.status]}">${GO[item.state.status]}</button>`
const scoreOf = ({ score }) => score === undefined ? '–' : `%${score}`
const stepOf = page => ({ status: page.done ? 'done' : 'open', note: `${page.stages[page.stage] ?? 'Başlangıç'} adımında` })
/** Where an experiment leads: to its page in the notebook, or to its introduction. */
const pathOf = (item, pages) => pages.some(({ key }) => key === pageId(item)) ? pagePath(item) : '/deney/' + item.id

/** The first page after signing in: what is open now, the numbers, the course folders and the latest pages. */
export function panel(app) {
  const away = elsewhere(app)
  if (away) return away
  const data = snapshot(), { list, done, open, pages, next, courses, average, seconds } = summary(data), { user } = app.account, { plan } = studentSummary(), all = badges(READY, data)
  const today = plan.find(step => !step.done), now = open[0] ?? (today && list.find(item => pageId(item) === today.id)) ?? next[0], given = tasksOf(user, list).filter(({ item }) => item.state.status !== 'done'), from = open[0] && given.find(({ item }) => item === open[0])?.teacher, tasks = given.filter(({ item }) => item !== open[0]), favorites = list.filter(item => item.favorite)
  return {
    html: frame(user, '/panel', `<div class="page-head"><h1>Panelim</h1></div>
      ${user ? '' : `<p class="lb-note">${icon('info', 18)}<span>Çalışman yalnız bu bilgisayarda. <a href="${href('/kayit')}">Hesap aç</a></span></p>`}
      ${now ? `<section class="now"><img src="${now.image}" alt=""><div><small>${open[0] ? 'Kaldığın yer' : 'Sıradaki deney'}${from ? ` · ${escape(from)} verdi` : ''}</small><h2>${escape(now.title)}</h2></div>${open[0] ? `<span class="now-step">${escape(now.state.note)}<i class="lb-bar"><i style="--share:${now.state.share}"></i></i></span>` : ''}<button type="button" class="lb-btn" data-start="${now.id}">${GO[now.state.status]} ${icon('right', 18)}</button></section>` : ''}
      ${open.length > 1 ? `<section><h2>Yarım kalan deneylerim</h2><div class="rows">${open.slice(1).map(item => `<a class="row" href="${href('/laboratuvar/' + item.id)}" data-start="${item.id}"><img src="${item.image}" alt=""><span><strong>${escape(item.title)}</strong><small>${escape(item.subject)}</small></span>${pill(item.state)}${icon('next')}</a>`).join('')}</div></section>` : ''}
      ${favorites.length ? `<section><h2>Favorilerim</h2><div class="lb-grid">${favorites.map(item => card(item)).join('')}</div></section>` : ''}
      ${tasks.length ? `<section><h2>Öğretmenimden</h2><div class="rows">${tasks.map(({ teacher, item }) => `<a class="row" href="${href('/deney/' + item.id)}"><img src="${item.image}" alt=""><span><strong>${escape(item.title)}</strong><small>${escape(teacher)}</small></span>${pill(item.state)}${icon('next')}</a>`).join('')}</div></section>` : ''}
      ${factRow([['done', `${done.length}/${list.length}`, 'Deney'], ['target', average === null ? '–' : `%${average}`, 'Ortalama'], ['clock', spent(seconds), 'Süre'], ['trophy', `${all.filter(({ won }) => won).length}/${all.length}`, 'Rozet']])}
      <section><h2>Kurslarım</h2><div class="folders">${courses.map(course => folder({ ...course, path: folderPath(course) })).join('')}</div></section>
      ${pages.length ? `<section><h2>Son sayfalar</h2>${pageTable(pages.slice(0, 4))}</section>` : ''}`),
    mount: root => live(root, app)
  }
}

const pageTable = pages => table(['Sayfa', 'Ders', 'Durum', 'Puan', 'Tarih'], pages.map(page => [
  `<a class="thing" href="${href('/defterim/' + encodeURIComponent(page.key))}">${page.choice ? `<img src="${page.choice.image}" alt="">` : icon('file')}<strong>${escape(page.choice?.title ?? page.title)}</strong></a>`,
  page.choice ? tag(page.choice.subject) : '–', pill(stepOf(page)), page.done ? scoreOf(page) : '–', day(page.date)]))

/** Every page of the notebook, newest first. */
export function notebook(app) {
  const away = elsewhere(app)
  if (away) return away
  const { pages } = summary(snapshot())
  return {
    html: frame(app.account.user, '/defterim', `<div class="page-head"><h1>Defterim</h1>${pages.length ? `<b class="count">${pages.length} sayfa</b>` : ''}</div>
      ${pages.length ? pageTable(pages) : empty('notebook', 'Defterin boş', 'Yaptığın her deney burada bir sayfa olur.')}`)
  }
}

/** One page of the notebook: properties, measurements, proofs and the note from home. */
export function sheet(app, { key }) {
  const away = elsewhere(app)
  if (away) return away
  const page = summary(snapshot()).pages.find(page => page.key === key), { user } = app.account
  if (!page) return { crumbs: [['/defterim', 'Defterim'], ['', 'Sayfa yok']], html: frame(user, '/defterim', `<h1 class="lb-sr">Sayfa yok</h1>${empty('file', 'Bu sayfa henüz yok', 'Deneyi yapınca sayfası açılır.', `<a class="lb-btn" href="${href('/defterim')}">Defterime dön</a>`)}`) }
  const { choice } = page, topic = choice && studyOf(choice), title = choice?.title ?? (page.title || 'Deney'), test = studentSummary().tests.find(({ id }) => id === key)
  const facts = [['Durum', pill(stepOf(page))], choice && ['Ders', tag(choice.subject)], topic && ['Konu', escape(topic.topic)], topic && ['Beceri', topic.skills.map(skill => `<span class="tag">${escape(skill)}</span>`).join('')],
    page.done && page.score !== undefined && ['Puan', `%${page.score}`], page.exam && ['Sınav', escape(page.exam)], test && ['Test', `${test.right}/${test.total}`], page.time && ['Süre', escape(page.time)], ['Tarih', day(page.date)]].filter(Boolean)
  return {
    crumbs: [['/defterim', 'Defterim'], ['', title]],
    html: frame(user, '/defterim', `<article class="sheet">${choice ? `<img class="sheet-cover" src="${choice.image}" alt="">` : ''}
      <header><h1>${escape(title)}</h1><div class="lb-row no-print">${choice ? `<button type="button" class="lb-btn small" data-start="${choice.id}">${page.done ? 'Yeniden yap' : 'Devam et'}</button>` : ''}${topic ? `<button type="button" class="lb-btn small ghost" data-study="${escape(key)}">${icon('book', 18)}Formüller ve test</button>` : ''}${choice ? `<button type="button" class="lb-btn small ghost" data-report="${escape(key)}">${icon('file', 18)}Rapor</button>` : ''}<button type="button" class="lb-btn small ghost" data-print aria-label="Sayfayı yazdır">${icon('print', 18)}</button></div></header>
      <dl class="props">${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
      ${page.rows.length ? `<section><h2>Ölçümlerim</h2><div class="scroll"><table class="db plain"><thead><tr>${page.columns.map(name => `<th>${escape(name)}</th>`).join('')}</tr></thead><tbody>${page.rows.map(row => `<tr>${row.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>` : ''}
      ${page.learned.length ? `<section><h2>Kanıtladıklarım</h2><ul class="ticks">${page.learned.map(line => `<li>${icon('check', 18)}${escape(line)}</li>`).join('')}</ul></section>` : ''}
      <section><form class="home-note"><h2><label for="note">Evde gözlemim</label></h2><textarea id="note" rows="3" maxlength="1200" placeholder="Evde ne denedin, ne gördün?">${escape(page.note)}</textarea><button class="lb-btn ghost small">Notu kaydet</button></form></section></article>`),
    mount(root) {
      const stop = live(root, app)
      root.querySelector('[data-report]')?.addEventListener('click', () => openReport(key, entry(key), app.store.name))
      root.querySelector('[data-print]').onclick = () => print()
      root.querySelector('.home-note').onsubmit = event => {
        event.preventDefault()
        save(key, { note: root.querySelector('#note').value.trim() })
        app.account.push()
        toast('Notun deftere yazıldı.')
      }
      return stop
    }
  }
}

/** Courses as folders: by lesson, or by the skill of the Maarif model. An open folder lists its experiments. */
export function courses(app, { query }) {
  const away = elsewhere(app)
  if (away) return away
  const { courses, skills, pages } = summary(snapshot()), { user } = app.account, { tests } = studentSummary()
  const skill = skills.find(({ name }) => name === query.get('beceri')), course = courses.find(({ subject }) => subject === query.get('ders')), opened = course ?? skill
  if (opened) return {
    crumbs: [[course ? '/kurslarim' : '/kurslarim?gore=beceri', 'Kurslarım'], ['', opened.name]],
    html: frame(user, course ? folderPath(course) : '/kurslarim', `<div class="page-head"><h1>${escape(opened.name)}</h1><b class="count">${opened.done}/${opened.items.length}</b></div>
      ${table(['Deney', 'Konu', 'Durum', 'Puan', 'Test', ''], opened.items.map(item => {
        const topic = studyOf(item), test = tests.find(({ id }) => id === pageId(item))
        return [thing(pathOf(item, pages), item.image, item.title), topic ? escape(topic.topic) : '–', pill(item.state), item.state.status === 'done' ? scoreOf(item.state) : '–',
          topic ? `<button type="button" class="lb-link" data-study="${pageId(item)}" aria-label="${escape(item.title)}: formüller ve test">${test ? `${test.right}/${test.total}` : 'Çöz'}</button>` : '–', startButton(item)]
      }))}`),
    mount: root => live(root, app)
  }
  const bySkill = query.get('gore') === 'beceri'
  return {
    html: frame(user, '/kurslarim', `<div class="page-head"><h1>Kurslarım</h1></div>
      ${views('Sıralama', [['ders', '/kurslarim', 'folder', 'Ders'], ['beceri', '/kurslarim?gore=beceri', 'target', 'Maarif becerisi']], bySkill ? 'beceri' : 'ders')}
      <div class="folders big">${bySkill ? skills.map(skill => folder({ ...skill, path: '/kurslarim?beceri=' + encodeURIComponent(skill.name) })).join('') : courses.map(course => folder({ ...course, path: folderPath(course) })).join('')}</div>${bySkill ? MAARIF : ''}`)
  }
}

function ideaList() {
  const list = ideas()
  return list.length ? `<ul class="ideas">${list.slice().reverse().map(({ id, name, question, how, date }) => `<li><div><h3>${escape(name)}</h3><p>${escape(question)}</p>${how ? `<p class="idea-how">${escape(how)}</p>` : ''}<small>${day(date)}</small></div><button type="button" class="lb-iconbtn" data-drop="${escape(id)}" aria-label="${escape(name)} önerisini sil">${icon('trash', 18)}</button></li>`).join('')}</ul>` : empty('idea', 'Henüz fikir yok', 'İlk sorunu yaz.')
}

/** Every experiment of the student as a board or a table, and the student's own ideas. */
export function experiments(app, { query }) {
  const away = elsewhere(app)
  if (away) return away
  const { list, done, open, pages } = summary(snapshot()), hearts = list.filter(({ favorite }) => favorite), fresh = list.filter(({ state }) => state.status === 'new')
  const tabs = [['pano', '/deneylerim', 'board', 'Pano'], ['tablo', '/deneylerim?gorunum=tablo', 'table', 'Tablo'], ['favori', '/deneylerim?gorunum=favori', 'heart', 'Favoriler', hearts.length], ['fikir', '/deneylerim?gorunum=fikir', 'idea', 'Fikirlerim', ideas().length]]
  const at = tabs.find(([id]) => id === query.get('gorunum'))?.[0] ?? 'pano'
  const ticket = item => `<li><a class="ticket" href="${href(pathOf(item, pages))}"><img src="${item.image}" alt="" loading="lazy"><strong>${escape(item.title)}</strong><span>${tag(item.subject)}<small>${item.state.status === 'done' ? scoreOf(item.state) : item.state.status === 'open' ? escape(item.state.note) : `${item.minutes} dk`}</small></span></a></li>`
  const grid = items => table(['Deney', 'Ders', 'Durum', 'Puan', 'Süre', ''], items.map(item => [thing(pathOf(item, pages), item.image, item.title), tag(item.subject), pill(item.state), item.state.status === 'done' ? scoreOf(item.state) : '–', `${item.minutes} dk`, startButton(item)]))
  const inside = {
    pano: () => `<div class="board">${[['new', 'Başlamadı', fresh], ['open', 'Devam ediyor', open], ['done', 'Tamamlandı', done]].map(([status, text, items]) => `<section><h2><span class="pill" data-s="${status}">${text}</span><small>${items.length}</small></h2><ul>${items.map(ticket).join('')}</ul></section>`).join('')}</div>`,
    tablo: () => grid(list),
    favori: () => hearts.length ? grid(hearts) : empty('heart', 'Favorin yok', 'Bir deneyin kalbine bas.', `<a class="lb-btn small" href="${href('/deneyler')}">Deney bul</a>`),
    fikir: () => `<section class="idea" id="oneri"><div class="idea-list"></div>
        <form novalidate><div class="lb-field"><label for="i-name">Deneyin adı</label><div class="lb-input"><input id="i-name" name="name" maxlength="60"></div></div>
          <div class="lb-field"><label for="i-question">Neyi merak ediyorsun?</label><div class="lb-input"><textarea id="i-question" name="question" rows="2" maxlength="300"></textarea></div></div>
          <div class="lb-field"><label for="i-how">Nasıl denerdin? <span>(isteğe bağlı)</span></label><div class="lb-input"><textarea id="i-how" name="how" rows="3" maxlength="600"></textarea></div></div>
          <p class="lb-error" role="alert"></p><button class="lb-btn">Kaydet</button></form></section>`
  }[at]()
  return {
    html: frame(app.account.user, '/deneylerim', `<div class="page-head"><h1>Deneylerim</h1></div>${views('Görünüm', tabs, at)}${inside}`),
    mount(root) {
      const stop = live(root, app)
      const box = root.querySelector('.idea-list'), form = root.querySelector('.idea form')
      if (!form) return stop
      const error = form.querySelector('.lb-error')
      const draw = () => {
        box.innerHTML = ideaList()
        for (const button of box.querySelectorAll('[data-drop]')) button.onclick = () => { removeIdea(button.dataset.drop); app.account.push(); draw() }
      }
      draw()
      form.onsubmit = event => {
        event.preventDefault()
        const { name, question, how } = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]))
        if (!name || !question) {
          error.textContent = name ? 'Merak ettiğin soruyu yaz.' : 'Deneyine bir ad ver.'
          return form.elements[name ? 'question' : 'name'].focus()
        }
        error.textContent = ''
        addIdea({ name, question, how })
        app.account.push()
        form.reset()
        draw()
        toast('Önerin kaydedildi.')
      }
      return stop
    }
  }
}

const progressViews = at => views('İlerleme', [['sayilar', '/ilerlemem', 'trend', 'Dersler ve beceriler'], ['rozetler', '/basarilarim', 'trophy', 'Rozetler ve kartlar']], at)

/** Progress of the student: lessons, skills, levels and tests. */
export function progress(app) {
  const away = elsewhere(app)
  if (away) return away
  const { courses, skills, pages } = summary(snapshot()), { levels, tests } = studentSummary()
  return {
    html: frame(app.account.user, '/ilerlemem', `<div class="page-head"><h1>İlerlemem</h1></div>${progressViews('sayilar')}
      <div class="tiles"><section class="tile"><h2>Dersler</h2>${skillList(courses)}</section>
        <section class="tile"><h2>Seviyem</h2>${levels ? levelList(levels) : '<p>On kısa soru, not yok.</p>'}<button type="button" class="lb-btn small ghost" data-plan>${levels ? 'Çalışma planım' : 'Seviye testine başla'}</button></section>
        <section class="tile"><h2>Maarif becerileri</h2>${skillList(skills.slice(0, 6))}${MAARIF}</section>
        <section class="tile"><h2>Testler</h2>${tests.length ? `<ul class="results">${tests.map(({ id, title, right, total }) => `<li><span>${escape(title)}</span><b>${right}/${total}</b><button type="button" class="lb-link" data-study="${id}" aria-label="${escape(title)}: formüller ve test">Aç</button></li>`).join('')}</ul>` : empty('book', 'Henüz test yok', 'Testler ders klasörlerinde.')}</section></div>
      ${firstAndNow(pages)}`),
    mount: root => live(root, app)
  }
}

export function badgesPage(app) {
  const away = elsewhere(app)
  if (away) return away
  const data = snapshot(), all = badges(READY, data), won = all.filter(badge => badge.won), cards = Object.values(CARDS).map(item => ({ ...item, won: data.profile.cards?.includes(item.id) }))
  return {
    html: frame(app.account.user, '/ilerlemem', `<div class="page-head"><h1>İlerlemem</h1><b class="count">${won.length}/${all.length} rozet</b></div>${progressViews('rozetler')}
      <ul class="badges">${all.map(badgeRow).join('')}</ul>
      <section><h2>Kanıt kartları</h2>
        <ul class="proofs">${cards.map(item => `<li class="${item.won ? 'won' : ''}"><h3>${escape(item.title)}</h3>${item.won ? `<b>${escape(item.formula)}</b><p>${escape(item.truth)}</p><small>${escape(item.life)}</small>` : `<p class="myth">Can diyor ki: “${escape(item.myth)}”</p><small>${icon('lock', 16)}Aksini kanıtla, kartı kazan.</small>`}</li>`).join('')}</ul></section>`)
  }
}

/** Asks before something that cannot be taken back. */
function confirm({ title, text, action, field = '' }, run) {
  const dialog = modal(`<form class="lb-name"><h2>${title}</h2><p>${text}</p>${field}<p class="lb-error" role="alert"></p><div class="lb-row"><button class="lb-btn danger">${action}</button><button type="button" class="lb-btn ghost" data-no>Vazgeç</button></div></form>`, { label: title })
  dialog.querySelector('[data-no]').onclick = () => dialog.close()
  dialog.querySelector('form').onsubmit = async event => {
    event.preventDefault()
    const error = await run(new FormData(event.target))
    if (error) dialog.querySelector('.lb-error').textContent = error
    else dialog.close()
  }
}

export function profile(app) {
  const { user, available } = app.account, student = !user || user.role === 'student', role = { student: 'Öğrenci', teacher: 'Öğretmen', parent: 'Veli' }[user?.role]
  const name = user?.name || app.store.name || 'Misafir', data = snapshot(), { list, done, average } = summary(data), all = badges(READY, data), won = all.filter(badge => badge.won)
  const inside = `<header class="me"><b class="face" aria-hidden="true">${escape(name.trim()[0]?.toLocaleUpperCase('tr') ?? '')}</b><div><h1>${escape(name)}</h1><p>${user ? [role, user.grade && `${escape(user.grade)}. sınıf`, escape(user.email)].filter(Boolean).join(' · ') : 'Misafir'}</p>
      ${student && won.length ? `<ul aria-label="Rozetlerim">${won.map(badge => `<li>${icon(badge.icon, 16)}${badge.title}</li>`).join('')}</ul>` : ''}</div>
      ${student ? `<dl>${[[`${done.length}/${list.length}`, 'Deney'], [average === null ? '–' : `%${average}`, 'Ortalama'], [`${won.length}/${all.length}`, 'Rozet']].map(([value, text]) => `<div><dd>${value}</dd><dt>${text}</dt></div>`).join('')}</dl>` : ''}</header>
    <section class="set"><div><h2>Bilgilerin</h2><p>${student ? 'Can deneylerde seninle bu adla konuşur.' : 'Öğrencilerin seni bu adla görür.'}</p></div>
      <form data-form="name"><div class="lb-field"><label for="p-name">Ad</label><div class="lb-input"><input id="p-name" name="name" maxlength="40" autocomplete="given-name" value="${escape(user?.name || app.store.name)}"></div></div>
        ${user?.role === 'student' ? `<div class="lb-field"><label for="p-grade">Sınıf</label><div class="lb-input"><select id="p-grade" name="grade"><option value="">Belirtilmedi</option>${[5, 6, 7, 8, 9, 10, 11, 12].map(grade => `<option value="${grade}"${String(user.grade) === String(grade) ? ' selected' : ''}>${grade}. sınıf</option>`).join('')}</select></div></div>` : ''}
        <p class="lb-error" role="alert"></p><button class="lb-btn">Kaydet</button></form></section>
    ${user?.role === 'student' ? `<section class="set"><div><h2>Öğretmenim ve velim</h2><p>Sana verdikleri 6 karakterlik kodu yazarsan deneylerini, takıldığın yeri, puanını, test sonuçlarını ve ev gözlemlerini görürler. İstediğin an kaldırırsın.</p></div>
      <div><form data-form="follow" class="inline"><div class="lb-field"><label for="p-code">Kod</label><div class="lb-input"><input id="p-code" name="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"></div></div><button class="lb-btn ghost">Bağlan</button></form><p class="lb-error" data-follow role="alert"></p>
        ${user.watchers.length ? `<ul class="watchers">${user.watchers.map(({ id, name, role }) => `<li>${icon(role === 'teacher' ? 'book' : 'users')}<span><strong>${escape(name)}</strong><small>${role === 'teacher' ? 'Öğretmen' : 'Veli'}</small></span><button type="button" class="lb-btn ghost small" data-unfollow="${escape(id)}">Kaldır</button></li>`).join('')}</ul>` : '<p class="quiet">Şu an çalışmanı kimse görmüyor.</p>'}</div></section>` : ''}
    <section class="set"><div><h2>Görünüm</h2></div><div><button type="button" class="lb-switch" role="switch" data-theme aria-checked="${darkTheme()}"><i></i>Koyu tema</button></div></section>
    <section class="set"><div><h2>Hareket</h2><p>Animasyonları, otomatik kaydırmayı ve deneylerdeki sarsıntıyı durdurur.</p></div><div><button type="button" class="lb-switch" role="switch" data-motion aria-checked="${motionOff()}"><i></i>Animasyonları durdur</button></div></section>
    ${user ? '' : `<section class="set"><div><h2>Hesap</h2><p>Hesap açarsan bu bilgisayardaki çalışman hesabına taşınır ve başka bilgisayarda da açılır.</p></div><div class="lb-row">${available === false ? '<p class="quiet">Üyelik sunucusu şu an kapalı.</p>' : `<a class="lb-btn" href="${href('/kayit')}">Hesap aç</a><a class="lb-btn ghost" href="${href('/giris')}">Giriş yap</a>`}</div></section>`}
    <section class="set"><div><h2>Verilerim</h2><p>Nasıl saklandığını <a href="${href('/gizlilik')}">gizlilik politikasında</a> oku.</p></div><div class="lb-row">
      ${student && !user?.demo ? `<button type="button" class="lb-btn ghost" data-reset>${icon('reset')}İlerlememi sıfırla</button>` : ''}${user && !user.demo ? `<button type="button" class="lb-btn ghost danger" data-remove>${icon('trash')}Hesabımı sil</button>` : ''}</div></section>`
  return {
    html: frame(user, '/profil', inside),
    mount(root) {
      const $ = selector => root.querySelector(selector), words = { 0: 'Sunucuya ulaşılamadı.' }
      $('[data-form=name]').onsubmit = async event => {
        event.preventDefault()
        const form = event.target, values = Object.fromEntries(new FormData(form)), error = form.querySelector('.lb-error')
        values.name = values.name.trim()
        if (values.name.length < 2) return void (error.textContent = 'Adını yaz (en az 2 harf).')
        error.textContent = ''
        if (!user) app.store.set({ name: values.name })
        else {
          const { ok, status, data } = await app.account.update(values)
          if (!ok) return void (error.textContent = words[status] ?? data.error)
        }
        toast('Bilgilerin kaydedildi.')
      }
      const follow = $('[data-form=follow]')
      if (follow) {
        follow.onsubmit = async event => {
          event.preventDefault()
          const { ok, status, data } = await app.account.call('follow', { code: follow.elements.code.value })
          if (!ok) return void ($('[data-follow]').textContent = words[status] ?? data.error)
          toast('Bağlandınız.')
          app.account.init()
        }
        for (const button of root.querySelectorAll('[data-unfollow]')) button.onclick = async () => {
          const { ok } = await app.account.call('unfollow', { id: button.dataset.unfollow })
          toast(ok ? 'Bağlantı kaldırıldı.' : 'Kaldırılamadı. Yeniden dene.', ok ? 'ok' : 'error')
          if (ok) app.account.init()
        }
      }
      const motion = $('[data-motion]'), drawMotion = () => motion.setAttribute('aria-checked', motionOff())
      motion.onclick = () => setMotion(motionOff())
      window.addEventListener('labora:motion', drawMotion)
      const theme = $('[data-theme]'), drawTheme = () => theme.setAttribute('aria-checked', darkTheme())
      theme.onclick = () => setTheme(!darkTheme())
      window.addEventListener('labora:theme', drawTheme)
      $('[data-reset]')?.addEventListener('click', () => confirm({ title: 'İlerlemen silinsin mi?', text: 'Deneylerin, defterin, rozetlerin, favorilerin ve önerilerin silinir. Bu geri alınamaz.', action: 'Hepsini sil' }, async () => {
        const { name, look } = app.store
        clear()
        app.store.reset()
        app.store.set({ name, look })
        if (!await app.account.push(true)) return 'Bu bilgisayarda silindi, ama sunucuya ulaşılamadı. Yeniden dene.'
        // The running laboratory still remembers the old notebook.
        if (app.labStarted) return void location.reload()
        toast('İlerlemen sıfırlandı.')
        app.refresh()
      }))
      $('[data-remove]')?.addEventListener('click', () => confirm({
        title: 'Hesabın silinsin mi?', text: 'Hesabın ve sunucudaki bütün çalışman silinir. Bu geri alınamaz.', action: 'Hesabımı sil',
        field: user.hasPassword ? '<div class="lb-field"><label for="d-password">Şifren</label><div class="lb-input"><input id="d-password" name="password" type="password" autocomplete="current-password"></div></div>' : '<div class="lb-field"><label for="d-confirm">Onaylamak için SİL yaz</label><div class="lb-input"><input id="d-confirm" name="confirm" autocomplete="off"></div></div>'
      }, async form => {
        const { ok, status, data } = await app.account.remove(Object.fromEntries(form))
        if (!ok) return words[status] ?? data.error
        app.labStarted ? location.assign(href('/')) : app.go('/')
        toast('Hesabın silindi.')
      }))
      return () => {
        window.removeEventListener('labora:motion', drawMotion)
        window.removeEventListener('labora:theme', drawTheme)
      }
    }
  }
}
