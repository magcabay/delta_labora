// Bundles each page into one self-contained HTML file (code, styles, fonts,
// textures). Adapted from the AEGIS single-file build.
import { context } from 'esbuild'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => readFileSync(root + file, 'utf8')

/** Route -> entry point and output file inside dist/. */
export const pages = {
  '/': { entry: 'src/main.js', out: 'index.html', title: 'Sanal Laboratuvar' },
  '/dev/hub': { entry: 'src/dev/hub.js', out: 'dev/hub.html', title: 'Dev • Hub' },
  '/dev/physics': { entry: 'src/dev/physics.js', out: 'dev/physics.html', title: 'Dev • Fizik' },
  '/dev/teacher': { entry: 'src/dev/teacher.js', out: 'dev/teacher.html', title: 'Dev • Hoca' }
}

// Importing any of these from a module embeds the file, so the build stays offline.
const loader = Object.fromEntries(
  ['.jpg', '.png', '.webp', '.glb', '.mp3', '.woff2'].map(ext => [ext, 'dataurl'])
)

function notices() {
  const files = ['LICENSE', 'CREDITS.md', 'node_modules/three/LICENSE',
    'node_modules/@fontsource/oxanium/LICENSE', 'node_modules/@fontsource/barlow-condensed/LICENSE']
  return files.map(read).join('\n\n').replaceAll('--', '—')
}

/** Returns a renderer whose html() always reflects the current source files. */
export async function createPage({ entry, title }, { minify = false } = {}) {
  const bundle = await context({
    absWorkingDir: root, entryPoints: [entry], outdir: 'dist', write: false,
    bundle: true, format: 'iife', platform: 'browser', target: 'es2022',
    legalComments: 'inline', logLevel: 'silent', minify, loader
  })
  async function html() {
    const { outputFiles } = await bundle.rebuild()
    const output = ext => outputFiles.find(file => file.path.endsWith(ext))?.text ?? ''
    return read('src/index.html')
      .replace('PAGE_TITLE', () => title)
      .replace('/*STYLE*/', () => output('.css').replace(/<\/style/gi, '<\\/style'))
      .replace('//!APP', () => output('.js').replace(/<\/script/gi, '<\\/script')) +
      '\n<!--\n' + notices() + '\n-->\n'
  }
  return { html, dispose: () => bundle.dispose() }
}
