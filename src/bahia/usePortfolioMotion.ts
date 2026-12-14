import { useLayoutEffect, useRef, type RefObject } from 'react'
import { gsap, ScrollTrigger } from './gsap'

/** All decorative entrances start from usable markup. No scroll lock, pinning
 * or reliance on the animation finishing to make a control clickable. */
export function usePortfolioMotion(main: RefObject<HTMLElement | null>, reduced: boolean) {
  useLayoutEffect(() => {
    const page = main.current
    if (!page || reduced) return
    const ctx = gsap.context(() => {
      if (window.scrollY < 50 && !window.location.hash) {
        const title = gsap.timeline({ defaults: { ease: 'power3.out', clearProps: 'transform,opacity,transformOrigin' } })
        title.from('.b-location', { y: 14, opacity: 0, duration: .45 })
          .from('.b-letter', {
            rotationX: -68, rotationZ: 7, yPercent: 52, opacity: 0,
            transformOrigin: '50% 100%', duration: .83, stagger: .043,
          }, .035)
          .from('.b-hero-sub', { opacity: 0, y: 18, duration: .53 }, .32)
          .from('.b-ctas', { opacity: 0, y: 15, duration: .5 }, .39)
      }
      const hero = page.querySelector<HTMLElement>('.b-hero')!
      // The title lifts faster than the shoreline as the viewer leaves the bay.
      gsap.to('.b-hero-copy', {
        yPercent: -26, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
      })
      for (const heading of page.querySelectorAll('.b-section-head, .b-isla-copy, .b-path-title, .b-contact-title, .b-also-title')) {
        gsap.from(heading, {
          y: 46, rotationX: -22, transformPerspective: 850, transformOrigin: 'left bottom', opacity: .2,
          ease: 'power3.out', duration: .79, clearProps: 'transform,transformOrigin,opacity',
          scrollTrigger: { trigger: heading, start: 'top 98%', once: true },
        })
      }
      for (const row of page.querySelectorAll('.b-note-list > li')) {
        gsap.from(row, {
          y: 22, x: -14, opacity: .42, ease: 'power3.out', duration: .59, clearProps: 'transform,opacity',
          scrollTrigger: { trigger: row, start: 'top 96%', once: true },
        })
      }
    }, page)
    // Filters, native details and both languages change positions below the work.
    const observer = new ResizeObserver(() => ScrollTrigger.refresh())
    observer.observe(page)
    return () => {
      observer.disconnect()
      ctx.revert()
    }
  }, [main, reduced])
}

const cards = '.b-panel, .b-also li'
const inFrame = (rect: DOMRect) => rect.bottom > 0 && rect.top < window.innerHeight

/** Record visible cards before React changes the filter. On the next layout,
 * surviving cards travel from their old places and new ones unfold in order. */
export function useGalleryMotion(root: RefObject<HTMLElement | null>, reduced: boolean, group: string) {
  const prior = useRef(new Map<string, DOMRect>())
  const remember = () => {
    if (reduced || !root.current) return
    for (const item of root.current.querySelectorAll<HTMLElement>(cards)) {
      const box = item.getBoundingClientRect()
      if (inFrame(box)) prior.current.set(item.dataset.project!, box)
    }
  }
  useLayoutEffect(() => {
    const section = root.current
    if (!section || reduced) return
    const start = prior.current
    const ctx = gsap.context(() => {
      const nodes = section.querySelectorAll<HTMLElement>(cards)
      let delay = 0
      for (const node of nodes) {
        const box = node.getBoundingClientRect()
        const from = start.get(node.dataset.project!)
        if (from && inFrame(box)) {
          gsap.from(node, {
            x: from.x - box.x, y: from.y - box.y, scale: from.width / box.width, transformOrigin: 'top left',
            duration: .43, ease: 'power3.out', clearProps: 'transform,transformOrigin',
          })
        } else if (box.bottom > 0) {
          const entering = inFrame(box)
          const side = box.left + box.width / 2 < innerWidth / 2 ? 1 : -1
          gsap.from(node, {
            y: entering ? 38 : 76, scale: .93, rotationX: 9, rotationZ: side * 1.4,
            transformPerspective: 1050, transformOrigin: '50% 80%', opacity: .24,
            duration: entering ? .48 : .78, delay: entering ? delay : 0,
            ease: 'power3.out', clearProps: 'transform,transformOrigin,opacity',
            scrollTrigger: entering ? undefined : { trigger: node, start: 'top 99%', once: true },
          })
          if (entering) delay += .045
        }
      }
    }, section)
    start.clear()
    return () => ctx.revert()
  }, [root, reduced, group])
  return remember
}

/** Tilt from a stable, untransformed wrapper. The light and play control have
 * separate inertia, so they catch up to the frame as it settles. */
export function useParallax(plane: RefObject<HTMLDivElement | null>, reduced: boolean) {
  useLayoutEffect(() => {
    const host = plane.current
    if (!host || reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const frame = host.querySelector<HTMLElement>('.b-frame')!
    const gloss = host.querySelector<HTMLElement>('.b-gloss')!
    const play = host.querySelector<HTMLElement>('.b-video span')
    const ctx = gsap.context(() => {
      const follow = (el: Element, prop: string, duration: number) => gsap.quickTo(el, prop, { duration, ease: 'power3.out' })
      const rx = follow(frame, 'rotationX', .52), ry = follow(frame, 'rotationY', .52)
      const gx = follow(gloss, 'x', .36), gy = follow(gloss, 'y', .36)
      const px = play && follow(play, 'x', .44), py = play && follow(play, 'y', .44)
      const move = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return
        const box = host.getBoundingClientRect()
        const x = (event.clientX - box.x) / box.width - .5
        const y = (event.clientY - box.y) / box.height - .5
        rx(-8 * y)
        ry(9 * x)
        gx(box.width * x)
        gy(box.height * y)
        px?.((x * .74 + .4) * box.width)
        py?.((y * .68 + .335) * box.height)
      }
      const leave = () => {
        rx(0); ry(0); gx(0); gy(0); px?.(0); py?.(0)
      }
      host.addEventListener('pointermove', move, { passive: true })
      host.addEventListener('pointerleave', leave)
      return () => {
        host.removeEventListener('pointermove', move)
        host.removeEventListener('pointerleave', leave)
      }
    }, host)
    return () => ctx.revert()
  }, [plane, reduced])
}
