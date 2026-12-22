/** San Juan in WebGL: the real map, the sun, the name, the four screens and the camera that flies between them. */
import * as THREE from 'three'
import letters from './letters.json'
import { hourNow, lightAt, sunAt, wrapHour, type Light } from './light'
import { loadMap, type CityMap } from './map'
import { places, screens, type Place, type ScreenId } from './places'

export type Frame = {
  /** Height of the horizon in the window, in pixels. */
  horizon: number
  /** Where the agent's marker and the sun are in the window, while they show. */
  mark: [number, number] | null
  sun: [number, number] | null
}
export type City = {
  readonly hour: number
  setHour(hour: number): void
  /** Camera position: 0 is the first view, 1 to 4 the screens, 5 the last view. Fractions fly between them. */
  setMix(mix: number): void
  setVisible(visible: boolean): void
  /** The words changed size: frame the screens around them again. */
  refit(): void
  play(id: ScreenId | null): void
  fly(place: Place): void
  land(): void
  /** For tests: skip the camera's easing, and read where it is. */
  snap(): void
  readonly grown: boolean
  readonly camera: { pos: number[]; look: number[] }
}
type Options = {
  reduced: boolean
  signal: AbortSignal
  /** Where the first view's words end and a project's words start, in pixels from the top of the window. */
  introBottom(): number
  wordsTop(id: ScreenId): number
  onFrame(frame: Frame): void
  onLight(light: Light, hour: number): void
}
type View = { pos: THREE.Vector3; look: THREE.Vector3; shift: [number, number]; fov: number }
type Away = View & { from: [number, number, number]; turn: number; ground: number }

/** Phones get the smaller map, a smaller shadow map and fewer cars. */
/** Upright or sideways. index.html asks the same to start loading the right map. */
export const PHONE = '(max-width:760px), (max-height:480px)'
const LIFT = 1.5 // heights are drawn 1.5x so the old city's hills read from far away
const SW = 150, SH = SW * .625 // a screen's size in metres
const NAME = [1146, -682] as const // the south end of Laguna del Condado
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v))
const smooth = (t: number) => t * t * (3 - 2 * t)
const upright = () => innerWidth / innerHeight < .95
const nextFrame = () => new Promise(requestAnimationFrame)

const shared = `
uniform vec3 uFog, uSun, uLit, uShade; uniform float uTime, uGrow, uNight, uCast; uniform mat4 uSunView; uniform highp sampler2DShadow uShadow; uniform vec2 uTexel;
float fogOf(float d){ float k = d / 3300.; return 1. - exp(-k * k); }
float grow(vec2 xz){ return smoothstep(0., 1., (uGrow * 11500. - distance(xz, vec2(1146., -690.))) / 900.); }`

// How much of the sun reaches a point: 1 in the open, 0 behind a building. Four soft samples of a map drawn from the sun.
const cast = `
float sunAt(vec3 w){
  vec3 p = (uSunView * vec4(w, 1.)).xyz * .5 + .5; vec2 e = min(p.xy, 1. - p.xy); float edge = smoothstep(0., .06, min(e.x, e.y));
  if (edge <= 0. || p.z > 1.) return 1.;
  float a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283, s = 0.; vec2 r = vec2(cos(a), sin(a));
  for (int i = 0; i < 4; i++) { s += texture(uShadow, vec3(p.xy + r * uTexel * (.5 + float(i) * .4), p.z - .0005)); r = vec2(-r.y, r.x); }
  return mix(1., s * .25, edge * uCast);
}`

function makeUniforms(shadow: THREE.DepthTexture, size: number, reduced: boolean) {
  return {
    uFog: { value: v3(.239, .333, 1) }, uTime: { value: 0 }, uGrow: { value: reduced ? 1.2 : 0 },
    uSun: { value: v3(0, 1, 0) }, uLit: { value: v3() }, uShade: { value: v3() }, uNight: { value: 0 }, uCast: { value: 1 },
    uSunView: { value: new THREE.Matrix4() }, uShadow: { value: shadow as THREE.DepthTexture | null }, uTexel: { value: new THREE.Vector2(1 / size, 1 / size) },
  }
}
type Uniforms = ReturnType<typeof makeUniforms>
type Kit = { map: CityMap; phone: boolean; uniforms: Uniforms; material: ReturnType<typeof materials> }

const materials = (uniforms: Uniforms) =>
  (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}, own: Record<string, THREE.IUniform> = {}) =>
    new THREE.ShaderMaterial({ uniforms: { ...uniforms, ...own }, vertexShader: shared + vertexShader, fragmentShader: shared + cast + fragmentShader, ...more })

