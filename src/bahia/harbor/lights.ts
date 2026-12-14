import { mulberry32 } from '../shapes'

const tau = Math.PI * 2
const clamp = (n: number) => Math.max(0, Math.min(1, n))
function smooth(from: number, to: number, x: number) {
  const a = clamp((x - from) / (to - from))
  return a * a * (3 - 2 * a)
}
export type Point = { x: number; y: number }
type Color = 'red' | 'white' | 'blue' | 'gold' | 'aqua'
export type Burst = Point & { born: number; radius: number; color: Color }

const colors = {
  blue: '#269bff', white: '#fffaf4', red: '#ff3641', gold: '#ffbd5b', aqua: '#5dffef',
}

function sprite(color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, '#ffffff')
  glow.addColorStop(.11, color)
  glow.addColorStop(.17, color)
  glow.addColorStop(.26, color + '80')
  glow.addColorStop(.5, color + '28')
  glow.addColorStop(1, color + '00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 64, 64)
  return canvas
}

// Radius of a five-point star at the given angle, one point upright.
function insideStar(x: number, y: number) {
  const angle = Math.abs((Math.atan2(x, -y) + tau * 1.1) % (tau / 5) - tau / 10)
  const radius = .382 * Math.sin(tau / 10) / (Math.sin(angle) + .382 * Math.sin(tau / 10 - angle))
  return Math.hypot(x, y) <= radius
}

function formation() {
  const lights: { u: number; v: number; color: Color; phase: number; seed: number; delay: number }[] = []
  const random = mulberry32(787)
  for (let row = 0; row < 30; row++) {
    for (let col = 0; col < 45; col++) {
      const u = (col + .5) / 45, v = (row + .5) / 30
      const triangle = u * 1.5 < Math.min(v, 1 - v) * Math.sqrt(3)
      const stripe = Math.floor(v * 5)
      if (triangle && insideStar((u - .197) * 7.6, (v - .5) * 5.05)) continue
      const color: Color = triangle ? 'blue' : stripe % 2 ? 'white' : 'red'
      lights.push({ u, v, color, phase: random() * tau, seed: random(), delay: random() })
    }
  }
  // Redistribute the star's lights along its five tips instead of snapping
  // them to the stripe grid. All five points stay legible on a small phone.
  const count = 45 * 30 - lights.length
  const edgeCount = Math.floor(count * .8 / 10) * 10
  const vertices = Array.from({ length: 10 }, (_, i) => {
    const angle = i * tau / 10, r = i % 2 ? .382 : 1
    return { x: r * Math.sin(angle), y: -r * Math.cos(angle) }
  })
  for (let i = 0; i < count; i++) {
    const edge = i * 10 / edgeCount
    const v1 = vertices[Math.floor(edge) % 10], v2 = vertices[(Math.floor(edge) + 1) % 10]
    const f = edge % 1
    const r = .6 * Math.sqrt(Math.max(0, i - edgeCount) / (count - edgeCount))
    const x = i < edgeCount ? v1.x + (v2.x - v1.x) * f : Math.sin(i * 2.4) * r * .68
    const y = i < edgeCount ? v1.y + (v2.y - v1.y) * f : Math.cos(i * 2.4) * r * .68
    lights.push({ u: .197 + x * .117, v: .5 + y * .177, color: 'white', phase: random() * tau, seed: random(), delay: random() })
  }
  return lights.sort((a, b) => a.u - b.u)
}

/** Small light sources share five cached sprites. All coordinates are CSS px
 * in the hero, including on high-density phones. No per-frame image reads. */
