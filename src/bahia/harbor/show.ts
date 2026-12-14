import { createLights, type Burst, type Point } from './lights'
import { createOcean, SEA, type Wake } from './ocean'
import { signature } from './signature'
import { mulberry32 } from '../shapes'

// Lamp positions in the original panorama, not in viewport coordinates.
const lamps = [
  [834, 615], [867, 575], [886, 574], [904, 574], [923, 570], [940, 566],
  [967, 560], [1000, 559], [1065, 550], [1067, 447], [1139, 506], [1153, 506],
  [1170, 503], [1184, 502], [1245, 512], [1268, 535], [1287, 511], [1316, 514],
  [1367, 447], [1409, 503], [1435, 363], [1493, 361],
]
const impactAt = 1.12
const finaleAt = 9.98

function measure(hero: HTMLElement, painting: HTMLImageElement) {
  const frame = hero.getBoundingClientRect()
  const image = painting.getBoundingClientRect()
  const { width, height } = frame
  const left = image.left - frame.left, top = image.top - frame.top
  const phone = getComputedStyle(hero).display === 'grid'
  const size = Math.min(width * (phone ? .48 : .215), image.height * (phone ? .46 : .4))
  const shore = top + image.height * (1 - SEA)
  const depth = image.height * SEA
  const center = {
    x: width * (phone ? .379 : .605),
    y: Math.max(top + image.height * .186 + size * .45, height * .336),
  }
  const water = { x: width * (phone ? .34 : .495), y: shore + depth * .31 }
  return { width, height, left, top, scale: image.width / 1774, shore, depth, phone, center, size, water }
}