/** Ground and sea: one sheet. The distance to the real shoreline draws the coast and the swell around it. */
function groundAndSea({ map, phone, material }: Kit) {
  const { W, H, x0, z0, res } = map
  const half = new Uint16Array(map.shore.length)
  for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(map.shore[i] / 400)
  const shore = new THREE.DataTexture(half, W, H, THREE.RedFormat, THREE.HalfFloatType)
  const land = new THREE.DataTexture(map.ground, W, H, THREE.RedFormat, THREE.UnsignedByteType)
  for (const t of [shore, land]) {
    t.minFilter = t.magFilter = THREE.LinearFilter
    t.unpackAlignment = 1
    t.needsUpdate = true
  }
  const w = W * res, h = H * res, sheet = new THREE.PlaneGeometry(w, h, phone ? 256 : 420, phone ? 190 : 312)
  sheet.rotateX(-Math.PI / 2).translate(x0 + w / 2, 0, z0 + h / 2)
  const near = new THREE.Mesh(sheet, material(`
    uniform sampler2D uLand; varying vec2 vUv; varying float vD; varying float vY; varying vec3 vW;
    void main(){ vUv = vec2(uv.x, 1. - uv.y); vec3 p = position; p.y = vY = texture2D(uLand, vUv).r * 63.75; vW = (modelMatrix * vec4(p, 1.)).xyz;
      vec4 m = modelViewMatrix * vec4(p, 1.); vD = length(m.xyz); gl_Position = projectionMatrix * m; }`, `
    uniform sampler2D uShore, uLand; varying vec2 vUv; varying float vD; varying float vY; varying vec3 vW;
    void main(){
      float s = texture2D(uShore, vUv).r * 100.; float px = max(fwidth(s), .001);
      vec2 e = vec2(1.5 / ${W}., 0.);
      float slope = (texture2D(uLand, vUv + e.xy).r - texture2D(uLand, vUv - e.xy).r) * 5.;
      float open = sunAt(vW + vec3(0., .6, 0.)), high = clamp(uSun.y * 2.6 + .12, 0., 1.);
      vec3 land = mix(uShade * 1.12, mix(uShade * 1.5, uLit, .42), open * (.35 + .65 * high) * clamp(.8 + vY / 90. + slope, .5, 1.25));
      vec3 sea = mix(uShade * 1.18, uShade * .86, clamp(-s / 420., 0., 1.));
      sea = mix(sea, sea * .72, (1. - open) * .8);
      vec2 to = normalize(vW.xz - cameraPosition.xz), sun = normalize(uSun.xz + 1e-4);
      float path = pow(clamp(dot(to, sun), 0., 1.), 60.) * clamp(1.25 - uSun.y * 1.5, 0., 1.) * open;
      float wave = -s / 24. - uTime * .22; float w = px / 24.;
      float ring = 1. - smoothstep(w * .7, w * 1.9, abs(fract(wave) - .5));
      ring *= smoothstep(.45, .1, w) * exp(s / 130.) * .5;
      sea = mix(sea, uLit, path * (.24 + .3 * fogOf(vD)));
      vec3 foam = mix(vec3(.72,.79,1.), uLit * 1.15, .55 * (1. - uNight));
      vec3 c = s > 0. ? land : mix(sea, foam, ring * (1. + path * 1.6));
      c = mix(c, vec3(.93,.95,1.), (1. - smoothstep(px * .8, px * 2.2, abs(s))) * mix(.9, .6, uNight));
      vec2 q = min(vUv, 1. - vUv); float rim = smoothstep(0., .035, min(q.x, q.y));
      gl_FragColor = vec4(mix(uFog, c, (1. - fogOf(vD)) * rim), 1.);
    }`, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 6 }, { uShore: { value: shore }, uLand: { value: land } }))
  near.frustumCulled = false
  const far = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000).rotateX(-Math.PI / 2).translate(0, -3, 0), material(`
    varying float vD; varying vec3 vW; void main(){ vW = position; vec4 m = modelViewMatrix * vec4(position, 1.); vD = length(m.xyz); gl_Position = projectionMatrix * m; }`, `
    varying float vD; varying vec3 vW;
    void main(){ gl_FragColor = vec4(mix(uShade * .86, uFog, max(fogOf(vD), smoothstep(0., 500., max(vW.z - 4200., vW.x - 5500.)))), 1.); }`))
  far.renderOrder = -1
  return { near, far, textures: [shore, land] }
}

