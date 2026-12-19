// Local server: bundles pages on request (refresh the browser to see edits) and
// hosts the teacher API proxy. Secrets stay in this process.
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { createPage, pages, root } from './pages.mjs'
import { geminiVoice, geminiVoiceReady, liveVoice, voiceReady } from './voice.mjs'
import { handleTeacher, warmUp } from '../src/teacher/server/handler.mjs'
import { handleAsk } from '../src/teacher/server/ask.mjs'
import { createAccounts } from '../src/web/server/accounts.mjs'
import { connect } from '../src/web/server/store.mjs'

if (existsSync(root + '.env')) process.loadEnvFile(root + '.env')
warmUp()
const port = Number(process.env.PORT) || 4173
const maxBody = 256 * 1024
// LIVE=1 on a public server: no dev pages, reachable from outside, and limits for the model.
const live = process.env.LIVE === '1'
const perMinute = 15, perDay = Number(process.env.AI_PER_DAY) || 450
const asked = new Map()
let day = '', used = 0

/** Behind the host's proxy the last entry is the address that the proxy saw itself. */
const addressOf = req => (live && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress || ''
/** One visitor cannot use up the model for everyone. Over the limit the page answers with its written replies. */
function allow(req) {
  const now = Date.now(), today = new Date(now).toISOString().slice(0, 10)
  if (today !== day) { day = today; used = 0 }
  const address = addressOf(req)
  const recent = (asked.get(address) ?? []).filter(time => now - time < 60000)
  if (asked.size > 5000) asked.clear()
  if (recent.length >= perMinute || used >= perDay) return false
  asked.set(address, [...recent, now])
  used++
  return true
}
const renderers = new Map()
// A public host often forgets its files: with DATABASE_URL the accounts are kept in Postgres.
if (live && !process.env.DATABASE_URL) console.warn('[accounts] DATABASE_URL yok: hesaplar yalnız bu sunucunun diskinde durur.')
const accounts = createAccounts({
  store: process.env.DATABASE_URL ? await connect(process.env.DATABASE_URL) : undefined, addressOf,
  file: process.env.ACCOUNTS_FILE || root + 'data/accounts.json', env: process.env,
  // Without a mail service the person at the server passes the link on.
  log: ({ to, link }) => console.log(`[hesaplar] ${to} için şifre yenileme bağlantısı (30 dk):\n${link}`)
})

function send(res, status, type, body) {
  res.writeHead(status, {
    'Content-Type': type + '; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  })
  res.end(res.req.method === 'HEAD' ? undefined : body)
}
const binary = (res, type, data) => {
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Cache-Control': 'no-store' })
  res.end(data)
}
const sendJson = (res, status, value) => send(res, status, 'application/json', JSON.stringify(value))

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBody) throw Object.assign(Error('Body too large'), { status: 413 })
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw Object.assign(Error('Invalid JSON'), { status: 400 })
  }
}

async function speech({ text }, res) {
  if (typeof text !== 'string' || !text.trim() || text.length > 600) {
    throw Object.assign(Error('text must have 1 to 600 characters'), { status: 400 })
  }
  // 204 tells the page to use the computer's own voice.
  if (voiceReady()) {
    const audio = await liveVoice(text.trim())
    return audio ? binary(res, 'audio/mpeg', audio) : res.writeHead(204).end()
  }
  if (!geminiVoiceReady()) return res.writeHead(204).end()
  const audio = await geminiVoice(text.trim())
  return audio ? binary(res, 'audio/wav', audio) : res.writeHead(204).end()
}

const api = {
  '/api/teacher': async (body, res) => sendJson(res, 200, await handleTeacher(body)),
  '/api/ask': async (body, res) => sendJson(res, 200, await handleAsk(body)),
  '/api/speech': speech
}

async function callApi(req, res, path) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Use POST' })
  // A JSON content type forces a CORS preflight, so other sites cannot spend our API quota.
  if (!req.headers['content-type']?.startsWith('application/json')) {
    return sendJson(res, 415, { error: 'Use application/json' })
  }
  if (live && !allow(req)) return sendJson(res, 429, { error: 'Too many questions' })
  try {
    await api[path](await readJson(req), res)
  } catch (error) {
    if (!error.status) console.error('[' + path + ']', error)
    sendJson(res, error.status ?? 502, { error: error.status ? error.message : 'Service unavailable' })
  }
}

// The public server sends the page that "npm run build" made, once packed and kept in memory.
const built = live && existsSync(root + 'dist/index.html') ? readFileSync(root + 'dist/index.html') : null
const packed = built && gzipSync(built), tag = built && `"${createHash('sha256').update(built).digest('hex').slice(0, 20)}"`
function sendBuilt(req, res) {
  const zip = /\bgzip\b/.test(req.headers['accept-encoding'] ?? ''), headers = { ETag: tag, 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding' }
  if (req.headers['if-none-match']?.replace(/^W\//, '') === tag) return res.writeHead(304, headers).end()
  const body = zip ? packed : built
  res.writeHead(200, { ...headers, 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': body.length, ...(zip ? { 'Content-Encoding': 'gzip' } : {}) })
  res.end(req.method === 'HEAD' ? undefined : body)
}

async function page(req, res, route) {
  if (!['GET', 'HEAD'].includes(req.method)) return sendJson(res, 405, { error: 'Use GET' })
  if (built) return sendBuilt(req, res)
  try {
    if (!renderers.has(route)) renderers.set(route, createPage(pages[route]))
    send(res, 200, 'text/html', await (await renderers.get(route)).html())
  } catch (error) {
    console.error(error.message)
    send(res, 500, 'text/plain', 'Build failed\n\n' + error.message)
  }
}

createServer((req, res) => {
  const path = req.url.split('?')[0].replace(/(?:\/index\.html|\/)$/, '') || '/'
  if (live) {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'same-origin')
  }
  if (path === '/saglik') return send(res, 200, 'text/plain', 'ok')
  if (Object.hasOwn(api, path)) return callApi(req, res, path)
  if (path.startsWith('/api/account/')) return accounts(req, res, path.slice(13), readJson)
  if (Object.hasOwn(pages, path) && !(live && path !== '/')) return page(req, res, path)
  // Pages of the site (src/web/index.js) are drawn in the browser; every address without a dot opens the same file.
  if (!path.startsWith('/api') && !path.startsWith('/dev') && !path.includes('.')) return page(req, res, '/')
  send(res, 404, 'text/plain', 'Not found')
}).listen(port, live ? '0.0.0.0' : '127.0.0.1', () => {
  for (const route of live ? ['/'] : Object.keys(pages)) console.log('http://localhost:' + port + route)
})
