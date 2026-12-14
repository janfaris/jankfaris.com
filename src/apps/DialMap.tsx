import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Lang } from '../content'
import { appAt, dialCopy, dialStops, nearestStop } from './apps'
import { Scramble } from '../bahia/Scramble'
import { HelmMirror } from '../bahia/HelmMirror'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/geist-mono/wght.css'
import './dial-map.css'

/**
 * The maker's mark as a map (docs/maker-mark.md): a dial far bigger than the screen, cropped by its edge (the bottom
 * on a phone, the right on a wide screen) and spun by hand. Each iPhone app sits at its own hour in the order Jan
 * started it; whichever stops under the pointer fills the rest of the screen. Only apps that shipped or are hosted are
 * on it, and the dial rests only on them: the other hours (two numbers that never went public, and 8 to 12) pass by.
 *
 * Every app has its own stage behind the words (its clip, its picture, or a drawing), its name runs across the night
 * in rows that slide as the dial turns, and a ring of its colour opens from the pointer when the dial lands on it.
 *
 * The turning is done outside React, on the SVG itself, sixty times a second; React only hears which hour is under
 * the pointer. `#4` in the address opens on that hour.
 */

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1)
const at = (hour: number, radius: number): [number, number] => {
  const angle = (hour * 30 - 90) * Math.PI / 180
  return [500 + radius * Math.cos(angle), 500 + radius * Math.sin(angle)]
}
const hourFromAddress = () => {
  const hour = Number(window.location.hash.replace('#', ''))
  return Number.isInteger(hour) && hour >= 1 && hour <= 12 ? nearestStop(hour) : 7
}

