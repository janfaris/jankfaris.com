import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowUpRight, Check, Play, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Lang } from '../content'
import { alsoShipped, clips, copy, featured, type FeaturedProject, type NotchLine } from './copy'
import { useGalleryMotion, useParallax } from './usePortfolioMotion'
import { HelmMirror } from './HelmMirror'

type NotchBeat = { line: number; words: number; phase: 'idle' | 'listen' | 'done'; applied: number; ms: number }

/** The loop as a list of beats: each request is heard word by word, pressed, then the notch closes. */
function notchBeats(lines: NotchLine[]): NotchBeat[] {
  const beats: NotchBeat[] = [{ line: -1, words: 0, phase: 'idle', applied: 0, ms: 1100 }]
  lines.forEach((line, i) => {
    const count = line.say.split(' ').length
    for (let w = 0; w <= count; w++) beats.push({ line: i, words: w, phase: 'listen', applied: i, ms: w === 0 ? 520 : 250 })
    beats.push({ line: i, words: count, phase: 'listen', applied: i, ms: 420 })
    beats.push({ line: i, words: count, phase: 'done', applied: i + 1, ms: 1500 })
    beats.push({ line: i, words: count, phase: 'idle', applied: i + 1, ms: i === lines.length - 1 ? 2200 : 650 })
  })
  return beats
}

/** Intent's notch hears three requests and Word applies each one. Runs only while on screen. */
function IntentNotch({ notch, lang, reduced }: { notch: NonNullable<FeaturedProject['notch']>; lang: Lang; reduced: boolean }) {
  const t = copy[lang].work
  const lines = notch.lines[lang]
  const scene = useRef<HTMLDivElement>(null)
  const [beat, setBeat] = useState(0)
  const [visible, setVisible] = useState(false)
  const beats = useMemo(() => notchBeats(lines), [lines])
  const run = !reduced && visible

  useEffect(() => {
    const el = scene.current
    if (!el) return
    const observer = new IntersectionObserver(entries => setVisible(entries[entries.length - 1].intersectionRatio >= .3), { threshold: [0, .3, .6] })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!run) return
    const id = window.setTimeout(() => setBeat(b => (b + 1) % beats.length), beats[beat % beats.length].ms)
    return () => window.clearTimeout(id)
  }, [run, beat, beats])

  // With motion off, show the finished state: every request applied.
  const now: NotchBeat = reduced ? { line: lines.length - 1, words: 99, phase: 'done', applied: lines.length, ms: 0 } : beats[beat % beats.length]
  const applied = lines.slice(0, now.applied).map(line => `is-${line.effect}`)
  const line = now.line >= 0 ? lines[now.line] : undefined
  const open = now.phase !== 'idle' && !!line
  // Keep the pressed command showing while the notch closes, not 'Listening'.
  const heard = !!line && now.applied > now.line

  return <div ref={scene} className="b-intent" role="img" aria-label={t.notchLabel}>
    <div className="b-mac-bar" aria-hidden="true">
      <b>{notch.app}</b><span>File</span><span>Edit</span><span>View</span><span>Insert</span><span>Format</span>
      <i className="b-mac-icon"><i /><i /><i /><i /><i /></i>
    </div>
    <div className="b-notch-hw" aria-hidden="true" />
    <div className={`b-notch${open ? ' is-open' : ''} is-${now.phase}`} aria-hidden="true">
      <div className="b-notch-row">
        {heard && line
          ? <span className="b-notch-did"><Check size={13} strokeWidth={2.5} />{line.did}</span>
          : <span className="b-notch-state"><span className="b-wave"><i /><i /><i /><i /><i /></span>{t.listening}</span>}
        <span className="b-notch-app">{notch.app}</span>
      </div>
      <p className="b-notch-words">
        {line?.say.split(' ').map((word, k) => <span key={`${now.line}-${k}`} className={k < now.words ? 'is-on' : undefined}>{word} </span>)}
        {now.phase === 'listen' && <span className="b-caret" />}
      </p>
    </div>
    <div className="b-doc" aria-hidden="true">
      <div className="b-doc-bar"><i /><i /><i /><span>{notch.doc}.docx</span></div>
      <div className="b-doc-page">
        <p className={['b-doc-title', ...applied].join(' ')}><span>{notch.doc}</span></p>
        {[94, 88, 97, 72, 0, 90, 84, 61].map((w, i) => <span key={i} className="b-doc-line" style={{ '--w': `${w}%` } as CSSProperties} />)}
      </div>
    </div>
  </div>
}

