// Teacher and parent pages. Only students who entered the code of this account are listed.
import { withState } from './catalog-data.js'
import { childCourses, childPage, sheet } from './child.js'
import { escape, icon, modal, toast } from './dom.js'
import { coursesOf, studyOf } from './learning.js'
import { snapshot } from './progress.js'
import { clean, day, summary } from './report.js'
import { href } from './router.js'
import { factRow, MAARIF } from './student.js'
import { empty, folder, frame, pill, table, thing, views } from './workspace.js'

/** The code that a student types in to be seen here. */
export function openInvite(user) {
  const dialog = modal(`<div class="lb-name invite-code"><h2>${user.role === 'teacher' ? 'Öğrenci ekle' : 'Çocuğunu ekle'}</h2><p>Öğrenci bu kodu kendi “Profilim” sayfasına yazsın.</p>
    <div class="code"><b>${escape(user.code)}</b><button type="button" class="lb-btn ghost small">${icon('copy', 18)}Kopyala</button></div></div>`, { label: 'Kod' })
  dialog.querySelector('.code button').onclick = async () => {
    try {
      await navigator.clipboard.writeText(user.code)
      toast('Kod kopyalandı.')
    } catch { toast(`Kopyalanamadı. Kod: ${user.code}`, 'info') }
  }
}

const invite = (title, text, points) => ({
  html: `<div class="lb-wrap page"><div class="page-head"><h1>${title}</h1><p>${text}</p></div><ul class="invite">${points.map(([image, head, body]) => `<li>${icon(image, 24)}<h2>${head}</h2><p>${body}</p></li>`).join('')}</ul><div class="lb-row"><a class="lb-btn" href="${href('/kayit')}">Ücretsiz hesap aç ${icon('right')}</a><a class="lb-btn ghost" href="${href('/giris')}">Giriş yap</a></div></div>`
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
      if (ok) return draw(data.students, box)
      box.innerHTML = empty('offline', 'Liste alınamadı', status ? escape(data.error ?? 'Yeniden dene.') : 'Sunucuya ulaşılamadı.', '<button type="button" class="lb-btn ghost" data-again>Yeniden dene</button>')
      box.querySelector('[data-again]').onclick = load
    }
    load()
    return () => { stopped = true }
  }
}
const skeleton = '<div data-live aria-live="polite"><div class="lb-wait"><i></i><i></i><i></i></div></div>'
const title = text => `<div class="page-head"><h1>${text}</h1></div>`

function nobody(box, app, text) {
  box.innerHTML = empty('users', text, `Kodun: ${escape(app.account.user.code)}. Öğrenci bunu kendi “Profilim” sayfasına yazsın.`, '<button type="button" class="lb-btn ghost" data-again>Yenile</button>')
  box.querySelector('[data-again]').onclick = () => app.refresh()
}
const livePrint = box => box.querySelector('[data-print]')?.addEventListener('click', () => print())
const withReport = students => students.map(student => ({ ...student, report: summary(student.progress) }))
const mean = values => values.length ? Math.round(values.reduce((a, b) => a + b) / values.length) : null
const percent = value => value === null ? '–' : `%${value}`
const bar = (done, all) => `<span class="cell-bar"><i class="lb-bar"><i style="--share:${all ? done / all : 0}"></i></i>${done}/${all}</span>`
const person = ({ id, name }) => `<a class="thing" href="${href('/ogretmen/ogrenci/' + encodeURIComponent(id))}"><b class="face">${escape(name.trim()[0]?.toLocaleUpperCase('tr') ?? '')}</b><strong>${escape(name)}</strong></a>`
const catalog = () => withState(clean({}))
const finished = (rows, id) => rows.map(({ report }) => report.list.find(item => item.id === id).state).filter(({ status }) => status === 'done')
const classCourses = rows => coursesOf(catalog()).map(course => {
  const share = rows.length ? course.items.reduce((sum, { id }) => sum + finished(rows, id).length, 0) / (course.items.length * rows.length) : 0
  return { ...course, level: share, label: `%${Math.round(share * 100)}`, path: '/ogretmen/dersler?ders=' + encodeURIComponent(course.subject) }
})

