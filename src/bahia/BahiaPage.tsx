import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/geist-mono/wght.css'
import './bahia.css'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, Menu, Play, X } from 'lucide-react'
import type { Lang } from '../content'
import { formatNoteNumber, posts, type Post } from '../posts'
import { postsEs } from '../posts.es'
import { motion, readReducedPreference, writeReducedPreference } from './motion'
import { createNightSound } from './coqui'
import { clips, copy, EMAIL, socials } from './copy'
import { Harbor, type HarborControl } from './Harbor'
import { Island } from './Island'
import { usePortfolioMotion } from './usePortfolioMotion'
import { Trajectory } from './Trajectory'
import { WorkReel } from './WorkReel'
import { ProjectReel } from './ProjectReel'

const MAILTO = `mailto:${EMAIL}?subject=Hola%20Jan`
// "Say hello" goes to LinkedIn; email stays one tap away in the contact section.
const LINKEDIN = 'https://www.linkedin.com/in/jan-faris-garcia'
const NOTE_NUMBERS = [9, 8, 7, 4]

type Note = Post & { href: string; english: boolean }

function notesFor(lang: Lang): Note[] {
  return NOTE_NUMBERS.flatMap(number => {
    const en = posts.find(post => post.noteNumber === number)
    if (!en) return []
    const es = lang === 'es' ? postsEs.find(post => post.noteNumber === number) : undefined
    return [{ ...(es ?? en), href: es ? `/es/writing/${es.slug}` : `/writing/${en.slug}`, english: lang === 'es' && !es }]
  })
}

const localTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Puerto_Rico', hour: 'numeric', minute: '2-digit',
})

function SanJuanTime() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const refresh = () => setNow(new Date())
    const clock = window.setInterval(refresh, 10000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(clock)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return <time dateTime={now.toISOString()}>{localTime.format(now)} AST</time>
}

