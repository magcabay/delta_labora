// Teacher and parent pages. Only students who entered the code of this account are listed.
import { escape, icon, toast } from './dom.js'
import { snapshot } from './progress.js'
import { day, spent, summary } from './report.js'
import { href } from './router.js'
import { empty } from './student.js'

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
  const list = [], hard = stuck.find(page => page.stuck)
  if (hard) list.push(`“${hard.stuck.stem}” sorusunu ${hard.stuck.tries} kez denedi. Cevabı söylemeden, nedenini kendi cümlesiyle anlatmasını isteyin.`)
  const half = stuck.find(page => !page.done)
  if (half) list.push(`“${half.choice?.title ?? half.title}” deneyi yarım kaldı. Birlikte açıp kaldığı adımdan devam edebilirsiniz.`)
  if (done.length && !pages.some(({ note }) => note)) list.push('Her deneyin sonunda evde güvenle yapılacak küçük bir görev var. Henüz gözlem yazmadı; birlikte deneyip defterine yazabilirsiniz.')
  if (data.ideas.length) list.push(`Kendi deney fikrini yazdı: “${data.ideas.at(-1).name}”. Neden merak ettiğini sorun.`)
  if (next[0]) list.push(`Sıradaki deney için önerimiz: “${next[0].title}” (${next[0].minutes} dakika, ${next[0].difficulty.toLocaleLowerCase('tr')}).`)
  return list
}

/** The printable summary of one student. */
function sheet(raw, name, { seen, grade } = {}) {
  const report = summary(raw), { list, done, pages, average, seconds, wrong, stuck, data } = report
  const facts = [[`${done.length}/${list.length}`, 'tamamlanan deney'], [average === null ? '–' : `%${average}`, 'ortalama puan'], [spent(seconds), 'deneyde geçen süre'], [wrong, 'yanlış deneme'], [data.profile.cards.length, 'kanıt kartı']]
  const missing = done.filter(item => !pages.some(page => page.choice?.id === item.id))
  return `<article class="report"><header><div><h2>${escape(name)}</h2><p>${[grade && `${escape(grade)}. sınıf`, report.last ? `Son çalışma: ${day(report.last)}` : seen ? `Son giriş: ${day(seen)}` : ''].filter(Boolean).join(' · ')}</p></div><button type="button" class="lb-btn ghost" data-print>${icon('print')}Özeti yazdır</button></header>
    ${pages.length || done.length || data.finds.length ? `<dl class="facts five">${facts.map(([value, text]) => `<div><dd>${value}</dd><dt>${text}</dt></div>`).join('')}</dl>
      ${stuck.length ? `<section class="stuck"><h3>${icon('target')}Takıldığı yer</h3><ul>${stuck.slice(0, 3).map(page => `<li><strong>${escape(page.choice?.title ?? page.title)}</strong><span>${page.done ? 'Deneyi bitirdi' : `${escape(page.stages[page.stage] ?? 'Başlangıç')} adımında kaldı`}${page.stuck ? `. En çok “${escape(page.stuck.stem)}” sorusunda zorlandı (${page.stuck.tries} deneme)` : ''}.</span></li>`).join('')}</ul></section>` : ''}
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

export function teacher(app) {
  const { user } = app.account
  if (user?.role === 'student') return { html: `<div class="lb-wrap page">${empty('lock', 'Bu bölüm öğretmenler için', 'Sen öğrenci hesabıyla giriş yaptın.', `<a class="lb-btn" href="${href('/panel')}">Kontrol panelime git</a>`)}</div>` }
  if (user?.role === 'parent') return { redirect: '/veli' }
  if (!user) return invite('Öğretmen paneli', 'Sınıfının hangi deneyde, hangi soruda takıldığını tek sayfada gör.', [
    ['users', 'Kodunu paylaş', 'Öğretmen hesabına 6 karakterlik bir kod verilir. Öğrenci kodu kendi profiline yazar.'],
    ['target', 'Takılınan yeri gör', 'Her öğrencinin adımı, puanı, yanlış denemesi ve en çok zorlandığı soru listelenir.'],
    ['print', 'Özeti yazdır', 'Öğrenci özetini yazdırıp dosyasına koyabilirsin.']])
  return {
    html: `<div class="lb-wrap page"><div class="page-head between"><div><h1>Merhaba, ${escape(user.name)}</h1><p>Sınıfının çalışması. Yalnız kodunu yazan öğrenciler görünür.</p></div>${codeBox(user.code, 'Sınıf kodun')}</div>${skeleton}</div>`,
    mount(root) {
      liveCode(root)
      return live(app, ({ students }, box) => {
        if (!students.length) return void (box.innerHTML = empty('users', 'Henüz öğrencin yok', `Öğrencilerin hesap açıp “Profil ve ayarlar” sayfasına ${escape(user.code)} kodunu yazsın. Çalışmaları burada görünür.`, '<button type="button" class="lb-btn ghost" data-again>Listeyi yenile</button>'), box.querySelector('[data-again]').onclick = () => app.refresh())
        const rows = students.map(student => ({ ...student, report: summary(student.progress) })), scored = rows.map(({ report }) => report.average).filter(value => value !== null)
        const questions = new Map()
        for (const { report } of rows) for (const page of report.pages) if (page.stuck) questions.set(page.stuck.stem, (questions.get(page.stuck.stem) ?? 0) + 1)
        const hard = [...questions].sort((a, b) => b[1] - a[1])[0]
        box.innerHTML = `<dl class="facts">${[[rows.length, 'öğrenci'], [rows.reduce((sum, { report }) => sum + report.done.length, 0), 'tamamlanan deney'], [scored.length ? `%${Math.round(scored.reduce((a, b) => a + b) / scored.length)}` : '–', 'sınıf ortalaması'], [rows.filter(({ report }) => report.open.length).length, 'yarım deneyi olan öğrenci']].map(([value, text]) => `<div><dd>${value}</dd><dt>${text}</dt></div>`).join('')}</dl>
          ${hard ? `<p class="lb-note">${icon('target', 18)}<span>En çok zorlanılan soru: <strong>“${escape(hard[0])}”</strong> (${hard[1]} öğrenci). Derste birlikte konuşmak için iyi bir başlangıç.</span></p>` : ''}
          <div class="scroll"><table class="class"><thead><tr><th>Öğrenci</th><th>Sınıf</th><th>Tamamlanan</th><th>Ortalama</th><th>Takıldığı yer</th><th>Son çalışma</th><th><span class="lb-sr">Ayrıntı</span></th></tr></thead><tbody>
          ${rows.map(({ name, grade, report }, i) => { const at = report.stuck[0]; return `<tr><td><strong>${escape(name)}</strong></td><td>${grade ? escape(grade) : '–'}</td><td>${report.done.length}/${report.list.length}</td><td>${report.average === null ? '–' : `%${report.average}`}</td><td>${at ? escape(at.stuck?.stem ?? `${at.choice?.title ?? at.title}: ${at.stages[at.stage] ?? 'Başlangıç'}`) : '–'}</td><td>${day(report.last)}</td><td><button type="button" class="lb-btn ghost small" data-who="${i}" aria-label="${escape(name)}: özeti aç">Özet</button></td></tr>` }).join('')}</tbody></table></div><div class="chosen"></div>`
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
    html: `<div class="lb-wrap page"><div class="page-head between"><div><h1>Merhaba, ${escape(user.name)}</h1><p>Çocuğunun deneyleri, takıldığı yer ve evde birlikte yapabilecekleriniz.</p></div>${codeBox(user.code, 'Veli kodun')}</div>${skeleton}</div>`,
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