/** The teacher pages share the same door. Returns what to show instead, or null. */
function notTeacher({ account: { user } }) {
  if (user?.role === 'student') return { html: `<div class="lb-wrap page"><h1 class="lb-sr">Öğretmen paneli</h1>${empty('lock', 'Bu bölüm öğretmenler için', 'Sen öğrenci hesabıyla giriş yaptın.', `<a class="lb-btn" href="${href('/panel')}">Panelime git</a>`)}</div>` }
  if (user?.role === 'parent') return { redirect: '/veli' }
  if (!user) return invite('Öğretmen paneli', 'Sınıfının hangi deneyde, hangi soruda takıldığını tek sayfada gör.', [
    ['users', 'Kodunu paylaş', 'Öğretmen hesabına 6 karakterlik bir kod verilir. Öğrenci kodu kendi profiline yazar.'],
    ['target', 'Takılınan yeri gör', 'Her öğrencinin adımı, puanı, yanlış denemesi ve en çok zorlandığı soru listelenir.'],
    ['book', 'Deney ver', 'Seçtiğin deney sınıfındaki her öğrencinin panelinde görünür.']])
  return null
}

/** The first page of the teacher: numbers, who needs help, what was given and the courses of the class. */
export function teacher(app) {
  const away = notTeacher(app)
  if (away) return away
  const { user } = app.account
  return {
    html: frame(user, '/ogretmen', title('Panelim') + skeleton),
    mount: live(app, (students, box) => {
      if (!students.length) return nobody(box, app, 'Henüz öğrencin yok')
      const rows = withReport(students), questions = new Map()
      for (const { name, report } of rows) for (const page of report.pages) if (page.stuck) questions.set(page.stuck.stem, { title: page.choice?.title ?? page.title, names: [...questions.get(page.stuck.stem)?.names ?? [], name] })
      const hard = [...questions].sort((a, b) => b[1].names.length - a[1].names.length).slice(0, 3), idle = rows.filter(({ report }) => !report.pages.length)
      const given = catalog().filter(({ id }) => user.tasks.some(task => task.id === id)), latest = rows.flatMap(row => row.report.pages.map(page => ({ row, page }))).sort((a, b) => b.page.date - a.page.date).slice(0, 5)
      box.innerHTML = `${factRow([['users', rows.length, 'Öğrenci'], ['done', rows.reduce((sum, { report }) => sum + report.done.length, 0), 'Biten deney'], ['target', percent(mean(rows.map(({ report }) => report.average).filter(value => value !== null))), 'Ortalama'], ['book', given.length, 'Verilen deney']])}
        <section><h2>Dersler</h2><div class="folders">${classCourses(rows).map(folder).join('')}</div></section>
        <div class="admin"><div>
          <section><h2>Verilen deneyler</h2>${given.length ? table(['Deney', 'Bitiren', 'Ortalama'], given.map(item => { const done = finished(rows, item.id); return [thing('/ogretmen/dersler?ders=' + encodeURIComponent(item.subject), item.image, item.title), bar(done.length, rows.length), percent(mean(done.map(({ score }) => score).filter(Number.isFinite)))] })) : empty('book', 'Henüz deney vermedin', 'Bir ders klasöründen seç.')}</section>
          <section><h2>Son çalışmalar</h2>${table(['Öğrenci', 'Deney', 'Durum', 'Tarih'], latest.map(({ row, page }) => [person(row), escape(page.choice?.title ?? page.title), pill({ status: page.done ? 'done' : 'open', note: `${page.stages[page.stage] ?? 'Başlangıç'} adımında` }), day(page.date)]))}</section></div>
          ${hard.length || idle.length ? `<aside class="tile help"><h2>Önce bunlara bak</h2><ul>${hard.map(([stem, { title, names }]) => `<li>${icon('target', 18)}<div><strong>${escape(title)}</strong><p>${escape(stem)}</p><small>${escape(names.join(', '))}</small></div></li>`).join('')}${idle.length ? `<li>${icon('clock', 18)}<div><strong>Başlamayan</strong><small>${escape(idle.map(({ name }) => name).join(', '))}</small></div></li>` : ''}</ul></aside>` : ''}</div>`
    })
  }
}

