// Pages of the student. Every number is counted from saved work; without work the page says so.
import { openPlan, openStudy, studentSummary } from '../chem/study.js'
import { LEVELS } from '../chem/study-plan.js'
import { openReport } from '../chem/report.js'
import { entry, save } from '../core/journal.js'
import { CARDS } from '../teacher/questions.js'
import { card, liveCards } from './cards.js'
import { EXPERIMENTS, findPage, iconOf } from './catalog-data.js'
import { darkTheme, escape, icon, modal, motionOff, setMotion, setTheme, toast } from './dom.js'
import { studyOf } from './learning.js'
import { addIdea, badges, clear, ideas, pageId, removeIdea, snapshot } from './progress.js'
import { day, spent, summary } from './report.js'
import { href } from './router.js'

const SIDES = {
  student: [['/panel', 'panel', 'Panelim'], ['/kurslarim', 'grade', 'Kurslarım'], ['/deneylerim', 'flask', 'Deneylerim'], ['/defterim', 'notebook', 'Defterim'], ['/basarilarim', 'trophy', 'Başarılarım'], ['/profil', 'settings', 'Profil ve ayarlar']],
  teacher: [['/ogretmen', 'users', 'Sınıfım'], ['/ogretmen/dersler', 'book', 'Dersler ve ödevler'], ['/ogretmen/beceriler', 'target', 'Maarif becerileri'], ['/profil', 'settings', 'Profil ve ayarlar']],
  parent: [['/veli', 'home', 'Çocuğum'], ['/profil', 'settings', 'Profil ve ayarlar']]
}
const PEOPLE = [['student', 'Öğrenci'], ['teacher', 'Öğretmen'], ['parent', 'Veli']]
/** Says that the numbers are invented, and changes the example person. */
const demoBar = user => user?.demo ? `<div class="demo-bar no-print"><p><strong>Demo hesap</strong> Gördüğün kişiler ve sonuçlar örnektir.</p><div role="group" aria-label="Demo hesabı">${PEOPLE.map(([role, text]) => `<button type="button" data-demo-role="${role}" aria-pressed="${role === user.role}">${text}</button>`).join('')}</div><button type="button" class="lb-link" data-demo-end>Demodan çık</button></div>` : ''
/** The page of a signed-in person: sections at the side, content next to it. */
export const frame = (user, at, inside) => `<div class="lb-wrap page with-side"><nav class="side" aria-label="Bölümler">${SIDES[user?.role ?? 'student'].map(([path, image, text]) => `<a href="${href(path)}" ${path === at ? 'aria-current="page"' : ''}>${icon(image)}${text}</a>`).join('')}</nav><div class="side-main">${demoBar(user)}${inside}</div></div>`
export const empty = (image, title, text, action = '') => `<div class="lb-empty">${icon(image, 32)}<h2>${title}</h2><p>${text}</p>${action}</div>`
/** Adults have their own panel. */
const elsewhere = ({ account: { user } }) => user?.role === 'teacher' ? { redirect: '/ogretmen' } : user?.role === 'parent' ? { redirect: '/veli' } : null

const badgeRow = badge => `<li class="badge${badge.won ? ' won' : ''}"><span class="badge-icon">${icon(badge.icon, 24)}</span><div><h3>${badge.title}</h3><p>${badge.text}</p>${badge.won ? `<span class="lb-state done">${icon('done', 16)}Kazanıldı</span>` : `<i class="lb-bar"><i style="--share:${badge.have / badge.need}"></i></i><small>${badge.have}/${badge.need}</small>`}</div></li>`

/** Why Can suggests this one, in the words of the real reason. */
function reason(item, { done }) {
  if (!done.length) return 'İlk deney için iyi bir başlangıç: kısa, anlaşılır ve sonunda bir iddiayı çürütüyorsun.'
  if (!done.some(({ subject }) => subject === item.subject)) return `${item.subject} alanında henüz bir deney bitirmedin. Yeni bir konu denemeye ne dersin?`
  return `${item.subject} deneyini tamamlamıştın. Bu deney aynı alanda yeni bir soru soruyor.`
}

