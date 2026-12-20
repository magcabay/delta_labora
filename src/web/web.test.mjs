// The parts of the site that decide something: merging work, states, badges, addresses and the account server.
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { json } from 'node:stream/consumers'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { badges, merge, pageId, stateOf } from './progress.js'
import { FIRST } from './first-questions.js'
import { href, match, parse } from './router.js'
import { createAccounts } from './server/accounts.mjs'
import { openStore } from './server/store.mjs'
import { LENGTH, TOPICS, draw, questionsOf } from './quiz-bank.js'

// ——— Addresses ———
assert.deepEqual(match('/deney/:id', '/deney/orbit'), { id: 'orbit' })
assert.equal(match('/deney/:id', '/deneyler'), null)
assert.equal(match('/deney/:id', '/deney/%E0%A4%A'), null)
assert.equal(parse('/deneyler/?ders=Fizik#x').path, '/deneyler')
assert.equal(parse('/deneyler?ders=Fizik#x').query.get('ders'), 'Fizik')
assert.equal(href('/panel'), '/panel')

// ——— Two copies of the same work: nothing finished is lost ———
const a = { profile: { name: 'Elif', completedExperiments: ['orbit'], cards: [] }, journal: { 'orbit-lab': { done: false, date: 20, stage: 1 } }, finds: ['x'], ideas: [{ id: '1', name: 'A' }] }
const b = { profile: { completedExperiments: ['alkali'], cards: ['card-orbit'] }, journal: { 'orbit-lab': { done: true, score: 90, time: '4:10', date: 10, note: 'ip' } }, finds: ['y'], ideas: [{ id: '1', name: 'A' }, { id: '2', name: 'B' }] }
const both = merge(a, b)
assert.deepEqual(both.profile.completedExperiments.sort(), ['alkali', 'orbit'])
assert.equal(both.journal['orbit-lab'].done, true)
assert.equal(both.journal['orbit-lab'].score, 90)
assert.equal(both.journal['orbit-lab'].note, 'ip')
assert.equal(both.ideas.length, 2)
assert.deepEqual(merge(null, 'x').finds, [])
{
  const old = { right: 1, total: 5, date: 1 }, fresh = { right: 4, total: 5, date: 2 }
  const { study } = merge({ study: { tests: { circuit: old }, wrong: [] } }, { study: { tests: { circuit: fresh }, levels: { Kimya: 2 }, wrong: ['x'], notes: { circuit: 'not' } } })
  assert.deepEqual(study, { notes: { circuit: 'not' }, tests: { circuit: fresh }, levels: { Kimya: 2 }, wrong: [] }, 'The newer test result wins and a solved question stays solved')
}