/** Everyone in the class. A row opens the page of the student. */
export function pupils(app) {
  const away = notTeacher(app)
  if (away) return away
  return {
    html: frame(app.account.user, '/ogretmen/ogrenciler', title('Öğrencilerim') + skeleton),
    mount: live(app, (students, box) => {
      if (!students.length) return nobody(box, app, 'Henüz öğrencin yok')
      box.innerHTML = table(['Öğrenci', 'Sınıf', 'Biten', 'Ortalama', 'Takıldığı deney', 'Son çalışma'], withReport(students).map(row => {
        const { grade, report } = row, hard = report.stuck[0]
        return [person(row), grade ? escape(grade) : '–', bar(report.done.length, report.list.length), percent(report.average), hard ? escape(hard.choice?.title ?? hard.title) : '–', day(report.last)]
      }))
    })
  }
}

const TABS = [['ozet', 'panel', 'Özet'], ['deneyler', 'flask', 'Deneyler'], ['gelisim', 'trend', 'Gelişim'], ['rapor', 'print', 'Rapor']]
export function pupil(app, { id, query }) {
  const away = notTeacher(app)
  if (away) return away
  const part = TABS.find(([name]) => name === query.get('bolum'))?.[0] ?? 'ozet', base = '/ogretmen/ogrenci/' + encodeURIComponent(id), crumbs = name => [['/ogretmen/ogrenciler', 'Öğrencilerim'], ['', name]]
  return {
    crumbs: crumbs('Öğrenci'),
    html: frame(app.account.user, '/ogretmen/ogrenciler', skeleton),
    mount: live(app, (students, box) => {
      const student = students.find(student => student.id === id)
      if (!student) return void (box.innerHTML = empty('users', 'Bu öğrenci listende yok', 'Bağlantıyı kaldırmış olabilir.', `<a class="lb-btn" href="${href('/ogretmen/ogrenciler')}">Öğrencilerim</a>`))
      app.crumbs(crumbs(student.name))
      box.innerHTML = childPage(student, part, views('Bölüm', TABS.map(([name, image, text]) => [name, name === 'ozet' ? base : `${base}?bolum=${name}`, image, text]), part))
      livePrint(box)
    })
  }
}