export function startShow(hero: HTMLElement, painting: HTMLImageElement, surface: HTMLCanvasElement,
  sky: HTMLCanvasElement, onFinish: () => void) {
  const context = sky.getContext('2d')
  if (!context) return
  const ctx = context
  const lights = createLights(ctx)
  const title = hero.querySelector<HTMLElement>('.b-name')!
  let outline: Point[] = []
  const origin = { x: 0, y: 0 }
  const random = mulberry32(939)
  const shimmer = Array.from({ length: 230 }, () => ({ u: random(), v: random(), p: random() * 6.28, speed: .45 + random() * .8 }))
  const wakes: Wake[] = []
  const bursts: Burst[] = []
  let ocean: ReturnType<typeof createOcean> = null
  let area = measure(hero, painting)
  let now = 0, start = 0, last = 0, lastWater = -1, lastStir = -1
  let frame = 0, playing = true, visible = false
  let splash = false
  let lastDown: Point | undefined
  const resize = () => {
    area = measure(hero, painting)
    outline = []
    const ratio = Math.min(devicePixelRatio, area.phone ? 2 : 1.5, 2048 / area.width)
    sky.width = Math.round(area.width * ratio)
    sky.height = Math.round(area.height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    surface.width = Math.min(1774, Math.round(area.scale * 1774 * ratio))
    surface.height = Math.round(surface.width * 250 / 1774)
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(hero)
  observer.observe(painting)
  observer.observe(title)

  const loadWater = () => {
    if (!painting.naturalWidth || ocean) return
    try { ocean = createOcean(surface, painting) } catch { ocean = null }
    surface.dataset.renderer = ocean ? 'webgl2' : '2d'
  }
  const lost = (event: Event) => {
    event.preventDefault()
    ocean = null
    surface.dataset.renderer = '2d'
  }
  surface.addEventListener('webglcontextlost', lost)
  surface.addEventListener('webglcontextrestored', loadWater)
  painting.addEventListener('load', loadWater)
  // Wait until React has settled. The first paint needs no WebGL or JS rendering.
  const load = requestAnimationFrame(loadWater)

  const disturb = (point: Point, force: number) => {
    const { left, scale, shore, depth } = area
    wakes.push({ x: (point.x - left) / (1774 * scale), y: (point.y - shore) / depth, born: now, force })
    if (wakes.length > 16) wakes.shift()
  }
  function reflect(point: Point, time: number, color: Burst['color'], energy: number) {
    if (energy < .01) return
    const { scale, depth, shore, left } = area
    const startY = (point.x - left) / (scale * 1774) > .705 ? .45 : .19
    const w = 90 * scale
    for (let i = 0; i < 50; i++) {
      const glint = shimmer[i]
      const y = startY + glint.v * (1 - startY)
      const offset = Math.sin(time * 2.4 + glint.p) * 11
      const x = point.x + (glint.u - .5) * w * y * 2 + offset
      ctx.globalAlpha = energy * (.22 + .16 * Math.cos(time * 4.8 * glint.speed + glint.p)) * (1 - y * y)
      ctx.fillStyle = color === 'gold' ? '#ffd479' : '#61e5ff'
      ctx.fillRect(x, shore + y * depth, (5 + glint.v * 21) * scale, .7 + scale)
    }
  }

  function draw() {
    const { width, height, left, top, scale, shore, depth, phone, center, size, water } = area
    const age = now - start
    ctx.clearRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'lighter'
    lights.sky(now, width, phone ? height * .51 : height * .36)

    // A meteor drops into the bay, then three shells lift from the waterfront.
    const impact = age - impactAt
    lights.meteor({ x: width * .94, y: center.y - size * .75 }, water, (age - .08) / (impactAt - .08), phone ? .69 : 1.1)
    if (impact >= 0 && !splash) {
      disturb(water, 2.8)
      splash = true
    }
    if (impact >= 0 && impact < 1.85) {
      const afterglow = Math.exp(-3.6 * impact)
      lights.halo(water.x, water.y, size * .9, '#009dfc', afterglow * .75)
      lights.dot(water.x, water.y, size * .48, 'white', afterglow)
      for (const s of shimmer) {
        const t = impact * s.speed
        const rise = size * (1.6 * t * (1 - t) * s.v)
        if (rise < 0) continue
        lights.dot(water.x + (s.u - .5) * size * t * 1.15, water.y - rise, 5 + 6 * s.v, 'aqua', .85 - .76 * t)
      }
    }
    let amber = 0, azure = 0
    const fire = (burst: Burst) => {
      const t = now - burst.born
      if (t < 0 || t > 2.2) return
      const energy = Math.exp(-1.9 * t)
      lights.firework(burst, now)
      reflect(burst, now, burst.color, energy)
      if (burst.color === 'gold') amber += energy
      else azure += energy
    }
    const launch = (x: number, y: number, radius: number, at: number, color: Burst['color']) => {
      const t = age - at
      if (t < -.78 || t > 2.2) return
      const cx = center.x + x * size, cy = center.y + y * size
      if (t < 0) {
        for (let i = 0; i < 32; i++) {
          const f = 1 + (t - i * .006) / .78
          if (f <= 0) break
          lights.dot(water.x + (cx - water.x) * f + Math.sin(f * Math.PI) * size * x * .26,
            water.y + (cy - water.y) * (f * (1.62 - f * .62)), i === 0 ? 20 : 7, color, 1 - i / 32)
        }
      } else fire({ x: cx, y: cy, radius: size * radius, color, born: start + at })
    }
    launch(-.21, -.032, .407, 1.94, 'gold')
    launch(.39, -.095, .29, 2.27, 'aqua')
    launch(.08, -.25, .245, 2.54, 'gold')
    launch(-.37, .04, .24, 7.57, 'aqua')
    launch(.4, -.11, .325, 7.88, 'gold')
    bursts.forEach(fire)
    // A smaller shooting star occasionally crosses the sky between shows.
    if (age > 12) {
      lights.meteor({ x: width * .77, y: center.y - size * .6 }, { x: width * .5, y: center.y + size * .1 }, ((age - 12) % 14) / 1.05, .44)
    }
    if (age > 5.5 && age < finaleAt && !outline.length) outline = signature(title)
    if (age >= 6.6 && age < finaleAt) {
      const rect = title.getBoundingClientRect(), frame = hero.getBoundingClientRect()
      origin.x = rect.left - frame.left
      origin.y = rect.top - frame.top
    }
    const flag = lights.pennant(center, size, water, age - 2.45, outline, origin, phone ? width : 0) ?? 0
    reflect(center, now, 'aqua', flag)
    const front = (impact - .06) * 1.2
    for (const [i, [u, v]] of lamps.entries()) {
      const x = left + u * scale, y = top + v * scale
      const wave = Math.max(0, 1 - Math.abs(i / lamps.length - front) * 2.3)
      const flicker = .25 + Math.sin(i * 4 + now * 1.7) * .1
      const power = wave * .62 + flicker + amber * .24
      lights.dot(x, y, scale * (16 + 40 * power), 'gold', power * .8)
      if (wave > 0) lights.halo(x, y, 93 * scale, '#ffab4f', wave * .14)
    }

    // Keep the water moving on older browsers, too, even after a GPU reset.
    if (ocean && now - lastWater >= 1 / 36) {
      const blue = azure + flag * .6
      ocean.draw(now, wakes, {
        x: (center.x - left) / (scale * 1774),
        r: amber + flag * .18, g: amber * .65 + blue * .6, b: blue + amber * .25,
      })
      lastWater = now
    }
    if (!ocean) {
      for (const wake of wakes) {
        const t = now - wake.born
        if (t >= 1.8) continue
        const r = (wake.force > 1 ? 680 : 180) * t * scale + 1
        ctx.strokeStyle = '#4ecfff'
        ctx.globalAlpha = Math.min(1, wake.force * (1 - t / 1.8) ** 2)
        ctx.beginPath()
        ctx.ellipse(left + wake.x * 1774 * scale, shore + wake.y * depth, r, r * .135, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    for (const s of shimmer) {
      const y = s.u > .706 ? .45 + s.v * .5 : .2 + s.v * .75
      const twinkle = Math.max(0, Math.cos(now * s.speed * 2.75 + s.p)) ** 7
      if (twinkle < .02) continue
      lights.dot(left + (s.u * 1774 + 12 * Math.sin(s.p + now)) * scale, shore + y * depth,
        (5 + y * 8) * scale, s.u > .45 && s.u < .87 ? 'gold' : 'aqua', .66 * twinkle * (1 - y * y))
    }
    const phase = age < impactAt ? 'meteor' : age < 2.45 ? 'burst' : age < 4.6 ? 'rise' : age < 6.6 ? 'flag' : age < 8.6 ? 'fall' : age < finaleAt ? 'signature' : 'idle'
    if (sky.dataset.phase !== phase) {
      sky.dataset.phase = phase
      if (phase === 'idle') onFinish()
    }
  }

  const position = (event: PointerEvent) => {
    const rect = hero.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }
  const interactive = (event: PointerEvent) => (event.target as Element).closest('a, button, summary')
  const move = (event: PointerEvent) => {
    if (now - lastStir < .065 || interactive(event)) return
    lastStir = now
    const point = position(event)
    if (point.y > area.shore && point.y < area.shore + area.depth) disturb(point, .76)
  }
  const down = (event: PointerEvent) => {
    lastDown = event.isPrimary && event.button === 0 && !interactive(event) ? position(event) : undefined
  }
  const up = (event: PointerEvent) => {
    const p = position(event)
    if (!lastDown || Math.hypot(p.x - lastDown.x, p.y - lastDown.y) > 10 || interactive(event)) return
    lastDown = undefined
    if (p.y >= area.shore) disturb(p, 2.25)
    else {
      bursts.push({ ...p, radius: area.size * (.22 + .17 * random()), born: now, color: random() > .5 ? 'gold' : 'aqua' })
      if (bursts.length > 4) bursts.shift()
      disturb({ x: p.x, y: area.water.y }, 1.25)
    }
  }
  hero.addEventListener('pointermove', move, { passive: true })
  hero.addEventListener('pointerdown', down, { passive: true })
  hero.addEventListener('pointerup', up, { passive: true })

  const loop = (ms: number) => {
    frame = requestAnimationFrame(loop)
    const elapsed = ms - last
    const active = now - start < finaleAt || now - (bursts.at(-1)?.born ?? -10) < 2.2
    if (elapsed < (active ? 15 : 31)) return
    if (last) now += Math.min(.08, elapsed / 1000)
    last = ms
    draw()
  }
  const resume = () => {
    cancelAnimationFrame(frame)
    last = 0
    if (!document.hidden && visible && playing) frame = requestAnimationFrame(loop)
  }
  const visibility = new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting
    resume()
  }, { rootMargin: '-78px 0px 0px' })
  visibility.observe(hero)
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('pageshow', resume)
  window.addEventListener('focus', resume)
  return {
    setPlaying(value: boolean) { playing = value; resume() },
    replay() { start = now; splash = false; bursts.length = 0; wakes.length = 0 },
    destroy() {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(load)
      observer.disconnect()
      visibility.disconnect()
      ocean?.dispose()
      painting.removeEventListener('load', loadWater)
      surface.removeEventListener('webglcontextlost', lost)
      surface.removeEventListener('webglcontextrestored', loadWater)
      hero.removeEventListener('pointermove', move)
      hero.removeEventListener('pointerdown', down)
      hero.removeEventListener('pointerup', up)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('pageshow', resume)
      window.removeEventListener('focus', resume)
    },
  }
}
