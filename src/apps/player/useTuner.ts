import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { collection, count, currentIndex, distance, wrap } from './collection'

type Controls = {
  select: (index: number) => void
  step: (by: number) => void
}

const TURN = 360 / count
const TAU = Math.PI * 2
const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(n, limit))

/** The wheel and screen share one continuous position, measured in stops.
 * React gets the active app. Only the moving surfaces get per-frame writes. */
export function useTuner(root: RefObject<HTMLElement | null>, reduced: boolean, audible: boolean) {
  const controls = useRef<Controls>(null)
  const sound = useRef(audible)
  const [index, setIndex] = useState(currentIndex)
  const visible = useRef(index)
  useLayoutEffect(() => { visible.current = index }, [index])
  // A fast drag can cross several detents per frame. Only commit the final
  // selection to history, well below WebKit's navigation rate limit.
  useEffect(() => {
    const hash = '#' + collection[index].n
    const commit = window.setTimeout(() => {
      if (location.hash !== hash) history.replaceState(history.state, '', hash)
    }, 180)
    return () => window.clearTimeout(commit)
  }, [index])
  useEffect(() => { sound.current = audible }, [audible])

  useLayoutEffect(() => {
    const host = root.current
    if (!host) return
    const wheel = host.querySelector<HTMLElement>('.ap-wheel')!
    const face = host.querySelector<HTMLElement>('.ap-face')!
    const screen = host.querySelector<HTMLElement>('.ap-screen')!
    const slides = [...host.querySelectorAll<HTMLElement>('.ap-slide')]
    const labels = [...wheel.querySelectorAll<HTMLElement>('.ap-id')]
    const abort = new AbortController()
    const { signal } = abort

    let active = visible.current, pos = active, target = active
    let jump: { from: number; to: number; start: number; turn: number } | null = null
    let speed = 0, last = 0, frame = 0
    let audio: AudioContext | undefined
    let lastClick = -100
    let drag: { kind: 'wheel' | 'screen'; pointer: number; x: number; y: number; angle: number; start: number; time: number; box: DOMRect; moved: boolean } | null = null

    const prepareAudio = () => {
      host.classList.add('has-input')
      if (!sound.current) return
      try {
        audio ??= new AudioContext()
        if (audio.state === 'suspended') void audio.resume().catch(() => undefined)
      } catch { /* A silent spin still works. */ }
    }
    const click = () => {
      if (!reduced && matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(9)
      if (!audio || !sound.current || performance.now() - lastClick < 56) return
      lastClick = performance.now()
      const t = audio.currentTime, key = audio.createOscillator(), level = audio.createGain()
      key.type = 'triangle'
      key.frequency.setValueAtTime(1350, t)
      key.frequency.exponentialRampToValueAtTime(245, t + .047)
      level.gain.setValueAtTime(.085, t)
      level.gain.exponentialRampToValueAtTime(.0001, t + .064)
      key.connect(level).connect(audio.destination)
      key.start(t)
      key.stop(t + .069)
    }

    const draw = () => {
      const fraction = jump ? Math.min(1, Math.max(0, (pos - jump.start) / jump.turn)) : 0
      const pick = jump ? (fraction < .5 ? jump.from : jump.to) : wrap(Math.round(pos))
      if (pick !== active) {
        active = pick
        setIndex(active)
        click()
      }
      const angle = -pos * TURN
      face.style.transform = `rotate(${angle}deg)`
      labels.forEach((label, i) => {
        label.style.transform = `rotate(${-angle - i * TURN}deg)`
      })
      // A quick spin shows only the neighbouring two screens. No separate
      // scroll model or transition queue can get out of sync with a drag.
      slides.forEach((slide, i) => {
        let offset = distance(i - pos)
        if (jump) {
          const dir = Math.sign(jump.turn)
          offset = i === jump.from ? -dir * fraction : i === jump.to ? dir * (1 - fraction) : 1
        }
        if (reduced) offset = i === active ? 0 : 1
        const d = Math.abs(offset)
        if (d >= 1) {
          if (!slide.hidden) slide.hidden = true
          return
        }
        slide.hidden = false
        slide.style.transform = `translate3d(${offset * 100}%,0,0) rotateY(${offset * -16}deg) scale(${1 - d * .1})`
        slide.style.opacity = String(1 - d * d)
      })
    }

    const tick = (now: number) => {
      frame = 0
      const dt = Math.min(.046, Math.max(.001, (now - last) / 1000))
      last = now
      // Analytic, critically damped spring. The end position is exact even
      // at low refresh rates, and a new gesture can catch it mid-flight.
      const omega = 17, offset = pos - target
      const impulse = speed + omega * offset
      const decay = Math.exp(-omega * dt)
      pos = target + (offset + impulse * dt) * decay
      speed = (speed - impulse * omega * dt) * decay
      if (Math.abs(pos - target) < .0006 && Math.abs(speed) < .02) {
        jump = null
        pos = target = wrap(target)
        speed = 0
        host.classList.remove('is-turning')
      } else frame = requestAnimationFrame(tick)
      draw()
    }
    const settle = (to: number, release = 0, direct = false) => {
      // A direct choice travels from the outgoing picture to its destination
      // without flashing a third app, even when two stops apart.
      jump = direct && !reduced && Math.abs(to - pos) > 1.1 && active !== wrap(to)
        ? { from: active, to: wrap(to), start: pos, turn: to - pos } : null
      target = to
      speed = release
      if (reduced || Math.abs(pos - to) < .0001) {
        cancelAnimationFrame(frame)
        frame = 0
        pos = target = wrap(target)
        host.classList.remove('is-turning')
        draw()
        return
      }
      host.classList.add('is-turning')
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    const select = (to: number) => {
      if (drag) return
      prepareAudio()
      settle(Math.round(pos + distance(to - pos)), 0, true)
    }
    const step = (by: number) => {
      if (drag) return
      prepareAudio()
      settle(Math.round(target) + by)
    }
    controls.current = { select, step }

    const begin = (kind: 'wheel' | 'screen', element: HTMLElement) => {
      element.addEventListener('pointerdown', event => {
        if (drag || !event.isPrimary || event.button !== 0 || (event.target as Element).closest('a, button, input')) return
        prepareAudio()
        const box = element.getBoundingClientRect()
        const x = event.clientX, y = event.clientY
        const angle = Math.atan2(y - box.y - box.height / 2, x - box.x - box.width / 2)
        if (jump) {
          pos = active
          jump = null
          draw()
        }
        drag = { kind, pointer: event.pointerId, x, y, angle, start: Math.round(pos), time: performance.now(), box, moved: false }
        cancelAnimationFrame(frame)
        frame = 0
        speed = 0
        element.setPointerCapture(event.pointerId)
        host.classList.add('is-dragging')
      }, { signal })
    }
    begin('wheel', wheel)
    begin('screen', screen)

    host.addEventListener('pointermove', event => {
      if (!drag || drag.pointer !== event.pointerId) return
      const { box, kind } = drag
      const x = event.clientX, y = event.clientY, now = performance.now()
      if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 4) return
      const angle = Math.atan2(y - box.y - box.height / 2, x - box.x - box.width / 2)
      const delta = kind === 'wheel' ? distance((drag.angle - angle) * count / TAU) : (drag.x - x) / box.width
      if (kind === 'wheel' && Math.hypot(x - box.x - box.width / 2, y - box.y - box.height / 2) < box.width * .13) return
      drag.moved = true
      speed = .63 * speed + .37 * clamp(1000 * delta / Math.max(now - drag.time, 9), 9)
      Object.assign(drag, { x, y, angle, time: now })
      pos += delta
      draw()
    }, { signal })
    const finish = (event: PointerEvent) => {
      if (!drag || drag.pointer !== event.pointerId) return
      const { kind, moved, box, time, start } = drag
      drag = null
      host.classList.remove('is-dragging')
      const up = event.type === 'pointerup'
      if (up && !moved && kind === 'screen') {
        host.querySelector<HTMLButtonElement>('.ap-play')?.click()
      }
      if (up && !moved && kind === 'wheel') {
        const x = event.clientX - box.x - box.width / 2, y = event.clientY - box.y - box.height / 2
        if (Math.hypot(x, y) > box.width * .19) {
          settle(Math.round(pos + Math.atan2(x, -y) * count / TAU), 0, true)
          return
        }
      }
      const v = up && moved && performance.now() - time < 100 ? speed : 0
      const boost = reduced ? 0 : clamp(v * .17, kind === 'wheel' ? 1.8 : .64)
      if (kind === 'screen') {
        const ahead = clamp(Math.round((pos - start) * 1.7 + boost), 1)
        settle(start + ahead, v)
      } else settle(Math.round(pos + boost), v)
    }
    for (const eventName of ['pointercancel', 'pointerup', 'lostpointercapture'] as const) host.addEventListener(eventName, finish, { signal })

    let wheeled = -Infinity, amount = 0
    host.addEventListener('wheel', event => {
      if (event.ctrlKey || drag || (event.target as Element).closest('input')) return
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY)
      // Let a short screen scroll past content, except over the thumbwheel.
      if (!sideways && host.scrollHeight > host.clientHeight + 2 && !wheel.contains(event.target as Node)) return
      event.preventDefault()
      const now = performance.now()
      const delta = sideways ? event.deltaX : event.deltaY
      if (now - wheeled > 160 || Math.sign(amount) !== Math.sign(delta)) amount = 0
      wheeled = now
      const previous = amount
      amount += delta * (event.deltaMode === 1 ? 18 : 1)
      if (Math.abs(previous) < 24 && Math.abs(amount) >= 24) step(Math.sign(amount))
    }, { signal, passive: false })

    window.addEventListener('keydown', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || (event.target as Element).closest?.('input')) return
      const by = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0
      if (by) { event.preventDefault(); step(by) }
      else if (event.target === wheel && ['Home', 'End'].includes(event.key)) {
        event.preventDefault()
        select(event.key === 'Home' ? 0 : count - 1)
      }
    }, { signal })
    window.addEventListener('hashchange', () => select(currentIndex()), { signal })
    draw()
    return () => {
      abort.abort()
      host.classList.remove('is-turning', 'is-dragging')
      cancelAnimationFrame(frame)
      void audio?.close()
      controls.current = null
    }
  }, [root, reduced])

  return { index, controls }
}
