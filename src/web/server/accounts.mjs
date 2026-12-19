// Accounts on the server of the school: no outside service is needed. Everything is in one file (data/accounts.json,
// never in git), or in the database of store.mjs when the site is public. Passwords are only kept as scrypt hashes, sessions and reset codes only as SHA-256 hashes.
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { promisify } from 'node:util'

const derive = promisify(scrypt), COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const DAY = 24 * 3600 * 1000, SESSION = 30 * DAY, RESET = 30 * 60 * 1000, COOKIE = 'labora_session', STATE = 'labora_google'
const ROLES = ['student', 'teacher', 'parent'], MAX_PROGRESS = 200 * 1024
const digest = text => createHash('sha256').update(text).digest('hex')
const fail = (status, error, field) => Object.assign(Error(error), { status, field, shown: true })
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)

async function hashPassword(password) {
  const salt = randomBytes(16)
  return { salt: salt.toString('base64'), hash: (await derive(password.normalize('NFKC'), salt, 64, COST)).toString('base64') }
}
async function samePassword(password, saved) {
  // An unknown address costs the same time as a wrong password.
  const { salt, hash } = saved ?? { salt: 'AAAAAAAAAAAAAAAAAAAAAA==', hash: Buffer.alloc(64).toString('base64') }
  const made = await derive(String(password ?? '').normalize('NFKC').slice(0, 200), Buffer.from(salt, 'base64'), 64, COST)
  return timingSafeEqual(made, Buffer.from(hash, 'base64')) && Boolean(saved)
}

const clean = {
  name(value) {
    const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
    if (text.length < 2 || text.length > 40) throw fail(400, 'Adın 2 ile 40 harf arasında olmalı.', 'name')
    return text
  },
  email(value) {
    const text = typeof value === 'string' ? value.trim().toLowerCase() : ''
    if (text.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text)) throw fail(400, 'Geçerli bir e-posta adresi yaz.', 'email')
    return text
  },
  password(value) {
    if (typeof value !== 'string' || value.length < 8 || value.length > 200) throw fail(400, 'Şifre en az 8 karakter olmalı.', 'password')
    return value
  },
  grade: value => /^(5|6|7|8|9|10|11|12)$/.test(String(value ?? '')) ? Number(value) : null
}

/**
 * @param {object} options
 * @param {string} options.file Where the accounts are kept
 * @param {{ db: object, save: () => Promise<void> }} [options.store] A database instead of the file (store.mjs)
 * @param {(req: import('node:http').IncomingMessage) => string} [options.addressOf] Who is asking, for the limits
 * @param {Record<string, string|undefined>} [options.env]
 * @param {(mail: { to: string, link: string }) => void} [options.log] Called with the reset link when no mail service is set
 */
