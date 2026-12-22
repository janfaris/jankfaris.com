import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { postsEs } from './posts.es'

const withoutLanguage = (pathname: string) => pathname.replace(/^\/es(?=\/|$)/, '') || '/'

// The homepage and app players use local fonts. Keep the editorial stylesheet
// out of their first paint so the dial has a stable hit area from the start.
export function RouteAssets() {
  const { pathname } = useLocation()
  const route = withoutLanguage(pathname.replace(/\/$/, ''))
  if (route === '/lab/bahia') {
    return <link rel="preload" as="image" href="/bahia/san-juan.webp" fetchPriority="high" />
  }
  if (route === '/apps' || route === '/apps/classic' || route === '/lab/player' || route === '/') return null
  return <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,300..700;1,8..60,300..700&family=Archivo:wght@400..600&display=swap" />
}

// These pages switch EN/ES in place, keeping the reader's position.
const SWITCHES_IN_PLACE = new Set(['/', '/lab/bahia'])

export function ScrollToTop() {
  const { pathname } = useLocation()
  const previous = useRef(pathname)

  useEffect(() => {
    const from = previous.current
    previous.current = pathname
    const page = withoutLanguage(pathname)
    if (from !== pathname && withoutLanguage(from) === page && SWITCHES_IN_PLACE.has(page)) return
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])

  return null
}

export function RouteMeta({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  useEffect(() => {
    document.title = title
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  }, [description, title])

  return children
}

const SITE = 'https://www.janfaris.com'
// Routes that exist in both languages (Ship Notes only where a translation exists).
const BILINGUAL = new Set(['/', '/writing', '/resume', '/ai-readiness', '/apps', '/apps/classic', ...postsEs.map(post => `/writing/${post.slug}`)])

function setLink(selector: string, attributes: Record<string, string>) {
  let link = document.head.querySelector<HTMLLinkElement>(selector)
  if (!link) {
    link = document.createElement('link')
    document.head.appendChild(link)
  }
  for (const [name, value] of Object.entries(attributes)) link.setAttribute(name, value)
}

/**
 * The HTML shell ships the homepage's canonical; this keeps canonical, og:url,
 * and hreflang pointing at the page actually being viewed.
 */
export function CanonicalSync() {
  const { pathname } = useLocation()

  useEffect(() => {
    const path = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')
    const url = SITE + path
    setLink('link[rel="canonical"]', { rel: 'canonical', href: url })
    document.head.querySelector('meta[property="og:url"]')?.setAttribute('content', url)
    const english = withoutLanguage(path)
    const alternates = document.head.querySelectorAll('link[rel="alternate"][hreflang]')
    if (!BILINGUAL.has(english)) {
      alternates.forEach(link => link.remove())
      return
    }
    const spanish = english === '/' ? '/es' : `/es${english}`
    setLink('link[rel="alternate"][hreflang="en"]', { rel: 'alternate', hreflang: 'en', href: SITE + english })
    setLink('link[rel="alternate"][hreflang="es"]', { rel: 'alternate', hreflang: 'es', href: SITE + spanish })
    setLink('link[rel="alternate"][hreflang="x-default"]', { rel: 'alternate', hreflang: 'x-default', href: SITE + english })
  }, [pathname])

  return null
}
