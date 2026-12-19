import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const executablePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(path => path && existsSync(path))
assert(executablePath, 'Set CHROME_PATH to a Chrome executable')
const folder = mkdtempSync(join(tmpdir(), 'labora-site-'))
const baseURL = 'http://localhost:4198'
const server = spawn(process.execPath, ['scripts/serve.mjs'], {
  env: { ...process.env, PORT: '4198', ACCOUNTS_FILE: join(folder, 'accounts.json') },
  stdio: ['ignore', 'pipe', 'inherit']
})
let browser
try {
  await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(() => { throw Error('Server did not start') })])
  browser = await chromium.launch({ executablePath })
  const errors = []
  async function account(role, name, destination) {
    const page = await browser.newPage({ baseURL, reducedMotion: 'reduce' })
    page.setDefaultTimeout(12000)
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    await page.goto('/kayit')
    await page.locator('.auth-roles label').filter({ has: page.locator('[value="' + role + '"]') }).click()
    await page.fill('#f-name', name)
    await credentials(page, role)
    await page.waitForURL(destination)
    return page
  }
  async function credentials(page, role) {
    await page.fill('#f-email', role + '@okul.test')
    await page.fill('#f-password', 'Labora-test-123')
    await page.click('main button[type=submit]')
  }
  const teacher = await account('teacher', 'Deniz', '/ogretmen')
  const parent = await account('parent', 'Derya', '/veli')
  const student = await account('student', 'Elif', '/panel')
  await student.goto('/profil')
  for (const [i, watcher] of [teacher, parent].entries()) {
    await watcher.click('.side-new')
    await student.fill('#p-code', await watcher.innerText('.code b'))
    await student.click('[data-form=follow] button')
    await student.locator('[data-unfollow]').nth(i).waitFor()
    if (watcher === teacher) {
      await watcher.goto('/ogretmen/ogrenciler')
      await watcher.click('.db .thing')
      await watcher.click('.views a:last-child')
    } else await watcher.goto('/veli/rapor')
    assert.equal(await watcher.innerText('.report header h2'), 'Elif')
    await watcher.locator('[data-print]').waitFor()
  }
  // The teacher gives an experiment; it waits on the student's own page.
  await teacher.goto('/ogretmen/dersler?ders=Fizik')
  await teacher.click('[data-task=circuit]')
  await teacher.locator('[data-task=circuit][aria-pressed=true]').waitFor()
  await student.goto('/panel')
  await student.locator('.rows .row', { hasText: 'Elektrik devresi' }).waitFor()
  await student.click('.lb-avatar')
  await student.click('.lb-drop-menu .lb-logout')
  await student.waitForURL('/')
  await student.goto('/giris')
  await credentials(student, 'student')
  await student.waitForURL('/panel')
  await student.goto('/profil')
  await student.locator('[data-unfollow]').nth(1).waitFor()
  assert.deepEqual(errors, [])
  console.log('Account and report flows passed.')
} finally {
  await browser?.close()
  server.kill()
  rmSync(folder, { recursive: true, force: true })
}