/** Opens a page of the notebook (src/chem/study.js) in the laboratory. */
const visit = app => page => { const choice = findPage(page); if (choice) app.start(choice.id) }
/** Level test, study plan and formula windows. The page is drawn again when the window closes. */
function study(app, open) {
  open()
  document.querySelector('dialog.study')?.addEventListener('close', () => { app.account.push(); if (document.body.classList.contains('on-site')) app.refresh() }, { once: true })
}
function liveStudy(root, app) {
  for (const button of root.querySelectorAll('[data-plan]')) button.onclick = () => study(app, () => openPlan(visit(app)))
  for (const button of root.querySelectorAll('[data-study]')) button.onclick = () => study(app, () => openStudy(button.dataset.study))
}

export const courseCard = course => `<a class="course" data-subject="${course.subject}" href="${href('/kurslarim#' + anchor(course.subject))}"><span class="course-icon">${icon(iconOf(course.subject), 22)}</span>
  <span><strong>${course.name}</strong><small>${course.done}/${course.items.length} deney${course.average === null ? '' : ` · ortalama %${course.average}`}</small></span><i class="lb-bar"><i style="--share:${course.share}"></i></i></a>`
const anchor = subject => 'ders-' + subject.toLocaleLowerCase('tr').replace(/[^a-z]/g, '')
/** Skills with a bar: how many of the experiments that use it are finished. */
export const skillList = skills => `<ul class="skills">${skills.map(({ name, items, done }) => `<li><span>${escape(name)}</span><i class="lb-bar"><i style="--share:${done / items.length}"></i></i><small>${done}/${items.length} deney</small></li>`).join('')}</ul>`
export const MAARIF = '<p class="source">Beceri adları Türkiye Yüzyılı Maarif Modeli Fen Bilimleri Alan Becerileri listesindendir. Deneylerle eşleştirmeyi Labora ekibi yaptı; Bakanlık onayı değildir.</p>'
export const levelList = levels => `<ul class="levels">${Object.entries(levels).map(([name, level]) => `<li><span>${escape(name)}</span><i data-level="${level}" aria-hidden="true"><u></u><u></u><u></u></i><b>${LEVELS[level]}</b></li>`).join('')}</ul>`

/** Experiments that the student's teachers gave to the class. */
const tasksOf = (user, list) => (user?.watchers ?? []).flatMap(({ name, tasks = [] }) => tasks.map(({ id }) => ({ teacher: name, item: list.find(item => item.id === id) }))).filter(({ item }) => item)

