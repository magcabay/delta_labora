// Teacher and parent pages. Only students who entered the code of this account are listed.
import { escape, icon, toast } from './dom.js'
import { STUDY } from '../chem/study-data.js'
import { AREAS, LEVELS } from '../chem/study-plan.js'
import { iconOf, withState } from './catalog-data.js'
import { coursesOf, studyOf } from './learning.js'
import { snapshot } from './progress.js'
import { clean, day, spent, summary } from './report.js'
import { href } from './router.js'
import { empty, frame, levelList, MAARIF, skillList } from './student.js'

const codeBox = (code, text) => `<div class="code"><span>${text}</span><b>${escape(code)}</b><button type="button" class="lb-btn ghost small" data-copy="${escape(code)}">${icon('copy', 18)}Kopyala</button></div>`
function liveCode(root) {
  for (const button of root.querySelectorAll('[data-copy]')) button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy)
      toast('Kod kopyalandı.')
    } catch { toast(`Kopyalanamadı. Kod: ${button.dataset.copy}`, 'info') }
  }
}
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
  return list
}

/** The printable summary of one student. */
function sheet(raw, name, { seen, grade } = {}) {
  const report = summary(raw), { list, done, pages, average, seconds, wrong, stuck, data, courses, skills } = report, { levels, tests } = data.study, results = Object.entries(tests).filter(([id]) => STUDY[id]), used = skills.filter(({ done }) => done)
  const facts = [[`${done.length}/${list.length}`, 'tamamlanan deney'], [average === null ? '–' : `%${average}`, 'ortalama puan'], [spent(seconds), 'deneyde geçen süre'], [wrong, 'yanlış deneme'], [data.profile.cards.length, 'kanıt kartı']]
  const missing = done.filter(item => !pages.some(page => page.choice?.id === item.id))
  return `<article class="report"><header><div><h2>${escape(name)}</h2><p>${[grade && `${escape(grade)}. sınıf`, report.last ? `Son çalışma: ${day(report.last)}` : seen ? `Son giriş: ${day(seen)}` : ''].filter(Boolean).join(' · ')}</p></div><button type="button" class="lb-btn ghost" data-print>${icon('print')}Özeti yazdır</button></header>
    ${pages.length || done.length || data.finds.length ? `<dl class="facts five">${facts.map(([value, text]) => `<div><dd>${value}</dd><dt>${text}</dt></div>`).join('')}</dl>
      ${stuck.length ? `<section class="stuck"><h3>${icon('target')}Takıldığı yer</h3><ul>${stuck.slice(0, 3).map(page => `<li><strong>${escape(page.choice?.title ?? page.title)}</strong><span>${page.done ? 'Deneyi bitirdi' : `${escape(page.stages[page.stage] ?? 'Başlangıç')} adımında kaldı`}${page.stuck ? `. En çok “${escape(page.stuck.stem)}” sorusunda zorlandı (${page.stuck.tries} deneme)` : ''}.</span></li>`).join('')}</ul></section>` : ''}
      <div class="two"><section><h3>Dersler</h3><ul class="skills">${courses.map(course => `<li><span>${course.name}</span><i class="lb-bar"><i style="--share:${course.share}"></i></i><small>${course.done}/${course.items.length} deney</small></li>`).join('')}</ul>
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

const invite = (title, text, points, demo = '') => ({
  html: `<div class="lb-wrap page"><div class="page-head"><h1>${title}</h1><p>${text}</p></div><ul class="invite">${points.map(([image, head, body]) => `<li>${icon(image, 24)}<h2>${head}</h2><p>${body}</p></li>`).join('')}</ul><div class="lb-row"><a class="lb-btn" href="${href('/kayit')}">Ücretsiz hesap aç ${icon('right')}</a><a class="lb-btn ghost" href="${href('/giris')}">Giriş yap</a></div>${demo}</div>`
})

/** Loads the students and draws again with the answer. `draw(data, box)` fills the box. */
function live(app, draw) {
  return root => {
    const box = root.querySelector('[data-live]')
    let stopped = false
    async function load() {
      box.setAttribute('aria-busy', 'true')
      const { ok, data, status } = await app.account.call('students')
      if (stopped) return
      box.removeAttribute('aria-busy')
      if (ok) return draw(data, box)
      box.innerHTML = empty('offline', 'Liste alınamadı', status ? escape(data.error ?? 'Yeniden dene.') : 'Sunucuya ulaşılamadı.', '<button type="button" class="lb-btn ghost" data-again>Yeniden dene</button>')
      box.querySelector('[data-again]').onclick = load
    }
    root.querySelector('[data-load]')?.addEventListener('click', load)
    load()
    return () => { stopped = true }
  }
}
const skeleton = '<div data-live aria-live="polite"><div class="lb-wait"><i></i><i></i><i></i></div></div>'

const refresh = (box, app) => { box.querySelector('[data-again]').onclick = () => app.refresh() }
const noStudents = user => empty('users', 'Henüz öğrencin yok', `Öğrencilerin hesap açıp “Profil ve ayarlar” sayfasına ${escape(user.code)} kodunu yazsın. Çalışmaları burada görünür.`, '<button type="button" class="lb-btn ghost" data-again>Listeyi yenile</button>')
const withReport = students => students.map(student => ({ ...student, report: summary(student.progress) }))
const mean = values => values.length ? Math.round(values.reduce((a, b) => a + b) / values.length) : null

/** The three teacher pages share the same door. Returns what to show instead, or null. */
function notTeacher({ account: { user } }) {
  if (user?.role === 'student') return { html: `<div class="lb-wrap page">${empty('lock', 'Bu bölüm öğretmenler için', 'Sen öğrenci hesabıyla giriş yaptın.', `<a class="lb-btn" href="${href('/panel')}">Panelime git</a>`)}</div>` }
  if (user?.role === 'parent') return { redirect: '/veli' }
  if (!user) return invite('Öğretmen paneli', 'Sınıfının hangi deneyde, hangi soruda takıldığını tek sayfada gör.', [
    ['users', 'Kodunu paylaş', 'Öğretmen hesabına 6 karakterlik bir kod verilir. Öğrenci kodu kendi profiline yazar.'],
    ['target', 'Takılınan yeri gör', 'Her öğrencinin adımı, puanı, yanlış denemesi ve en çok zorlandığı soru listelenir.'],
    ['book', 'Deney ver', 'Seçtiğin deney sınıfındaki her öğrencinin panelinde görünür.']])
  return null
}

/** Class page: who needs help first, then everyone. */
export function teacher(app) {
  const away = notTeacher(app)
  if (away) return away
  const { user } = app.account
  return {
    html: frame(user, '/ogretmen', `<div class="page-head"><div><h1>Merhaba, ${escape(user.name)}</h1><p>Yalnız kodunu yazan öğrenciler görünür.</p></div>${codeBox(user.code, 'Sınıf kodun')}</div>${skeleton}`),
    mount(root) {
      liveCode(root)
      return live(app, ({ students }, box) => {
        if (!students.length) return void (box.innerHTML = noStudents(user), refresh(box, app))
        const rows = withReport(students), questions = new Map()
        for (const { name, report } of rows) for (const page of report.pages) if (page.stuck) questions.set(page.stuck.stem, { title: page.choice?.title ?? page.title, names: [...questions.get(page.stuck.stem)?.names ?? [], name] })
        const hard = [...questions].sort((a, b) => b[1].names.length - a[1].names.length).slice(0, 3), idle = rows.filter(({ report }) => !report.pages.length)
        const average = mean(rows.map(({ report }) => report.average).filter(value => value !== null))
        const facts = [['users', rows.length, 'öğrenci'], ['done', rows.reduce((sum, { report }) => sum + report.done.length, 0), 'tamamlanan deney'], ['target', average === null ? '–' : `%${average}`, 'sınıf ortalaması'], ['clock', idle.length, 'henüz başlamayan']]
        box.innerHTML = `<dl class="facts no-print">${facts.map(([image, value, text]) => `<div>${icon(image, 22)}<dd>${value}</dd><dt>${text}</dt></div>`).join('')}</dl>
          ${hard.length || idle.length ? `<section class="tile help no-print"><h2>Önce bunlara bak</h2><ul>${hard.map(([stem, { title, names }]) => `<li>${icon('target')}<div><strong>${escape(stem)}</strong><p>${escape(title)} · Zorlanan: ${escape(names.join(', '))}</p></div></li>`).join('')}${idle.length ? `<li>${icon('clock')}<div><strong>Henüz deney yapmadı</strong><p>${escape(idle.map(({ name }) => name).join(', '))}</p></div></li>` : ''}</ul></section>` : ''}
          <section class="no-print"><h2>Öğrenciler</h2><div class="scroll"><table class="class"><thead><tr><th>Öğrenci</th><th>Sınıf</th><th>Tamamlanan</th><th>Ortalama</th><th>Son çalışma</th><th><span class="lb-sr">Ayrıntı</span></th></tr></thead><tbody>
          ${rows.map(({ name, grade, report }, i) => `<tr><td><strong>${escape(name)}</strong></td><td>${grade ? escape(grade) : '–'}</td><td><span class="cell-bar"><i class="lb-bar"><i style="--share:${report.done.length / report.list.length}"></i></i>${report.done.length}/${report.list.length}</span></td><td>${report.average === null ? '–' : `%${report.average}`}</td><td>${day(report.last)}</td><td><button type="button" class="lb-btn ghost small" data-who="${i}" aria-label="${escape(name)}: özeti aç">Özet</button></td></tr>`).join('')}</tbody></table></div></section><div class="chosen"></div>`
        const chosen = box.querySelector('.chosen')
        for (const button of box.querySelectorAll('[data-who]')) button.onclick = () => {
          const { name, grade, seen, progress } = rows[button.dataset.who]
          chosen.innerHTML = sheet(progress, name, { grade, seen })
          chosen.querySelector('[data-print]').onclick = () => print()
          chosen.scrollIntoView({ block: 'start' })
        }
      })(root)
    }
  }
}

/** Lessons: how far the class is in every experiment, and the button that gives it to the class. */
export function lessons(app) {
  const away = notTeacher(app)
  if (away) return away
  const { user } = app.account
  return {
    html: frame(user, '/ogretmen/dersler', `<div class="page-head"><div><h1>Dersler ve ödevler</h1><p>Sınıfa verdiğin deney, öğrencilerin panelinde görünür.</p></div></div>${skeleton}`),
    mount: live(app, ({ students }, box) => {
      const rows = withReport(students), given = id => app.account.user.tasks.some(task => task.id === id)
      const button = item => { const on = given(item.id); return `<button type="button" class="lb-btn small${on ? '' : ' ghost'}" data-task="${item.id}" aria-pressed="${on}" aria-label="${escape(item.title)}: sınıfa ver">${on ? `${icon('check', 18)}Verildi` : 'Sınıfa ver'}</button>` }
      const unit = item => {
        const done = rows.map(({ report }) => report.list.find(({ id }) => id === item.id).state).filter(({ status }) => status === 'done'), average = mean(done.map(({ score }) => score).filter(Number.isFinite)), topic = studyOf(item)
        return `<li class="unit"><img src="${item.image}" alt="" loading="lazy"><div><h3><a href="${href('/deney/' + item.id)}">${escape(item.title)}</a></h3><p>${topic ? `Konu: ${escape(topic.topic)} · ` : ''}${item.minutes} dk</p>${topic ? `<p class="chips">${topic.skills.map(skill => `<span>${escape(skill)}</span>`).join('')}</p>` : ''}</div>
          <div class="unit-end">${rows.length ? `<span class="class-state">${done.length}/${rows.length} bitirdi${average === null ? '' : ` · ortalama %${average}`}</span>` : ''}${button(item)}</div></li>`
      }
      box.innerHTML = coursesOf(withState(clean({}))).map(({ subject, name, about, items }) => `<section class="lesson"><header><span class="course-icon">${icon(iconOf(subject), 24)}</span><div><h2>${name}</h2><p>${about}</p></div></header><ul>${items.map(unit).join('')}</ul></section>`).join('')
      box.onclick = async event => {
        const at = event.target.closest('[data-task]')
        if (!at || at.disabled) return
        const on = at.getAttribute('aria-pressed') !== 'true', { task: id } = at.dataset
        at.disabled = true
        const { ok, data } = await app.account.task(id, on)
        at.disabled = false
        if (!ok) return toast(data.error ?? 'Kaydedilemedi. Yeniden dene.', 'error')
        at.outerHTML = button({ id, title: at.closest('.unit').querySelector('h3').textContent })
        box.querySelector(`[data-task="${id}"]`).focus()
        toast(on ? 'Deney sınıfa verildi.' : 'Deney geri alındı.')
      }
    })
  }
}

/** Students against the skills of the Maarif model: in how many experiments each one was used. */
export function skillMap(app) {
  const away = notTeacher(app)
  if (away) return away
  const { user } = app.account
  return {
    html: frame(user, '/ogretmen/beceriler', `<div class="page-head"><div><h1>Maarif becerileri</h1><p>Her kutu, öğrencinin o beceriyi kaç deneyde kullandığını gösterir.</p></div></div>${skeleton}`),
    mount: live(app, ({ students }, box) => {
      if (!students.length) return void (box.innerHTML = noStudents(user), refresh(box, app))
      const rows = withReport(students), names = rows[0].report.skills.map(({ name }) => name), of = (row, name) => row.report.skills.find(skill => skill.name === name)
      const used = name => rows.filter(row => of(row, name).done).length, rare = [...names].sort((a, b) => used(a) - used(b))[0], item = of(rows[0], rare).items[0]
      box.innerHTML = `<section class="tile help"><h2>Sınıfın en az kullandığı beceri</h2><ul><li>${icon('target')}<div><strong>${escape(rare)}</strong><p>${rows.length} öğrenciden ${used(rare)} tanesi kullandı. “${escape(item.title)}” deneyi bu beceriyi çalıştırır.</p><a class="lb-link" href="${href('/ogretmen/dersler')}">Sınıfa deney ver ${icon('right', 18)}</a></div></li></ul></section>
        <section><div class="scroll"><table class="map"><thead><tr><th>Beceri</th>${rows.map(({ name }) => `<th>${escape(name)}</th>`).join('')}</tr></thead><tbody>${names.map(name => `<tr><th scope="row">${escape(name)}</th>${rows.map(row => { const { done } = of(row, name); return `<td><b data-heat="${Math.min(3, done)}">${done}</b></td>` }).join('')}</tr>`).join('')}</tbody></table></div>${MAARIF}</section>`
    })
  }
}

export function parent(app) {
  const { user } = app.account
  if (user?.role === 'teacher') return { redirect: '/ogretmen' }
  if (user?.role === 'student') return { html: `<div class="lb-wrap page">${empty('lock', 'Bu bölüm veliler için', 'Velin kendi hesabını açıp sana bir kod verir. Kodu profiline yazarsan çalışmanı görür.', `<a class="lb-btn" href="${href('/profil')}">Profilime git</a>`)}</div>` }
  if (!user) return {
    // Demo: no account, only what this computer knows.
    html: `<div class="lb-wrap page"><div class="page-head"><h1>Veli paneli</h1><p>Demo: bu bilgisayardaki öğrencinin gerçek çalışması.</p></div>
      <p class="lb-note no-print">${icon('info', 18)}<span>Çocuğun başka bir bilgisayarda çalışıyorsa <a href="${href('/kayit')}">veli hesabı aç</a>; sana verilen kodu çocuğun kendi profiline yazar ve çalışması burada görünür.</span></p>
      ${sheet(snapshot(), app.store.name || 'Öğrenci')}</div>`,
    mount(root) { root.querySelector('[data-print]').onclick = () => print() }
  }
  return {
    html: frame(user, '/veli', `<div class="page-head"><div><h1>Merhaba, ${escape(user.name)}</h1><p>Çocuğunun deneyleri, takıldığı yer ve evde birlikte yapabilecekleriniz.</p></div>${codeBox(user.code, 'Veli kodun')}</div>${skeleton}`),
    mount(root) {
      liveCode(root)
      return live(app, ({ students }, box) => {
        if (!students.length) return void (box.innerHTML = empty('users', 'Henüz bağlı bir öğrenci yok', `Çocuğun öğrenci hesabıyla girip “Profil ve ayarlar” sayfasına ${escape(user.code)} kodunu yazsın.`, '<button type="button" class="lb-btn ghost" data-again>Yeniden bak</button>'), box.querySelector('[data-again]').onclick = () => app.refresh())
        const show = i => {
          const { name, grade, seen, progress } = students[i]
          box.innerHTML = `${students.length > 1 ? `<div class="tabs no-print" role="group" aria-label="Öğrenci">${students.map((other, k) => `<button type="button" aria-pressed="${k === i}" data-k="${k}">${escape(other.name)}</button>`).join('')}</div>` : ''}${sheet(progress, name, { grade, seen })}`
          box.querySelector('[data-print]').onclick = () => print()
          for (const button of box.querySelectorAll('[data-k]')) button.onclick = () => show(+button.dataset.k)
        }
        show(0)
      })(root)
    }
  }
}