/** Buildings: footprints pulled up to their height, with the outline of each roof and corner. */
function buildings({ map, uniforms, material }: Kit) {
  const { x, z, roof, sides, base, tall } = map
  const walls = map.corners, P = new Int16Array((walls * 6 + roof.length) * 4), N = new Int8Array(P.length), E = new Int16Array(walls * 16)
  let f = 0, e = 0, first = 0, tri = 0
  for (let i = 0; i < map.buildings; i++) {
    const n = sides[i], seed = (i * 73) % 127
    const face = (j: number, top: boolean, nx: number, ny: number, nz: number) => {
      P[f] = x[first + j]; P[f + 1] = z[first + j]; P[f + 2] = base[i]; P[f + 3] = top ? tall[i] : -60
      N[f] = nx; N[f + 1] = ny; N[f + 2] = nz; N[f + 3] = seed
      f += 4
    }
    const edge = (j: number, top: boolean) => {
      E[e] = x[first + j]; E[e + 1] = z[first + j]; E[e + 2] = base[i]; E[e + 3] = top ? tall[i] : -10
      e += 4
    }
    for (let a = 0; a < n; a++) {
      const b = (a + 1) % n, dx = x[first + b] - x[first + a], dz = z[first + b] - z[first + a], long = Math.hypot(dx, dz) || 1
      const nx = -dz / long * 127 | 0, nz = dx / long * 127 | 0
      for (const [j, top] of [[a, false], [b, false], [b, true], [a, false], [b, true], [a, true]] as const) face(j, top, nx, 0, nz)
      edge(a, true); edge(b, true); edge(a, false); edge(a, true)
    }
    for (let k = 0; k < (n - 2) * 3; k++) face(roof[tri++], true, 0, 127, 0)
    first += n
  }
  const place = 'vec3 q = vec3(position.x / 5., 0., position.y / 5.); float g = grow(q.xz); float h = p4.w / 10.; q.y = p4.z / 10. + (h > 0. ? h * g : h);'
  // three declares `position` as a vec3, so the packed base and height come through a second view of the same buffer.
  const faces = new THREE.BufferGeometry()
  faces.setAttribute('position', new THREE.BufferAttribute(P, 4))
  faces.setAttribute('p4', faces.getAttribute('position'))
  faces.setAttribute('n', new THREE.BufferAttribute(N, 4))
  const mesh = new THREE.Mesh(faces, material(`
    attribute vec4 p4, n; varying vec3 vN, vQ, vW; varying float vD, vS, vH;
    void main(){ ${place} vQ = q; vH = h > 0. ? 1. : 0.; vW = (modelMatrix * vec4(q, 1.)).xyz; vN = n.xyz / 127.; vS = n.w; vec4 m = modelViewMatrix * vec4(q, 1.); vD = length(m.xyz); gl_Position = projectionMatrix * m; }`, `
    varying vec3 vN, vQ, vW; varying float vD, vS, vH;
    float hash(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.71))) * 43758.5); }
    void main(){
      // Three takes of light: the sun with real shadows, a little sky from above, and darker feet where streets are narrow.
      float face = dot(vN, uSun), sun = face > .02 ? min(1., face * 1.25 + .12) * sunAt(vW + vN * 1.8) : 0.;
      vec3 sky = mix(uShade, uFog, vN.y > .5 ? .34 : .13 + .06 * dot(vN, vec3(-.6, 0., -.8)));
      vec3 c = mix(sky, uLit, sun * mix(.88, .5, uNight)) * mix(.66, 1., vN.y > .5 ? 1. : clamp(vH * 1.25, 0., 1.));
      if (vN.y < .5) {
        vec2 u = vec2(dot(vQ.xz, vec2(-vN.z, vN.x)) / 3.6, vQ.y / 3.3); vec2 w = fwidth(u);
        vec2 a = smoothstep(vec2(.2), vec2(.2) + w + .01, fract(u)) * smoothstep(vec2(.2), vec2(.2) + w + .01, 1. - fract(u));
        float lit = hash(vec3(floor(u), vS)), on = mix(.86, .5, uNight);
        vec3 lamp = mix(vec3(.86,.9,1.), vec3(1.,.93,.80), uNight);
        float near = smoothstep(.34, .1, max(w.x, w.y));
        c = mix(c, lit > on ? lamp : mix(c * .9, uShade, .36), a.x * a.y * near * (lit > on ? mix(.55, .95, uNight) * near : .6));
        c += lamp * uNight * (1. - near) * .13;   // far away, lit windows become a glow
      }
      gl_FragColor = vec4(mix(c, uFog, fogOf(vD)), 1.);
    }`, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }))
  const shade = new THREE.Mesh(faces, new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, colorWrite: false,
    vertexShader: `${shared} attribute vec4 p4; void main(){ ${place} gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }`,
    fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }',
  }))
  shade.scale.y = LIFT
  const lines = new THREE.BufferGeometry()
  lines.setAttribute('position', new THREE.BufferAttribute(E, 4))
  lines.setAttribute('p4', lines.getAttribute('position'))
  const outline = new THREE.LineSegments(lines, material(`
    attribute vec4 p4; varying float vD, vG; void main(){ ${place} vG = g; vec4 m = modelViewMatrix * vec4(q, 1.); vD = length(m.xyz); gl_Position = projectionMatrix * m; }`, `
    varying float vD, vG; void main(){ gl_FragColor = vec4(mix(vec3(.88,.91,1.), vec3(1.), 1. - vG), (mix(.62, .5, uNight) * exp(-vD / 800.) + .07) * (1. - fogOf(vD)) * step(.001, vG)); }`, { transparent: true, depthWrite: false }))
  mesh.frustumCulled = shade.frustumCulled = outline.frustumCulled = false
  return { mesh, outline, shade }
}