export default function BahiaPage({ lang = 'en' }: { lang?: Lang }) {
  const t = copy[lang]
  const [reduced, setReduced] = useState(readReducedPreference)
  // A visitor who usually reduces motion can request one performance
  // without turning on animations or autoplay throughout the portfolio.
  const [playOnce, setPlayOnce] = useState(false)
  const finishShow = useCallback(() => setPlayOnce(false), [])
  const [reel, setReel] = useState<{ index: number; source: HTMLButtonElement } | null>(null)
  const sound = useMemo(() => createNightSound(), [])
  const nav = useRef<HTMLElement>(null)
  const main = useRef<HTMLElement>(null)
  usePortfolioMotion(main, reduced)
  const harbor = useRef<HarborControl>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const menuPanel = useRef<HTMLElement>(null)
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [soundOn, setSoundOn] = useState(false)
  const [copied, setCopied] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const notes = useMemo(() => notesFor(lang), [lang])
  const navigate = useNavigate()
  // This was the homepage until December 2026. It stays at /lab/bahia; the homepage is src/city.
  const home = lang === 'es' ? '/es/lab/bahia' : '/lab/bahia'
  const other = lang === 'es' ? '/lab/bahia' : '/es/lab/bahia'

  useLayoutEffect(() => {
    motion.reduced = reduced
    document.documentElement.classList.toggle('bahia-reduced', reduced)
    return () => {
      motion.reduced = false
      document.documentElement.classList.remove('bahia-reduced')
    }
  }, [reduced])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(readReducedPreference())
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const update = () => nav.current?.classList.toggle('is-scrolled', window.scrollY > 32)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  // Page chrome: dark document and browser UI, no ambient glow from the old theme.
  useEffect(() => {
    const html = document.documentElement
    const themeColor = document.querySelector('meta[name="theme-color"]')
    const previousColor = themeColor?.getAttribute('content')
    html.classList.add('bahia-route')
    html.classList.remove('light')
    themeColor?.setAttribute('content', '#031139')
    return () => {
      html.classList.remove('bahia-route')
      // Hand the rest of the site back its usual theme (same rule as main.tsx).
      html.classList.toggle('light', localStorage.getItem('theme') !== 'dark')
      if (previousColor && previousColor !== '#02060c') themeColor?.setAttribute('content', previousColor)
      else themeColor?.setAttribute('content', '#f5f4ed')
      sound.stop()
      clearTimeout(copiedTimer.current)
    }
  }, [sound])

  useEffect(() => {
    document.title = t.metaTitle
    document.documentElement.lang = lang
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.metaDescription)
  }, [lang, t.metaTitle, t.metaDescription])

  // Keep old shared links and direct section links working on a cold start.
  useEffect(() => {
    const view = new URLSearchParams(window.location.search).get('view')
    if (view === 'writing') navigate(lang === 'es' ? '/es/writing' : '/writing', { replace: true })
    const target = view === 'work' ? 'work' : window.location.hash.slice(1)
    if (!target) return
    const frame = requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView())
    return () => cancelAnimationFrame(frame)
  }, [lang, navigate])

  // Mobile menu: focus moves in, Escape closes, focus returns to the toggle.
  useEffect(() => {
    if (!menuOpen) return
    const opener = menuButton.current
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    menuPanel.current?.querySelector<HTMLElement>('a')?.focus()
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    const resize = () => { if (window.innerWidth > 860) setMenuOpen(false) }
    window.addEventListener('keydown', key)
    window.addEventListener('resize', resize)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', key)
      window.removeEventListener('resize', resize)
      opener?.focus()
    }
  }, [menuOpen])

  const toggleSound = () => {
    if (soundOn) sound.stop()
    else void sound.start().catch(() => { sound.stop(); setSoundOn(false) })
    setSoundOn(!soundOn)
  }

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      clearTimeout(copiedTimer.current)
      copiedTimer.current = setTimeout(() => setCopied(false), 2200)
    } catch {
      window.location.href = MAILTO
    }
  }

  const word = (text: string) => [...text].map((char, i) => <span key={i} className="b-letter">{char}</span>)
  const prefix = lang === 'es' ? '/es' : ''
  const links = <>
    <a href="#work" onClick={() => setMenuOpen(false)}>{t.nav.work}</a>
    <a href="#about" onClick={() => setMenuOpen(false)}>{t.nav.about}</a>
    <Link to={prefix + '/apps'}>{t.nav.apps}</Link>
    <Link to={prefix + '/writing'}>{t.nav.notes}</Link>
  </>
  const hello = <a className="b-btn b-nav-cta" href={LINKEDIN} target="_blank" rel="noreferrer">{t.hello}<ArrowUpRight size={17} aria-hidden="true" /></a>
  const soundToggle = <button className="b-sound" type="button" aria-pressed={soundOn} aria-label={t.sound.label} title={t.sound.label} onClick={toggleSound}>
    <span className="b-eq" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
    <span>{soundOn ? t.sound.on : t.sound.off}</span>
  </button>

  return <div className="bahia">
    <a className="b-skip" href="#b-main">{t.skip}</a>
    <header className="b-nav" ref={nav}>
      <div className="b-wrap b-bar">
        <Link className="b-brand" to={home} aria-label="Jan Faris" onClick={() => { setMenuOpen(false); window.scrollTo({ top: 0 }) }}>
          <img className="b-brand-dial" src="/dial/dial-mid.svg" width={40} height={40} alt="" />
          Jan Faris
        </Link>
        <nav className="b-nav-links" aria-label={lang === 'es' ? 'Navegación principal' : 'Main navigation'}>{links}</nav>
        <div className="b-nav-actions">
          {soundOn && soundToggle}
          <Link className="b-lang" to={other} hrefLang={lang === 'es' ? 'en' : 'es'} aria-label={t.nav.switchLabel}>
            <span className={lang === 'en' ? 'active' : undefined}>EN</span>
            <span aria-hidden="true">/</span>
            <span className={lang === 'es' ? 'active' : undefined}>ES</span>
          </Link>
          {hello}
          <button className="b-menu-btn" type="button" ref={menuButton} aria-expanded={menuOpen} aria-controls="b-menu" aria-label={menuOpen ? t.nav.close : t.nav.menu} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
    </header>
    {menuOpen && <nav className="b-menu" id="b-menu" ref={menuPanel} aria-label={t.nav.menu}>
      {links}
      <Link to={prefix + '/resume'}>{t.nav.resume}</Link>
      {hello}
    </nav>}

    <main id="b-main" className="b-main" ref={main} inert={menuOpen}>
      <section className="b-hero" aria-labelledby="b-name">
        <Harbor ref={harbor} reduced={reduced && !playOnce} onFinish={finishShow} paused={menuOpen || reel !== null} />
        <div className="b-wrap b-hero-inner">
          <div className="b-hero-copy">
            <p className="b-location"><span>{t.hero.location}</span><SanJuanTime /></p>
            <h1 id="b-name" className="b-name" aria-label="Jan Faris">{word('Jan')} <em>{word('Faris')}</em><span className="b-baseline" aria-hidden="true" /></h1>
            <p className="b-hero-sub">{t.hero.role} <span>{t.hero.sub}</span></p>
            <div className="b-ctas">
              <a className="b-btn b-btn-primary" href="#work">{t.hero.work}<ArrowDown size={18} aria-hidden="true" /></a>
              <Link className="b-resume" to={prefix + '/resume'}>{t.nav.resume}<ArrowUpRight size={18} aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="b-hero-foot">
            <button className="b-reel-trigger" type="button" onClick={event => setReel({ index: 0, source: event.currentTarget })} aria-haspopup="dialog">
              <span className="b-thumb">
                <img src={clips[0].video.poster} width="96" height="60" alt="" />
                <Play fill="currentColor" size={17} aria-hidden="true" />
              </span>
              <span>{t.hero.reel}<small>{clips.length} {t.hero.clips} · 00:55</small></span>
            </button>
            <div className="b-night-actions">
              <button className="b-light-bay" type="button" onClick={() => {
                if (reduced) setPlayOnce(value => !value)
                else harbor.current?.replay()
              }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.55" aria-hidden="true">
                  {Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 2 ? 'M12 5v2.5' : 'M12 1v1 M12 4v4'} transform={`rotate(${i * 30} 12 12)`} />)}
                  <circle cx="12" cy="12" r="1" />
                </svg>
                {playOnce && reduced ? t.hero.stop : t.hero.light}
              </button>
              {soundToggle}
            </div>
          </div>
        </div>
      </section>

      <WorkReel lang={lang} reduced={reduced} onPlay={(index, source) => setReel({ index, source })} paused={reel !== null || menuOpen} />
      <Island lang={lang} reduced={reduced} />
      <Trajectory lang={lang} reduced={reduced} />

      <section className="b-notes b-wrap" aria-labelledby="b-notes-title">
        <div className="b-section-head">
          <h2 className="b-h2" id="b-notes-title">{t.notes.title}</h2>
          <Link className="b-link" to={prefix + '/writing'}>{t.notes.all}<ArrowUpRight size={17} /></Link>
        </div>
        <ol className="b-note-list">
          {notes.map(note => <li key={note.slug}>
            <Link className="b-note" to={note.href} hrefLang={note.english ? 'en' : undefined}>
              <span className="b-note-num">{formatNoteNumber(note.noteNumber)}</span>
              <span className="b-note-title">{note.title}</span>
              <span className="b-note-meta">{note.english && <abbr title="English">{t.notes.english}</abbr>}{note.date} · {note.readTime}</span>
              <ArrowUpRight className="b-note-arrow" size={23} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </li>)}
        </ol>
        <div className="b-notes-foot">
          <a className="b-link" href="https://x.com/jankfaris" target="_blank" rel="noreferrer">{t.hero.follow}<ArrowUpRight size={16} /></a>
          <p>{t.notes.tool} <Link className="b-inline" to={prefix + '/ai-readiness'}>{t.notes.toolName}</Link>, {t.notes.toolTail}</p>
        </div>
      </section>

      <section className="b-contact" id="contact" aria-labelledby="b-contact-title">
        <div className="b-wrap">
          <h2 className="b-contact-title" id="b-contact-title">{t.contact.title}</h2>
          <p className="b-lede">{t.contact.body}</p>
          <div className="b-contact-actions">
            <a className="b-btn b-btn-primary" href={LINKEDIN} target="_blank" rel="noreferrer">{t.hello}<ArrowUpRight size={17} aria-hidden="true" /></a>
            <div className="b-email">
              <a href={MAILTO}>{EMAIL}</a>
              <button type="button" onClick={copyEmail}><span role="status">{copied ? t.contact.copied : t.contact.copy}</span></button>
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer className="b-footer" inert={menuOpen}>
      <div className="b-wrap b-footer-row">
        <div className="b-footer-sign">
          {/* The maker's mark (docs/maker-mark.md): the dial with no number, since this is Jan's own site and not one app. */}
          <Link className="b-dial-link" to={lang === 'es' ? '/es/apps' : '/apps'} aria-label={lang === 'es' ? 'El sello de Jan Faris: todas mis apps en el dial' : "Jan Faris's maker's mark: all my apps on the dial"}>
            <img className="b-dial" src="/dial/dial.svg" width={120} height={120} alt="" />
          </Link>
          <p>{t.footer}</p>
        </div>
        <nav aria-label={lang === 'es' ? 'Redes' : 'Social'}>
          {socials.map(social => <a key={social.label} href={social.href} target="_blank" rel="noreferrer">{social.label}</a>)}
          <button className="b-motion-switch" type="button" aria-pressed={reduced} onClick={() => { writeReducedPreference(!reduced); setReduced(!reduced) }}>
            {reduced ? t.motionOn : t.motionOff}
          </button>
        </nav>
      </div>
    </footer>
    {reel !== null && <ProjectReel lang={lang} start={reel.index} source={reel.source} reduced={reduced} onDismiss={() => setReel(null)} />}
  </div>
}
