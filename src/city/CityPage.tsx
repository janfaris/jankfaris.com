import '@fontsource-variable/anybody/wdth.css'
import '@fontsource-variable/mona-sans/wght.css'
import './city.css'
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore, type FormEvent, type MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Lang } from '../content'
import { EMAIL, socials } from '../bahia/copy'
import { readReducedPreference, writeReducedPreference } from '../bahia/motion'
import { career, copy, more, work, type Section } from './copy'
import { Gate } from './Gate'
import { clockText, hourNow } from './light'
import { runPage, type Page } from './page'
import { PHONE } from './scene'
import { useVoice } from './useVoice'

const paths: Record<Lang, string> = { en: '/', es: '/es' }
const LINKEDIN = socials.find(s => s.label === 'LinkedIn')!.href
const NIGHT = '#050845' // the sky before the first light, and what index.html shows while the page loads

const watchPhone = (changed: () => void) => {
  const media = matchMedia(PHONE)
  media.addEventListener('change', changed)
  return () => media.removeEventListener('change', changed)
}

/** Links shared from earlier homepages, and where they land on this one. */
const oldAnchors: Record<string, Section> = { about: 'path', experience: 'path', contact: 'hello' }

/** The homepage: a flight over San Juan, with a bar that does what you ask. The one before it is at /lab/bahia. */
export default function CityPage({ lang }: { lang: Lang }) {
  const t = copy[lang], other: Lang = lang === 'en' ? 'es' : 'en'
  const root = useRef<HTMLDivElement>(null), page = useRef<Page>(null), input = useRef<HTMLInputElement>(null), email = useRef<HTMLButtonElement>(null)
  const [reduced, setReduced] = useState(readReducedPreference)
  const [firstClock] = useState(() => clockText(hourNow())) // the city keeps it moving from here
  const [flat, setFlat] = useState(false)
  const [say, setSay] = useState('')
  const [copied, setCopied] = useState(false)
  const [gateStep, setGateStep] = useState<number | null>(null)
  const phone = useSyncExternalStore(watchPhone, () => matchMedia(PHONE).matches)
  const navigate = useNavigate()

  const copyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      return true
    } catch {
      if (email.current) getSelection()?.selectAllChildren(email.current)
      return false
    }
  }, [])
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(timer)
  }, [copied])

  // The page's colours reach the document and the browser's own bars, and go back to the site's when you leave.
  useLayoutEffect(() => {
    const html = document.documentElement, themeColor = document.querySelector('meta[name="theme-color"]')
    html.classList.add('city-route')
    html.classList.remove('light')
    themeColor?.setAttribute('content', NIGHT)
    return () => {
      html.classList.remove('city-route')
      html.classList.toggle('light', localStorage.getItem('theme') !== 'dark')
      themeColor?.setAttribute('content', '#f5f4ed')
    }
  }, [])
  useEffect(() => {
    document.title = t.metaTitle
    document.documentElement.lang = lang
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.metaDescription)
  }, [lang, t])

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)'), sync = () => setReduced(readReducedPreference())
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  const openShared = useEffectEvent(() => {
    const view = new URLSearchParams(location.search).get('view')
    if (view === 'writing') return navigate(lang === 'es' ? '/es/writing' : '/writing', { replace: true })
    const target = view === 'work' ? 'work' : location.hash.slice(1)
    if (target) document.getElementById(oldAnchors[target] ?? target)?.scrollIntoView()
  })
  useEffect(() => {
    const frame = requestAnimationFrame(openShared)
    return () => cancelAnimationFrame(frame)
  }, [])

  const switchTo = useEffectEvent((to: Lang) => navigate(paths[to]))
  const startLang = useEffectEvent(() => lang)
  useEffect(() => {
    const leaving = new AbortController()
    page.current = runPage(root.current!, {
      lang: startLang(), reduced, signal: leaving.signal, say: setSay, copyEmail,
      goTo: to => switchTo(to), replayGate: () => setGateStep(0), noCity: () => setFlat(true),
    })
    return () => {
      leaving.abort()
      page.current = null
    }
  }, [reduced, copyEmail])
  useEffect(() => page.current?.setLang(lang), [lang])

  const ask = (words: string) => { void page.current?.ask(words) }
  const voice = useVoice({
    lang, onDone: ask,
    onWords: words => { if (input.current) input.current.value = words },
    onRefused: () => setSay(t.noVoice),
  })
  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    ask(input.current?.value ?? '')
  }
  const glide = (id: Section) => (event: MouseEvent) => {
    event.preventDefault()
    void page.current?.glideTo(id)
  }

  return (
    <div className="city" ref={root} lang={lang} data-flat={flat || undefined} data-reduced={reduced || undefined}>
      <a className="c-skip" href="#work">{t.skip}</a>

      <div className="c-scene" data-part="scene" aria-hidden="true">
        <p className="c-pin" data-part="pin" />
      </div>

      <header className="c-header">
        <a className="c-brand" href="#top" aria-label="Jan Faris" onClick={glide('top')}><img src="/dial/dial-mid.svg" width="40" height="40" alt="" /></a>
        <nav aria-label={t.nav.label}>
          <a href="#work" data-part="nav-work" onClick={glide('dink')}>{t.nav.work}</a>
          <a href="#ship" data-part="nav-ship" onClick={glide('ship')}>{t.nav.ship}</a>
          <a href="#path" data-part="nav-path" onClick={glide('path')}>{t.nav.path}</a>
          <a href="#hello" data-part="nav-hello" onClick={glide('hello')}>{t.nav.hello}</a>
          <Link to={paths[other]} data-part="lang" lang={other} hrefLang={other}>{t.nav.other}</Link>
        </nav>
      </header>

      <main>
        <section className="c-stop c-hero" id="top" data-stop="0" tabIndex={-1}>
          <div className="c-hold">
            <h1>Jan Faris</h1>
            <div className="c-intro">
              <p className="c-lead">{t.lead}</p>
              <p>{t.role}</p>
            </div>
            <div className="c-fact">
              <p className="c-clock"><b data-part="clock">{firstClock}</b> <span>{t.inSanJuan}</span></p>
              <p>{t.drag}</p>
              <p>{t.fact}</p>
            </div>
          </div>
        </section>

        <div id="work" />
        {work.map((project, i) => (
          <section className="c-stop c-project" id={project.id} key={project.id} data-stop={i + 1} tabIndex={-1}>
            <div className="c-hold">
              <div className="c-cap">
                <h2>{project.name}</h2>
                <p className="c-big">{project.big[lang]}</p>
                <p>{project.what[lang]}</p>
                <div className="c-open">
                  <p className="c-state">{project.state[lang]}</p>
                  <a className="c-btn" href={project.link}>{project.open[lang]}</a>
                </div>
              </div>
              {flat && <video src={`/demos/${project.clip}.mp4`} poster={`/demos/${project.clip}.jpg`} muted loop playsInline controls preload="none" aria-label={project.name} />}
            </div>
          </section>
        ))}

        <section className="c-paper" id="more" tabIndex={-1}>
          <h2>{t.moreTitle}</h2>
          <ul className="c-index">
            {more.map(project => <li key={project.name}><a href={project.link}><b>{project.name}</b><span>{project.what[lang]}</span><span>{project.year}</span></a></li>)}
          </ul>
        </section>

        <section className="c-paper" id="ship" tabIndex={-1}>
          <h2 className="c-wide">{t.shipTitle}</h2>
          <p className="c-body">{t.shipBody}</p>
          <Gate lang={lang} step={gateStep} onStep={setGateStep} replay={t.replay} />
          <p className="c-body"><Link to="/writing/shipping-a-game-with-an-agent" hrefLang="en">{t.shipLink}</Link></p>
        </section>

        <section className="c-paper" id="path" tabIndex={-1}>
          <h2>{t.pathTitle}</h2>
          <div className="c-path">
            <img src="/jan-profile.jpg" alt="Jan Faris" loading="lazy" />
            <ol>
              {career.map(job => <li key={job.company}><b>{job.company}</b><span>{job.when[lang]}</span><p>{job.what[lang]}</p></li>)}
            </ol>
          </div>
        </section>

        <section className="c-stop c-end" id="hello" data-stop={work.length + 1} tabIndex={-1}>
          <div className="c-hold">
            <h2>{t.helloTitle}</h2>
            <p>{t.helloBody}</p>
            <p className="c-acts">
              <a className="c-btn" href={LINKEDIN}>{t.linkedin}</a>
              <button className="c-btn c-line" type="button" ref={email} data-part="email" onClick={() => { void copyEmail() }}>{copied ? t.copied : EMAIL}</button>
            </p>
            <footer>
              <p>
                {socials.filter(s => s.href !== LINKEDIN).map(s => <a key={s.label} href={s.href}>{s.label}</a>)}
                <Link to={lang === 'es' ? '/es/writing' : '/writing'}>{t.notes}</Link>
                <Link to={lang === 'es' ? '/es/apps' : '/apps'}>{t.apps}</Link>
                <Link to={lang === 'es' ? '/es/resume' : '/resume'}>{t.resume}</Link>
                <button type="button" onClick={() => { writeReducedPreference(!reduced); setReduced(!reduced) }}>{reduced ? t.motionOn : t.motionOff}</button>
              </p>
              <p>{t.credit} © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, <a href="https://overturemaps.org">Overture Maps Foundation</a></p>
            </footer>
          </div>
        </section>
      </main>

      <form className="c-ask" data-part="ask" autoComplete="off" onSubmit={onSubmit}>
        <p className="c-say" role="status">{say}</p>
        {/* Pressing a suggestion must not take focus from the field, or the row would close before the click lands. */}
        <div className="c-chips" onPointerDown={event => event.preventDefault()}>
          {t.chips.slice(flat ? 2 : 0).map(words => <button type="button" key={words} onClick={() => ask(words)}>{words}</button>)}
        </div>
        <div className="c-field">
          <Pointer width={20} />
          <input ref={input} data-part="input" type="text" maxLength={160} enterKeyHint="go" aria-label={t.ask} placeholder={phone ? t.askShort : t.ask} />
          {voice.available && (
            <button type="button" className="c-mic" aria-pressed={voice.listening} aria-label={t.mic} onClick={() => { setSay(''); voice.toggle() }}>
              <svg width="20" height="24" viewBox="0 0 20 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="6" y="1.5" width="8" height="13" rx="4" /><path d="M2 11.5a8 8 0 0 0 16 0M10 19.5v3" /></svg>
            </button>
          )}
          <button type="submit">{t.go}</button>
        </div>
      </form>
      <div className="c-cursor" data-part="cursor" aria-hidden="true"><Pointer width={26} /><span>{t.agent}</span></div>
    </div>
  )
}

function Pointer({ width }: { width: number }) {
  return <svg width={width} height={width * 1.1} viewBox="0 0 20 22" aria-hidden="true"><path d="M2 1.5 18 11l-7.2 1.6L7 19.8z" fill="#ffd60f" stroke="#0a1270" strokeWidth="1.35" strokeLinejoin="round" /></svg>
}
