// The room of a signed-in person: the side bar, folders and tables that every personal page shares.
import { escape, icon, logo } from './dom.js'
import { pageId, snapshot } from './progress.js'
import { summary } from './report.js'
import { href } from './router.js'

const SIDES = {
  student: [['/panel', 'panel', 'Panelim'], ['/kurslarim', 'grade', 'Kurslarım'], ['/deneylerim', 'flask', 'Deneylerim'], ['/test', 'target', 'Test çöz'], ['/defterim', 'notebook', 'Defterim'], ['/ilerlemem', 'trend', 'İlerlemem']],
  teacher: [['/ogretmen', 'panel', 'Panelim'], ['/ogretmen/dersler', 'grade', 'Dersler'], ['/ogretmen/ogrenciler', 'users', 'Öğrencilerim'], ['/ogretmen/beceriler', 'target', 'Maarif becerileri'], ['/deneyler', 'flask', 'Deneyler']],
  parent: [['/veli', 'panel', 'Panelim'], ['/veli/kurslar', 'grade', 'Kursları'], ['/veli/deneyler', 'flask', 'Deneyleri'], ['/veli/gelisim', 'trend', 'Gelişimi'], ['/veli/rapor', 'print', 'Rapor']]
}
/** The section that holds the course folders. */
const COURSES = { student: '/kurslarim', teacher: '/ogretmen/dersler', parent: '/veli/kurslar' }
const PEOPLE = [['student', 'Öğrenci'], ['teacher', 'Öğretmen'], ['parent', 'Veli']]
/** Says that the numbers are invented, and changes the example person. */
const demoBar = user => user?.demo ? `<div class="demo-bar"><p><strong>Demo</strong> Veriler örnektir. <button type="button" data-demo-end aria-label="Demodan çık">Çık</button></p><div role="group" aria-label="Demo hesabı">${PEOPLE.map(([role, text]) => `<button type="button" data-demo-role="${role}" aria-pressed="${role === user.role}">${text}</button>`).join('')}</div></div>` : ''

export const folderPath = course => '/kurslarim?ders=' + encodeURIComponent(course.subject)
const link = (path, at, inside) => `<a href="${href(path)}" ${path === at ? 'aria-current="page"' : ''}>${inside}</a>`

/** at: the address of the section that is open. The course folders hang under the courses; only the student's own show numbers. */
export const frame = (user, at, inside) => {
  const role = user?.role ?? 'student', folders = summary(snapshot()).courses
  const tree = `<div class="side-tree">${folders.map(course => link(`${COURSES[role]}?ders=${encodeURIComponent(course.subject)}`, at, `<i class="mini" data-subject="${course.subject}">${icon('folder', 16)}</i>${course.name}${role === 'student' ? `<small>${course.done}/${course.items.length}</small>` : ''}`)).join('')}</div>`
  return `<div class="with-side"><aside class="side">
      <a class="lb-logo" href="${href('/')}" aria-label="Labora ana sayfa">${logo}<span>Labora</span></a>
      ${role === 'student' ? `<a class="lb-btn small side-new" href="${href('/deneyler')}">${icon('plus', 18)}Yeni deney</a>` : `<button type="button" class="lb-btn small side-new" data-invite>${icon('plus', 18)}${role === 'teacher' ? 'Öğrenci ekle' : 'Çocuk ekle'}</button>`}
      <nav aria-label="Bölümler">${SIDES[role].map(([path, image, text]) => link(path, at, icon(image, 18) + text) + (path === COURSES[role] ? tree : '')).join('')}</nav>
      <div class="side-end">${demoBar(user)}<nav aria-label="Hesap">${link('/profil', at, icon('user', 18) + 'Profilim')}${link('/hakkinda', at, icon('info', 18) + 'Hakkında')}</nav></div>
    </aside><div class="side-main">${inside}</div></div>`
}
export const empty = (image, title, text, action = '') => `<div class="lb-empty">${icon(image, 32)}<h2>${title}</h2><p>${text}</p>${action}</div>`

/** A folder with the pictures of its experiments looking out. label and level: another number than the finished experiments. */
export const folder = ({ path, name, subject = '', items, done, label = `${done}/${items.length}`, level = done / items.length }) => `<a class="folder" data-subject="${subject}" href="${href(path)}"><span class="folder-art" aria-hidden="true"><i></i>${items.slice(0, 2).map(({ image }) => `<img src="${image}" alt="" loading="lazy">`).join('')}<b></b></span><span class="folder-name"><strong>${escape(name)}</strong><small>${label}</small><u style="--share:${level}"></u></span></a>`

export const tag = subject => `<span class="tag" data-subject="${escape(subject)}">${escape(subject)}</span>`
export const pill = ({ status, note }) => `<span class="pill" data-s="${status}">${status === 'done' ? 'Tamamlandı' : status === 'new' ? 'Başlamadı' : escape(note)}</span>`
/** A table of things that open. rows: [first cell, ...cells] */
export const table = (heads, rows) => `<div class="scroll"><table class="db"><thead><tr>${heads.map(text => `<th>${text || '<span class="lb-sr">İşlem</span>'}</th>`).join('')}</tr></thead><tbody>${rows.map(cells => `<tr>${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
/** The first cell: picture and name. The link covers the whole row. */
export const thing = (path, image, title) => `<a class="thing" href="${href(path)}"><img src="${image}" alt="" loading="lazy"><strong>${escape(title)}</strong></a>`
export const views = (label, list, at) => `<nav class="views" aria-label="${label}">${list.map(([id, path, image, text, count]) => `<a href="${href(path)}" ${id === at ? 'aria-current="true"' : ''}>${icon(image, 16)}${text}${count === undefined ? '' : `<small>${count}</small>`}</a>`).join('')}</nav>`
export const pagePath = item => '/defterim/' + encodeURIComponent(pageId(item))