export function panel(app) {
  const away = elsewhere(app)
  if (away) return away
  const data = snapshot(), report = summary(data), { list, done, open, pages, average, seconds, next, courses, skills } = report, { user } = app.account, name = user?.name || app.store.name
  const { levels, plan, tests, wrong } = studentSummary(), today = plan.find(step => !step.done), planned = today && list.find(item => pageId(item) === today.id)
  const top = open[0], tip = planned ?? next[0], hero = top ?? tip, won = badges(EXPERIMENTS, data).filter(badge => badge.won), tasks = tasksOf(user, list), waiting = tasks.filter(({ item }) => item.state.status !== 'done')
  const facts = [['done', `${done.length}/${list.length}`, 'tamamlanan deney'], ['target', average === null ? '–' : `%${average}`, 'ortalama puan'], ['clock', spent(seconds), 'deneyde geçen süre'], ['trophy', `${won.length}/${badges(EXPERIMENTS, data).length}`, 'rozet']]
  return {
    html: frame(user, '/panel', `
      <div class="page-head"><div><h1>Merhaba${name ? `, ${escape(name)}` : ''}</h1><p>${waiting.length ? `Öğretmeninin verdiği ${waiting.length} deney seni bekliyor.` : 'Bugün ne keşfetmek istersin?'}</p></div><a class="lb-btn ghost" href="${href('/deneyler')}">${icon('flask')}Tüm deneyler</a></div>
      ${user ? '' : `<p class="lb-note">${icon('info', 18)}<span>Misafir olarak çalışıyorsun. İlerlemen yalnız bu bilgisayarda saklanır. <a href="${href('/kayit')}">Hesap açarsan</a> çalışman hesabına taşınır.</span></p>`}
      <div class="desk">
        ${hero ? `<section class="go-on"><img src="${hero.image}" alt=""><div><p class="lb-kicker">${top ? 'Kaldığın yerden devam et' : planned ? 'Planındaki bugünkü deney' : done.length ? 'Sıradaki deneyin' : 'İlk deneyin'}</p><h2>${escape(hero.title)}</h2><p>${escape(top ? top.state.note : planned ? today.why : reason(hero, report))}</p>${top ? `<i class="lb-bar"><i style="--share:${top.state.share}"></i></i>` : ''}<button type="button" class="lb-btn" data-start="${hero.id}">${top ? 'Deneye devam et' : 'Deneye başla'} ${icon('right')}</button></div></section>`
          : `<section class="go-on all"><div><p class="lb-kicker">Tebrikler</p><h2>Bütün deneyleri tamamladın.</h2><p>Puanını yükseltmek için bir deneyi yeniden yapabilir ya da kendi deneyini önerebilirsin.</p><a class="lb-btn" href="${href('/deneylerim')}">Deneylerime git</a></div></section>`}
        <section class="tile plan"><h2>Çalışma planım</h2>
          ${levels ? `${levelList(levels)}${wrong ? `<p>${wrong} soruyu yeniden çözmen iyi olur.</p>` : ''}<button type="button" class="lb-btn ghost" data-plan>Planımı aç</button>`
            : '<p>Beş alanda ikişer soru. Sonunda hangi deneyle başlayacağını gösteren bir plan çıkar. Not verilmez.</p><button type="button" class="lb-btn" data-plan>Seviye testine başla</button>'}</section>
      </div>
      <dl class="facts">${facts.map(([image, value, text]) => `<div>${icon(image, 22)}<dd>${value}</dd><dt>${text}</dt></div>`).join('')}</dl>
      ${tasks.length ? `<section><div class="lb-head"><h2>Öğretmenimin verdikleri</h2></div><div class="rows">${tasks.map(({ teacher, item }) => `<a class="row" href="${href('/deney/' + item.id)}"><img src="${item.image}" alt=""><span><strong>${escape(item.title)}</strong><small>${escape(teacher)} · ${item.minutes} dk</small></span>${stateOf(item)}${icon('next')}</a>`).join('')}</div></section>` : ''}
      <section><div class="lb-head between"><h2>Kurslarım</h2><a class="lb-link" href="${href('/kurslarim')}">Hepsini gör ${icon('right', 18)}</a></div><div class="courses">${courses.map(courseCard).join('')}</div></section>
      <div class="two">
        <section class="tile"><div class="lb-head between"><h2>Bilimsel becerilerim</h2><a class="lb-link" href="${href('/kurslarim?gore=beceri')}">Beceriye göre çalış ${icon('right', 18)}</a></div>${skillList(skills.slice(0, 5))}${MAARIF}</section>
        <section class="tile"><div class="lb-head between"><h2>Son çalışmalarım</h2><a class="lb-link" href="${href('/defterim')}">Defterim ${icon('right', 18)}</a></div>
          ${pages.length ? `<ul class="recent">${pages.slice(0, 4).map(page => `<li><span>${icon(page.done ? 'done' : 'clock', 18)}</span><div><strong>${escape(page.choice?.title ?? page.title)}</strong><small>${page.done ? `Tamamlandı${page.score === undefined ? '' : ` · Puan %${page.score}`}` : `${escape(page.stages[page.stage] ?? 'Başlangıç')} adımında`}</small></div><time>${day(page.date)}</time></li>`).join('')}</ul>` : empty('notebook', 'Henüz kayıt yok', 'İlk deneyinden sonra ölçümlerin ve cevapların burada görünür.')}
          ${tests.length ? `<h3>Test sonuçlarım</h3><ul class="results">${tests.map(({ id, title, right, total }) => `<li><span>${escape(title)}</span><b>${right}/${total}</b><button type="button" class="lb-link" data-study="${id}" aria-label="${escape(title)}: formüller ve test">Aç</button></li>`).join('')}</ul>` : ''}</section>
      </div>`),
    mount(root) {
      liveCards(root, app)
      liveStudy(root, app)
    }
  }
}

const stateOf = ({ state }) => state.status === 'done' ? `<span class="lb-state done">${icon('done', 16)}${state.score === undefined ? 'Tamamlandı' : `Puan %${state.score}`}</span>` : `<span class="lb-state${state.status === 'new' ? ' new' : ''}">${state.status === 'new' ? 'Başlamadın' : escape(state.note)}</span>`

