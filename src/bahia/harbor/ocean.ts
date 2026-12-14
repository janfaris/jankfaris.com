/**
 * The water occupies only the bottom 250 rows of the 1774×887 panorama.
 * Cast a ray through each pixel into a sea plane. The painted skyline above
 * the horizon is an environment map for the waves, never a moving mesh.
 */
import { mulberry32 } from '../shapes'

export const SEA = 250 / 887
const MAX_WAKES = 6

const vertex = /* glsl */ `#version 300 es
out vec2 uv;
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
  uv = vec2(corner.x, 1. - corner.y);
}`

const fragment = /* glsl */ `#version 300 es
precision highp float;
in vec2 uv;
out vec4 water;
uniform sampler2D city, noiseMap;
uniform float time;
uniform vec4 wakes[${MAX_WAKES}];
uniform vec4 lights;

float shore(float x) {
  // The eastern rampart projects out past the rest of the waterfront.
  return .004 + .063 * smoothstep(.408, .54, x) + .106 * smoothstep(.53, .784, x)
    + .18 * smoothstep(.691, .735, x) + .049 * smoothstep(.745, .89, x)
    - .045 * smoothstep(.96, .99, x);
}

vec2 seaPoint(vec2 screen) {
  // Inverse perspective projection. A metre across the water covers fewer
  // pixels as it approaches the far end of the bay.
  float d = 1. / (.13 + screen.y * .87);
  return vec2((screen.x - .5) * 12. * d, -4. * d);
}

vec2 swell(vec2 p, vec2 k, float speed, float slope) {
  return normalize(k) * cos(dot(k, p) + time * speed) * slope;
}

void main() {
  float edge = shore(uv.x);
  if (uv.y < edge) discard;
  float mask = smoothstep(edge, edge + .045, uv.y);
  vec2 p = seaPoint(uv);
  vec2 wind = vec2(.38, .95);
  vec2 drift = wind * time;
  vec2 a = texture(noiseMap, (p + drift * .42) * vec2(.0025, .009)).rg - .5;
  vec2 b = texture(noiseMap, (p - drift * .18) * vec2(.009, .023)).rg - .5;
  vec2 c = texture(noiseMap, (p + drift * .12) * vec2(.018, .045)).rg - .5;

  vec2 slope = swell(p, vec2(1.1, 4.4), 2.3, .016)
             + swell(p, vec2(-3.3, 6.3), 3.8, .009)
             + swell(p, vec2(.74, 12.8), 4.7, .007)
             + (a * .068 + b * .056 + c * .035) * vec2(.26, 1.);
  float light = 0.;
  float foam = 0.;
  for (int i = 0; i < ${MAX_WAKES}; i++) {
    vec4 v = wakes[i];
    float age = time - v.z;
    if (v.w <= 0. || age < 0. || age > 4.) continue;
    vec2 delta = p - seaPoint(v.xy);
    float r = length(delta);
    float front = r - age * (v.w > 1. ? 7.4 : 3.6) + .24 * a.x;
    float pulse = exp(-abs(front) * 1.45);
    float energy = exp(-age * (v.w > 1. ? .72 : 1.9)) * v.w;
    float crest = sin(12. * front - age * 3.) * pulse;
    slope += delta / max(.008, r) * crest * energy * .073;
    light += energy * (pulse * (.68 + .32 * crest) + .67 * exp(-r * 1.5));
    foam += max(0., crest) * energy;
  }

  vec3 normal = normalize(vec3(-slope.x, 1., -slope.y));
  vec3 eyeRay = normalize(vec3(p.x, -.98, p.y));
  vec3 ray = reflect(eyeRay, normal);
  vec2 env = vec2(.5 + ray.x / max(.12, -3. * ray.z),
                  .68 - max(.015, ray.y / max(.1, -ray.z)) * 1.2);
  vec3 reflected = texture(city, clamp(env, .002, .998), 1.1).rgb;
  float fresnel = .12 + .88 * pow(1. - max(0., dot(normal, -eyeRay)), 5.);
  float broken = smoothstep(.02, .09, abs(slope.y) + .04 * b.x);
  vec3 base = mix(vec3(.002, .032, .12), vec3(.008, .138, .32), .55 + 4. * slope.y);
  vec3 color = base + reflected * (.26 + .72 * fresnel);
  // Lights reflected vertically from the piers. Roughness widens the streaks
  // towards the camera and turbulent crests break them into little glints.
  float offset = a.x * .035 + b.x * .018 + slope.x;
  float x = uv.x + offset * (.4 + uv.y);
  float gold = exp(-90. * abs(x - .598)) + .86 * exp(-120. * abs(x - .473))
             + .74 * exp(-115. * abs(x - .645)) + .95 * exp(-92. * abs(x - .717))
             + .95 * exp(-85. * abs(x - .822)) + .43 * exp(-230. * abs(x - .394));
  color += vec3(1., .5, .12) * gold * (broken * 2.5 + .25);
  float sky = exp(-12. * abs(x - lights.x));
  color += vec3(lights.y, lights.z, lights.w) * sky * (.2 + broken * 1.65);
  float plankton = smoothstep(.19, .51, a.g + b.x * .6 + c.y * .42);
  float current = .07 + .1 * sin(.9 * p.x + 1.8 * p.y - time);
  color += vec3(.012, .84, 1.25) * (light * (.42 + 1.6 * plankton) + max(0., current) * plankton);
  color += vec3(.42, 1., 1.) * foam * (.2 + plankton);
  float alpha = mask * clamp(.37 + light * .58, .0, .97);
  water = vec4(min(color, 1.) * alpha, alpha);
}`

export type Wake = { x: number; y: number; born: number; force: number }
export type ShoreLight = { x: number; r: number; g: number; b: number }

export function createOcean(canvas: HTMLCanvasElement, painting: HTMLImageElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' })
  if (!gl) return null

  const program = gl.createProgram()
  const sky = gl.createTexture()
  const noise = gl.createTexture()
  const dispose = () => {
    gl.deleteTexture(sky)
    gl.deleteTexture(noise)
    gl.deleteProgram(program)
  }
  if (!program || !sky || !noise) { dispose(); return null }
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) { dispose(); return null }
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (import.meta.env.DEV) console.warn('Harbor renderer', gl.getProgramInfoLog(program))
    dispose()
    return null
  }
  gl.useProgram(program)
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, sky)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, painting)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.uniform1i(gl.getUniformLocation(program, 'city'), 0)
  const random = mulberry32(164)
  const grain = Uint8Array.from({ length: 256 * 256 * 2 }, () => random() * 256)
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D, noise)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 256, 256, 0, gl.RG, gl.UNSIGNED_BYTE, grain)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.uniform1i(gl.getUniformLocation(program, 'noiseMap'), 1)
  const tick = gl.getUniformLocation(program, 'time')
  const impulses = gl.getUniformLocation(program, 'wakes[0]')
  const reflection = gl.getUniformLocation(program, 'lights')
  const data = new Float32Array(MAX_WAKES * 4)

  return {
    draw(time: number, wakes: Wake[], light: ShoreLight) {
      data.fill(0)
      wakes.slice(-MAX_WAKES).forEach(({ x, y, born, force }, i) => {
        data.set([x, y, born, force], 4 * i)
      })
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform1f(tick, time)
      gl.uniform4fv(impulses, data)
      gl.uniform4f(reflection, light.x, light.r, light.g, light.b)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose,
  }
}
