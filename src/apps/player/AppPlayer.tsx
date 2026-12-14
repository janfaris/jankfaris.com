import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/geist-mono/wght.css'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Link2, Volume2, VolumeX, X } from 'lucide-react'
import type { Lang } from '../../content'
import { readReducedPreference } from '../../bahia/motion'
import type { DialApp } from '../apps'
import { collection, count, descriptions, playerCopy } from './collection'
import { PlayerScreen, Scene } from './Scenes'
import { useTuner } from './useTuner'
import './player.css'
import './scenes.css'

function AppLink({ app, lang }: { app: DialApp; lang: Lang }) {
  const t = playerCopy[lang]
  const [result, setResult] = useState<'copied' | 'manual' | null>(null)
  const url = 'https://www.janfaris.com/' + app.n
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setResult('copied')
    } catch {
      setResult('manual')
    }
  }
  useEffect(() => {
    if (result !== 'copied') return
    const timer = window.setTimeout(() => setResult(null), 1800)
    return () => window.clearTimeout(timer)
  }, [result])
  return <div className="ap-actions">
    {app.link && <a className="ap-open" aria-label={app.go?.[lang]} href={app.link} target="_blank" rel="noreferrer">
      <span>{app.go?.[lang]}</span><span>{lang === 'es' ? 'Abrir' : 'Open'}</span><ArrowUpRight size={18} aria-hidden="true" />
    </a>}
    {result === 'manual' ? <input type="text" readOnly className="ap-link-text" aria-label={t.link} value={url} onFocus={e => e.target.select()} /> :
      <button type="button" className="ap-copy" onClick={copy} title={t.link} aria-label={result ? t.copied : t.link}>
        {result ? <Check size={18} /> : <Link2 size={19} />}
      </button>}
    <span className="ap-copied" role="status">{result === 'copied' && t.copied}</span>
  </div>
}

function Wheel({ index, lang }: { index: number; lang: Lang }) {
  const t = playerCopy[lang]
  const selected = collection[index]
  return <div className="ap-wheel" role="slider" aria-valuemin={1} aria-valuemax={count} aria-valuenow={index + 1} aria-keyshortcuts="ArrowLeft ArrowRight Home End"
    aria-valuetext={`Nº ${selected.n}, ${selected.name}`} aria-label={t.spin} tabIndex={0} title={t.dialHint}>
    <div className="ap-machining" aria-hidden="true" />
    <div className="ap-rim" aria-hidden="true">
      <div className="ap-face">
        <svg className="ap-ticks" viewBox="0 0 200 200" aria-hidden="true">
          {Array.from({ length: 60 }, (_, i) => <path key={i} d={i % 12 === 0 ? 'M100 6v12' : i % 3 === 0 ? 'M100 7v8' : 'M100 7v4'}
            strokeWidth={i % 12 === 0 ? 2.6 : 1.4} opacity={i % 3 ? .55 : .96} stroke="currentColor" strokeLinecap="round"
            transform={`rotate(${i * 6} 100 100)`} />)}
        </svg>
        {collection.map((app, i) => <div key={app.n} className="ap-mark" style={{ transform: `rotate(${360 * i / count}deg)` }}>
          <span className={`ap-id${i === index ? ' is-selected' : ''}`}>{app.n}</span>
        </div>)}
      </div>
    </div>
    <div className="ap-hub" aria-hidden="true"><img draggable={false} src="/dial/dial-mid.svg" alt="" /></div>
    <span className="ap-notch" aria-hidden="true" />
  </div>
}