/** PÚBLICO's frame wears a windshield route board: real stops from the game's San Juan. */
function RouteBoard({ stops }: { stops: string[] }) {
  return <div className="b-route" aria-hidden="true">
    <span className="b-route-plate">San Juan</span>
    <div className="b-route-rail">
      <div className="b-route-track">
        {[...stops, ...stops].map((stop, i) => <span key={i}>{stop}<i>›</i></span>)}
      </div>
    </div>
  </div>
}

/** Lupa means magnifying glass; its panel shows the real pipeline under one. */
function LupaLens({ steps, label }: { steps: string[]; label: string }) {
  return <div className="b-lens">
    <div className="b-lens-glass">
      <span className="b-lens-scan" aria-hidden="true" />
      <ol aria-label={label}>
        {steps.map((step, i) => <li key={step} style={{ '--i': i } as CSSProperties}><span aria-hidden="true" />{step}</li>)}
      </ol>
    </div>
    <span className="b-lens-handle" aria-hidden="true" />
  </div>
}

type PlayClip = (index: number, source: HTMLButtonElement) => void

function AppNumber({ number, lang }: { number: number; lang: Lang }) {
  return <Link className="b-no" to={`${lang === 'es' ? '/es/apps' : '/apps'}#${number}`}
    aria-label={lang === 'es' ? `Nº ${number} en el dial de mis apps` : `Nº ${number} on the dial of my apps`}>Nº {number}</Link>
}

type PanelProps = {
  project: FeaturedProject
  lang: Lang
  reduced: boolean
  preview: boolean
  onHover: (project: FeaturedProject | null) => void
  onPlay: PlayClip
}

/** Keep a decoded preview available between hovers without loading any clip
 * on the first screen, or requesting it in the middle of a fast swipe. */
function Preview({ src, active }: { src: string; active: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = ref.current
    if (!video || !active) return
    const start = () => {
      if (document.hidden) { video.pause(); return }
      if (!video.hasAttribute('src')) video.src = src
      void video.play().catch(() => video.classList.remove('is-playing'))
    }
    const timer = window.setTimeout(() => {
      start()
      document.addEventListener('visibilitychange', start)
    }, window.matchMedia('(pointer: coarse)').matches ? 270 : 70)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', start)
      video.pause()
      video.classList.remove('is-playing')
    }
  }, [src, active])
  return <video ref={ref} muted playsInline loop preload="none" aria-hidden="true"
    onPlaying={event => { if (active) event.currentTarget.classList.add('is-playing') }} />
}

function Panel({ project, lang, reduced, preview, onHover, onPlay }: PanelProps) {
  const t = copy[lang]
  const tint = project.tint ? { '--tint': project.tint } as CSSProperties : undefined
  const plane = useRef<HTMLDivElement>(null)
  useParallax(plane, reduced)
  return <article data-project={project.name} className={`b-panel${project.video ? '' : ' b-panel-diagram'}`} style={tint}>
    <div className="b-plane" ref={plane}>
      <div className="b-frame">
        {project.video
          ? <button type="button" aria-haspopup="dialog" className="b-video" aria-label={`${t.hero.play} · ${project.name}`}
              onPointerEnter={event => { if (event.pointerType === 'mouse') onHover(project) }}
              onPointerLeave={() => onHover(null)}
              onClick={event => { onHover(null); onPlay(clips.findIndex(clip => clip === project), event.currentTarget) }}>
              <img src={project.video.poster} loading="lazy" width="800" height="500" alt="" />
              <Preview src={project.video.src} active={preview && !reduced} />
              <span><Play size={18} fill="currentColor" aria-hidden="true" /></span>
            </button>
          : project.notch
            ? <IntentNotch key={lang} notch={project.notch} lang={lang} reduced={reduced} />
            : project.helm
              ? <HelmMirror say={project.helm.say[lang]} label={t.work.helmLabel} />
              : project.pipeline && <LupaLens steps={project.pipeline[lang]} label={t.work.pipeline} />}
        {project.route && <RouteBoard stops={project.route} />}
        <div className="b-gloss" aria-hidden="true" />
      </div>
    </div>
    <div className="b-panel-info">
      <p className="b-meta">{project.number && <AppNumber number={project.number} lang={lang} />}{project.meta[lang]}</p>
      <h3 className="b-panel-name">
        <a href={project.link} target="_blank" rel="noreferrer" aria-label={project.linkLabel[lang]}>{project.name}<ArrowUpRight size={24} strokeWidth={1.5} aria-hidden="true" /></a>
      </h3>
      <p className="b-panel-body">{project.body[lang]}</p>
      <details className="b-build">
        <summary>{t.hero.details}<Plus size={16} aria-hidden="true" /></summary>
        {project.stats && <dl className="b-panel-stats">
          {project.stats.map(stat => <div key={stat.value}><dt>{stat.label[lang]}</dt><dd>{stat.value}</dd></div>)}
        </dl>}
        {project.note && <p>{project.note[lang]}</p>}
        <p className="b-tech">{project.tech.join(' / ')}</p>
        {project.number === 7 && <Link className="b-link" to="/writing/shipping-a-game-with-an-agent">{t.hero.how}<ArrowUpRight size={15} /></Link>}
      </details>
    </div>
  </article>
}

