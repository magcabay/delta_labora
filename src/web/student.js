// Pages of the student. Every number is counted from saved work; without work the page says so.
import { save } from '../core/journal.js'
import { CARDS } from '../teacher/questions.js'
import { card, liveCards } from './cards.js'
import { EXPERIMENTS } from './catalog-data.js'
import { escape, icon, modal, motionOff, setMotion, toast } from './dom.js'
import { addIdea, badges, clear, ideas, removeIdea, snapshot } from './progress.js'
import { day, spent, summary } from './report.js'
import { href } from './router.js'

const nav = at => `<nav class="side" aria-label="Öğrenci bölümleri">${[['/panel', 'panel', 'Kontrol panelim'], ['/defterim', 'notebook', 'Defterim'], ['/basarilarim', 'trophy', 'Başarılarım'], ['/profil', 'settings', 'Profil ve ayarlar']].map(([path, image, text]) => `<a href="${href(path)}" ${path === at ? 'aria-current="page"' : ''}>${icon(image)}${text}</a>`).join('')}</nav>`
const frame = (at, inside) => `<div class="lb-wrap page with-side">${nav(at)}<div class="side-main">${inside}</div></div>`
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

function ideaList() {
  const list = ideas()
  return list.length ? `<ul class="ideas">${list.slice().reverse().map(({ id, name, question, how, date }) => `<li><div><h3>${escape(name)}</h3><p>${escape(question)}</p>${how ? `<p class="idea-how">${escape(how)}</p>` : ''}<small>${day(date)}</small></div><button type="button" class="lb-iconbtn" data-drop="${escape(id)}" aria-label="${escape(name)} önerisini sil">${icon('trash', 18)}</button></li>`).join('')}</ul>` : ''
}

