import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import './index.css'
import Writing from './Writing.tsx'
import Post from './Post.tsx'
import WritingEs from './WritingEs.tsx'
import PostEs from './PostEs.tsx'
import Resume from './Resume.tsx'
import AiReadiness from './AiReadiness.tsx'
import { CanonicalSync, RouteAssets, RouteMeta, ScrollToTop } from './RouteUtilities.tsx'

const ThreeLab = lazy(() => import('./three-lab/ThreeLab.tsx'))
const IslandExperience = lazy(() => import('./three-lab/IslandExperience.tsx'))
const BahiaPage = lazy(() => import('./bahia/BahiaPage.tsx'))
const AppPlayer = lazy(() => import('./apps/player/AppPlayer.tsx'))
const DialMap = lazy(() => import('./apps/DialMap.tsx'))
const CityPage = lazy(() => import('./city/CityPage.tsx'))
const bayFallback = <div style={{ minHeight: '100svh', background: '#02060c' }} />
const cityFallback = <div style={{ minHeight: '100svh', background: '#050845' }} />

const storedTheme = localStorage.getItem('theme')
// The homepage and the app players are dark-only; index.html marks them before the first paint.
const page = document.documentElement.classList
page.toggle('light', !page.contains('city-route') && !page.contains('bahia-route') && storedTheme !== 'dark')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <RouteAssets />
      <ScrollToTop />
      <CanonicalSync />
      <Routes>
        <Route path="/lab/player" element={<Navigate to={'/apps' + window.location.hash} replace />} />
        <Route path="/es/lab/player" element={<Navigate to={'/es/apps' + window.location.hash} replace />} />
        <Route path="/lab/island" element={<Suspense fallback={<p style={{ padding: 40 }}>Opening the island…</p>}><IslandExperience /></Suspense>} />
        <Route path="/lab/three" element={<Suspense fallback={<p style={{ padding: 40 }}>Loading motion studies…</p>}><ThreeLab /></Suspense>} />
        {/* The homepage before this one, kept to look at. */}
        <Route path="/lab/bahia" element={<Suspense fallback={bayFallback}><BahiaPage lang="en" /></Suspense>} />
        <Route path="/es/lab/bahia" element={<Suspense fallback={bayFallback}><BahiaPage lang="es" /></Suspense>} />
        <Route path="/" element={<Suspense fallback={cityFallback}><CityPage lang="en" /></Suspense>} />
        <Route path="/es" element={<Suspense fallback={cityFallback}><CityPage lang="es" /></Suspense>} />
        <Route path="/apps" element={<Suspense fallback={bayFallback}><AppPlayer lang="en" /></Suspense>} />
        <Route path="/es/apps" element={<Suspense fallback={bayFallback}><AppPlayer lang="es" /></Suspense>} />
        <Route path="/apps/classic" element={<Suspense fallback={bayFallback}><DialMap lang="en" /></Suspense>} />
        <Route path="/es/apps/classic" element={<Suspense fallback={bayFallback}><DialMap lang="es" /></Suspense>} />
        {['/next', '/lab/city'].map(path => <Route key={path} path={path} element={<Navigate to="/" replace />} />)}
        {['/es/next', '/es/lab/city'].map(path => <Route key={path} path={path} element={<Navigate to="/es" replace />} />)}
        <Route path="/writing" element={
          <RouteMeta
            title="Ship Notes — Jan Faris"
            description="Numbered field notes on AI products, developer tools, and Spanish-first software from production."
          >
            <Writing />
          </RouteMeta>
        } />
        <Route path="/writing/:slug" element={<Post />} />
        <Route path="/es/writing" element={
          <RouteMeta
            title="Ship Notes — Jan Faris"
            description="Notas numeradas sobre productos de IA, herramientas para developers y software en español."
          >
            <WritingEs />
          </RouteMeta>
        } />
        <Route path="/es/writing/:slug" element={<PostEs />} />
        <Route path="/ai-readiness" element={
          <RouteMeta
            title="Should This Be AI? — Jan Faris"
            description="Answer ten production questions and get a clear recommendation: validate, prototype, pilot, or plan production."
          >
            <AiReadiness />
          </RouteMeta>
        } />
        <Route path="/es/ai-readiness" element={
          <RouteMeta
            title="¿Esto debería usar IA? — Jan Faris"
            description="Contesta diez preguntas de producción y recibe una recomendación clara: valida, prototipa, haz un piloto o planifica producción."
          >
            <AiReadiness lang="es" />
          </RouteMeta>
        } />
        <Route path="/resume" element={<Resume lang="en" />} />
        <Route path="/es/resume" element={<Resume lang="es" />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