/** Streets, and the públicos that run on the main ones. */
function streets({ map, phone, material }: Kit) {
  type Road = { pts: number[][]; len: number[] }
  const roads: Road[] = [], P = new Float32Array((map.points - map.streets) * 8)
  let o = 0, c = 0
  for (let i = 0; i < map.streets; i++) {
    const pts: number[][] = []
    for (let j = 0; j < map.lengths[i]; j++, c++) pts.push([map.sx[c] / 5, map.sy[c] / 5 + 1.6, map.sz[c] / 5])
    for (let j = 1; j < pts.length; j++) for (const q of [pts[j - 1], pts[j]]) { P.set(q, o); P[o + 3] = map.main[i]; o += 4 }
    if (!map.main[i]) continue
    const len = [0]
    for (let j = 1; j < pts.length; j++) len.push(len[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][2] - pts[j - 1][2]))
    if (len[len.length - 1] > 90) roads.push({ pts, len })
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(P, 4))
  geometry.setAttribute('p4', geometry.getAttribute('position'))
  const lines = new THREE.LineSegments(geometry, material(`
    attribute vec4 p4; varying float vD, vM, vG; void main(){ vM = p4.w; vG = grow(p4.xz); vec4 m = modelViewMatrix * vec4(p4.xyz, 1.); vD = length(m.xyz); gl_Position = projectionMatrix * m; }`, `
    varying float vD, vM, vG; void main(){ gl_FragColor = vec4(vec3(.78,.84,1.), mix(.3, .85, vM) * vG * exp(-vD / 2600.) * (1. - fogOf(vD))); }`, { transparent: true, depthWrite: false }))

  const anyRoad = () => roads[Math.random() * roads.length | 0]
  const cars = Array.from({ length: phone ? 1300 : 3600 }, () => ({ road: anyRoad(), d: Math.random() * 1e3, v: (9 + Math.random() * 9) * (Math.random() < .5 ? 1 : -1) }))
  const spots = new Float32Array(cars.length * 3), dots = new THREE.BufferGeometry(), size = { value: 1 }
  dots.setAttribute('position', new THREE.BufferAttribute(spots, 3).setUsage(THREE.DynamicDrawUsage))
  const points = new THREE.Points(dots, material(`
    uniform float uPx; varying float vA; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); float d = length(m.xyz); vA = grow(position.xz) * (1. - fogOf(d));
      gl_PointSize = clamp(6800. / d, 2.6, 14.) * uPx; gl_Position = projectionMatrix * m; }`, `
    varying float vA; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .84, .06, smoothstep(.5, .38, r) * vA); }`, { transparent: true, depthWrite: false }, { uPx: size }))
  const drive = (dt: number) => {
    cars.forEach((car, i) => {
      const { pts, len } = car.road
      car.d += car.v * dt
      if (car.d < 0 || car.d > len[len.length - 1]) {
        car.road = anyRoad()
        car.d = car.v > 0 ? 0 : car.road.len[car.road.len.length - 1]
        return
      }
      let k = 1
      while (len[k] < car.d) k++
      const f = (car.d - len[k - 1]) / (len[k] - len[k - 1] || 1), a = pts[k - 1], b = pts[k]
      for (let j = 0; j < 3; j++) spots[i * 3 + j] = a[j] + (b[j] - a[j]) * f + (j === 1 ? 1.5 : 0)
    })
    dots.attributes.position.needsUpdate = true
  }
  drive(0)
  lines.frustumCulled = points.frustumCulled = false
  return { lines, points, drive, setPixels(ratio: number) { size.value = ratio } }
}

/** Screens. Each one is a real clip on a frame that stands on its own legs. */
function makeScreens(map: CityMap) {
  const loader = new THREE.TextureLoader()
  return screens.map(({ id, clip, p, y, dir }) => {
    const group = new THREE.Group()
    group.position.set(p[0], map.heightAt(...p) * LIFT + y, p[1])
    group.rotation.y = Math.PI + dir * Math.PI / 180
    const poster = loader.load(`/demos/${clip}.jpg`)
    poster.colorSpace = THREE.SRGBColorSpace
    const face = new THREE.MeshBasicMaterial({ map: poster, toneMapped: false })
    const back = new THREE.Mesh(new THREE.BoxGeometry(SW + 5, SH + 5, 5), new THREE.MeshBasicMaterial({ color: 0x0c1690 }))
    back.position.z = -3
    const legs: THREE.Vector3[] = []
    for (const x of [-.36, .36]) for (const z of [-4, -16]) legs.push(v3(x * SW, -SH / 2, z), v3(x * SW * 1.02, -y - 6, z * 1.6))
    for (let h = -SH / 2; h > -y; h -= 16) for (const x of [-.36, .36]) legs.push(v3(x * SW, h, -4), v3(x * SW, h - 16, -18), v3(x * SW, h - 16, -18), v3(x * SW, h - 16, -4))
    group.add(
      new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), face), back,
      new THREE.LineSegments(new THREE.EdgesGeometry(back.geometry), new THREE.LineBasicMaterial({ color: 0xe6ebff })).translateZ(-3),
      new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(legs), new THREE.LineBasicMaterial({ color: 0xc3ceff })),
    )
    return {
      id, clip, group, face, poster, rise: 0, look: group.position.clone(),
      out: v3(0, 0, 1).applyAxisAngle(v3(0, 1, 0), group.rotation.y),
      video: null as HTMLVideoElement | null, moving: null as THREE.VideoTexture | null,
    }
  })
}