export function panel(app) {
  const away = elsewhere(app)
  if (away) return away
  const data = snapshot(), report = summary(data), { list, done, open, pages, average, seconds, next } = report, { user } = app.account, name = user?.name || app.store.name
  const top = open[0], rest = open.slice(1), won = badges(EXPERIMENTS, data).filter(badge => badge.won), tip = next[0]
  const facts = [['done', `${done.length}/${list.length}`, 'tamamlanan deney'], ['target', average === null ? '–' : `%${average}`, 'ortalama puan'], ['clock', spent(seconds), 'deneyde geçen süre'], ['award', data.profile.cards?.length ?? 0, 'kanıt kartı']]
  return {
    html: frame('/panel', `
      <div class="page-head"><div><h1>Merhaba${name ? `, ${escape(name)}` : ''}</h1><p>Bugün ne keşfetmek istersin?</p></div><a class="lb-btn" href="${href('/deneyler')}">${icon('flask')}Deneyleri keşfet</a></div>
      ${user ? '' : `<p class="lb-note">${icon('info', 18)}<span>Misafir olarak çalışıyorsun. İlerlemen yalnız bu bilgisayarda saklanır. <a href="${href('/kayit')}">Hesap açarsan</a> çalışman hesabına taşınır.</span></p>`}
      ${top ? `<section class="go-on"><img src="${top.image}" alt=""><div><p class="lb-kicker">Kaldığın yerden devam et</p><h2>${escape(top.title)}</h2><p>${escape(top.state.note)}</p><i class="lb-bar"><i style="--share:${top.state.share}"></i></i><button type="button" class="lb-btn" data-start="${top.id}">Deneye devam et ${icon('right')}</button></div></section>`
        : tip ? `<section class="go-on"><img src="${tip.image}" alt=""><div><p class="lb-kicker">${done.length ? 'Sıradaki deneyin' : 'İlk deneyin'}</p><h2>${escape(tip.title)}</h2><p>${escape(tip.story)}</p><button type="button" class="lb-btn" data-start="${tip.id}">Deneye başla ${icon('right')}</button></div></section>`
          : `<section class="go-on all"><div><p class="lb-kicker">Tebrikler</p><h2>Bütün deneyleri tamamladın.</h2><p>Puanını yükseltmek için bir deneyi yeniden yapabilir ya da aşağıda kendi deneyini önerebilirsin.</p></div></section>`}
      <dl class="facts">${facts.map(([image, value, text]) => `<div>${icon(image, 22)}<dd>${value}</dd><dt>${text}</dt></div>`).join('')}</dl>
      ${rest.length ? `<section><h2>Yarım kalanlar</h2><div class="rows">${rest.map(item => `<a class="row" href="${href('/deney/' + item.id)}"><img src="${item.image}" alt=""><span><strong>${escape(item.title)}</strong><small>${escape(item.state.note)}</small></span><i class="lb-bar"><i style="--share:${item.state.share}"></i></i>${icon('next')}</a>`).join('')}</div></section>` : ''}
      ${next.length > (top ? 0 : 1) ? `<section><div class="lb-head between"><h2>Senin için öneriler</h2><a class="lb-link" href="${href('/deneyler')}">Tüm deneyler ${icon('right', 18)}</a></div>
        <div class="tip"><b class="can-face" aria-hidden="true"><i></i><i></i></b><p><strong>Can</strong> ${reason(next[top ? 0 : 1], report)}</p></div>
        <div class="lb-grid three">${next.slice(top ? 0 : 1, top ? 3 : 4).map(item => card(item)).join('')}</div></section>` : ''}
      <div class="two">
        <section><div class="lb-head between"><h2>Son çalışmalarım</h2><a class="lb-link" href="${href('/defterim')}">Defterim ${icon('right', 18)}</a></div>
          ${pages.length ? `<ul class="recent">${pages.slice(0, 5).map(page => `<li><span>${icon(page.done ? 'done' : 'clock', 18)}</span><div><strong>${escape(page.choice?.title ?? page.title)}</strong><small>${page.done ? `Tamamlandı${page.score === undefined ? '' : ` · Puan %${page.score}`}` : `${escape(page.stages[page.stage] ?? 'Başlangıç')} adımında`}</small></div><time>${day(page.date)}</time></li>`).join('')}</ul>` : empty('notebook', 'Henüz kayıt yok', 'İlk deneyinden sonra ölçümlerin ve cevapların burada görünür.')}</section>
        <section><div class="lb-head between"><h2>Rozetlerim</h2><a class="lb-link" href="${href('/basarilarim')}">Başarılarım ${icon('right', 18)}</a></div>
          ${won.length ? `<ul class="badges small">${won.slice(0, 4).map(badgeRow).join('')}</ul>` : empty('trophy', 'İlk rozetin seni bekliyor', 'Bir deneyi sonuna kadar bitir, “İlk deney” rozetini kazan.')}</section>
      </div>
      <section class="idea"><div><h2>Kendi deneyini öner</h2><p>Merak ettiğin bir soru mu var? Yaz; öğretmenin ya da velin seni izliyorsa panelinde görür.</p>${'<div class="idea-list"></div>'}</div>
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
      ${page.choice ? `<button type="button" class="lb-link" data-start="${page.choice.id}">${page.done ? 'Deneyi yeniden yap' : 'Kaldığın yerden devam et'} ${icon('right', 18)}</button>` : ''}</article>`
  }
  return {
    html: frame('/defterim', `<div class="page-head between"><div><h1>Defterim</h1><p>Ölçümlerin, kanıtladıkların ve evde gözlemin.</p></div>${pages.length ? `<button type="button" class="lb-btn ghost" data-print>${icon('print')}Yazdır</button>` : ''}</div>
      ${pages.length ? `<div class="sheets">${pages.map(sheet).join('')}</div>` : empty('notebook', 'Defterin boş', 'Bir deney yap; tabletine yazdığın her ölçüm ve cevap buraya kendiliğinden gelir.', `<a class="lb-btn" href="${href('/deneyler')}">Deney seç ${icon('right')}</a>`)}`),
    mount(root) {
      liveCards(root, app)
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
    html: frame('/basarilarim', `<div class="page-head"><h1>Başarılarım</h1><p>${won.length ? `${all.length} rozetten ${won.length} tanesini kazandın.` : 'Rozetler gerçek çalışmandan sayılır. İlk rozetin bir deney uzağında.'}</p></div>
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
    ${user?.role === 'student' ? `<section class="set"><div><h2>Öğretmenim ve velim</h2><p>Sana verdikleri 6 karakterlik kodu yazarsan deneylerini, takıldığın yeri, puanını ve notlarını görürler. İstediğin an kaldırırsın.</p></div>
      <div><form data-form="follow" class="inline"><div class="lb-field"><label for="p-code">Kod</label><div class="lb-input"><input id="p-code" name="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"></div></div><button class="lb-btn ghost">Bağlan</button></form><p class="lb-error" data-follow role="alert"></p>
        ${user.watchers.length ? `<ul class="watchers">${user.watchers.map(({ id, name, role }) => `<li>${icon(role === 'teacher' ? 'book' : 'users')}<span><strong>${escape(name)}</strong><small>${role === 'teacher' ? 'Öğretmen' : 'Veli'}</small></span><button type="button" class="lb-btn ghost small" data-unfollow="${escape(id)}">Kaldır</button></li>`).join('')}</ul>` : '<p class="quiet">Şu an çalışmanı kimse görmüyor.</p>'}</div></section>` : ''}
    <section class="set"><div><h2>Hareket</h2><p>Animasyonları, otomatik kaydırmayı ve deneylerdeki sarsıntıyı durdurur.</p></div><div><button type="button" class="lb-switch" role="switch" data-motion aria-checked="${motionOff()}"><i></i>Animasyonları durdur</button></div></section>
    ${user ? '' : `<section class="set"><div><h2>Hesap</h2><p>Hesap açarsan bu bilgisayardaki çalışman hesabına taşınır ve başka bilgisayarda da açılır.</p></div><div class="lb-row">${available === false ? '<p class="quiet">Üyelik sunucusu şu an kapalı.</p>' : `<a class="lb-btn" href="${href('/kayit')}">Hesap aç</a><a class="lb-btn ghost" href="${href('/giris')}">Giriş yap</a>`}</div></section>`}
    <section class="set"><div><h2>Verilerim</h2><p>Nasıl saklandığını <a href="${href('/gizlilik')}">gizlilik politikasında</a> oku.</p></div><div class="lb-row">
      ${student ? `<button type="button" class="lb-btn ghost" data-reset>${icon('reset')}İlerlememi sıfırla</button>` : ''}${user ? `<button type="button" class="lb-btn ghost danger" data-remove>${icon('trash')}Hesabımı sil</button>` : ''}</div></section>`
  return {
    html: student ? frame('/profil', inside) : `<div class="lb-wrap page">${inside}</div>`,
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
      return () => window.removeEventListener('labora:motion', drawMotion)
    }
  }
}
