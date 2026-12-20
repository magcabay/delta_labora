// Shared contract from PROJE_BRIEF.md section 5. Ask the team before changing it.

/** @typedef {"hub"|"physics-lab"|"chem-lab"|"bio-lab"|"free-lab"|"world-lab"|"orbit-lab"|"optics-lab"|"field-lab"|"plant-lab"} SceneId */

/**
 * @typedef {object} ExperimentResult
 * @property {string} experimentId
 * @property {"earth"|"mars"|"vacuum"} planet
 * @property {number} g Gravity in m/s²
 * @property {object} measurements
 * @property {Array<{x:number, y:number, label?:string}>} graphData
 */

/**
 * @typedef {object} Question
 * @property {string} id
 * @property {string} experimentId
 * @property {string} stem
 * @property {string[]} options
 * @property {number} correct Index into options
 * @property {string[]} conceptIds
 */

/**
 * @typedef {object} TeacherRequest
 * @property {ExperimentResult} experimentResult
 * @property {Question} [question]
 * @property {string} studentMessage
 * @property {Array<object>} history
 */

/**
 * @typedef {object} TeacherResponse
 * @property {string} reply
 * @property {string[]} covered
 * @property {string[]} missing
 * @property {boolean} persuaded
 */

/**
 * @typedef {object} StudentProfile
 * @property {string} name
 * @property {string} look Chosen student, an id from looks.js
 * @property {string[]} completedExperiments
 * @property {string[]} cards
 */

/**
 * @typedef {object} SceneContext
 * @property {import('three').WebGLRenderer} renderer
 * @property {import('three').Scene} scene
 * @property {import('three').PerspectiveCamera} camera
 * @property {ReturnType<typeof import('./input.js').createInput>} input
 * @property {ReturnType<typeof import('./bus.js').createBus>} bus
 * @property {ReturnType<typeof import('./store.js').createStore>} store
 */

/**
 * @typedef {object} LabScene
 * @property {string} id
 * @property {(ctx: SceneContext) => void|Promise<void>} init Runs once, before the first enter
 * @property {(params?: object) => void|Promise<void>} enter
 * @property {(dt: number) => void} update dt is in seconds
 * @property {() => void} exit
 * @property {() => void} dispose
 */

/** @type {Record<SceneId, string>} */
export const SCENE_TITLES = {
  hub: 'Deneyler',
  'physics-lab': 'Fizik Laboratuvarı',
  'chem-lab': 'Kimya Laboratuvarı',
  'bio-lab': 'Biyoloji Laboratuvarı',
  'free-lab': 'Serbest Laboratuvar',
  'world-lab': 'Gezegen Atölyesi',
  'field-lab': 'Biyoçeşitlilik Laboratuvarı',
  'plant-lab': 'Fotosentez Laboratuvarı',
  'orbit-lab': 'Uydu Laboratuvarı',
  'optics-lab': 'Optik Laboratuvarı'
}

/** Every bus event. The bus warns about names that are not listed here. */
export const EVENTS = [
  'scene:goto', 'experiment:done', 'teacher:open', 'teacher:persuaded', 'card:unlocked'
]

export const EXPERIMENTS = { gravity: 'gravity', featherBall: 'feather-ball', circuit: 'circuit', orbit: 'orbit', alkali: 'alkali', world: 'world', refraction: 'refraction', division: 'division', biodiversity: 'biodiversity', photosynthesis: 'photosynthesis', piano: 'piano', guitar: 'guitar', spring: 'spring', faraday: 'faraday' }
