import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { createPage, pages, root } from './pages.mjs'

for (const page of Object.values(pages)) {
  const renderer = await createPage(page, { minify: true })
  const html = await renderer.html()
  await renderer.dispose()
  const file = root + 'dist/' + page.out
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
  console.log('dist/' + page.out, Math.round(Buffer.byteLength(html) / 1024), 'KiB')
}
