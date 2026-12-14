import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react'
import type { Lang } from '../content'
import { clips, copy } from './copy'
import { gsap } from './gsap'

type ReelProps = {
  lang: Lang
  start: number
  source: HTMLButtonElement
  reduced: boolean
  onDismiss: () => void
}

// Fit the player's actual picture to the thumbnail, cropping out the panel
// above and below the screen until it expands. Uses the panel's live bounds
// on the return trip too, in case the viewport or video changed.
function thumbnailPose(dialog: HTMLDialogElement, source: HTMLElement) {
  const from = (source.querySelector('.b-thumb') ?? source).getBoundingClientRect()
  const to = dialog.querySelector('.b-reel-screen')!.getBoundingClientRect()
  const panel = dialog.getBoundingClientRect()
  if (!from.width || !to.width || from.bottom < 0 || from.top > innerHeight) {
    return { opacity: 0, scale: .94 }
  }
  const sx = from.width / to.width, sy = from.height / to.height
  const top = to.top - panel.top, bottom = panel.bottom - to.bottom
  return {
    transformOrigin: '0 0',
    x: from.left - panel.left - (to.left - panel.left) * sx,
    y: from.top - panel.top - top * sy,
    scaleX: sx, scaleY: sy,
    clipPath: `inset(${Math.max(0, top)}px 0px ${Math.max(0, bottom)}px 0px round 16px)`,
  }
}

export function ProjectReel({ lang, start, source, reduced, onDismiss }: ReelProps) {
  const t = copy[lang].hero
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(start)
  const [failed, setFailed] = useState(false)
  const direction = useRef(0)
  const transition = useRef<gsap.core.Tween | null>(null)
  const project = clips[index]
  const go = (by: number) => {
    if (dialog.current?.classList.contains('is-closing')) return
    direction.current = by
    setFailed(false)
    setIndex(previous => (previous + by + clips.length) % clips.length)
  }

  useLayoutEffect(() => {
    const el = dialog.current!
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    el.showModal()
    return () => {
      transition.current?.kill()
      el.close()
      document.body.style.overflow = overflow
      if (source.isConnected) source.focus({ preventScroll: true })
    }
  }, [source])

  useLayoutEffect(() => {
    const el = dialog.current!
    if (reduced || el.classList.contains('is-closing')) return
    const open = gsap.from(el, {
      ...thumbnailPose(el, source), duration: .49, ease: 'power3.out',
      clearProps: 'transform,transformOrigin,clipPath,opacity',
    })
    transition.current = open
    return () => { open.revert() }
  }, [source, reduced])

  useLayoutEffect(() => {
    const player = dialog.current?.querySelector('video')
    if (!player || reduced || !direction.current) return
    const slide = gsap.from(player, {
      xPercent: direction.current * 12, opacity: 0, duration: .29, ease: 'power3.out',
      clearProps: 'transform,opacity',
    })
    return () => { slide.revert() }
  }, [index, reduced])

  const dismiss = () => {
    const el = dialog.current!
    if (el.classList.contains('is-closing')) return
    if (reduced) { onDismiss(); return }
    el.classList.add('is-closing')
    el.querySelector('video')?.pause()
    const open = transition.current
    if (open?.isActive()) {
      open.eventCallback('onReverseComplete', onDismiss)
      open.timeScale(1.5).reverse()
      return
    }
    transition.current = gsap.to(el, {
      ...thumbnailPose(el, source), opacity: .25, duration: .32,
      ease: 'power2.inOut', onComplete: onDismiss,
    })
  }

  return <dialog className="b-reel" ref={dialog} aria-labelledby="b-reel-name"
    onCancel={event => { event.preventDefault(); dismiss() }}
    onClick={event => { if (event.target === event.currentTarget) dismiss() }}
    onKeyDown={event => {
      if (event.target instanceof HTMLVideoElement) return
      if (event.key === 'ArrowLeft') go(-1)
      if (event.key === 'ArrowRight') go(1)
    }}>
    <div className="b-reel-inner">
      <header>
        <div aria-live="polite">
          <span className="b-meta">0{index + 1} / 0{clips.length}</span>
          <h2 id="b-reel-name">{project.name}</h2>
        </div>
        <button type="button" aria-label={t.close} onClick={dismiss}><X /></button>
      </header>
      <div className="b-reel-screen">
        {failed ? <p className="b-reel-error" role="alert">{t.unavailable}</p> :
          <video key={project.name} autoPlay muted playsInline controls poster={project.video.poster}
            src={project.video.src} aria-label={project.name + ' demo'}
            onError={() => setFailed(true)}
            onEnded={() => { if (index < clips.length - 1) go(1) }} />}
      </div>
      <div className="b-reel-actions">
        <a className="b-link" href={project.link} target="_blank" rel="noreferrer">{project.linkLabel[lang]}<ArrowUpRight size={17} /></a>
        <button type="button" aria-label={t.back} onClick={() => go(-1)}><ArrowLeft size={21} /></button>
        <button type="button" aria-label={t.next} onClick={() => go(1)}><ArrowRight size={21} /></button>
      </div>
      <p>{project.body[lang]}</p>
      {project.note && <small>{project.note[lang]}</small>}
    </div>
  </dialog>
}