type Group = 'all' | FeaturedProject['category']

export function WorkReel({ lang, reduced, onPlay, paused }: { lang: Lang; reduced: boolean; onPlay: PlayClip; paused: boolean }) {
  const t = copy[lang].work
  const [group, setGroup] = useState<Group>('all')
  const section = useRef<HTMLElement>(null)
  const remember = useGalleryMotion(section, reduced, group)
  const [hovered, setHovered] = useState<FeaturedProject | null>(null)
  const [playing, setPlaying] = useState<FeaturedProject | null>(null)

  // On a phone there is no hover. Let the single most visible clip play
  // once its frame is on screen. Leave the posters in place for Data Saver.
  useEffect(() => {
    const root = section.current
    const connection = (navigator as Navigator & { connection?: { saveData: boolean } }).connection
    if (!root || reduced || paused || connection?.saveData || !matchMedia('(pointer: coarse)').matches) return
    const ratios = new Map<Element, number>()
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) ratios.set(entry.target, entry.intersectionRatio)
      const [best] = [...ratios].filter(([, r]) => r >= .62).sort((a, b) => b[1] - a[1])
      const name = best?.[0].closest<HTMLElement>('article')?.dataset.project
      setPlaying(clips.find(clip => clip.name === name) ?? null)
    }, { threshold: [0, .62, .8, 1] })
    root.querySelectorAll('.b-video').forEach(button => observer.observe(button))
    return () => observer.disconnect()
  }, [group, reduced, paused])

  const matches = (project: { category: FeaturedProject['category'] }) => group === 'all' || project.category === group
  const main = featured.filter(matches)
  const more = alsoShipped.filter(matches)
  const groups = Object.keys(t.groups) as Group[]

  return <section className="b-work b-wrap" id="work" ref={section} aria-labelledby="b-work-title">
    <div className="b-section-head">
      <h2 className="b-h2" id="b-work-title">{t.title}</h2>
      <Link className="b-link b-app-link" to={lang === 'es' ? '/es/apps' : '/apps'}>
        <img src="/dial/dial-mid.svg" alt="" width="29" height="29" />{t.dial}<ArrowUpRight size={17} />
      </Link>
    </div>
    <div className="b-filters" role="group" aria-label={t.title}>
      {groups.map(key => <button type="button" key={key} aria-pressed={key === group} onClick={() => {
          if (group === key) return
          remember()
          setPlaying(null)
          setHovered(null)
          setGroup(key)
        }}>
        {t.groups[key]}{key === 'all' && <sup>{featured.length + alsoShipped.length}</sup>}
      </button>)}
    </div>
    <div className="b-track">
      {main.map(project => <Panel key={project.name} project={project} lang={lang}
        reduced={reduced} preview={!paused && (hovered ?? playing) === project} onHover={setHovered} onPlay={onPlay} />)}
    </div>
    {more.length > 0 && <div className="b-also">
      <h3 className="b-also-title">{t.also}</h3>
      <ul>
        {more.map(project => <li key={project.name} data-project={project.name}>
          <div className="b-also-media" aria-hidden="true">
            {project.image ? <img src={project.image.src} alt="" loading="lazy" /> : project.code ? <code>{project.code}</code> : <span>@{project.name}</span>}
          </div>
          <div>
            <p className="b-meta">{project.number && <AppNumber number={project.number} lang={lang} />}{project.meta[lang]}</p>
            <h4><a href={project.link} target="_blank" rel="noreferrer" aria-label={project.linkLabel[lang]}>{project.name}<ArrowUpRight size={18} aria-hidden="true" /></a></h4>
          </div>
          <p>{project.body[lang]}</p>
        </li>)}
      </ul>
    </div>}
  </section>
}