export function createAccounts({ file, store, addressOf = req => req.socket?.remoteAddress ?? '', env = {}, log = () => {}, now = Date.now, request = fetch }) {
  let db = store?.db, saved = null
  if (!db) try {
    db = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    // A damaged file must never be overwritten with an empty one.
    if (error.code !== 'ENOENT') throw Error(`${file} okunamadı: ${error.message}`)
    db = { users: [], sessions: {}, resets: {} }
  }
  const base = (env.PUBLIC_URL || `http://localhost:${env.PORT || 4173}`).replace(/\/$/, ''), secure = base.startsWith('https:') ? '; Secure' : ''
  const google = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), mail = Boolean(env.RESEND_API_KEY && env.MAIL_FROM)
  const tries = new Map()

  function save() {
    if (store) {
      saved = store.save()
      saved.catch(() => { saved = null }) // handle() waits for it and answers with an error.
      return
    }
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file + '.new', JSON.stringify(db), { mode: 0o600 })
    renameSync(file + '.new', file)
  }
  /** At most `max` tries per key in 15 minutes. */
  function limit(key, max = 10) {
    const time = now(), list = (tries.get(key) ?? []).filter(at => time - at < 15 * 60 * 1000)
    if (list.length >= max) throw fail(429, 'Çok fazla deneme yaptın. 15 dakika sonra yeniden dene.')
    list.push(time)
    tries.set(key, list)
    if (tries.size > 5000) tries.clear()
  }
  const byEmail = email => db.users.find(user => user.email === email), byId = id => db.users.find(user => user.id === id)
  const people = user => db.users.filter(other => other.watchers?.includes(user.id))
  const shown = user => ({
    id: user.id, name: user.name, email: user.email, role: user.role, grade: user.grade ?? null, hasPassword: Boolean(user.secret),
    ...(user.role === 'student' ? { watchers: (user.watchers ?? []).map(byId).filter(Boolean).map(({ id, name, role, tasks }) => ({ id, name, role, ...(role === 'teacher' ? { tasks: tasks ?? [] } : {}) })) } : { code: user.code, ...(user.role === 'teacher' ? { tasks: user.tasks ?? [] } : {}) })
  })
  function newCode() {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    for (;;) {
      const code = [...randomBytes(6)].map(byte => letters[byte % letters.length]).join('')
      if (!db.users.some(user => user.code === code)) return code
    }
  }
  function addUser(fields) {
    const user = { id: randomUUID(), created: now(), ...fields }
    if (user.role === 'student') user.watchers = []
    else user.code = newCode()
    db.users.push(user)
    return user
  }

  const cookies = req => Object.fromEntries((req.headers.cookie ?? '').split(';').map(part => part.trim().split('=')).filter(([name]) => name).map(([name, ...value]) => [name, value.join('=')]))
  const cookie = (name, value, seconds) => `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure}`
  function openSession(user) {
    const token = randomBytes(32).toString('base64url'), time = now()
    for (const [key, session] of Object.entries(db.sessions)) if (session.expires < time) delete db.sessions[key]
    db.sessions[digest(token)] = { user: user.id, expires: time + SESSION }
    return cookie(COOKIE, token, SESSION / 1000)
  }
  function userOf(req) {
    const token = cookies(req)[COOKIE], session = token && db.sessions[digest(token)]
    return session && session.expires > now() ? byId(session.user) ?? null : null
  }
  function must(req, ...roles) {
    const user = userOf(req)
    if (!user) throw fail(401, 'Önce giriş yapmalısın.')
    if (roles.length && !roles.includes(user.role)) throw fail(403, 'Bu bölüm hesabına açık değil.')
    return user
  }
  const endSessions = id => { for (const [key, session] of Object.entries(db.sessions)) if (session.user === id) delete db.sessions[key] }

  /** What a teacher or parent may see. The student agrees by entering their code. */
  function report(student) {
    const { profile, journal, finds, ideas, study } = isObject(student.progress) ? student.progress : {}
    const pages = {}
    for (const [id, page] of Object.entries(isObject(journal) ? journal : {}).slice(0, 60)) {
      if (!isObject(page)) continue
      const { title, stages, stage, score, time, seconds, done, date, note, wrong, stuck, learned, exam } = page
      pages[id] = { title, stages, stage, score, time, seconds, done, date, note, wrong, stuck, learned, exam }
    }
    return { id: student.id, name: student.name, grade: student.grade ?? null, seen: student.seen ?? null, progress: { profile: { completedExperiments: profile?.completedExperiments ?? [], cards: profile?.cards ?? [] }, journal: pages, finds: finds ?? [], ideas: ideas ?? [], study: { levels: study?.levels ?? null, tests: study?.tests ?? {} } } }
  }
  async function sendReset(user, link) {
    if (!mail) return log({ to: user.email, link })
    const response = await request('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ from: env.MAIL_FROM, to: [user.email], subject: 'Labora şifreni yenile', text: `Merhaba ${user.name},\n\nŞifreni yenilemek için 30 dakika içinde bu bağlantıyı aç:\n${link}\n\nBu isteği sen yapmadıysan bu e-postayı yok say.` })
    })
    if (!response.ok) console.error('[accounts] mail service answered ' + response.status)
  }

  const routes = {
    'GET me': req => ({ body: { user: userOf(req) && shown(userOf(req)), google, mail } }),
    async 'POST register'(req, body, ip) {
      const name = clean.name(body.name), email = clean.email(body.email), password = clean.password(body.password)
      if (!ROLES.includes(body.role)) throw fail(400, 'Öğrenci, öğretmen ya da veli seç.', 'role')
      limit('register ' + ip, 30)
      if (byEmail(email)) throw fail(409, 'Bu e-posta ile bir hesap zaten var. Giriş yapmayı dene.', 'email')
      const secret = await hashPassword(password)
      if (byEmail(email)) throw fail(409, 'Bu e-posta ile bir hesap zaten var. Giriş yapmayı dene.', 'email')
      const user = addUser({ name, email, role: body.role, grade: body.role === 'student' ? clean.grade(body.grade) : null, secret }), session = openSession(user)
      save()
      return { status: 201, cookies: [session], body: { user: shown(user) } }
    },
    async 'POST login'(req, body, ip) {
      const email = clean.email(body.email), key = `login ${ip} ${email}`
      limit(key)
      const user = byEmail(email)
      if (!await samePassword(body.password, user?.secret)) throw fail(401, 'E-posta ya da şifre yanlış.', 'password')
      tries.delete(key)
      const session = openSession(user)
      save()
      return { cookies: [session], body: { user: shown(user) } }
    },
    'POST logout'(req) {
      const token = cookies(req)[COOKIE]
      if (token) delete db.sessions[digest(token)]
      save()
      return { cookies: [cookie(COOKIE, '', 0)], body: {} }
    },
    async 'POST forgot'(req, body, ip) {
      const email = clean.email(body.email)
      limit('forgot ' + ip, 6)
      const user = byEmail(email)
      if (user) {
        const token = randomBytes(32).toString('base64url')
        for (const [key, entry] of Object.entries(db.resets)) if (entry.user === user.id || entry.expires < now()) delete db.resets[key]
        db.resets[digest(token)] = { user: user.id, expires: now() + RESET }
        save()
        sendReset(user, `${base}/sifremi-unuttum?kod=${token}`).catch(error => console.error('[accounts] mail', error.message))
      }
      return { body: { mail } } // The same answer for a known and an unknown address.
    },
    async 'POST reset'(req, body, ip) {
      limit('reset ' + ip, 20)
      const password = clean.password(body.password), key = digest(String(body.token ?? '')), entry = db.resets[key]
      if (!entry || entry.expires < now() || !byId(entry.user)) throw fail(400, 'Bu bağlantının süresi dolmuş. Yeni bir bağlantı iste.')
      delete db.resets[key]
      const user = byId(entry.user)
      user.secret = await hashPassword(password)
      endSessions(user.id) // Whoever was signed in with the old password is out.
      const session = openSession(user)
      save()
      return { cookies: [session], body: { user: shown(user) } }
    },
    'POST update'(req, body) {
      const user = must(req)
      if ('name' in body) user.name = clean.name(body.name)
      if ('grade' in body && user.role === 'student') user.grade = clean.grade(body.grade)
      save()
      return { body: { user: shown(user) } }
    },
    async 'POST delete'(req, body, ip) {
      const user = must(req)
      limit(`delete ${ip} ${user.id}`)
      if (user.secret ? !await samePassword(body.password, user.secret) : body.confirm !== 'SİL') throw fail(400, user.secret ? 'Şifre yanlış.' : 'Onaylamak için SİL yaz.', 'password')
      db.users = db.users.filter(other => other !== user)
      for (const other of db.users) if (other.watchers) other.watchers = other.watchers.filter(id => id !== user.id)
      endSessions(user.id)
      save()
      return { cookies: [cookie(COOKIE, '', 0)], body: {} }
    },
    'GET progress': req => ({ body: { progress: must(req, 'student').progress ?? {} } }),
    'PUT progress'(req, body) {
      const user = must(req, 'student'), { profile, journal, finds, favorites, notebook, ideas, study } = isObject(body.progress) ? body.progress : {}
      if (!isObject(profile) || !isObject(journal)) throw fail(400, 'İlerleme verisi eksik.')
      const progress = { profile, journal, finds, favorites, notebook, ideas, study }
      if (Buffer.byteLength(JSON.stringify(progress)) > MAX_PROGRESS) throw fail(413, 'İlerleme verisi çok büyük.')
      user.progress = progress
      user.seen = now()
      save()
      return { body: {} }
    },
    'POST follow'(req, body, ip) {
      const user = must(req, 'student')
      limit('follow ' + ip, 20)
      const code = String(body.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), watcher = code && db.users.find(other => other.code === code)
      if (!watcher) throw fail(404, 'Bu kodla bir öğretmen ya da veli bulunamadı.', 'code')
      user.watchers = [...new Set([...user.watchers ?? [], watcher.id])]
      save()
      return { body: { user: shown(user) } }
    },
    'POST unfollow'(req, body) {
      const user = must(req, 'student')
      user.watchers = (user.watchers ?? []).filter(id => id !== body.id)
      save()
      return { body: { user: shown(user) } }
    },
    /** The teacher gives an experiment to the class, or takes it back. The students see it on their own page. */
    'POST task'(req, body) {
      const user = must(req, 'teacher'), id = String(body.id ?? '')
      if (!/^[a-z0-9-]{1,40}$/.test(id)) throw fail(400, 'Bu deney bulunamadı.')
      const others = (user.tasks ?? []).filter(task => task.id !== id)
      user.tasks = body.on ? [...others, { id, date: now() }].slice(-20) : others
      save()
      return { body: { user: shown(user) } }
    },
    'GET students'(req) {
      const user = must(req, 'teacher', 'parent')
      return { body: { code: user.code, students: people(user).map(report).sort((a, b) => a.name.localeCompare(b.name, 'tr')) } }
    },
    'GET google'() {
      if (!google) return { redirect: '/giris?hata=google-kapali' }
      const state = randomBytes(24).toString('base64url'), verifier = randomBytes(32).toString('base64url')
      const query = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: base + '/api/account/google/callback', response_type: 'code', scope: 'openid email profile', state, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', prompt: 'select_account' })
      return { redirect: 'https://accounts.google.com/o/oauth2/v2/auth?' + query, cookies: [cookie(STATE, `${state}.${verifier}`, 600)] }
    },
    async 'GET google/callback'(req) {
      const query = new URL(req.url, base).searchParams, [state, verifier] = (cookies(req)[STATE] ?? '').split('.'), gone = cookie(STATE, '', 0)
      const back = { redirect: '/giris?hata=google', cookies: [gone] }
      if (!google || !state || state !== query.get('state') || !query.get('code')) return back
      const answer = await request('https://oauth2.googleapis.com/token', {
        method: 'POST', signal: AbortSignal.timeout(8000), headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code: query.get('code'), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: base + '/api/account/google/callback', grant_type: 'authorization_code', code_verifier: verifier })
      })
      if (!answer.ok) return back
      // The token comes straight from Google over TLS, so its claims can be read without the signature (OpenID Connect 3.1.3.7).
      const claims = JSON.parse(Buffer.from((await answer.json()).id_token.split('.')[1], 'base64url').toString('utf8'))
      if (claims.aud !== env.GOOGLE_CLIENT_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(claims.iss) || claims.exp * 1000 < now() || !claims.email_verified) return back
      const email = clean.email(claims.email)
      let user = db.users.find(other => other.google === claims.sub)
      if (!user && (user = byEmail(email))) {
        // Nobody proved this address when the account was made by hand, so its old password and sessions end here.
        user.google = claims.sub
        delete user.secret
        endSessions(user.id)
      }
      user ??= addUser({ name: String(claims.given_name ?? claims.name ?? email.split('@')[0]).slice(0, 40), email, role: 'student', grade: null, google: claims.sub })
      const session = openSession(user)
      save()
      return { redirect: '/panel', cookies: [gone, session] }
    }
  }
  routes['POST progress'] = routes['PUT progress'] // sendBeacon can only POST.

  /** Answers /api/account/<name>. readJson is the size-checked reader of the server. */
  return async function handle(req, res, name, readJson) {
    const route = routes[`${req.method} ${name}`]
    const json = (status, body, headers = {}) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
      res.end(JSON.stringify(body))
    }
    if (!route) return json(404, { error: 'Not found' })
    let body = {}
    try {
      if (req.method !== 'GET') {
        // A JSON content type forces a CORS preflight, so other sites cannot act for the student.
        if (!req.headers['content-type']?.startsWith('application/json')) return json(415, { error: 'Use application/json' })
        body = await readJson(req)
        if (!isObject(body)) throw fail(400, 'Use a JSON object')
      }
      const result = await route(req, body, addressOf(req))
      await saved // Nobody hears "saved" before it is.
      const headers = result.cookies ? { 'Set-Cookie': result.cookies } : {}
      if (result.redirect) {
        res.writeHead(302, { Location: result.redirect, 'Cache-Control': 'no-store', ...headers })
        return res.end()
      }
      json(result.status ?? 200, result.body, headers)
    } catch (error) {
      if (!error.status) console.error('[accounts]', error)
      json(error.status ?? 500, { error: error.status ? error.message : 'Bir şeyler ters gitti. Biraz sonra yeniden dene.', field: error.field })
    }
  }
}
