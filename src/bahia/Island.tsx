import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { Lang } from '../content'
import { createBayInput, hasWebGL, type BayInput } from './input'
import { coastPaths } from './shapes'
import { copy, alsoShipped } from './copy'

const BayBackdrop = lazy(() => import('./BayBackdrop'))
const staticMap = coastPaths(1000, 400)
const toneGuide = alsoShipped.find(project => project.name === 'spanish-tone-spec')!

/** ?diag on any page URL shows what this device reports, for remote debugging. */
function Diagnostics({ input, renderer, reduced }: { input: BayInput; renderer: string; reduced: boolean }) {
  const [text, setText] = useState('')
  useEffect(() => {
    const errors: string[] = []
    const onError = (event: ErrorEvent) => { errors.push(event.message) }
    window.addEventListener('error', onError)
    const probe = document.createElement('canvas').getContext('webgl2')
    const info = probe?.getExtension('WEBGL_debug_renderer_info')
    const gpu = probe ? String(info ? probe.getParameter(info.UNMASKED_RENDERER_WEBGL) : probe.getParameter(probe.RENDERER)) : 'none'
    const deltas: number[] = []
    let last = performance.now()
    let raf = 0
    const count = (now: number) => {
      deltas.push(now - last)
      last = now
      if (deltas.length > 300) deltas.shift()
      raf = requestAnimationFrame(count)
    }
    raf = requestAnimationFrame(count)
    const timer = window.setInterval(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('.b-backdrop canvas')
      setText([
        `renderer: ${renderer}${input.failed ? ' (shader error)' : ''}`,
        `motion: ${reduced ? 'reduced' : 'on'}`,
        `iOS/OS reduce motion: ${window.matchMedia('(prefers-reduced-motion: reduce)').matches}`,
        `webgl2: ${Boolean(probe)} (${gpu})`,
        `scene frames: ${input.frames}  quality tier: ${canvas?.dataset.quality ?? '-'}`,
        (() => {
          const recent = deltas.filter(value => value < 250)
          if (!recent.length) return 'frames: -'
          const sorted = [...recent].sort((a, b) => a - b)
          const average = recent.reduce((sum, value) => sum + value, 0) / recent.length
          const slow = recent.filter(value => value > 25).length / recent.length * 100
          return `fps: ${(1000 / average).toFixed(0)}  p95: ${sorted[Math.floor(sorted.length * .95)].toFixed(1)}ms  slow frames: ${slow.toFixed(0)}%`
        })(),
        `visible: ${!document.hidden}`,
        `ua: ${navigator.userAgent}`,
        ...errors.slice(-3).map(message => `error: ${message}`),
      ].join('\n'))
    }, 500)
    return () => {
      window.removeEventListener('error', onError)
      window.clearInterval(timer)
      cancelAnimationFrame(raf)
    }
  }, [input, renderer, reduced])
  return <pre className="b-diag" aria-hidden="true">{text}</pre>
}

/** San Juan's label follows the beacon the scene projects to the screen. */
function placeBeacon(label: HTMLElement | null, x: number, y: number, opacity: number) {
  if (!label) return
  const rounded = Math.round(opacity * 100) / 100
  if (rounded === 0 && label.style.opacity === '0') return
  // Near the right edge the label flips to the beacon's left so it never clips.
  const flip = x > window.innerWidth - label.offsetWidth - 18
  label.classList.toggle('is-flipped', flip)
  label.style.opacity = String(rounded)
  label.style.transform = `translate3d(${(flip ? x - 14 - label.offsetWidth : x + 14).toFixed(1)}px, ${(y - 40).toFixed(1)}px, 0)`
}

function StaticIsland({ label, animate }: { label: string; animate: boolean }) {
  const map = useRef<SVGSVGElement>(null)
  // Without the particle scene, the coast still draws itself when it scrolls into view.
  useEffect(() => {
    const svg = map.current
    if (!svg || !animate) return
    svg.querySelectorAll('path').forEach(path => path.style.setProperty('--length', String(Math.ceil(path.getTotalLength()))))
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      svg.classList.add('is-drawn')
      observer.disconnect()
    }, { threshold: .3 })
    observer.observe(svg)
    return () => observer.disconnect()
  }, [animate])
  return <svg className={`b-isla-map${animate ? ' is-animated' : ''}`} ref={map} viewBox="0 0 1000 400" role="img" aria-label={label}>
    {staticMap.paths.map(d => <path key={d.slice(0, 24)} d={d} />)}
    <circle className="b-isla-ring" cx={staticMap.sanJuan.x} cy={staticMap.sanJuan.y} r="15" />
    <circle cx={staticMap.sanJuan.x} cy={staticMap.sanJuan.y} r="5" />
  </svg>
}

/** The particles form Puerto Rico as this section enters the viewport. The
 * island never pins the page, and the first screen doesn't need Three.js. */
export function Island({ lang, reduced }: { lang: Lang; reduced: boolean }) {
  const t = copy[lang].island
  const section = useRef<HTMLElement>(null)
  const [active, setActive] = useState(false)
  const [lost, setLost] = useState(false)
  const [failed, setFailed] = useState(false)
  const fallback = useCallback(() => setFailed(true), [])
  const input = useMemo(() => createBayInput((x, y, opacity) => {
    placeBeacon(document.getElementById('b-sj'), x, y, opacity)
  }), [])
  const animate = active && !reduced && !failed
  const diagnostics = new URLSearchParams(window.location.search).has('diag')

  useEffect(() => {
    const region = section.current
    if (!region || reduced || failed) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      if (!hasWebGL()) { fallback(); return }
      input.targets.lift = 1
      input.targets.morph = 1
      setActive(true)
    }, { rootMargin: '180px' })
    observer.observe(region)
    return () => observer.disconnect()
  }, [failed, fallback, input, reduced])

  useEffect(() => {
    if (!animate) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      if (input.failed || input.frames === 0) fallback()
      window.clearInterval(timer)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [animate, input, fallback])

  const stir = (event: PointerEvent<HTMLElement>) => {
    if (!animate) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width * 2 - 1
    const y = 1 - (event.clientY - box.top) / box.height * 2
    Object.assign(input.pointer, { x, y, moved: true, lastMove: performance.now() })
    if (event.type === 'pointerdown') input.splashes.push({ x, y, strength: 1 })
  }

  return <section className="b-isla" id="about" ref={section} aria-labelledby="b-isla-title" onPointerMove={stir} onPointerDown={stir}>
    {animate && <Suspense fallback={null}><BayBackdrop input={input} onLost={setLost} onFail={fallback} reduced={reduced} /></Suspense>}
    {(!animate || lost) ? <StaticIsland label={t.mapLabel} animate={!reduced} /> :
      <div className="b-sj" id="b-sj" aria-hidden="true">
        <span>San Juan</span>
        <span>18.47° N, 66.11° W</span>
      </div>}
    <div className="b-wrap b-isla-copy">
      <h2 className="b-h2" id="b-isla-title">{t.title}</h2>
      <p className="b-lede">{t.intro}</p>
      <p className="b-lede">{t.guide}</p>
      <a className="b-link" href={toneGuide.link} target="_blank" rel="noreferrer">spanish-tone-spec ↗</a>
    </div>
    {diagnostics && <Diagnostics input={input} renderer={animate ? 'webgl' : 'svg'} reduced={reduced} />}
  </section>
}
