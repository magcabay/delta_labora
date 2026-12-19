// Local server: bundles pages on request (refresh the browser to see edits) and
// hosts the teacher API proxy. Secrets stay in this process.
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { createPage, pages, root } from './pages.mjs'
import { handleTeacher } from '../src/teacher/server/handler.mjs'

if (existsSync(root + '.env')) process.loadEnvFile(root + '.env')
const port = Number(process.env.PORT) || 4173
const maxBody = 256 * 1024
const renderers = new Map()

function send(res, status, type, body) {
  res.writeHead(status, {
    'Content-Type': type + '; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  })
  res.end(res.req.method === 'HEAD' ? undefined : body)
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

async function teacher(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Use POST' })
  // A JSON content type forces a CORS preflight, so other sites cannot spend our API quota.
  if (!req.headers['content-type']?.startsWith('application/json')) {
    return sendJson(res, 415, { error: 'Use application/json' })
  }
  try {
    sendJson(res, 200, await handleTeacher(await readJson(req)))
  } catch (error) {
    if (!error.status) console.error('[teacher]', error)
    sendJson(res, error.status ?? 502, { error: error.status ? error.message : 'Teacher unavailable' })
  }
}

async function page(req, res, route) {
  if (!['GET', 'HEAD'].includes(req.method)) return sendJson(res, 405, { error: 'Use GET' })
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
  if (path === '/api/teacher') return teacher(req, res)
  if (Object.hasOwn(pages, path)) return page(req, res, path)
  send(res, 404, 'text/plain', 'Not found')
}).listen(port, '127.0.0.1', () => {
  for (const route of Object.keys(pages)) console.log('http://localhost:' + port + route)
})
