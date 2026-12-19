import * as T from 'three'

let renderer = null
/** Called once by createApp(). */
export function setBakeRenderer(value) { renderer = value }

/**
 * Draws an expensive sky shader once into a cube texture. The returned sphere
 * looks the same and costs almost nothing per frame.
 * @param {T.ShaderMaterial} material Uses `varying vec3 ray`; drawn from the inside
 */
export function bakeSky(material, size = 1024) {
  const target = new T.WebGLCubeRenderTarget(size, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })
  const studio = new T.Scene(), source = new T.Mesh(new T.SphereGeometry(10, 48, 32), material)
  studio.add(source)
  new T.CubeCamera(.1, 20, target).update(renderer, studio)
  source.geometry.dispose()
  material.dispose()
  const sky = new T.Mesh(new T.SphereGeometry(390, 32, 20), new T.ShaderMaterial({
    uniforms: { map: { value: target.texture } }, side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 ray; void main() { ray = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // Cube textures are mirrored on X.
    fragmentShader: 'varying vec3 ray; uniform samplerCube map; void main() { gl_FragColor = vec4(textureCube(map, vec3(-ray.x, ray.yz)).rgb, 1.); }'
  }))
  sky.renderOrder = -2
  sky.frustumCulled = false
  return sky
}
