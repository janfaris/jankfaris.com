import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { Info, MapPin, Maximize2, Minimize2, Pause, Play } from 'lucide-react'
import type { Lang } from '../../content'
import { featured } from '../../bahia/copy'
import type { DialApp } from '../apps'
import { collection, playerCopy } from './collection'

function Desktop() {
  return <div className="ap-desktop">
    <div className="ap-desktop-bar"><span>●</span> Finder <span>File</span> Edit</div>
    <div className="ap-desktop-window">
      <div><i /><i /><i /></div>
      <div><b /><b /><b /><b /></div>
      <div><i /><i /><i /><i /></div>
    </div>
    <div className="ap-desktop-dock">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
    <div className="ap-cursor" />
  </div>
}

function Mirroring({ lang }: { lang: Lang }) {
  return <div className="ap-mirror" aria-hidden="true">
    <div className="ap-mac"><Desktop /><i /></div>
    <div className="ap-phone"><Desktop /><span className="ap-contact" /></div>
    <div className="ap-command"><span><i /><i /><i /><i /><i /></span>{playerCopy[lang].voice}</div>
  </div>
}

function Places() {
  return <div className="ap-places" aria-hidden="true">
    <div className="ap-map" />
    <div className="ap-beacon"><span /><span /><span /></div>
    {['Viejo San Juan', 'Condado', 'Santurce'].map(place => <div key={place} className="ap-place">
      <b>{place}</b><MapPin fill="currentColor" strokeWidth={1.8} />
    </div>)}
  </div>
}

function Bolt() {
  return <div className="ap-bolt" aria-hidden="true">
    <span /><span /><span />
    <div><img src="/demos/flashher-icon.png" alt="" /></div>
  </div>
}

export function Scene({ app, lang }: { app: DialApp; lang: Lang }) {
  if (app.stage === 'helm') return <Mirroring lang={lang} />
  if (app.stage === 'bolt') return <Bolt />
  if (app.stage === 'pins') return <Places />
  return <img className="ap-poster" src={app.still} alt="" />
}

const clock = (seconds: number) => {
  const total = Math.floor(seconds)
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0')
}

// The projection casts the frame's colours on the walls of the player.
// A 16 × 10 sample, drawn at most eight times a second, follows playback
// without decoding another video or reading pixels back from the GPU.
function ScreenLight({ screen, clip }: { screen: RefObject<HTMLDivElement | null>; clip: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const video = screen.current?.querySelector<HTMLVideoElement>('.is-active video')
    const ctx = canvas.current?.getContext('2d')
    if (!video || !ctx || !video.requestVideoFrameCallback) return
    let callback = 0, last = -Infinity
    const cast = (now: number) => {
      if (now - last >= 125 && video.readyState >= 2) {
        ctx.drawImage(video, 0, 0, 16, 10)
        last = now
      }
      callback = video.requestVideoFrameCallback(cast)
    }
    callback = video.requestVideoFrameCallback(cast)
    return () => video.cancelVideoFrameCallback(callback)
  }, [clip, screen])
  return <canvas ref={canvas} className="ap-spill" width="16" height="10" aria-hidden="true" />
}

function Credits({ lang, number }: { lang: Lang; number: number }) {
  const [open, setOpen] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const hide = (event: PointerEvent) => { if (!panel.current?.contains(event.target as Node)) setOpen(false) }
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        panel.current?.querySelector('button')?.focus()
      }
    }
    document.addEventListener('pointerdown', hide)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', hide)
      document.removeEventListener('keydown', close)
    }
  }, [open])
  const note = featured.find(project => project.number === number)?.note?.[lang]
  if (!note) return null
  return <div className="ap-credits" ref={panel}>
    <button type="button" aria-expanded={open} aria-label={playerCopy[lang].credits} onClick={() => setOpen(!open)}><Info size={18} /></button>
    {open && <aside>{note}</aside>}
  </div>
}

type ScreenProps = {
  lang: Lang
  index: number
  reduced: boolean
  expanded: boolean
  toggle: () => void
}

