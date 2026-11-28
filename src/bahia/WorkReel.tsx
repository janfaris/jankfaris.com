import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowUpRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Lang } from '../content'
import { alsoShipped, copy, featured, type FeaturedProject, type NotchLine } from './copy'
import { gsap, ScrollTrigger } from './gsap'
import { Scramble } from './Scramble'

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

/** A drawn desktop; the Mac and the phone show the same one, so a spot on one maps to the other. */
function HelmDesk() {
  return <>
    <div className="b-helm-menubar"><i /><i /><i /><i /></div>
    <div className="b-helm-win is-back"><span /><i /><i /><i /></div>
    <div className="b-helm-win is-front"><span /><i /><i /><i /><i /></div>
  </>
}

/** Helm's panel: the Mac streams to the iPhone, a tap there moves the cursor here, then "Hey Helm". */
function HelmMirror({ say, label }: { say: string; label: string }) {
  return <div className="b-helm" role="img" aria-label={label}>
    <div className="b-helm-mac" aria-hidden="true">
      <div className="b-helm-screen"><HelmDesk /><span className="b-helm-cursor" /></div>
      <span className="b-helm-stand" />
    </div>
    <div className="b-helm-phone" aria-hidden="true">
      <div className="b-helm-screen"><HelmDesk /><span className="b-helm-tap" /></div>
    </div>
    <p className="b-helm-say" aria-hidden="true"><span className="b-wave"><i /><i /><i /><i /><i /></span>{say}</p>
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

function Panel({ project, lang, reduced }: { project: FeaturedProject; lang: Lang; reduced: boolean }) {
  const t = copy[lang]
  const tint = project.tint ? { '--tint': project.tint } as CSSProperties : undefined
  return <article className={`b-panel${project.video ? '' : ' b-panel-diagram'}${project.tint ? ' has-tint' : ''}`} style={tint}>
    <h3 className="b-panel-name">{project.name}</h3>
    <div className="b-frame">
      {project.video
        ? <video className="b-video" src={project.video.src} poster={project.video.poster} muted loop playsInline preload="none" aria-label={`${project.name} demo`} />
        : project.notch
          ? <IntentNotch key={lang} notch={project.notch} lang={lang} reduced={reduced} />
          : project.helm
            ? <HelmMirror say={project.helm.say[lang]} label={t.work.helmLabel} />
            : project.pipeline && <LupaLens steps={project.pipeline[lang]} label={t.work.pipeline} />}
      {project.route && <RouteBoard stops={project.route} />}
    </div>
    <div className="b-panel-info">
      <p className="b-meta">{project.number && <Link className="b-no" to={`${lang === 'es' ? '/es/apps' : '/apps'}#${project.number}`} aria-label={lang === 'es' ? `Nº ${project.number} en el dial de mis apps` : `Nº ${project.number} on the dial of my apps`}>Nº {project.number}</Link>}{project.meta[lang]}</p>
      <p className="b-panel-body">{project.body[lang]}</p>
      {project.note && <p className="b-panel-note">{project.note[lang]}</p>}
      {project.stats && <dl className="b-panel-stats">
        {project.stats.map(stat => <div key={stat.value}><dt>{stat.label[lang]}</dt><dd>{stat.value}</dd></div>)}
      </dl>}
      <p className="b-tech">{project.tech.join(' / ')}</p>
      <a className="b-link" href={project.link} target="_blank" rel="noreferrer">{project.linkLabel[lang]}<ArrowUpRight size={16} strokeWidth={1.75} /></a>
    </div>
  </article>
}

/**
 * Selected work. On wide screens the section becomes a horizontal reel driven
 * by vertical scroll, and each product is revealed through a widening lens.
 * Narrow screens, reduced motion, and no-JS get the same content as a column.
 */
export function WorkReel({ lang, reduced }: { lang: Lang; reduced: boolean }) {
  const t = copy[lang]
  const section = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const root = section.current
    const rail = track.current
    if (!root || !rail) return
    const media = gsap.matchMedia()
    media.add({ wide: '(min-width: 900px)' }, context => {
      const { wide } = context.conditions as Record<string, boolean>
      if (reduced) return
      if (!wide) {
        // Phones get a compositor-only reveal; animating clip-path over video repaints every frame.
        gsap.utils.toArray<HTMLElement>('.b-frame', root).forEach(frame => gsap.fromTo(frame,
          { autoAlpha: .2, scale: .9, y: 48 },
          { autoAlpha: 1, scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: frame, start: 'top 98%', end: 'top 58%', scrub: .5 } }))
        return
      }
      root.classList.add('is-reel')
      const distance = () => Math.max(0, rail.scrollWidth - window.innerWidth)
      const size = () => { root.style.height = `${distance() + window.innerHeight}px` }
      size()
      ScrollTrigger.addEventListener('refreshInit', size)
      const pan = gsap.to(rail, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: .7, invalidateOnRefresh: true },
      })
      gsap.utils.toArray<HTMLElement>('.b-panel', root).forEach(panel => {
        const frame = panel.querySelector('.b-frame')
        const name = panel.querySelector('.b-panel-name')
        if (frame) gsap.fromTo(frame,
          { clipPath: 'circle(8% at 50% 50%)' },
          { clipPath: 'circle(75% at 50% 50%)', ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: pan, start: 'left 96%', end: 'left 32%', scrub: true } })
        if (name) gsap.fromTo(name,
          { xPercent: 14 },
          { xPercent: -8, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: pan, start: 'left right', end: 'right left', scrub: true } })
      })
      return () => {
        ScrollTrigger.removeEventListener('refreshInit', size)
        root.style.height = ''
        root.classList.remove('is-reel')
      }
    })
    return () => media.revert()
  }, [reduced])

  // Demos play only while on screen, and never under reduced motion. Phones
  // decode one at a time: only the most visible demo plays.
  useEffect(() => {
    const root = section.current
    if (!root) return
    const single = window.matchMedia('(max-width: 899px), (pointer: coarse)').matches
    const videos = Array.from(root.querySelectorAll('video'))
    const ratios = new Map<HTMLVideoElement, number>()
    videos.forEach(video => { video.controls = reduced })
    const sync = () => {
      const threshold = single ? .6 : .35
      const best = single ? [...ratios].sort((a, b) => b[1] - a[1])[0]?.[0] : undefined
      for (const video of videos) {
        const ratio = ratios.get(video) ?? 0
        const play = !reduced && ratio >= threshold && (!single || video === best)
        if (play && video.paused) void video.play().catch(() => undefined)
        else if (!play && !video.paused) video.pause()
      }
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => ratios.set(entry.target as HTMLVideoElement, entry.intersectionRatio))
      sync()
    }, { threshold: [0, .35, .6, .8, 1] })
    videos.forEach(video => observer.observe(video))
    return () => observer.disconnect()
  }, [reduced])

  return <section className="b-work" id="work" ref={section} aria-labelledby="b-work-title">
    <div className="b-work-stage">
      <div className="b-track" ref={track}>
        <div className="b-work-intro">
          <h2 className="b-h2" id="b-work-title"><Scramble text={t.work.title} /></h2>
          <p className="b-lede">{t.work.sub}</p>
          <p className="b-numbers">{t.work.numbers} <Link className="b-inline" to={lang === 'es' ? '/es/apps' : '/apps'}>{t.work.dial}</Link></p>
          <dl className="b-proof">
            {t.work.stats.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}
          </dl>
        </div>
        {featured.map(project => <Panel key={project.name} project={project} lang={lang} reduced={reduced} />)}
        <article className="b-panel b-panel-also">
          <h3 className="b-also-title"><Scramble text={t.work.also} /></h3>
          <ul>
            {alsoShipped.map(project => <li key={project.name}>
              <div className="b-also-media" aria-hidden={!project.image && !project.code}>
                {project.image ? <img src={project.image.src} alt={project.image.alt[lang]} loading="lazy" /> : project.code ? <code>{project.code}</code> : <span>@{project.name}</span>}
              </div>
              <div>
                <h4>{project.name}</h4>
                <p className="b-meta">{project.number && <Link className="b-no" to={`${lang === 'es' ? '/es/apps' : '/apps'}#${project.number}`} aria-label={lang === 'es' ? `Nº ${project.number} en el dial de mis apps` : `Nº ${project.number} on the dial of my apps`}>Nº {project.number}</Link>}{project.meta[lang]}</p>
                <p>{project.body[lang]}</p>
                <a className="b-link" href={project.link} target="_blank" rel="noreferrer">{project.linkLabel[lang]}<ArrowUpRight size={15} strokeWidth={1.75} /></a>
              </div>
            </li>)}
          </ul>
        </article>
      </div>
    </div>
  </section>
}