/** Courses: the same experiments by lesson, or by the skill of the Maarif model that they train. */
export function courses(app, { query }) {
  const away = elsewhere(app)
  if (away) return away
  const { courses, skills } = summary(snapshot()), { tests } = studentSummary(), bySkill = query.get('gore') === 'beceri'
  const unit = item => {
    const topic = studyOf(item), test = tests.find(({ id }) => id === pageId(item)), go = { open: 'Devam et', done: 'Yeniden yap', new: 'Başla' }[item.state.status]
    return `<li class="unit"><img src="${item.image}" alt="" loading="lazy"><div><h3><a href="${href('/deney/' + item.id)}">${escape(item.title)}</a></h3><p>${topic ? `Konu: ${escape(topic.topic)} · ` : ''}${item.minutes} dk</p>${!bySkill && topic ? `<p class="chips">${topic.skills.map(skill => `<span>${escape(skill)}</span>`).join('')}</p>` : ''}</div>
      <div class="unit-end">${stateOf(item)}${topic ? `<button type="button" class="lb-link" data-study="${pageId(item)}" aria-label="${escape(item.title)}: formüller ve test">${test ? `Test ${test.right}/${test.total}` : 'Formüller ve test'}</button>` : ''}<button type="button" class="lb-btn small${item.state.status === 'done' ? ' ghost' : ''}" data-start="${item.id}" aria-label="${escape(item.title)}: ${go}">${go}</button></div></li>`
  }
  const group = (id, image, title, text, done, items) => `<section class="lesson" id="${id}"><header><span class="course-icon">${icon(image, 24)}</span><div><h2>${escape(title)}</h2><p>${text}</p></div><b>${done}/${items.length}</b></header><ul>${items.map(unit).join('')}</ul></section>`
  return {
    html: frame(app.account.user, '/kurslarim', `<div class="page-head"><div><h1>Kurslarım</h1><p>${bySkill ? 'Her becerinin altında onu çalıştığın deneyler var.' : 'Her dersin deneyleri, formülleri ve testi bir arada.'}</p></div>
        <nav class="switch" aria-label="Sıralama"><a href="${href('/kurslarim')}" ${bySkill ? '' : 'aria-current="true"'}>Derse göre</a><a href="${href('/kurslarim?gore=beceri')}" ${bySkill ? 'aria-current="true"' : ''}>Maarif becerisine göre</a></nav></div>
      ${bySkill ? MAARIF + skills.map(({ name, items, done }, i) => group('beceri-' + i, 'target', name, `${items.length} deneyde çalışılır`, done, items)).join('')
        : courses.map(({ subject, name, about, items, done }) => group(anchor(subject), iconOf(subject), name, about, done, items)).join('')}`),
    mount(root) {
      liveCards(root, app)
      liveStudy(root, app)
    }
  }
}

function ideaList() {
  const list = ideas()
  return list.length ? `<ul class="ideas">${list.slice().reverse().map(({ id, name, question, how, date }) => `<li><div><h3>${escape(name)}</h3><p>${escape(question)}</p>${how ? `<p class="idea-how">${escape(how)}</p>` : ''}<small>${day(date)}</small></div><button type="button" class="lb-iconbtn" data-drop="${escape(id)}" aria-label="${escape(name)} önerisini sil">${icon('trash', 18)}</button></li>`).join('')}</ul>` : ''
}