/** The name: letters as tall as towers, standing across the lagoon and facing the first camera. */
function makeName() {
  type Point = [number, number]
  const depth = .16, group = new THREE.Group()
  const front = new THREE.MeshBasicMaterial({ color: 0xffffff }), flank = new THREE.MeshBasicMaterial({ color: 0x8796ff }), ink = new THREE.LineBasicMaterial({ color: 0x2438e8 })
  const area = (c: Point[]) => c.reduce((sum, p, i) => sum + p[0] * c[(i + 1) % c.length][1] - c[(i + 1) % c.length][0] * p[1], 0)
  const rows = (letters as { width: number; parts: Point[][][] }[]).map(word => {
    const row = new THREE.Group()
    for (const contours of word.parts) {
      const way = Math.sign(area(contours.reduce((a, c) => Math.abs(area(c)) > Math.abs(area(a)) ? c : a)))
      const points = (c: Point[]) => c.map(p => new THREE.Vector2(...p))
      const shapes = contours.filter(c => Math.sign(area(c)) === way).map(c => new THREE.Shape(points(c)))
      for (const hole of contours.filter(c => Math.sign(area(c)) !== way)) shapes[0].holes.push(new THREE.Path(points(hole)))
      const geometry = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -depth)
      row.add(new THREE.Mesh(geometry, [front, flank]), new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 40), ink))
    }
    group.add(row)
    return { row, width: word.width }
  })
  return { group, rows, flank, size: 1 }
}
type Name = ReturnType<typeof makeName>

/** One line on a wide screen, two on an upright one. Turned to face the first camera. */
function placeName(name: Name, camera: THREE.Vector3) {
  const [jan, faris] = name.rows, gap = .42, stacked = upright()
  name.size = stacked ? 62 : 96
  name.group.position.set(NAME[0], stacked ? 46 : 60, NAME[1])
  name.group.rotation.y = Math.atan2(camera.x - NAME[0], camera.z - NAME[1])
  const left = stacked ? -faris.width / 2 : -(jan.width + gap + faris.width) / 2
  jan.row.position.set(left, stacked ? .8 : 0, 0)
  faris.row.position.set(stacked ? left : left + jan.width + gap, 0, 0)
}

/**
 * Camera stops. `shift` slides the finished picture (fractions of the frame), so words get clear sky on any screen shape.
 * `h` is the canvas, which on an iPhone reaches behind Safari's toolbars and is taller than what you see at first.
 */
function cameraStops(boards: ReturnType<typeof makeScreens>, w: number, h: number, { introBottom, wordsTop }: Pick<Options, 'introBottom' | 'wordsTop'>): View[] {
  const tall = upright(), aspect = w / h
  const shot = (pos: [number, number, number], look: [number, number, number], shift: number): View => ({ pos: v3(...pos), look: v3(...look), shift: [0, shift], fov: tall ? 48 : 42 })
  // The bright horizon stays clear of the words above it. Without a shift it sits .327 of the way down.
  const drop = clamp((introBottom() + 46) / h - .327, .1, .17)
  return [
    tall ? shot([520, 175, -1130], [1130, 60, -700], drop) : shot([520, 150, -1130], [1130, 60, -700], .12),
    ...boards.map((s): View => {
      // On an upright phone the screen fills the space between the header and that project's words.
      const top = 66, bottom = tall ? wordsTop(s.id) - 14 : 0
      const fov = 38, width = tall ? clamp((bottom - top) / ((SH + 5) / SW * w), .5, .9) : Math.min(.53, .6 * 1.6 / aspect)
      const far = SW / (2 * Math.tan(fov * Math.PI / 360) * aspect * width), pos = s.look.clone().addScaledVector(s.out, far)
      pos.y = s.look.y - far * .05
      return { pos, look: s.look.clone(), shift: tall ? [0, (top + bottom) / 2 / h - .5] : [.2, -.04], fov }
    }),
    tall ? shot([1830, 250, -1000], [1180, 40, -625], .32) : shot([1830, 250, -1000], [1273, 40, -498], .33),
  ]
}

function dispose(root: THREE.Object3D) {
  root.traverse(object => {
    const { geometry, material } = object as THREE.Mesh
    geometry?.dispose()
    for (const m of [material ?? []].flat()) m.dispose()
  })
}