export default function AppPlayer({ lang }: { lang: Lang }) {
  const root = useRef<HTMLElement>(null)
  const [reduced, setReduced] = useState(readReducedPreference)
  const [soundOn, setSoundOn] = useState(() => {
    try { return localStorage.getItem('player-sound') === 'on' } catch { return false }
  })
  const [expanded, setExpanded] = useState(false)
  const toggle = useCallback(() => setExpanded(value => !value), [])
  const { index, controls } = useTuner(root, reduced, soundOn)
  const app = collection[index]
  const t = playerCopy[lang]
  const prefix = lang === 'es' ? '/es' : ''

  useLayoutEffect(() => {
    const html = document.documentElement
    const theme = document.querySelector('meta[name="theme-color"]')
    const oldTheme = theme?.getAttribute('content')
    const oldLang = html.lang
    const oldTitle = document.title
    html.lang = lang
    html.classList.add('player-route')
    html.classList.remove('light', 'bahia-route')
    theme?.setAttribute('content', '#060e21')
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(readReducedPreference())
    query.addEventListener('change', update)
    return () => {
      query.removeEventListener('change', update)
      document.title = oldTitle
      html.lang = oldLang
      html.classList.remove('player-route')
      html.classList.toggle('light', localStorage.getItem('theme') !== 'dark')
      theme?.setAttribute('content', oldTheme === '#02060c' ? '#f5f4ed' : oldTheme || '#f5f4ed')
    }
  }, [lang])
  useEffect(() => {
    document.title = `${app.name} · ${t.collection} — Jan Faris`
    document.querySelector('meta[name="description"]')?.setAttribute('content', descriptions[app.n]?.[lang] ?? app.say[lang])
  }, [app, lang, t])

  return <main ref={root} className={`ap${expanded ? ' is-expanded' : ''}${reduced ? ' is-reduced' : ''}`}
    style={{ '--ap-color': app.glow } as CSSProperties}>
    <div className="ap-night" aria-hidden="true">
      <div className="ap-ambient" key={app.n} />
      <div className="ap-stars" />
    </div>
    <div className="ap-layout">
      <header className="ap-head" inert={expanded}>
        <div className="ap-sign">
          <Link to={prefix || '/'}><img src="/dial/dial-mid.svg" width={40} height={40} alt="" />Jan Faris</Link>
          <span>{t.collection}</span>
        </div>
        <nav>
          <Link className="ap-lang" aria-label={t.switches} to={`${lang === 'es' ? '' : '/es'}/apps#${app.n}`}>
            <span className={lang === 'en' ? 'is-current' : ''}>EN</span> / <span className={lang === 'es' ? 'is-current' : ''}>ES</span>
          </Link>
          <button className="ap-sound" type="button" aria-label={t.sound} title={t.sound} aria-pressed={soundOn} onClick={() => {
            setSoundOn(!soundOn)
            try { localStorage.setItem('player-sound', soundOn ? 'off' : 'on') } catch { /* Session only. */ }
          }}>
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}<span>{soundOn ? t.unmute : t.mute}</span>
          </button>
          <Link className="ap-exit" to={`${prefix}/apps/classic#${app.n}`} title={t.back} aria-label={t.back}><X size={20} /></Link>
        </nav>
      </header>
      <div className="ap-info" inert={expanded} aria-live="polite" aria-atomic="true">
        <div key={app.name} className="ap-wording">
          <p className="ap-meta"><span>Nº {app.n}</span>{app.state !== 'past' && <><i />{app.year}</>}<i />{app.words[lang]}</p>
          <h1>{app.name === 'Dink Club' ? <>Dink <em>Club</em></> : app.name}</h1>
          <p className="ap-intro">{descriptions[app.n]?.[lang] ?? app.say[lang]}</p>
        </div>
        <AppLink app={app} lang={lang} key={app.n} />
      </div>
      <PlayerScreen lang={lang} expanded={expanded} index={index} reduced={reduced} toggle={toggle} />
      <div className="ap-controls" inert={expanded}>
        <button className="ap-step" type="button" onClick={() => controls.current?.step(-1)} aria-label={t.prev}><ArrowLeft /></button>
        <Wheel index={index} lang={lang} />
        <button className="ap-step" type="button" onClick={() => controls.current?.step(1)} aria-label={t.next}><ArrowRight /></button>
      </div>
      <nav className="ap-index" aria-label={t.picker} inert={expanded}>
        {collection.map((item, i) => <button type="button" key={item.n} aria-current={i === index ? 'true' : undefined}
          aria-label={`Nº ${item.n} · ${item.name}`} onClick={() => controls.current?.select(i)}>
          <span className="ap-tile" aria-hidden="true">
            {item.stage === 'pins' ? <img className="ap-poster" src="/demos/janga.jpg" alt="" /> : <Scene app={item} lang={lang} />}
          </span>
          <span className="ap-tile-name"><span>{String(item.n).padStart(2, '0')}</span>{item.name}</span>
        </button>)}
      </nav>
    </div>
  </main>
}