/** Every experiment of the student by state, and the student's own ideas. */
export function experiments(app, { query }) {
  const away = elsewhere(app)
  if (away) return away
  const { list, done, open } = summary(snapshot()), hearts = list.filter(({ favorite }) => favorite), fresh = list.filter(({ state }) => state.status === 'new')
  const groups = [['devam', 'Devam eden', open, 'Yarım kalan deneyin yok', 'Başladığın bir deney burada seni bekler.'], ['biten', 'Tamamlanan', done, 'Henüz deney bitirmedin', 'İlk deneyin yaklaşık yedi dakika sürer.'], ['yeni', 'Başlamadıklarım', fresh, 'Denenmemiş deney kalmadı', 'Hepsine başladın.'], ['favori', 'Favorilerim', hearts, 'Favorin yok', 'Bir deneyin kalbine basınca burada görünür.']]
  const at = groups.find(([id]) => id === query.get('durum')) ?? groups.find(([, , items]) => items.length)
  return {
    html: frame(app.account.user, '/deneylerim', `<div class="page-head"><div><h1>Deneylerim</h1><p>Yarım kalan, tamamladığın ve sırada olan deneyler.</p></div></div>
      <nav class="switch" aria-label="Durum">${groups.map(([id, text, items]) => `<a href="${href('/deneylerim?durum=' + id)}" ${id === at[0] ? 'aria-current="true"' : ''}>${text} <small>${items.length}</small></a>`).join('')}</nav>
      ${at[2].length ? `<div class="lb-grid three">${at[2].map(item => card(item)).join('')}</div>` : empty('flask', at[3], at[4], `<a class="lb-btn" href="${href('/deneyler')}">Deney seç</a>`)}
      <section class="idea" id="oneri"><div><h2>Kendi deneyini öner</h2><p>Merak ettiğin bir soru mu var? Yaz; öğretmenin ya da velin seni izliyorsa panelinde görür.</p><div class="idea-list"></div></div>
        <form novalidate><div class="lb-field"><label for="i-name">Deneyin adı</label><div class="lb-input"><input id="i-name" name="name" maxlength="60"></div></div>
          <div class="lb-field"><label for="i-question">Neyi merak ediyorsun?</label><div class="lb-input"><textarea id="i-question" name="question" rows="2" maxlength="300"></textarea></div></div>
          <div class="lb-field"><label for="i-how">Nasıl denerdin? <span>(isteğe bağlı)</span></label><div class="lb-input"><textarea id="i-how" name="how" rows="3" maxlength="600"></textarea></div></div>
          <p class="lb-error" role="alert"></p><button class="lb-btn">${icon('idea')}Önerimi kaydet</button></form></section>`),
    mount(root) {
      liveCards(root, app)
      const box = root.querySelector('.idea-list'), form = root.querySelector('.idea form'), error = form.querySelector('.lb-error')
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
    }
  }
}