export function PlayerScreen({ lang, index, reduced, expanded, toggle }: ScreenProps) {
  const t = playerCopy[lang]
  const app = collection[index]
  const screen = useRef<HTMLDivElement>(null)
  const [manual, setManual] = useState<boolean | null>(null)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [failed, setFailed] = useState(false)
  const [focused, setFocused] = useState(!document.hidden)
  const [previous, setPrevious] = useState({ index, reduced })
  // Keep the scene elements mounted under the pointer. Only the player's
  // media state starts over when the app or motion preference changes.
  if (previous.index !== index || previous.reduced !== reduced) {
    setPrevious({ index, reduced })
    setManual(null)
    setTime(0)
    setDuration(0)
    setFailed(false)
  }
  const playing = focused && !failed && (manual ?? !reduced)
  const clip = app.clip

  useEffect(() => {
    const change = () => setFocused(!document.hidden)
    document.addEventListener('visibilitychange', change)
    return () => document.removeEventListener('visibilitychange', change)
  }, [])

  useEffect(() => {
    const el = screen.current?.querySelector<HTMLVideoElement>('.is-active video')
    if (!el || !clip) return
    if (!playing) { el.pause(); return }
    let cancelled = false
    // Don't spin up the decoder for a stop crossed during a fast turn.
    const timer = window.setTimeout(() => {
      if (!el.hasAttribute('src')) el.src = clip
      void el.play().catch(() => { if (!cancelled) setManual(false) })
    }, manual ? 0 : 140)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      el.pause()
    }
  }, [playing, clip, manual])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      if (e.key === 'Escape' && expanded) toggle()
      if (e.code === 'Space' && !e.repeat && !(e.target as Element).closest?.('button, a, input, [role="slider"]')) {
        e.preventDefault()
        setManual(!playing)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, expanded, toggle])

  const current = app.clip ? t.preview : app.stage === 'bolt' ? t.exhibit : t.diagram
  return <section className={`ap-stage${playing ? '' : ' is-paused'}${manual ? ' is-requested' : ''}`} aria-label={`${app.name} · ${current}`}>
    {clip && !reduced && !failed && <ScreenLight key={clip} screen={screen} clip={clip} />}
    <div className="ap-shell">
      <div className="ap-screen" ref={screen}>
        {collection.map((item, i) => <div key={item.n} className={`ap-slide${i === index ? ' is-active' : ''}`} aria-hidden="true">
          <Scene app={item} lang={lang} />
          {item.clip && <video playsInline loop muted preload="none" poster={item.still}
            onDurationChange={event => { if (i === index && Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration) }}
            onPlaying={event => { if (i === index && Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration) }}
            onTimeUpdate={event => { if (i === index) setTime(event.currentTarget.currentTime) }}
            onError={() => { if (i === index) setFailed(true) }} />}
        </div>)}
        {app.stage === 'pins' && <a className="ap-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>}
      </div>
    </div>
    <div className="ap-transport">
      {!failed && <button type="button" className="ap-play" aria-label={playing ? t.pause : t.play} onClick={() => setManual(!playing)}>
        {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
      </button>}
      {clip && !failed ? <>
        <span>{clock(time)}</span>
        <input type="range" min="0" max={duration || 1} step=".05" value={time} aria-label={t.seek} disabled={!duration}
          style={{ '--played': `${100 * time / (duration || 1)}%` } as CSSProperties}
          onChange={event => {
            const el = screen.current?.querySelector<HTMLVideoElement>('.is-active video')
            if (!el) return
            el.currentTime = event.currentTarget.valueAsNumber
            setTime(event.currentTarget.valueAsNumber)
          }} />
        <span>{duration ? clock(duration) : '–:––'}</span>
      </> : <span className="ap-caption">{failed ? t.unavailable : current}</span>}
      {app.clip && <Credits key={app.n} number={app.n} lang={lang} />}
      <button type="button" className="ap-expand" aria-label={expanded ? t.shrink : t.expand} aria-pressed={expanded} onClick={toggle}>
        {expanded ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
      </button>
    </div>
  </section>
}