// ——— State of a catalog entry ———
const orbit = { id: 'orbit', to: 'orbit-lab', subject: 'Uzay' }, spring = { id: 'spring', to: 'physics-lab', subject: 'Fizik' }, free = { id: 'free', to: 'free-lab', subject: 'Serbest' }
assert.equal(pageId(spring), 'spring')
assert.equal(stateOf(orbit, {}).status, 'new')
// Every question of “Önce ve şimdi” belongs to a real notebook page.
const choices = [...readFileSync(new URL('../hub/experiments.js', import.meta.url), 'utf8').matchAll(/id: (?:EXPERIMENTS\.|')(\w+)'?, to: '([^']+)'/g)].map(([, id, to]) => pageId({ id, to }))
assert(choices.length > 10)
for (const page of Object.keys(FIRST)) assert(choices.includes(page), 'No experiment writes the page ' + page)
assert.equal(stateOf(orbit, { journal: { 'orbit-lab': { stage: 1, stages: ['Tanı', 'Dene'], done: false } } }).note, 'Dene adımında')
assert.equal(stateOf(orbit, { profile: { completedExperiments: ['orbit'] } }).status, 'done')
assert.equal(stateOf(free, { finds: ['a', 'b'] }).share, .2)
const won = badges([orbit, spring, free], { profile: { completedExperiments: ['orbit'] }, journal: {} }).filter(badge => badge.won).map(({ id }) => id)
assert.deepEqual(won, ['first'])

// ——— Account server ———
const folder = mkdtempSync(join(tmpdir(), 'labora-')), file = join(folder, 'accounts.json'), logged = []
const accounts = createAccounts({ file, env: {}, log: entry => logged.push(entry) })
const server = createServer((req, res) => accounts(req, res, req.url.slice('/api/account/'.length), json))
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
/** One browser: keeps its own cookie. */
function browser() {
  let cookie = ''
  return async (path, body, method = body ? 'POST' : 'GET', headers = {}) => {
    const response = await fetch(`${base}/api/account/${path}`, { method, headers: { 'Content-Type': 'application/json', Origin: base, ...(cookie ? { Cookie: cookie } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) })
    const set = response.headers.get('set-cookie')
    if (set) {
      assert.match(set, /HttpOnly/)
      assert.match(set, /SameSite=Lax/)
      cookie = set.split(';')[0]
    }
    return { status: response.status, data: await response.json().catch(() => ({})) }
  }
}
try {
  const student = browser(), teacher = browser(), stranger = browser()
  assert.equal((await student('me')).data.user, null)
  assert.equal((await student('register', { role: 'student', name: 'Elif', email: 'elif@okul.test', password: 'kisa' })).data.field, 'password')
  const made = await student('register', { role: 'student', name: 'Elif', email: 'Elif@Okul.test', password: 'uzay-gemisi-7', grade: '8' })
  assert.equal(made.status < 300, true, JSON.stringify(made.data))
  assert.equal(made.data.user.email, 'elif@okul.test')
  assert.equal((await stranger('register', { role: 'student', name: 'Ali', email: 'elif@okul.test', password: 'baska-sifre-1' })).status >= 400, true)
  assert.equal((await stranger('login', { email: 'elif@okul.test', password: 'yanlis-sifre' })).status >= 400, true)
  assert.equal(readFileSync(file, 'utf8').includes('uzay-gemisi-7'), false, 'The password must never be in the file')

  assert.equal((await student('progress', { progress: { profile: a.profile, journal: b.journal, finds: ['x'], ideas: [] } }, 'PUT')).status, 200)
  assert.equal((await stranger('progress')).status, 401)
  assert.equal((await student('students')).status, 403)

  assert.equal((await student('task', { id: 'orbit', on: true })).status, 403, 'Only a teacher gives experiments')
  const code = (await teacher('register', { role: 'teacher', name: 'Deniz', email: 'deniz@okul.test', password: 'ogretmen-123' })).data.user.code
  assert.match(code, /^[A-Z0-9]{6}$/)
  assert.deepEqual((await teacher('students')).data.students, [], 'Nobody is visible without the code')
  assert.equal((await student('follow', { code: 'XXXXXX' })).status, 404)
  assert.equal((await student('follow', { code: code.toLowerCase() })).data.user.watchers[0].name, 'Deniz')
  assert.equal((await teacher('task', { id: '<b>', on: true })).status, 400)
  assert.equal((await teacher('task', { id: 'orbit', on: true })).data.user.tasks[0].id, 'orbit')
  assert.equal((await student('me')).data.user.watchers[0].tasks[0].id, 'orbit', 'The student sees what the teacher gave')
  assert.deepEqual((await teacher('task', { id: 'orbit', on: false })).data.user.tasks, [])
  const [seen] = (await teacher('students')).data.students
  assert.equal(seen.progress.journal['orbit-lab'].score, 90)
  assert.equal(JSON.stringify(seen).includes('elif@okul.test'), false, 'The teacher does not see the address')
  await student('unfollow', { id: (await student('me')).data.user.watchers[0].id })
  assert.equal((await teacher('students')).data.students.length, 0)

  // A new password: the link goes to the log of the server when no mail service is set.
  await stranger('forgot', { email: 'elif@okul.test' })
  const token = new URL(logged.at(-1).link, base).searchParams.get('kod')
  assert.equal((await stranger('reset', { token, password: 'yeni-sifre-99' })).status, 200)
  assert.equal((await stranger('reset', { token, password: 'yeni-sifre-98' })).status >= 400, true, 'A link works once')
  assert.equal((await student('progress')).status, 401, 'Old sessions end')
  assert.equal((await student('login', { email: 'elif@okul.test', password: 'yeni-sifre-99' })).status, 200)
  assert.equal((await student('progress')).data.progress.journal['orbit-lab'].score, 90)
  assert.equal((await student('delete', { password: 'yanlis' })).status, 400)
  assert.equal((await student('delete', { password: 'yeni-sifre-99' })).status, 200)
  assert.equal(readFileSync(file, 'utf8').includes('elif@okul.test'), false)
  assert.equal((await teacher('logout', {})).status, 200)
  assert.equal((await teacher('me')).data.user, null)
  let last = 0
  for (let i = 0; i < 14; i++) last = (await stranger('login', { email: 'yok@okul.test', password: 'deneme-' + i })).status
  assert.equal(last, 429, 'Guessing is limited')
} finally {
  server.close()
  rmSync(folder, { recursive: true, force: true })
}

// ——— The database store: only changed rows are written, and a new server finds everything again ———
{
  const table = new Map(), sent = []
  let broken = false
  const pool = { async query(text, [keys, values] = []) {
    if (broken) throw Error('offline')
    if (text.startsWith('INSERT')) { sent.push(keys); keys.forEach((key, i) => table.set(key, values[i])) }
    if (text.startsWith('DELETE')) for (const key of keys) table.delete(key)
    return { rows: text.startsWith('SELECT') ? [...table].map(([key, value]) => ({ key, value })) : [] }
  } }
  const store = await openStore(pool)
  store.db.users.push({ id: '1', name: 'Elif\u0000' }, { id: '2', name: 'Can' })
  store.db.sessions.abc = { user: '1', expires: 5 }
  await store.save()
  store.db.users[1].name = 'Deniz'
  delete store.db.sessions.abc
  broken = true
  await assert.rejects(store.save())
  broken = false
  await store.save()
  assert.deepEqual(sent.at(-1), ['user:2'])
  assert.deepEqual((await openStore(pool)).db, { users: [{ id: '1', name: 'Elif\u0000' }, { id: '2', name: 'Deniz' }], sessions: {}, resets: {} })
}
// "Test çöz": every subject has a full test, every question one right option and an explanation for each wrong one.
{
  const bank = JSON.parse(readFileSync(new URL('../assets/magenta.json', import.meta.url))), hub = readFileSync(new URL('../hub/experiments.js', import.meta.url), 'utf8')
  const choices = [...hub.matchAll(/id: (?:EXPERIMENTS\.|')(\w+)'?, to: '([^']+)',[^\n]*?subject: '([^']+)'/g)].map(([, id, to, subject]) => ({ id, to, subject }))
  for (const subject of TOPICS) {
    const groups = choices.filter(choice => choice.subject === subject).map(choice => ({ choice, questions: questionsOf(choice, pageId(choice), bank) })).filter(({ questions }) => questions.length), all = groups.flatMap(({ questions }) => questions)
    assert(all.length >= LENGTH, subject + ' has too few questions')
    assert.equal(new Set(all.map(({ id }) => id)).size, all.length, subject + ' repeats a question')
    for (const question of all) {
      assert(question.options[question.answer] && question.html, question.id)
      question.options.forEach((_, i) => assert(question.why(i).length && question.why(i).every(Boolean), question.id + ' has no explanation'))
    }
    const test = draw(groups)
    assert.equal(test.length, LENGTH)
    assert.equal(new Set(test.map(({ choice }) => choice.id)).size, groups.length, 'Every experiment of the subject has a question')
    const again = draw(groups, new Set(test.map(({ id }) => id)))
    if (all.length >= 2 * LENGTH && groups.length === 1) assert(again.every(({ id }) => !test.some(one => one.id === id)), 'New questions come first')
  }
}
console.log('web: ok')