export function notebook(app) {
  const away = elsewhere(app)
  if (away) return away
  const { pages } = summary(snapshot())
  const sheet = page => {
    const state = page.done ? `<span class="lb-state done">${icon('done', 16)}Tamamlandı${page.score === undefined ? '' : ` · Puan %${page.score}`}${page.exam ? ` · Sınav ${escape(page.exam)}` : ''}${page.time ? ` · ${escape(page.time)}` : ''}</span>` : `<span class="lb-state">${escape(page.stages[page.stage] ?? 'Başlangıç')} adımında</span>`
    return `<article class="sheet" id="sayfa-${escape(page.key)}"><header><div><h2>${escape(page.title || page.choice?.title || 'Deney')}</h2><time>${day(page.date)}</time></div>${state}</header>
      ${page.rows.length ? `<div class="scroll"><table><caption>Ölçümlerim</caption><thead><tr>${page.columns.map(name => `<th>${escape(name)}</th>`).join('')}</tr></thead><tbody>${page.rows.map(row => `<tr>${row.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
      ${page.learned.length ? `<h3>Kanıtladıklarım</h3><ul class="ticks">${page.learned.map(line => `<li>${icon('check', 18)}${escape(line)}</li>`).join('')}</ul>` : ''}
      <form class="home-note"><label for="n-${escape(page.key)}">Evde gözlemim</label><textarea id="n-${escape(page.key)}" rows="2" maxlength="1200" placeholder="Evde ne denedin, ne gördün?">${escape(page.note)}</textarea><button class="lb-btn ghost small" data-key="${escape(page.key)}">Notu kaydet</button></form>
      ${page.choice ? `<div class="sheet-end">${studyOf(page.choice) ? `<button type="button" class="lb-link" data-study="${escape(page.key)}">Formüller ve test</button>` : ''}<button type="button" class="lb-link" data-report="${escape(page.key)}">Deney raporu (PDF)</button><button type="button" class="lb-link" data-start="${page.choice.id}">${page.done ? 'Deneyi yeniden yap' : 'Kaldığın yerden devam et'} ${icon('right', 18)}</button></div>` : ''}</article>`
  }
  return {
    html: frame(app.account.user, '/defterim', `<div class="page-head between"><div><h1>Defterim</h1><p>Ölçümlerin, kanıtladıkların ve evde gözlemin.</p></div>${pages.length ? `<button type="button" class="lb-btn ghost" data-print>${icon('print')}Yazdır</button>` : ''}</div>
      ${pages.length ? `<div class="sheets">${pages.map(sheet).join('')}</div>` : empty('notebook', 'Defterin boş', 'Bir deney yap; tabletine yazdığın her ölçüm ve cevap buraya kendiliğinden gelir.', `<a class="lb-btn" href="${href('/deneyler')}">Deney seç ${icon('right')}</a>`)}`),
    mount(root) {
      liveCards(root, app)
      liveStudy(root, app)
      for (const button of root.querySelectorAll('[data-report]')) button.onclick = () => openReport(button.dataset.report, entry(button.dataset.report), app.store.name)
      root.querySelector('[data-print]')?.addEventListener('click', () => print())
      for (const form of root.querySelectorAll('.home-note')) form.onsubmit = event => {
        event.preventDefault()
        save(form.querySelector('button').dataset.key, { note: form.querySelector('textarea').value.trim() })
        app.account.push()
        toast('Notun deftere yazıldı.')
      }
    }
  }
}

export function badgesPage(app) {
  const away = elsewhere(app)
  if (away) return away
  const data = snapshot(), all = badges(EXPERIMENTS, data), won = all.filter(badge => badge.won), cards = Object.values(CARDS).map(item => ({ ...item, won: data.profile.cards?.includes(item.id) }))
  return {
    html: frame(app.account.user, '/basarilarim', `<div class="page-head"><h1>Başarılarım</h1><p>${won.length ? `${all.length} rozetten ${won.length} tanesini kazandın.` : 'Rozetler gerçek çalışmandan sayılır. İlk rozetin bir deney uzağında.'}</p></div>
      <ul class="badges">${all.map(badgeRow).join('')}</ul>
      <section><div class="lb-head"><h2>Kanıt kartları</h2><p>Can’ı ikna edince kazandığın kartlar. Kazanılmayanın cevabı gizli kalır.</p></div>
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
  const inside = `<div class="page-head"><h1>Profil ve ayarlar</h1><p>${user ? `${role} hesabı · ${escape(user.email)}` : 'Misafir olarak çalışıyorsun.'}</p></div>
    <section class="set"><div><h2>Bilgilerin</h2><p>${student ? 'Can deneylerde seninle bu adla konuşur.' : 'Öğrencilerin seni bu adla görür.'}</p></div>
      <form data-form="name"><div class="lb-field"><label for="p-name">Ad</label><div class="lb-input"><input id="p-name" name="name" maxlength="40" autocomplete="given-name" value="${escape(user?.name || app.store.name)}"></div></div>
        ${user?.role === 'student' ? `<div class="lb-field"><label for="p-grade">Sınıf</label><div class="lb-input"><select id="p-grade" name="grade"><option value="">Belirtilmedi</option>${[5, 6, 7, 8, 9, 10, 11, 12].map(grade => `<option value="${grade}"${String(user.grade) === String(grade) ? ' selected' : ''}>${grade}. sınıf</option>`).join('')}</select></div></div>` : ''}
        <p class="lb-error" role="alert"></p><button class="lb-btn">Kaydet</button></form></section>
    ${user?.role === 'student' ? `<section class="set"><div><h2>Öğretmenim ve velim</h2><p>Sana verdikleri 6 karakterlik kodu yazarsan deneylerini, takıldığın yeri, puanını, test sonuçlarını ve ev gözlemlerini görürler. İstediğin an kaldırırsın.</p></div>
      <div><form data-form="follow" class="inline"><div class="lb-field"><label for="p-code">Kod</label><div class="lb-input"><input id="p-code" name="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"></div></div><button class="lb-btn ghost">Bağlan</button></form><p class="lb-error" data-follow role="alert"></p>
        ${user.watchers.length ? `<ul class="watchers">${user.watchers.map(({ id, name, role }) => `<li>${icon(role === 'teacher' ? 'book' : 'users')}<span><strong>${escape(name)}</strong><small>${role === 'teacher' ? 'Öğretmen' : 'Veli'}</small></span><button type="button" class="lb-btn ghost small" data-unfollow="${escape(id)}">Kaldır</button></li>`).join('')}</ul>` : '<p class="quiet">Şu an çalışmanı kimse görmüyor.</p>'}</div></section>` : ''}
    <section class="set"><div><h2>Görünüm</h2><p>Site açık temayla açılır. Seçimin bu tarayıcıda saklanır.</p></div><div><button type="button" class="lb-switch" role="switch" data-theme aria-checked="${darkTheme()}"><i></i>Koyu tema</button></div></section>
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
