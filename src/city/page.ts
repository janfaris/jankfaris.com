/**
 * Everything on the page that moves: scrolling flies the camera, dragging the sky moves the sun, and the agent drives a
 * cursor that works the page. The words and layout are in CityPage.tsx. This only touches elements marked with data-part.
 */
import type { Lang } from '../content'
import { said, work, type Section } from './copy'
import { clockText, hourNow, hourOf, wrapHour, type Colour } from './light'
import { places } from './places'
import { moveFor, type Move } from './requests'
import { createCity, type City } from './scene'

type Options = {
  lang: Lang
  reduced: boolean
  signal: AbortSignal
  say(text: string): void
  goTo(lang: Lang): void
  copyEmail(): Promise<boolean>
  replayGate(): void
  /** WebGL or the map isn't available: show the page without the city. */
  noCity(): void
}
export type Page = { setLang(lang: Lang): void; ask(text: string): Promise<void>; glideTo(section: Section): Promise<void> }

declare global {
  interface Window { sanJuan?: City }
}

const isWork = (id: Section) => work.some(w => w.id === id)
const rgb = (c: Colour) => `rgb(${c.map(v => Math.round(Math.min(1, v) * 255)).join(' ')})`
const ease = (k: number) => k * k * (3 - 2 * k)

export function runPage(root: HTMLElement, options: Options): Page {
  const { reduced, signal, say, goTo, copyEmail, replayGate, noCity } = options
  const part = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-part="${name}"]`)!
  const scene = part('scene'), pin = part('pin'), clock = part('clock'), cursor = part('cursor'), form = part('ask'), input = part<HTMLInputElement>('input')
  const section = (id: Section) => root.querySelector<HTMLElement>(`#${id}`)!
  const stops = [...root.querySelectorAll<HTMLElement>('[data-stop]')].map(element => ({ element, stop: Number(element.dataset.stop) }))
  const style = document.documentElement.style, themeColor = document.querySelector('meta[name="theme-color"]')
  const flag = (name: 'working' | 'flying' | 'at-top' | 'on-paper', on: boolean) => root.classList.toggle(`is-${name}`, on)

  const wait = (ms: number) => new Promise(done => setTimeout(done, ms))
  /** Calls `step` with 0 to 1 over `ms`, until it finishes, `going` turns false or the visitor leaves the page. */
  const animate = (ms: number, step: (k: number) => void, going = () => true) => new Promise<void>(done => {
    const start = performance.now()
    const tick = (t: number) => {
      if (signal.aborted || !going()) return done()
      const k = Math.max(0, Math.min(1, (t - start) / ms))
      step(k)
      if (k < 1) requestAnimationFrame(tick)
      else done()
    }
    requestAnimationFrame(tick)
  })

  let lang = options.lang, city: City | null = null

  /* ---------- Scroll drives the flight ---------- */
  const progress = () => {
    let mix = 0
    for (let i = 0; i < stops.length; i++) {
      const { element, stop } = stops[i], top = element.offsetTop, stay = element.offsetHeight - innerHeight
      if (scrollY < top) break
      if (scrollY < top + stay) return stop
      const next = stops[i + 1]
      if (!next) return stop
      const gap = Math.max(1, next.element.offsetTop - top - stay)
      mix = stop + Math.min(1, (scrollY - top - stay) / gap) * (next.stop - stop)
    }
    return mix
  }
  const onScroll = () => {
    const mix = progress(), near = Math.round(mix)
    flag('on-paper', document.elementsFromPoint(innerWidth / 2, 40).some(e => e.classList.contains('c-paper')))
    flag('at-top', scrollY < innerHeight * .45)
    city?.setVisible(!(section('more').getBoundingClientRect().top <= 0 && section('hello').getBoundingClientRect().top >= innerHeight))
    city?.setMix(mix)
    city?.play(near >= 1 && near <= work.length ? work[near - 1].id : null)
  }
  addEventListener('scroll', onScroll, { passive: true, signal })
  addEventListener('resize', onScroll, { signal })

  /* ---------- The agent's cursor ---------- */
  const spot = { x: innerWidth / 2, y: innerHeight - 60 }
  const showCursor = (on: boolean) => cursor.classList.toggle('is-on', on)
  const put = () => { cursor.style.transform = `translate(${spot.x}px,${spot.y}px)` }
  const startFromBar = () => {
    const box = input.getBoundingClientRect()
    spot.x = box.x + 20
    spot.y = box.y + 10
    put()
  }
  const moveTo = (x: number, y: number) => {
    const from = { ...spot }, far = Math.hypot(x - from.x, y - from.y)
    showCursor(true)
    return animate(reduced ? 1 : Math.min(900, 260 + far * .7), k => {
      const e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2
      spot.x = from.x + (x - from.x) * e
      spot.y = from.y + (y - from.y) * e - Math.sin(k * Math.PI) * far * .06
      put()
    })
  }
  const tap = async (element: HTMLElement | null) => {
    const box = element?.getBoundingClientRect()
    if (box?.width) await moveTo(box.x + box.width * .6, box.y + box.height * .55)
    cursor.classList.add('is-tap')
    await wait(130)
    cursor.classList.remove('is-tap')
    await wait(120)
  }
  let trip = 0 // goes up whenever the visitor takes over, which stops any scrolling the agent had started
  const glide = async (y: number) => {
    if (reduced) return scrollTo(0, y)
    const from = scrollY, me = trip
    await animate(Math.min(2600, 900 + Math.abs(y - from) * .28), k => scrollTo(0, from + (y - from) * ease(k)), () => me === trip)
  }

  /* ---------- The light: San Juan's real hour, unless someone moves the sun ---------- */
  let live = true, turn = 0, grab = false, held = false, followed = 0
  const sweep = async (to: number, ms: number) => {
    if (!city) return
    const me = ++turn, from = wrapHour(city.hour), until = to < from - .02 ? to + 24 : to
    if (reduced) return city.setHour(to)
    await animate(ms, k => city?.setHour(from + (until - from) * ease(k)), () => me === turn)
  }
  const every30s = setInterval(() => { if (live && city && !document.hidden) city.setHour(hourNow()) }, 30000)

  let touched = false
  for (const type of ['pointerdown', 'wheel', 'keydown']) addEventListener(type, () => { touched = true }, { passive: true, signal })
  // The first thing a visitor sees the agent do: take the sun from before dawn to where it is right now.
  const opening = async () => {
    if (reduced) return city?.setHour(hourNow())
    live = false
    flag('working', true)
    startFromBar()
    grab = true
    // Slow through sunrise while the city stands up, then quickly on to the real time.
    const mine = turn + 1
    await sweep(7.45, 5200)
    if (turn === mine) {
      grab = false
      showCursor(false)
      const to = hourNow()
      await sweep(to, 1500 + ((to - 7.45 + 24) % 24) * 130)
    }
    grab = false
    showCursor(false)
    if (!busy) flag('working', false)
    if (!touched || (city && Math.abs(wrapHour(city.hour) - hourNow()) < .1)) live = true
  }
  // Drag the sky sideways. Up and down still scrolls the page.
  let drag: { x: number; y: number; hour: number; on: boolean } | null = null
  scene.addEventListener('pointerdown', e => { if (city && e.isPrimary) drag = { x: e.clientX, y: e.clientY, hour: city.hour, on: false } }, { signal })
  addEventListener('pointermove', e => {
    if (!drag || !e.isPrimary) return
    if (!drag.on) {
      const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y)
      if (Math.max(dx, dy) < 8) return
      if (dy > dx) { drag = null; return }
      drag.on = true
    }
    turn++
    live = grab = false
    city?.setHour(drag.hour + (e.clientX - drag.x) / innerWidth * 9)
  }, { signal })
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { drag = null }, { signal })

  /* ---------- The city ---------- */
  const canvas = document.createElement('canvas')
  scene.prepend(canvas)
  let horizonNow = 0
  createCity(canvas, {
    reduced, signal,
    introBottom: () => Math.max(...['.c-intro', '.c-fact'].map(name => {
      const words = section('top').querySelector<HTMLElement>(name)!
      return words.offsetTop + words.offsetHeight
    })),
    wordsTop: id => section(id).querySelector<HTMLElement>('.c-cap')!.offsetTop,
    onLight({ top, middle, haze }, hour) {
      style.setProperty('--top', rgb(top))
      style.setProperty('--mid', rgb(middle))
      style.setProperty('--haze', rgb(haze))
      themeColor?.setAttribute('content', rgb(top))
      clock.textContent = clockText(hour)
    },
    onFrame({ horizon, mark, sun }) {
      if (grab && sun) { // the agent is holding the sun
        const now = performance.now(), k = 1 - Math.exp(-Math.min(100, now - followed) / 70)
        followed = now
        spot.x += (sun[0] - spot.x) * k
        spot.y += (sun[1] - spot.y) * k
        put()
        showCursor(true)
      } else if (grab && held) {
        grab = false
        showCursor(false)
      }
      held = grab && !!sun
      const h = Math.round(Math.max(24, Math.min(innerHeight * 1.1, horizon)))
      if (Math.abs(h - horizonNow) > 1) {
        horizonNow = h
        scene.style.setProperty('--horizon', `${h}px`)
      }
      pin.style.opacity = mark ? '1' : '0'
      if (mark) pin.style.transform = `translate(${mark[0].toFixed(1)}px,${mark[1].toFixed(1)}px) translate(-50%,-100%)`
    },
  }).then(made => {
    if (signal.aborted) return
    city = made
    if (import.meta.env.DEV) window.sanJuan = made
    void document.fonts.ready.then(() => made.refit())
    onScroll()
    root.dataset.ready = 'city'
    return opening()
  }).catch(error => {
    if (signal.aborted) return
    console.warn('The page is running without its 3D city.', error)
    canvas.remove()
    root.dataset.ready = 'flat'
    noCity()
  })

  /* ---------- What the agent can do ---------- */
  const land = () => {
    city?.land()
    flag('flying', false)
  }
  for (const type of ['wheel', 'touchmove']) addEventListener(type, () => {
    trip++
    if (!root.classList.contains('is-flying')) return
    land()
    say('')
  }, { passive: true, signal })
  const topOf = (id: Section) => {
    if (id === 'ship') return part('gate').getBoundingClientRect().top + scrollY - innerHeight * .4
    const element = section(id), inside = id !== 'top' && element.matches('[data-stop]')
    return element.getBoundingClientRect().top + scrollY + (inside ? (element.offsetHeight - innerHeight) * .35 : 0)
  }
  const cityShows = () => stops.some(({ element }) => {
    const box = element.getBoundingClientRect()
    return box.top <= 0 && box.bottom >= innerHeight
  })
  const goToSection = async (id: Section) => {
    land()
    const link = part(`nav-${isWork(id) || id === 'more' ? 'work' : id}`)
    await tap(link?.offsetWidth ? link : null)
    await glide(topOf(id))
    const title = section(id).querySelector('h2')?.getBoundingClientRect()
    if (title) await moveTo(Math.min(innerWidth - 90, title.x + Math.min(title.width, innerWidth * .4) * .7), title.bottom - 8)
    if (id !== 'ship') return
    await tap(part('replay'))
    replayGate()
  }
  const lost = () => root.dataset.ready === 'flat' ? said[lang].noCity : said[lang].lost
  /** Does it, then returns what to say about it. */
  const perform = async (move: Move): Promise<string> => {
    switch (move.act) {
      case 'go':
        await goToSection(move.to)
        return said[lang].go[move.to]
      case 'fly': {
        const { name } = places[move.to]
        if (!city) return lost()
        if (!cityShows()) {
          scrollTo(0, 0)
          onScroll()
        }
        flag('flying', true)
        pin.textContent = name
        city.fly(move.to)
        await moveTo(innerWidth * .56, innerHeight * .5)
        await wait(900)
        return said[lang].fly(name)
      }
      case 'light':
        if (!city) return lost()
        land()
        if (!cityShows()) await goToSection('top')
        live = false
        grab = true
        await sweep(hourOf(move.to), 3200)
        grab = false
        live = move.to === 'now'
        return said[lang].light[move.to]
      case 'lang':
        await tap(part('lang'))
        if (move.to !== lang) goTo(move.to)
        return said[move.to].lang
      case 'copy':
        await goToSection('hello')
        await tap(part('email'))
        // Safari only allows a copy right after a tap. When it says no, the address is selected instead.
        return await copyEmail() ? said[lang].copy : said[lang].go.hello
    }
  }

  let busy = false
  const ask = async (words: string) => {
    const text = words.trim()
    if (!text || busy) return
    busy = true
    trip++
    flag('working', true)
    say('')
    input.value = ''
    input.blur()
    startFromBar()
    showCursor(true)
    const move = moveFor(text)
    let answer = lost()
    try {
      if (move) answer = await perform(move)
    } catch (error) {
      console.warn(error)
    }
    busy = false
    if (signal.aborted) return
    say(answer)
    flag('working', false)
    flag('at-top', false) // the answer takes the place of the suggestions until the next scroll
    setTimeout(() => { if (!busy) showCursor(false) }, 2600)
  }

  // An iPhone's keyboard covers the bottom of the page without resizing it, so the bar rides on top of it.
  if (window.visualViewport) {
    const view = window.visualViewport
    const ride = () => {
      const gap = document.documentElement.clientHeight - view.height - view.offsetTop
      form.style.bottom = document.activeElement === input && gap > 80 ? `${gap + 10}px` : ''
    }
    for (const type of ['resize', 'scroll']) view.addEventListener(type, ride, { signal })
    input.addEventListener('blur', () => setTimeout(ride, 60), { signal })
  }

  signal.addEventListener('abort', () => {
    clearInterval(every30s)
    canvas.remove()
    for (const name of ['--top', '--mid', '--haze']) style.removeProperty(name)
    delete root.dataset.ready
  }, { once: true })
  onScroll()

  return {
    ask,
    setLang(next) {
      lang = next
      requestAnimationFrame(() => { // the other language is a different height
        if (signal.aborted) return
        city?.refit()
        onScroll()
      })
    },
    async glideTo(id) {
      trip++
      land()
      say('')
      await glide(topOf(id))
      section(id).focus({ preventScroll: true })
    },
  }
}
