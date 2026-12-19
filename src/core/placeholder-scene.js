import * as T from 'three'

/** An empty scene for the dev pages, in place of a scene of another module. */
export function createPlaceholderScene(id) {
  let ctx
  return {
    id,
    init(context) { ctx = context },
    enter() { ctx.scene.background = new T.Color(0xc9ced3) },
    update() {},
    exit() {},
    dispose() {}
  }
}