export default function DialMap({ lang }: { lang: Lang }) {
  const t = dialCopy[lang]
  const [shown, setShown] = useState(hourFromAddress)
  const [wide, setWide] = useState(false)
  const [touched, setTouched] = useState(false)
  const [repeats, setRepeats] = useState(4)
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem('dial-sound') !== 'off')
  const sounding = useRef(soundOn)
  const scene = useRef<HTMLDivElement>(null)
  const stepBy = useRef<(by: number) => void>(() => undefined)

  useEffect(() => { sounding.current = soundOn; localStorage.setItem('dial-sound', soundOn ? 'on' : 'off') }, [soundOn])

  // The page is one dark screen that never scrolls: the same chrome as the homepage, put back on the way out.
  useEffect(() => {
    const html = document.documentElement
    const themeColor = document.querySelector('meta[name="theme-color"]')
    html.classList.add('bahia-route', 'dial-route')
    html.classList.remove('light')
    themeColor?.setAttribute('content', '#02060c')
    return () => {
      html.classList.remove('bahia-route', 'dial-route')
      html.classList.toggle('light', localStorage.getItem('theme') !== 'dark')
      themeColor?.setAttribute('content', '#f5f4ed')
    }
  }, [])

  useEffect(() => {
    document.title = t.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.description)
  }, [t])

  // The turning.
  useEffect(() => {
    const root = scene.current
    if (!root) return
    const find = <T extends Element>(selector: string) => root.querySelector(selector) as T
    const box = find<HTMLDivElement>('.dm-box'), dial = find<SVGSVGElement>('.dm-dial'), spin = find<SVGGElement>('.dm-spin')
    const info = find<HTMLElement>('.dm-info'), pointer = find<HTMLDivElement>('.dm-pointer'), hint = find<HTMLElement>('.dm-hint')
    const wall = find<HTMLElement>('.dm-wall'), back = find<HTMLElement>('.dm-bg'), words = find<HTMLElement>('.dm-words')
    const upright = Array.from(root.querySelectorAll<SVGGraphicsElement>('[data-up]')).map(node => [node, node.dataset.x, node.dataset.y] as const)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const off = new AbortController()
    const listen = { signal: off.signal }

    let isWide = false, mark = -90, cx = 0, cy = 0, size = 0
    let chosen = hourFromAddress(), under = 0, angle = 0, velocity = 0, held = false, goal: number | null = null
    let lastTick: number | null = null, felt = false, frame = 0
    let aim: number | null = null                               // the hour it is being sent to, while it is on its way

    const rest = (hour: number) => mark + 90 - hour * 30          // the turn that puts an hour under the pointer
    const place = () => (mark + 90 - angle) / 30                // where the pointer is on the dial, in hours
    const stopUnder = () => nearestStop(place())               // the app nearest the pointer: between apps, the last one holds
    const turnTo = (stop: number) => angle - 30 * (((stop - place()) % 12 + 18) % 12 - 6)   // the nearest turn that rests on it

    // Sound: a small click for each of the sixty ticks, a lower one when an app settles. Made here; nothing is loaded.
    let audio: AudioContext | null = null
    const blip = (from: number, to: number, length: number, level: number) => {
      if (!sounding.current || !felt) return
      try {
        audio = audio ?? new AudioContext()
        if (audio.state === 'suspended') void audio.resume()
        const oscillator = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime
        oscillator.type = 'triangle'
        oscillator.frequency.setValueAtTime(from, now)
        oscillator.frequency.exponentialRampToValueAtTime(to, now + length)
        gain.gain.setValueAtTime(level, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
        oscillator.connect(gain).connect(audio.destination)
        oscillator.start(now)
        oscillator.stop(now + length + 0.01)
      } catch { /* no sound on this browser: the dial still turns */ }
    }

    // Touch: a short buzz for each tick and a longer one when an app settles. Android has a way to ask for it
    // (navigator.vibrate). An iPhone has none: Safari taps the phone only for a real switch under a real finger,
    // when the finger taps it (the two arrows) or, held down, slides across it (WebKit's CheckboxSwitch: 200 ms after
    // the touch starts it follows the finger, and each time the finger's x crosses the switch's threshold it flips
    // the thumb and taps). So an unseen switch lies over the dial, and at each tick it is slid sideways so that the
    // finger lands on its other side: a tap per tick while dragging (the owner's iPhone, 2026-11-28). A flick shorter
    // than that 200 ms, and the spin after the finger lifts, stay silent there. The touch events on that switch must
    // never be preventDefault-ed, or Safari stops following. `?feel=1` shows what was asked for, to check by eye.
    const feeler = find<HTMLInputElement>('.dm-feel')
    const sliding = typeof navigator.vibrate !== 'function' && window.matchMedia('(pointer: coarse)').matches
    const showFeel = window.location.search.includes('feel=1')
    root.classList.toggle('can-feel', sliding)
    let side = false, fingerX = 0, lastFlip = 0, flips = 0, followsAt = Infinity
    const slide = () => {                                        // the finger far off one side of the unseen switch
      if (!sliding || !held || performance.now() < followsAt) return
      feeler.style.transform = `translateX(${fingerX - (cx - size / 2) - (side ? 2 * size : -size)}px)`
      void feeler.offsetWidth
    }
    const flip = () => {
      const now = performance.now()
      if (!sliding || !held || reduced || now < followsAt || now - lastFlip < 40) return
      lastFlip = now; side = !side; flips++
      slide()
    }
    let lastBuzz = 0
    const buzz = (length: number) => {
      if (!felt || reduced) return
      const now = performance.now()
      if (length < 12 && now - lastBuzz < 45) return
      lastBuzz = now
      try {
        if (typeof navigator.vibrate === 'function') navigator.vibrate(length)
      } catch { /* no touch feedback here */ }
    }

    const draw = () => {
      spin.setAttribute('transform', `rotate(${angle} 500 500)`)
      // The rows of the app's name slide as the dial turns: the row is the name over and over, so it wraps unseen.
      const period = Number(wall.dataset.period) || 600
      if (!reduced) wall.style.setProperty('--slide', `${(((angle * 5) % period) + period) % period}`)
      for (const [node, x, y] of upright) node.setAttribute('transform', `rotate(${-angle} ${x} ${y})`)
      const tick = Math.floor(angle / 6)
      if (lastTick !== null && tick !== lastTick && felt) {
        blip(2100, 1500, 0.022, 0.05)
        buzz(6)
        flip()
        pointer.classList.remove('is-kicked')
        void pointer.offsetWidth
        pointer.classList.add('is-kicked')
      }
      lastTick = tick
      const now = stopUnder()
      if (now !== under) {
        under = now
        chosen = now
        blip(190, 90, 0.11, 0.2)
        buzz(18)
        box.classList.remove('is-locked')
        words.classList.remove('is-hit')
        void box.offsetWidth
        box.classList.add('is-locked')
        words.classList.add('is-hit')
        setShown(now)
        if (felt) window.history.replaceState(null, '', `#${now}`)
      }
    }

    // Where the dial sits: cropped by the bottom of a phone (pointer on top) or the right of a wide screen (pointer on its left).
    const lay = () => {
      const w = window.innerWidth, h = window.innerHeight
      isWide = w >= 860 && w > h
      setWide(isWide)
      root.classList.toggle('is-wide', isWide)
      if (isWide) {
        size = Math.max(h * 1.3, 760)
        const visible = Math.min(w * 0.44, size * 0.56)
        cx = w - visible + size / 2; cy = h / 2; mark = 180
        Object.assign(info.style, { width: `${w - visible - 24}px`, height: `${h}px`, paddingTop: '84px', paddingBottom: '48px', paddingLeft: 'max(6vw, 28px)' })
        Object.assign(pointer.style, { left: `${cx - size / 2 + 6}px`, top: `${cy}px`, transform: 'rotate(-90deg)' })
        hint.style.top = ''
        root.style.setProperty('--gx', '82%'); root.style.setProperty('--gy', '50%')
      } else {
        size = Math.min(w * 1.62, h * 1.05)
        const visible = Math.min(h * 0.38, size * 0.6)
        cx = w / 2; cy = h - visible + size / 2; mark = -90
        Object.assign(info.style, { width: `${w}px`, height: `${h - visible - 30}px`, paddingTop: '58px', paddingBottom: '0', paddingLeft: '' })
        Object.assign(pointer.style, { left: `${cx}px`, top: `${cy - size / 2 + 6}px`, transform: 'none' })
        // The hint goes in the corner the dial's curve leaves empty, level with its top.
        hint.style.top = `${h - visible - 9}px`
        root.style.setProperty('--gx', '50%'); root.style.setProperty('--gy', '92%')
      }
      Object.assign(box.style, { left: `${cx - size / 2}px`, top: `${cy - size / 2}px`, width: `${size}px`, height: `${size}px` })
      back.style.setProperty('--px', `${isWide ? cx - size / 2 : cx}px`)
      back.style.setProperty('--py', `${isWide ? cy : cy - size / 2}px`)
      angle = rest(aim ?? chosen); velocity = 0; goal = null; aim = null
      draw()
    }

    const feel = () => { if (!felt) { felt = true; setTouched(true) } }
    const bearing = (event: PointerEvent) => Math.atan2(event.clientY - cy, event.clientX - cx) * 180 / Math.PI
    let from = 0, stamp = 0, pressed: { x: number; y: number; at: number } | null = null
    box.addEventListener('pointerdown', event => {
      held = true; feel(); goal = null; aim = null; velocity = 0; from = bearing(event); stamp = performance.now()
      pressed = { x: event.clientX, y: event.clientY, at: stamp }
      side = false; flips = 0; fingerX = event.clientX; followsAt = stamp + 260
      feeler.style.transform = ''; feeler.checked = false
      box.setPointerCapture(event.pointerId)
      box.classList.add('is-held')
    }, listen)
    box.addEventListener('pointermove', event => {
      if (held) {
        const now = bearing(event), time = performance.now()
        let step = now - from
        if (step > 180) step -= 360
        if (step < -180) step += 360
        angle += step
        velocity = 0.7 * velocity + 0.3 * (step / Math.max(1, time - stamp))
        from = now; stamp = time
        fingerX = event.clientX
        draw()
        slide()
      } else if (isWide && !reduced) {
        dial.style.setProperty('--ty', `${((event.clientX - cx) / size * -9).toFixed(2)}deg`)
        dial.style.setProperty('--tx', `${((event.clientY - cy) / size * 9).toFixed(2)}deg`)
      }
    }, listen)
    const release = () => {
      held = false; box.classList.remove('is-held'); if (reduced) velocity = 0
      feeler.style.transform = ''
      if (showFeel) window.setTimeout(() => { root.dataset.feel = `asked ${flips} · switch ${feeler.checked ? 'on' : 'off'}` }, 150)
    }
    box.addEventListener('pointerup', event => {
      release()
      // A tap, not a drag, on one of the numbers sends the dial there.
      const tap = pressed && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) < 8 && performance.now() - pressed.at < 400
      pressed = null
      if (!tap) return
      const reach = Math.hypot(event.clientX - cx, event.clientY - cy) / size * 1000
      if (reach < 270 || reach > 430) return
      const hour = ((Math.round((bearing(event) - angle + 90) / 30) - 1) % 12 + 12) % 12 + 1
      if (!dialStops.includes(hour)) return
      aim = hour
      goal = turnTo(hour)
      velocity = 0
    }, listen)
    box.addEventListener('pointercancel', release, listen)
    box.addEventListener('pointerleave', () => { dial.style.setProperty('--tx', '0deg'); dial.style.setProperty('--ty', '0deg') }, listen)

    root.addEventListener('wheel', event => {
      event.preventDefault()
      feel(); goal = null; aim = null
      velocity += Math.max(-0.5, Math.min(0.5, (event.deltaY + event.deltaX) * -0.0016))
    }, { passive: false, signal: off.signal })

    const step = (by: number) => {
      feel()
      // From where it is headed, not from what happens to be passing under the pointer on the way there.
      // One app on, or one back, always the way the arrow points: from Nº 7 on to Nº 1, and back again.
      const from = aim ?? stopUnder(), base = goal ?? turnTo(from)
      const to = dialStops[((dialStops.indexOf(from) + by) % dialStops.length + dialStops.length) % dialStops.length]
      const hours = by > 0 ? ((to - from) % 12 + 12) % 12 || 12 : -(((from - to) % 12 + 12) % 12 || 12)
      aim = to
      goal = base - 30 * hours
      velocity = 0
    }
    stepBy.current = step
    window.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); step(1) }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); step(-1) }
    }, listen)
    // A sideways swipe on the words steps too, for thumbs that never reach the dial.
    let swipe: number | null = null
    info.addEventListener('pointerdown', event => { swipe = event.clientX }, listen)
    info.addEventListener('pointerup', event => {
      if (swipe !== null && Math.abs(event.clientX - swipe) > 44) step(event.clientX < swipe ? 1 : -1)
      swipe = null
    }, listen)
    window.addEventListener('resize', lay, listen)

    let before = performance.now(), lean = 0
    const tickFrame = (now: number) => {
      const dt = Math.min(40, now - before)
      before = now
      // How fast it is turning, 0 to 1, with the way it turns: the words lean into the spin and the picture pulls in.
      const speed = reduced ? 0 : Math.max(-1, Math.min(1, velocity * 1.8)) * (goal === null ? 1 : 0)
      if (Math.abs(speed - lean) > 0.02) { lean += (speed - lean) * 0.35; words.style.setProperty('--v', lean.toFixed(3)); back.style.setProperty('--v', Math.abs(lean).toFixed(3)) }
      if (!held) {
        const start = angle
        if (goal !== null) {
          angle += (goal - angle) * Math.min(1, dt * (reduced ? 1 : 0.011))
          if (Math.abs(goal - angle) < 0.05) { angle = goal; goal = null; aim = null }
        } else if (Math.abs(velocity) > 0.012 && !reduced) {
          angle += velocity * dt
          velocity *= Math.pow(0.9965, dt)
        } else {
          velocity = 0
          const settle = turnTo(stopUnder())
          angle += (settle - angle) * Math.min(1, dt * (reduced ? 1 : 0.014))
          if (Math.abs(settle - angle) < 0.03) angle = settle
        }
        if (angle !== start) draw()
      }
      frame = requestAnimationFrame(tickFrame)
    }

    lay()
    // It arrives turning, from the first app round to the one it opens on. (Not when motion is reduced.)
    if (!reduced && chosen > 1) { const to = rest(chosen); aim = chosen; angle = rest(1) + 40; draw(); goal = to }
    frame = requestAnimationFrame(tickFrame)
    return () => { off.abort(); cancelAnimationFrame(frame); void audio?.close() }
  }, [])

  const app = appAt(shown) ?? appAt(7)!
  const name = app.name, words = app.words[lang], say = app.say[lang], state = app.state

  // One repeat of the name in a row of the wall, in pixels: the turning wraps the slide on it.
  useEffect(() => {
    const wallEl = scene.current?.querySelector<HTMLElement>('.dm-wall'), one = wallEl?.querySelector('b')
    const measure = () => {
      if (!wallEl || !one) return
      const period = Math.max(120, (one as HTMLElement).offsetWidth)
      wallEl.dataset.period = String(period)
      wallEl.style.setProperty('--period', String(period))
      setRepeats(Math.min(12, Math.ceil(wallEl.offsetWidth / period) + 2))     // enough to cover the row while it slides one period
    }
    measure()
    void document.fonts?.ready.then(measure)
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [name])

  // The clip of the app under the pointer plays behind everything; the others rest.
  const clip = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = clip.current
    if (!video) return
    if (app?.clip) {
      if (!video.src.endsWith(app.clip)) video.src = app.clip
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) void video.play().catch(() => undefined)
    } else video.pause()
  }, [app])

  return <div className="dm" ref={scene} style={{ '--glow': app?.glow ?? '#2438E8' } as React.CSSProperties}>
    <div className={`dm-bg${app.clip || app.still ? '' : ' is-bare'}`} aria-hidden="true">
      <div className={`dm-still${app.still ? ' is-on' : ''}`} style={app.still ? { backgroundImage: `url(${app.still})` } : undefined} />
      <video className={`dm-clip${app.clip ? ' is-on' : ''}`} ref={clip} muted loop playsInline preload="none" />
      {app.stage === 'helm' && <div className="dm-stage is-helm"><HelmMirror say="" label="" /></div>}
      {app.stage === 'bolt' && <div className="dm-stage is-bolt" key="bolt"><img src="/demos/flashher-icon.png" alt="" /></div>}
      {app.stage === 'pins' && <div className="dm-stage is-pins"><i /><i /><i /><b /><b /><b /><b /><b /></div>}
      <div className="dm-veil" />
      {/* The app's name, over and over, in rows that slide as the dial turns. */}
      <div className="dm-wall">
        {[0, 1, 2, 3, 4].map(row => <span key={row}><b>{name}&nbsp;·&nbsp;</b>{`${name}\u00a0·\u00a0`.repeat(repeats)}</span>)}
      </div>
      {/* A ring of the app's colour opens from the pointer each time the dial lands. */}
      <i className="dm-iris" key={shown} />
    </div>

    <header className="dm-top">
      <Link className="dm-home" to={lang === 'es' ? '/es' : '/'} aria-label={t.home}>
        <img src="/dial/dial-mid.svg" width={32} height={32} alt="" />
        <span>{t.home}</span>
      </Link>
      <div className="dm-actions">
        <Link className="dm-chip" to={`${lang === 'es' ? '' : '/es'}/apps/classic#${shown}`} hrefLang={lang === 'es' ? 'en' : 'es'} aria-label={t.switchLabel}>{t.switchTo}</Link>
        <button className="dm-chip" type="button" aria-pressed={soundOn} onClick={() => setSoundOn(!soundOn)}>{soundOn ? t.soundOn : t.soundOff}</button>
      </div>
    </header>

    <section className="dm-info" aria-live="polite">
      <span className="dm-ghost" aria-hidden="true">{String(shown).padStart(2, '0')}</span>
      <p className="dm-eyebrow">{t.eyebrow}</p>
      <div className="dm-words">
        <span className="dm-no">Nº {shown}{app ? ` · ${t.started} ${app.year}` : ''}</span>
        {/* The name decodes into the next one, as names do on the homepage; the rest slides in under it. */}
        <h1 className="dm-name"><Scramble text={name} duration={520} /></h1>
        <div className="dm-rest" key={`${shown}-${lang}`}>
          <span className={`dm-state is-${state}`}><i />{words}</span>
          <p className="dm-say">{say}</p>
          {app?.link && <div className="dm-row">
            <a className="dm-go" href={app.link} target="_blank" rel="noreferrer">{app.go?.[lang]} ↗</a>
            <span className="dm-short">janfaris.com/{app.n}</span>
          </div>}
        </div>
      </div>
    </section>

    <div className={`dm-box`} role="slider" tabIndex={0} aria-label={t.slider} aria-valuemin={1} aria-valuemax={12} aria-valuenow={shown} aria-valuetext={`Nº ${shown}, ${name}, ${words}`}>
      <svg className="dm-dial" viewBox="0 0 1000 1000" aria-hidden="true">
        <defs>
          <radialGradient id="dm-face" cx="38%" cy="30%" r="80%"><stop offset="0" stopColor="#3A4DF5" /><stop offset=".55" stopColor="#2438E8" /><stop offset="1" stopColor="#1A29B8" /></radialGradient>
          <radialGradient id="dm-hub" cx="40%" cy="32%" r="75%"><stop offset="0" stopColor="#2A3BD6" /><stop offset="1" stopColor="#141F96" /></radialGradient>
        </defs>
        <g className="dm-spin">
          <circle cx="500" cy="500" r="490" fill="url(#dm-face)" stroke="#fff" strokeWidth="3" />
          <circle cx="500" cy="500" r="455" fill="none" stroke="#fff" strokeWidth="26" strokeDasharray="5 42.647" strokeDashoffset="2.5" opacity=".72" transform="rotate(-90 500 500)" />
          <circle cx="500" cy="500" r="443" fill="none" stroke="#fff" strokeWidth="50" strokeDasharray="9 222.954" strokeDashoffset="4.5" transform="rotate(-90 500 500)" />
          <circle cx="500" cy="500" r="272" fill="none" stroke="#fff" strokeWidth="1.6" opacity=".3" />
          {HOURS.map(hour => {
            const spot = appAt(hour), [x, y] = at(hour, 352), [tx, ty] = at(hour, 206)
            if (!spot) return <g key={hour} data-up data-x={x} data-y={y}><circle cx={x} cy={y} r="9" fill="#fff" opacity=".3" /></g>
            const ring = spot.state === 'live' ? { fill: '#fff', stroke: '#fff', strokeWidth: 3 }
              : spot.state === 'beta' ? { fill: '#1B2BC2', stroke: '#fff', strokeWidth: 4 }
              : { fill: 'none', stroke: '#fff', strokeWidth: 3, strokeOpacity: 0.85 }
            return <g key={hour}>
              {hour === shown && <circle className="dm-ripple" key={`ripple-${shown}`} cx={x} cy={y} r="60" />}
              <g className={`dm-num${hour === shown ? ' is-on' : ''}`} data-up data-x={x} data-y={y}>
                <circle cx={x} cy={y} r="54" {...ring} />
                <text x={x} y={y + 18} textAnchor="middle" fill={spot.state === 'live' ? '#2438E8' : '#fff'}>{hour}</text>
              </g>
              {<text className="dm-tag" x={tx} y={ty + 9} textAnchor="middle" data-up data-x={tx} data-y={ty}>{spot.name}</text>}
            </g>
          })}
        </g>
        <circle cx="500" cy="500" r="128" fill="url(#dm-hub)" stroke="#fff" strokeWidth="2.5" />
        {/* His initials, JKFG, as on the maker's mark (dink-club's marketing/jan-mark/monogram.py draws them). */}
        <g fill="#fff" transform="translate(418.2 457.64) scale(1.17)"><g transform="translate(0 0)"><rect x="8" y="14" width="22" height="6.5" rx=".5" /><rect x="15" y="20.5" width="8" height="34" /><path d="M15 49L23 49Q23 64 11 64Q0 64 0 51L9 51Q9 56 11 56Q15 56 15 49Z" /></g><g transform="translate(36 0)"><rect x="0" y="14" width="8" height="44.5" /><path d="M8 30.5L19.5 14L29.5 14L8 44Z" /><path d="M11.2 38.5L17.2 30.3L31 58.5L21 58.5Z" /></g><g transform="translate(73 0)"><rect x="0" y="14" width="29" height="6.5" rx=".5" /><rect x="0" y="20.5" width="8" height="38" /><rect x="8" y="34" width="19" height="6" rx=".5" /></g><g transform="translate(108 0)"><path fill="none" stroke="#fff" strokeWidth="8" strokeLinejoin="miter" d="M27.6 25.5Q27.6 18 16.5 18Q4 18 4 30L4 42.5Q4 54.5 16.5 54.5Q28 54.5 28 43.5L28 38.6L15.5 38.6" /></g></g>
      </svg>
      {/* An iPhone's touch feedback while dragging: see "Touch" above. Shown only where it is used. */}
      <input className="dm-feel" type="checkbox" tabIndex={-1} aria-hidden="true" {...{ switch: '' }} />
    </div>
    <div className="dm-pointer" aria-hidden="true"><i /></div>
    <div className="dm-steps">
      {/* Each arrow is a real switch filling its circle, unseen: since iOS 26.5 Safari taps the phone only for a
          switch a finger itself flips, never for one flipped by script. A browser without switches sees a checkbox,
          and either way flipping it steps the dial. */}
      <span className="dm-step"><span aria-hidden="true">‹</span><input type="checkbox" aria-label={t.prev} onChange={() => stepBy.current(-1)} {...{ switch: '' }} /></span>
      <span className="dm-step"><span aria-hidden="true">›</span><input type="checkbox" aria-label={t.next} onChange={() => stepBy.current(1)} {...{ switch: '' }} /></span>
    </div>
    <span className={`dm-hint${touched ? ' is-gone' : ''}`}>{wide ? t.hintWide : t.hintNarrow}</span>
  </div>
}