/** Builds the city on a canvas. It stops, and gives back its memory, when `signal` aborts. */
export async function createCity(canvas: HTMLCanvasElement, { reduced, signal, introBottom, wordsTop, onFrame, onLight }: Options): Promise<City> {
  const phone = matchMedia(PHONE).matches
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  const cleanups: (() => void)[] = [() => { renderer.dispose(); renderer.forceContextLoss() }]
  const stop = () => { while (cleanups.length) cleanups.pop()!() }
  signal.addEventListener('abort', stop, { once: true })
  try {
    return await build()
  } catch (error) {
    stop()
    throw error
  }

  async function build(): Promise<City> {
    const map = await loadMap(phone ? '/city/san-juan-phone.bin' : '/city/san-juan.bin', signal)
    signal.throwIfAborted()
    renderer.setClearColor(0, 0)
    const scene = new THREE.Scene(), shadows = new THREE.Scene(), world = new THREE.Group()
    const camera = new THREE.PerspectiveCamera(38, 1, 8, 22000)
    world.scale.y = LIFT
    scene.add(world)
    cleanups.push(() => { dispose(scene); dispose(shadows) })

    const size = phone ? 2048 : 4096, depth = new THREE.DepthTexture(size, size)
    // The GPU compares and blends neighbouring samples, so the edges of shadows stay smooth.
    depth.compareFunction = THREE.LessEqualCompare
    depth.minFilter = depth.magFilter = THREE.LinearFilter
    const sunMap = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, depthTexture: depth, generateMipmaps: false })
    const uniforms = makeUniforms(depth, size, reduced), kit: Kit = { map, phone, uniforms, material: materials(uniforms) }
    cleanups.push(() => { sunMap.dispose(); depth.dispose() })

    // Each part waits a frame, so building the city never freezes the page.
    const ground = groundAndSea(kit)
    world.add(ground.near, ground.far)
    cleanups.push(() => ground.textures.forEach(t => t.dispose()))
    await nextFrame()
    signal.throwIfAborted()
    const blocks = buildings(kit)
    world.add(blocks.mesh, blocks.outline)
    shadows.add(blocks.shade)
    await nextFrame()
    signal.throwIfAborted()
    const traffic = streets(kit)
    world.add(traffic.lines, traffic.points)

    // The agent's marker: a yellow line standing on wherever it was sent.
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1, 8).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: 0xffd60f, fog: false }))
    beam.visible = false
    scene.add(beam)
    const boards = makeScreens(map)
    scene.add(...boards.map(s => s.group))
    cleanups.push(() => boards.forEach(s => {
      s.poster.dispose()
      s.moving?.dispose()
      s.video?.pause()
      s.video?.removeAttribute('src')
      s.video?.load()
    }))
    const name = makeName(), nameShade = name.group.clone(true), unseen = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })
    nameShade.traverse(o => {
      if (o instanceof THREE.LineSegments) o.visible = false
      else if (o instanceof THREE.Mesh) o.material = unseen
    })
    scene.add(name.group)
    shadows.add(nameShade)
    // The sun itself, low on the horizon at the right hours.
    const glare = { value: 1 }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(520, 48), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...uniforms, uDisc: glare },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy / 520.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform vec3 uLit; uniform float uDisc; varying vec2 vP; void main(){ float r = length(vP); float a = smoothstep(.46, .44, r) + .42 * pow(max(0., 1. - r), 2.); gl_FragColor = vec4(mix(uLit, vec3(1.,.97,.9), .72), min(1., a) * uDisc); }',
    }))
    disc.renderOrder = -2
    disc.frustumCulled = disc.matrixAutoUpdate = false
    scene.add(disc)

    let playing: ScreenId | null = null
    const play = (id: ScreenId | null) => {
      if (playing === id) return
      playing = id
      for (const s of boards) {
        if (s.id !== id) { s.video?.pause(); continue }
        if (reduced) continue
        if (!s.video) {
          const video = s.video = Object.assign(document.createElement('video'), { src: `/demos/${s.clip}.mp4`, muted: true, loop: true, playsInline: true, preload: 'auto' })
          const moving = s.moving = new THREE.VideoTexture(video)
          moving.colorSpace = THREE.SRGBColorSpace
          video.addEventListener('playing', () => { s.face.map = moving; s.face.needsUpdate = true }, { once: true })
        }
        s.video.play().catch(() => { /* the poster stays up */ })
      }
    }

    const viewHeight = () => canvas.clientHeight || innerHeight
    const stops = () => cameraStops(boards, innerWidth, viewHeight(), { introBottom, wordsTop })
    let keys = stops(), mix = 0, away: Away | null = null, cut = true
    const now: View = { pos: keys[0].pos.clone(), look: keys[0].look.clone(), shift: [...keys[0].shift], fov: 40 }
    const goal: View = { pos: v3(), look: v3(), shift: [0, 0], fov: 40 }
    const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 }
    const target = () => {
      if (away) return away
      const i = Math.min(keys.length - 2, Math.floor(mix)), s = smooth(mix - i), a = keys[i], b = keys[i + 1]
      goal.pos.lerpVectors(a.pos, b.pos, s)
      goal.look.lerpVectors(a.look, b.look, s)
      goal.pos.y += Math.sin(s * Math.PI) * Math.min(420, a.pos.distanceTo(b.pos) * .13)
      goal.shift = [a.shift[0] + (b.shift[0] - a.shift[0]) * s, a.shift[1] + (b.shift[1] - a.shift[1]) * s]
      goal.fov = a.fov + (b.fov - a.fov) * s
      return goal
    }
    let fit = '', quality = 1
    const resize = () => {
      const w = innerWidth, h = viewHeight(), ratio = Math.min(devicePixelRatio, phone ? 2 : 1.75) * quality, next = `${w}/${h}/${ratio}`
      if (fit === next) return // iOS fires resize whenever its toolbar folds; redrawing the canvas for that would flash
      fit = next
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      traffic.setPixels(ratio)
      keys = stops()
      cut = cut || reduced
      placeName(name, keys[0].pos)
    }
    addEventListener('resize', resize, { signal })
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return
      pointer.x = e.clientX / innerWidth - .5
      pointer.y = e.clientY / innerHeight - .5
    }, { passive: true, signal })
    resize()

    // Time of day. The shadow map follows the camera and is redrawn only when the sun or the view has moved enough to matter.
    const lamp = new THREE.OrthographicCamera(-1, 1, 1, -1, 400, 5600), centre = v3(1e9), moon = v3(-.52, .62, -.58).normalize(), probe = v3(), side = v3(), sunSpot = v3()
    let hour = 0, dirty = true, still = 0, grown = reduced
    const setHour = (h: number) => {
      hour = h
      const s = sunAt(wrapHour(h)), light = lightAt(s.height), { lit, shade } = light
      uniforms.uSun.value.set(s.x, Math.max(s.y, .035), s.z).normalize().lerp(moon, clamp((-1.5 - s.height) / 5)).normalize()
      uniforms.uLit.value.set(...lit)
      uniforms.uShade.value.set(...shade)
      uniforms.uFog.value.set(...light.haze)
      uniforms.uNight.value = light.night
      name.flank.color.setRGB(lit[0] * .62 + shade[0] * .5, lit[1] * .62 + shade[1] * .5, lit[2] * .62 + shade[2] * .5, THREE.SRGBColorSpace)
      disc.position.set(s.x, s.y, s.z).multiplyScalar(15000)
      disc.visible = s.height > -3 && s.height < (phone ? 4.6 : 8)
      glare.value = clamp(phone ? (4.6 - s.height) / 1.6 : (8 - s.height) / 4)
      still = 0
      dirty = true
      onLight(light, h)
    }
    const castShadows = () => {
      const reach = phone ? 1150 : 1500, d = Math.min(reach * .75, now.pos.distanceTo(now.look))
      probe.subVectors(now.look, now.pos).setLength(d).add(now.pos)
      probe.y = 0
      if (!dirty && grown && probe.distanceTo(centre) < reach * .1) return
      centre.copy(probe)
      dirty = !grown
      lamp.left = lamp.bottom = -reach
      lamp.right = lamp.top = reach
      lamp.updateProjectionMatrix()
      lamp.position.copy(centre).addScaledVector(uniforms.uSun.value, 3000)
      lamp.lookAt(centre)
      lamp.updateMatrixWorld()
      uniforms.uSunView.value.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)
      nameShade.position.copy(name.group.position)
      nameShade.rotation.copy(name.group.rotation)
      nameShade.scale.copy(name.group.scale)
      nameShade.children.forEach((row, i) => { row.position.copy(name.rows[i].row.position); row.visible = name.rows[i].row.visible })
      uniforms.uShadow.value = null
      renderer.setRenderTarget(sunMap)
      renderer.clear()
      renderer.render(shadows, lamp)
      renderer.setRenderTarget(null)
      uniforms.uShadow.value = depth
    }
    canvas.addEventListener('webglcontextrestored', () => { dirty = true }, { signal })
    const inWindow = (w: number, h: number): [number, number] => [(probe.x + 1) / 2 * w, (1 - probe.y) / 2 * h]

    // A device that can't hold about 40 frames a second gets fewer pixels, never fewer buildings. If that doesn't help, the browser itself is
    // holding the page back (Low Power Mode on iOS runs at 30), so the sharp picture comes back.
    let slow = 0, seen = 0, hold = 0, trial: { pace: number; quality: number } | null = null
    const watchPace = (dt: number) => {
      if (++seen <= 20) return
      slow += dt
      if (seen < 70) return
      const pace = slow / 50
      slow = seen = 0
      if (trial) {
        if (pace > trial.pace * .88) { quality = trial.quality; hold = 12 }
        trial = null
        resize()
      } else if (hold) hold--
      else if (pace > .026 && quality > .55) {
        trial = { pace, quality }
        quality *= .78
        resize()
      }
    }

    let last = performance.now(), start = 0, visible = true, skip = false, request = 0
    const frame = (t: number) => {
      request = requestAnimationFrame(frame)
      const dt = Math.min(.12, (t - last) / 1000) // a slow phone still flies at full speed
      if (visible && !document.hidden && phone && grown && still > 3 && (skip = !skip)) return // nothing new to show: half the frames keep the battery cool
      last = t
      if (!visible || document.hidden) return
      if (grown && still < 3) watchPace(Math.min(.05, dt))
      start ||= t
      if (!grown) {
        const g = (t - start) / 4200
        uniforms.uGrow.value = 1.2 * Math.min(1, g) ** 2
        grown = g >= 1
      }
      if (!reduced) {
        uniforms.uTime.value += dt
        traffic.drive(dt)
      }
      // The name folds down once you leave the first view, so it never pokes out from behind a screen.
      const here = reduced ? Number(mix < .5) : clamp((.8 - mix) / .4), up = away ? 1 : smooth(here)
      name.group.scale.set(name.size, name.size * (1 - (1 - Math.min(1, uniforms.uGrow.value * 1.25)) ** 4) * up + .001, name.size)
      for (const { row } of name.rows) row.visible = up > .01
      if (away && !reduced) {
        away.turn += dt * .05
        const [x, y, z] = away.from, c = Math.cos(away.turn), s = Math.sin(away.turn)
        away.pos.set(away.look.x + x * c - z * s, away.look.y + y, away.look.z + x * s + z * c)
      }
      const g = target(), k = cut || reduced ? 1 : 1 - Math.exp(-dt * (away ? 1.7 : 5))
      cut = false
      still = !away && now.pos.distanceToSquared(g.pos) < 1 ? still + dt : 0
      now.pos.lerp(g.pos, k)
      now.look.lerp(g.look, k)
      now.fov += (g.fov - now.fov) * k
      now.shift[0] += (g.shift[0] - now.shift[0]) * k
      now.shift[1] += (g.shift[1] - now.shift[1]) * k
      pointer.easedX += (pointer.x - pointer.easedX) * .05
      pointer.easedY += (pointer.y - pointer.easedY) * .05
      camera.position.copy(now.pos)
      camera.fov = now.fov
      side.subVectors(now.look, now.pos)
      const reach = side.length() * .035
      side.set(-side.z, 0, side.x).normalize()
      if (!reduced) {
        camera.position.addScaledVector(side, pointer.easedX * reach)
        camera.position.y -= pointer.easedY * reach * .6
      }
      camera.lookAt(now.look)
      // A screen stands up as you get near it and folds away behind you.
      boards.forEach((s, i) => {
        const near = away ? 0 : clamp((.94 - Math.abs(mix - i - 1)) * 2.6)
        s.rise = reduced ? near : s.rise + (near - s.rise) * Math.min(1, dt * 6 + Number(k === 1))
        s.group.visible = s.rise > .02
        s.group.scale.y = Math.max(.01, s.rise)
      })
      castShadows()
      const w = innerWidth, h = viewHeight()
      camera.setViewOffset(w, h, -now.shift[0] * w, -now.shift[1] * h, w, h)
      camera.updateMatrixWorld()
      sunSpot.copy(disc.position).add(camera.position)
      disc.matrix.makeRotationFromQuaternion(camera.quaternion).setPosition(sunSpot)
      disc.matrixWorldNeedsUpdate = true
      renderer.render(scene, camera)

      // The horizon's height on screen, so the sky's gradient always meets the haze.
      camera.getWorldDirection(probe)
      probe.y = 0
      probe.normalize().multiplyScalar(20000).add(camera.position).project(camera)
      const horizon = (1 - probe.y) / 2 * h
      let mark: Frame['mark'] = null
      if (away) {
        probe.set(away.look.x, away.ground + 150, away.look.z).project(camera)
        mark = inWindow(w, h)
      }
      probe.copy(sunSpot).project(camera)
      const sun = disc.visible && probe.z < 1 && Math.abs(probe.x) < .97 && Math.abs(probe.y) < .95 ? inWindow(w, h) : null
      onFrame({ horizon, mark, sun })
    }
    setHour(reduced ? hourNow() : 6.3)
    request = requestAnimationFrame(frame)
    cleanups.push(() => cancelAnimationFrame(request))

    return {
      get hour() { return hour },
      setHour,
      setMix(m) { mix = clamp(m, 0, keys.length - 1.0001) },
      setVisible(v) { visible = v },
      refit() { keys = stops() },
      play,
      fly(id) {
        const { p, from } = places[id], base = map.heightAt(...p) * LIFT, k = upright() ? 1.35 : 1, look = v3(p[0], base + 30, p[1])
        const start = from.map(v => v * k) as Away['from']
        away = { look, from: start, turn: 0, ground: base, pos: look.clone().add(v3(...start)), shift: [0, .1], fov: 42 }
        beam.position.set(p[0], base, p[1])
        beam.scale.y = 150
        beam.visible = true
      },
      land() {
        away = null
        beam.visible = false
      },
      snap() { cut = true },
      get grown() { return grown },
      get camera() { return { pos: now.pos.toArray().map(Math.round), look: now.look.toArray().map(Math.round) } },
    }
  }
}
