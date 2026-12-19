import { createCircuitScene } from './circuit-lab.js'
import { createFaradayScene } from './faraday-lab.js'
import { createSpringScene } from './spring-lab.js'

const EXPERIMENTS = { circuit: createCircuitScene, spring: createSpringScene, faraday: createFaradayScene }

/**
 * Module B. The first-person physics experiments. The catalog sends { play: id }; without one the circuit opens.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createPhysicsScene() {
  const made = {}
  let ctx, current = null
  return {
    id: 'physics-lab',
    init(context) { ctx = context },
    async enter(params = {}) {
      const asked = params.play ?? params.retry ?? new URLSearchParams(location.search).get('play')
      const id = Object.hasOwn(EXPERIMENTS, asked) ? asked : 'circuit'
      if (!made[id]) {
        const scene = EXPERIMENTS[id]()
        await scene.init(ctx)
        made[id] = scene
      }
      current = made[id]
      await current.enter(params)
    },
    update: dt => current.update(dt),
    exit: () => current.exit(),
    dispose() { for (const scene of Object.values(made)) scene.dispose() }
  }
}