export function createLights(ctx: CanvasRenderingContext2D) {
  const random = mulberry32(415)
  const drones = formation()
  const sprites = {
    white: sprite(colors.white), blue: sprite(colors.blue), red: sprite(colors.red),
    aqua: sprite(colors.aqua), gold: sprite(colors.gold),
  }
  const stars = Array.from({ length: 95 }, () => ({
    u: random(), v: random(), size: random() ** 3, phase: random() * tau,
  }))
  const sparks = Array.from({ length: 108 }, (_, i) => {
    const direction = i * 2.39996323
    const z = 2 * random() - 1
    const length = Math.sqrt(1 - z * z) * (.78 + random() * .22)
    return {
      dx: Math.cos(direction) * length, dy: Math.sin(direction) * length, z,
      life: 1.08 + random() * 1.04, phase: random() * tau, size: .65 + random() * .65,
    }
  })

  function dot(x: number, y: number, diameter: number, color: Color, opacity: number) {
    if (opacity < .015 || diameter < .2) return
    ctx.globalAlpha = Math.min(1, opacity)
    ctx.drawImage(sprites[color], x - diameter / 2, y - diameter / 2, diameter, diameter)
  }

  function halo(x: number, y: number, radius: number, color: string, opacity: number) {
    if (opacity < .01 || radius < 1) return
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
    gradient.addColorStop(0, color)
    gradient.addColorStop(.52, color + '7a')
    gradient.addColorStop(1, color + '00')
    ctx.fillStyle = gradient
    ctx.globalAlpha = clamp(opacity)
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }

  function sky(time: number, width: number, height: number) {
    for (const star of stars) {
      const shimmer = .35 + .32 * Math.sin(time * 1.25 + star.phase)
      dot(star.u * width, star.v * height, 3 + star.size * 6, 'white', shimmer * (.28 + star.size * .5))
    }
  }

  function meteor(from: Point, to: Point, progress: number, scale: number) {
    if (progress < 0 || progress > 1) return
    const dx = to.x - from.x, dy = to.y - from.y
    const head = progress * progress * .45 + progress * .55
    const m = smooth(0, .2, progress)
    for (let i = 54; i >= 0; i--) {
      const d = i / 54
      const t = head - d * .36
      if (t < 0) continue
      dot(from.x + dx * t, from.y + dy * t * t, (16 - 12 * d) * scale, d > .1 ? 'blue' : 'white', m * (1 - d) ** 2)
      if (i % 2 === 0) {
        dot(from.x + dx * t + sparks[i].dx * d * 44 * scale, from.y + dy * t * t + sparks[i].dy * d * 50 * scale,
          7 * scale, i % 4 ? 'aqua' : 'gold', (1 - d) * m)
      }
    }
    dot(from.x + dx * head, from.y + dy * head * head, 58 * scale, 'aqua', .65 * m)
  }

  // Trail samples share a 3D trajectory. Drag slows the shell; gravity pulls
  // its tips into a willow while the near half grows larger in perspective.
  function firework(burst: Burst, now: number) {
    const { x, y, color, radius } = burst
    const age = now - burst.born
    if (age < 0 || age > 2.2) return
    const scale = Math.min(1.4, Math.max(.68, radius / 115))
    const flash = Math.exp(-age * 5)
    halo(x, y, radius * 1.6, colors[color], flash * .45)
    dot(x, y, radius * 1.12, 'white', flash)
    for (const spark of sparks) {
      const fade = 1 - smooth(.38, 1, age / spark.life)
      if (fade < .01) continue
      const tint = spark.phase < 1.25 ? 'white' : color
      const brightness = .75 + Math.cos(spark.phase + age * 13) * .23
      const length = Math.min(age * .83, .226 + .21 * age)
      const size = scale * spark.size * (7 + spark.z * 2)
      const n = age < .74 ? 15 : 10
      for (let i = 0; i < n; i++) {
        const tail = i / n, t = age - length * tail
        const range = 1 - Math.exp(-2.8 * t)
        const perspective = 1 / (1 - spark.z * range * .12)
        const left = x + radius * (range * spark.dx + t * t * .035) * perspective
        const top = y + radius * (range * spark.dy + t * t * .21) * perspective
        dot(left, top, size * (1 - tail * .45), tint, fade * brightness * (1 - tail) ** 1.22)
      }
    }
  }

  function pennant(center: Point, width: number, water: Point, age: number,
    outline: Point[], origin: Point, portraitWidth: number) {
    if (age <= 0 || age >= 7.48) return
    const strength = smooth(.25, 1.8, age) * (1 - smooth(4.3, 5.6, age))
    ctx.globalCompositeOperation = 'source-over'
    halo(center.x, center.y, width * .97, '#020a2c', strength * .93)
    ctx.globalCompositeOperation = 'lighter'
    const diameter = width / 45
    const hasName = outline.length > 0
    for (const [index, lamp] of drones.entries()) {
      const { u, v, phase, color } = lamp
      const rise = age - lamp.delay * .6 - u * .24
      if (rise < 0) continue
      const f = smooth(0, 1.55, rise)
      const flight = age - lamp.delay * .39 - u * .7
      const fall = smooth(4.15, 5.72, flight)
      const alpha = smooth(0, .55, rise) * (1 - smooth(5.79, 6.38, flight))
      if (alpha <= .015) continue
      // A row of lights rides each fold, with a small yaw and a free edge
      // moving further than the leading edge in the wind.
      const wave = u * 7.6 - age * 2.55 + v * .8
      const depth = .24 * (u - .5) + (.047 + u * .085) * Math.cos(wave)
      const perspective = 1 / (1 - depth * .63)
      const x = center.x + width * ((u - .5) * .94 + depth * .11) * perspective
      const y = center.y + width * ((v - .5) * .645 + Math.sin(wave) * (.014 + u * .034) - .056 * (u - .5)) * perspective
      const spin = phase + rise * 2.8
      const spread = (.2 + lamp.seed * .62) * width
      const startX = water.x + Math.cos(spin) * spread
      const startY = water.y + Math.sin(spin) * spread * .1
      const sy = startY + (y - startY) * f - Math.sin(f * Math.PI) * spread * .85
      const sx = startX + (x - startX) * f
      const size = diameter * (1.72 + Math.sin(phase + age * 3.5) * .16) * perspective
      if (fall > 0 && hasName) {
        // The points peel away from the leading edge, arc around the copy
        // and settle against the outline, from the J through the final s.
        const dest = outline[Math.floor(index / drones.length * outline.length)]
        const ex = origin.x + dest.x, ey = origin.y + dest.y
        const arc = Math.sin(fall * Math.PI)
        const curl = Math.sin(phase + fall * 4) * width * .11
        const lane = portraitWidth - width * (.08 + lamp.seed * .21)
        const side = sx + (ex - sx) * fall
        const dx = portraitWidth ? (lane - side) * arc ** .6 : 0
        const dy = portraitWidth ? 0 : -(.32 + lamp.seed * .24) * width
        const tint = fall < .15 ? color : lamp.seed > .83 ? 'white' : 'gold'
        dot(side + dx + arc * curl, sy + (ey - sy) * fall + arc * (dy + curl),
          size * (1.15 - .49 * fall), tint, alpha * (1 - .68 * arc) * (1 - .44 * fall))
      } else {
        dot(sx, sy, size * (.59 + f * .62),
          f < .68 ? (lamp.seed > .5 ? 'aqua' : 'gold') : color, alpha * (.29 + f * .71))
      }
    }
    return strength
  }

  return { dot, halo, sky, meteor, firework, pennant }
}
