// Bundles each page into one self-contained HTML file (code, styles, fonts,
// textures). Adapted from the AEGIS single-file build.
import { context } from 'esbuild'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => readFileSync(root + file, 'utf8')

/** Route -> entry point and output file inside dist/. */
export const pages = {
  '/': { entry: 'src/main.js', out: 'index.html', title: 'Labora' },
  '/dev/hub': { entry: 'src/dev/hub.js', out: 'dev/hub.html', title: 'Dev • Hub' },
  '/dev/physics': { entry: 'src/dev/physics.js', out: 'dev/physics.html', title: 'Dev • Fizik' },
  '/dev/chem': { entry: 'src/dev/chem.js', out: 'dev/chem.html', title: 'Dev • Kimya' },
  '/dev/world': { entry: 'src/dev/world.js', out: 'dev/world.html', title: 'Dev • Gezegen' },
  '/dev/teacher': { entry: 'src/dev/teacher.js', out: 'dev/teacher.html', title: 'Dev • Hoca' },
  '/dev/lesson': { entry: 'src/dev/lesson.js', out: 'dev/lesson.html', title: 'Dev • Birlikte deney örneği' }
}

// Importing any of these from a module embeds the file, so the build stays offline.
const loader = Object.fromEntries(
  ['.jpg', '.png', '.webp', '.webm', '.glb', '.mp3', '.woff2'].map(ext => [ext, 'dataurl'])
)

// import clips from 'voice-clips' gives { id: url } for every recorded line.
const voiceClips = {
  name: 'voice-clips',
  setup(build) {
    const folder = root + 'src/assets/voice/'
    build.onResolve({ filter: /^voice-clips$/ }, () => ({ path: 'voice-clips', namespace: 'voice' }))
    build.onLoad({ filter: /.*/, namespace: 'voice' }, () => {
      const ids = Object.keys(JSON.parse(readFileSync(folder + 'lines.json', 'utf8')))
      const clips = ids.filter(id => existsSync(folder + id + '.mp3'))
        .map(id => [id, 'data:audio/mpeg;base64,' + readFileSync(folder + id + '.mp3', 'base64')])
      return { contents: JSON.stringify(Object.fromEntries(clips)), loader: 'json' }
    })
  }
}

// import files from 'models' gives { name: url } for every .glb in src/assets/models/.
const models = {
  name: 'models',
  setup(build) {
    const folder = root + 'src/assets/models/'
    build.onResolve({ filter: /^models$/ }, () => ({ path: 'models', namespace: 'models' }))
    build.onLoad({ filter: /.*/, namespace: 'models' }, () => {
      mkdirSync(folder, { recursive: true })
      const list = readdirSync(folder).filter(file => file.endsWith('.glb'))
        .map(file => [file.slice(0, -4), 'data:model/gltf-binary;base64,' + readFileSync(folder + file, 'base64')])
      return { contents: JSON.stringify(Object.fromEntries(list)), loader: 'json' }
    })
  }
}

function notices() {
  const files = ['LICENSE', 'CREDITS.md', 'node_modules/three/LICENSE',
    'node_modules/@fontsource-variable/inter/LICENSE', 'node_modules/@fontsource-variable/manrope/LICENSE',
    'node_modules/lucide/LICENSE']
  return files.map(read).join('\n\n').replaceAll('--', '—')
}

/** Returns a renderer whose html() always reflects the current source files. */
export async function createPage({ entry, title }, { minify = false } = {}) {
  const bundle = await context({
    absWorkingDir: root, entryPoints: [entry], outdir: 'dist', write: false,
    bundle: true, format: 'iife', platform: 'browser', target: 'es2022',
    legalComments: 'inline', logLevel: 'silent', minify, loader, plugins: [voiceClips, models]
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
