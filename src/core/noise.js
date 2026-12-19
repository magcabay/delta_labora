/** GLSL value noise for shaders: hash3, noise3 and fbm. */
export const noiseShader = `
  float hash3(vec3 v) { return fract(sin(dot(v, vec3(41.3, 289.1, 97.7))) * 43758.5); }
  float noise3(vec3 v) {
    vec3 i = floor(v), f = fract(v); f = f * f * (3. - 2. * f);
    vec2 o = vec2(0, 1);
    return mix(mix(mix(hash3(i), hash3(i + o.yxx), f.x), mix(hash3(i + o.xyx), hash3(i + o.yyx), f.x), f.y),
               mix(mix(hash3(i + o.xxy), hash3(i + o.yxy), f.x), mix(hash3(i + o.xyy), hash3(i + 1.), f.x), f.y), f.z);
  }
  float fbm(vec3 v) { return noise3(v) * .5 + noise3(v * 2.1) * .27 + noise3(v * 4.3) * .15 + noise3(v * 8.7) * .08; }`