/** Lessons as folders. Inside: how far the class is in every experiment, and the button that gives it to the class. */
export function lessons(app, { query }) {
  const away = notTeacher(app)
  if (away) return away
  const { user } = app.account, open = coursesOf(catalog()).find(({ subject }) => subject === query.get('ders'))
  return {
    crumbs: open && [['/ogretmen/dersler', 'Dersler'], ['', open.name]],
    html: frame(user, open ? '/ogretmen/dersler?ders=' + encodeURIComponent(open.subject) : '/ogretmen/dersler', title(open?.name ?? 'Dersler') + skeleton),
    mount: live(app, (students, box) => {
      const rows = withReport(students), given = id => app.account.user.tasks.some(task => task.id === id)
      if (!open) return void (box.innerHTML = `<div class="folders big">${classCourses(rows).map(folder).join('')}</div>`)
      const button = item => { const on = given(item.id); return `<button type="button" class="lb-btn small${on ? '' : ' ghost'}" data-task="${item.id}" aria-pressed="${on}" aria-label="${escape(item.title)}: sınıfa ver">${on ? `${icon('check', 18)}Verildi` : 'Sınıfa ver'}</button>` }
      box.innerHTML = table(['Deney', 'Konu', 'Bitiren', 'Ortalama', ''], open.items.map(item => {
        const done = finished(rows, item.id)
        return [thing('/deney/' + item.id, item.image, item.title), escape(studyOf(item)?.topic ?? '–'), bar(done.length, rows.length), percent(mean(done.map(({ score }) => score).filter(Number.isFinite))), button(item)]
      }))
      box.onclick = async event => {
        const at = event.target.closest('[data-task]')
        if (!at || at.disabled) return
        const on = at.getAttribute('aria-pressed') !== 'true', { task: id } = at.dataset
        at.disabled = true
        const { ok, data } = await app.account.task(id, on)
        at.disabled = false
        if (!ok) return toast(data.error ?? 'Kaydedilemedi. Yeniden dene.', 'error')
        at.outerHTML = button({ id, title: at.closest('tr').querySelector('strong').textContent })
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
  return {
    html: frame(app.account.user, '/ogretmen/beceriler', title('Maarif becerileri') + skeleton),
    mount: live(app, (students, box) => {
      if (!students.length) return nobody(box, app, 'Henüz öğrencin yok')
      const rows = withReport(students), names = rows[0].report.skills.map(({ name }) => name), of = (row, name) => row.report.skills.find(skill => skill.name === name)
      const used = name => rows.filter(row => of(row, name).done).length, rare = [...names].sort((a, b) => used(a) - used(b))[0], item = of(rows[0], rare).items[0]
      box.innerHTML = `<section class="now"><img src="${item.image}" alt=""><div><small>En az kullanılan beceri · ${used(rare)}/${rows.length} öğrenci</small><h2>${escape(rare)}</h2></div><a class="lb-btn" href="${href('/ogretmen/dersler?ders=' + encodeURIComponent(item.subject))}">Deney ver ${icon('right', 18)}</a></section>
        <section><div class="scroll"><table class="map"><thead><tr><th>Beceri</th>${rows.map(({ name }) => `<th>${escape(name)}</th>`).join('')}</tr></thead><tbody>${names.map(name => `<tr><th scope="row">${escape(name)}</th>${rows.map(row => { const { done } = of(row, name); return `<td><b data-heat="${Math.min(3, done)}">${done}</b></td>` }).join('')}</tr>`).join('')}</tbody></table></div>${MAARIF}</section>`
    })
  }
}

/** Which child a parent with more than one is looking at. */
let chosen = null
const CHILD = { ozet: '/veli', kurslar: '/veli/kurslar', deneyler: '/veli/deneyler', gelisim: '/veli/gelisim', rapor: '/veli/rapor' }

/** The parent pages: the side bar has one page for each part. */
const parentPage = part => (app, { query }) => {
  const { user } = app.account
  if (user?.role === 'teacher') return { redirect: '/ogretmen' }
  if (user?.role === 'student') return { html: `<div class="lb-wrap page"><h1 class="lb-sr">Veli paneli</h1>${empty('lock', 'Bu bölüm veliler için', 'Velin kendi hesabını açıp sana bir kod verir. Kodu profiline yazarsan çalışmanı görür.', `<a class="lb-btn" href="${href('/profil')}">Profilime git</a>`)}</div>` }
  // No redirect here: right after a reload the account is not known yet, and the address must stay.
  if (!user) return {
    // Demo: no account, only what this computer knows.
    html: `<div class="lb-wrap page"><div class="page-head"><h1>Veli paneli</h1><p>Demo: bu bilgisayardaki öğrencinin gerçek çalışması.</p></div>
      <p class="lb-note no-print">${icon('info', 18)}<span>Çocuğun başka bir bilgisayarda çalışıyorsa <a href="${href('/kayit')}">veli hesabı aç</a>; sana verilen kodu çocuğun kendi profiline yazar ve çalışması burada görünür.</span></p>
      ${sheet(snapshot(), app.store.name || 'Öğrenci')}</div>`,
    mount: livePrint
  }
  const subject = part === 'kurslar' && query.get('ders'), path = course => CHILD.kurslar + '?ders=' + encodeURIComponent(course.subject), course = subject && coursesOf(catalog()).find(course => course.subject === subject)
  return {
    crumbs: course ? [[CHILD.kurslar, 'Kursları'], ['', course.name]] : undefined,
    html: frame(user, course ? path(course) : CHILD[part], skeleton),
    mount: live(app, (students, box) => {
      if (!students.length) return nobody(box, app, 'Henüz bağlı bir öğrenci yok')
      const show = () => {
        const student = students.find(({ id }) => id === chosen) ?? students[0]
        box.innerHTML = `${students.length > 1 ? `<div class="tabs no-print" role="group" aria-label="Öğrenci">${students.map(({ id, name }) => `<button type="button" aria-pressed="${id === student.id}" data-child="${escape(id)}">${escape(name)}</button>`).join('')}</div>` : ''}${part === 'kurslar' ? childCourses(student, subject, path) : childPage(student, part)}`
        livePrint(box)
        for (const button of box.querySelectorAll('[data-child]')) button.onclick = () => { chosen = button.dataset.child; show() }
      }
      show()
    })
  }
}
export const parent = Object.fromEntries(Object.keys(CHILD).map(part => [part, parentPage(part)]))
