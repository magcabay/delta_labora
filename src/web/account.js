// Account of the student on the server of the school (src/web/server/accounts.mjs). Without a server, for example
// when the page is opened as a file, everything still works as a guest: the work stays on this computer.
import { demoProgress, demoStudents, demoUser } from './demo.js'
import { clear, merge, restore, snapshot } from './progress.js'

const OWNER = 'labora-owner'
const owner = {
  get: () => { try { return localStorage.getItem(OWNER) } catch { return null } },
  set: id => { try { id ? localStorage.setItem(OWNER, id) : localStorage.removeItem(OWNER) } catch { /* Private mode. */ } }
}

// An open demo: { role, before }. before: the real work of this computer, put back when the demo ends.
const DEMO = 'labora-demo'
const demo = {
  get: () => { try { return JSON.parse(localStorage.getItem(DEMO)) } catch { return null } },
  set: value => { try { value ? localStorage.setItem(DEMO, JSON.stringify(value)) : localStorage.removeItem(DEMO); return true } catch { return false } }
}

export function createAccount({ store, onChange }) {
  let user = demoUser(demo.get()?.role) ?? null, google = false, mail = false, available = null, timer
  /** @returns {Promise<{ ok: boolean, status: number, data: object }>} status 0: no server */
  async function call(path, body, method = body === undefined ? 'GET' : 'POST') {
    if (user?.demo && !['me', 'login', 'register', 'forgot', 'reset'].includes(path)) return pretend(path, body)
    if (location.protocol === 'file:') return { ok: false, status: 0, data: {} }
    try {
      const response = await fetch('/api/account/' + path, {
        method, credentials: 'same-origin', signal: AbortSignal.timeout(9000),
        ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      })
      if (!response.headers.get('content-type')?.startsWith('application/json')) return { ok: false, status: 0, data: {} }
      return { ok: response.ok, status: response.status, data: await response.json() }
    } catch { return { ok: false, status: 0, data: {} } }
  }
  /** The demo answers in place of the server. */
  function pretend(path, body) {
    if (path === 'students') return { ok: true, status: 200, data: { code: user.code, students: demoStudents(user.role) } }
    if (path === 'task') user = { ...user, tasks: [...user.tasks.filter(({ id }) => id !== body.id), ...(body.on ? [{ id: body.id, date: Date.now() }] : [])] }
    else if (path === 'update') user = { ...user, name: body.name ?? user.name, grade: body.grade ?? user.grade }
    else return { ok: false, status: 403, data: { error: 'Demo hesapta bu işlem kapalı.' } }
    return { ok: true, status: 200, data: { user } }
  }
  /** Ends the demo and puts the visitor's own work back. */
  function endDemo() {
    const saved = demo.get()
    if (saved?.before) load(saved.before, saved.before.profile?.name)
    demo.set(null)
    user = null
  }
  /** Writes merged work to this computer and into the store that the laboratory uses. */
  function load(data, name) {
    restore(data)
    store.set({ name: name || data.profile.name || '', look: data.profile.look ?? '', completedExperiments: data.profile.completedExperiments ?? [], cards: data.profile.cards ?? [] })
  }
  async function adopt(next) {
    user = next
    if (next.role !== 'student') return
    const { ok, data } = await call('progress')
    if (!ok) return
    // Work done as a guest joins the account. Work of another account never does.
    const mine = owner.get(), local = mine && mine !== next.id ? {} : snapshot()
    load(merge(local, data.progress), next.name)
    owner.set(next.id)
    await push(true)
  }
  async function push(now = false) {
    clearTimeout(timer)
    if (!user || user.demo || user.role !== 'student') return true
    const send = async () => (await call('progress', { progress: snapshot() }, 'PUT')).ok
    if (now) return send()
    timer = setTimeout(send, 800)
    return true
  }
  async function enter(path, body) {
    const result = await call(path, body)
    if (result.ok && result.data.user) {
      if (user?.demo) endDemo()
      await adopt(result.data.user)
      onChange()
    }
    return result
  }
  window.addEventListener('pagehide', () => {
    if (user?.role === 'student' && !user.demo) navigator.sendBeacon?.('/api/account/progress', new Blob([JSON.stringify({ progress: snapshot() })], { type: 'application/json' }))
  })

  return {
    get user() { return user },
    get google() { return google },
    get mail() { return mail },
    /** null while unknown, false without a server. */
    get available() { return available },
    call, push,
    /** The teacher gives an experiment to the class (on) or takes it back. */
    async task(id, on) {
      const result = await call('task', { id, on })
      if (result.ok) user = result.data.user
      return result
    },
    async init() {
      const { ok, data } = await call('me')
      available = ok
      if (ok) {
        ({ google, mail } = data)
        if (data.user) {
          if (user?.demo) endDemo()
          await adopt(data.user)
        }
      }
      onChange()
    },
    /** Opens an example account: 'student', 'teacher' or 'parent'. false: this browser keeps nothing, so the real work could be lost. */
    demo(role) {
      const before = demo.get()?.before ?? snapshot()
      if (!demo.set({ role, before })) return false
      if (role === 'student') load(demoProgress(), 'Elif')
      else load(before, before.profile?.name)
      user = demoUser(role)
      onChange()
      return true
    },
    login: body => enter('login', body),
    register: body => enter('register', body),
    async update(patch) {
      const result = await call('update', patch)
      if (result.ok) {
        user = result.data.user
        if (user.role === 'student') store.set({ name: user.name })
        onChange()
      }
      return result
    },
    /** Saves the work on the server first, then empties this computer for the next student. */
    async logout() {
      if (user?.demo) {
        endDemo()
        onChange()
        return true
      }
      if (!await push(true)) return false
      const { ok } = await call('logout', {})
      if (!ok) return false
      const student = user?.role === 'student'
      user = null
      if (student) {
        store.reset()
        clear()
        owner.set(null)
      }
      onChange()
      return true
    },
    async remove(body) {
      const result = await call('delete', body)
      if (result.ok) {
        if (user?.role === 'student') {
          store.reset()
          clear()
          owner.set(null)
        }
        user = null
        onChange()
      }
      return result
    }
  }
}
