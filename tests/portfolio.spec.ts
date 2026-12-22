import { test, expect, type Page } from '@playwright/test'

// The résumé, with the Orbit sculpture (src/HeroField.tsx) as its backdrop, and what it shares with the homepage.
async function ready(page: Page, path = '/resume') {
  await page.goto(path)
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-state', 'ready')
  await page.evaluate(() => document.fonts.ready)
}

// Observe real GPU submissions. Cropped screenshots also capture fixed UI and
// compositor scrolling, which can change while the sculpture is fully paused.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const state = window as typeof window & { sculptureDraws: number }
    state.sculptureDraws = 0
    const drawArrays = WebGL2RenderingContext.prototype.drawArrays
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      if (this.canvas instanceof HTMLCanvasElement && this.canvas.classList.contains('hero-field-canvas')) state.sculptureDraws++
      return drawArrays.apply(this, args)
    }
  })
})

async function renderedFrames(page: Page) {
  return page.evaluate(() => (window as typeof window & { sculptureDraws: number }).sculptureDraws)
}

test('current role is consistent in both languages and resumes', async ({ page }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of ['/', '/es', '/resume', '/es/resume']) {
    if (path.endsWith('resume')) await ready(page, path)
    else {
      await page.goto(path)
      await expect(page.locator('.city')).toHaveAttribute('data-ready', 'city', { timeout: 40_000 })
    }
    const content = await page.locator('body').innerText()
    expect(content).toContain('Cencora')
    expect(content).toContain('Lead AI Engineer')
    expect(content).not.toMatch(/open to (work|remote roles)|looking for (my |the )?next full-time|buscando mi próximo|contrátame|disponible para roles/i)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  }
})

test('Orbit starts automatically and continues without playback controls', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await ready(page)
  await page.locator('.sculpture-stage').scrollIntoViewIfNeeded()
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-motion', 'running')
  await expect(page.locator('.hero-field button')).toHaveCount(0)
  const orbit = await renderedFrames(page)
  expect(orbit).toBeGreaterThan(0)
  await expect.poll(() => renderedFrames(page)).toBeGreaterThan(orbit + 10)
  expect(errors).toEqual([])
})

test('reduced motion keeps gentle rotation and reacts to preference changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await ready(page)
  await page.locator('.sculpture-stage').scrollIntoViewIfNeeded()
  await expect(page.locator('.hero-field button')).toHaveCount(0)
  const before = await renderedFrames(page)
  expect(before).toBeGreaterThan(0)
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-motion-mode', 'gentle')
  await expect.poll(() => renderedFrames(page)).toBeGreaterThan(before)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-motion', 'running')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-motion', 'running')
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-motion-mode', 'gentle')
})

test('suspends offscreen and does not restart offscreen on tab return', async ({ page }) => {
  await ready(page)
  await page.locator('.footer').scrollIntoViewIfNeeded()
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-motion', 'paused')
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-motion', 'paused')
  await page.locator('.sculpture-stage').scrollIntoViewIfNeeded()
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-motion', 'running')
})

test('restores the actual WebGL context and automatically resumes', async ({ page }) => {
  await ready(page)
  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('.hero-field-canvas')!
    const gl = canvas.getContext('webgl2')!
    const extension = gl.getExtension('WEBGL_lose_context')!
    extension.loseContext()
    // Retain the extension across loss. Querying a lost context returns null.
    setTimeout(() => extension.restoreContext(), 450)
  })
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-state', 'fallback')
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-state', 'ready')
  await page.locator('.sculpture-stage').scrollIntoViewIfNeeded()
  const before = await renderedFrames(page)
  await expect.poll(() => renderedFrames(page)).toBeGreaterThan(before)
})

test('WebGL unavailable keeps readable content, art, and navigation', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (...args: Parameters<typeof original>) {
      if (String(args[0]).startsWith('webgl')) return null
      return original.apply(this, args)
    } as typeof original
  })
  await page.goto('/')
  await expect(page.locator('.city')).toHaveAttribute('data-ready', 'flat')
  await page.getByRole('link', { name: 'Résumé' }).click()
  await expect(page).toHaveURL(/\/resume$/)
  await expect(page.getByRole('heading', { name: 'Jan Faris' })).toBeVisible()
  await expect(page.locator('.sculpture-stage')).toHaveAttribute('data-state', 'fallback')
  await expect(page.locator('.sculpture-fallback')).toBeVisible()
  await expect(page.locator('.sculpture-fallback ellipse')).toHaveCount(22)
  await page.getByRole('link', { name: 'ES', exact: true }).click()
  await expect(page).toHaveURL(/\/es\/resume$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.getByRole('heading', { name: 'Jan Faris' })).toBeVisible()
  await expect(page.locator('.sculpture-fallback')).toBeVisible()
})

test('portrait, landscape, narrow phones, and both themes retain artwork and readable layout', async ({ page }) => {
  await ready(page)
  for (const [width, height] of [[320, 740], [390, 844], [844, 390], [768, 1024], [1440, 1000]]) {
    await page.setViewportSize({ width, height })
    for (const theme of ['dark', 'light']) {
      await page.evaluate(theme => {
        document.documentElement.classList.toggle('light', theme === 'light')
      }, theme)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      const stage = await page.locator('.sculpture-stage').boundingBox()
      const summary = await page.locator('.resume-summary').boundingBox()
      expect(stage).toBeTruthy()
      expect(summary).toBeTruthy()
      // The sculpture runs behind these words on purpose, so what matters is that nothing of it is painted over them.
      const unreadable = await page.evaluate(() => {
        const art = document.querySelector<HTMLElement>('.hero-field')!
        art.style.pointerEvents = 'auto' // elementFromPoint skips what the pointer skips, and the sculpture is one of those
        const words = [...document.querySelectorAll<HTMLElement>('.resume-head > :not(.hero-field)')]
        const bad = words.filter(element => {
          element.scrollIntoView({ block: 'center', behavior: 'instant' })
          const box = element.getBoundingClientRect()
          const onTop = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
          return box.x < 0 || box.right > innerWidth || !element.contains(onTop)
        })
        art.style.pointerEvents = ''
        return { words: words.length, bad: bad.map(element => element.className) }
      })
      expect(unreadable, JSON.stringify({ width, height, theme, stage, summary })).toEqual({ words: 6, bad: [] })
    }
  }
})

test('touch passes through the sculpture and scroll remains native', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Touch interaction only')
  await ready(page)
  // Wherever a finger lands on the sculpture, between the words too, it reaches the résumé and never the art.
  const landed = await page.locator('.sculpture-stage').evaluate(stage => {
    const box = stage.getBoundingClientRect(), hits = new Set<Element>()
    for (let x = 5; x < innerWidth; x += 20) {
      for (let y = Math.max(5, box.top); y < Math.min(innerHeight, box.bottom); y += 20) hits.add(document.elementFromPoint(x, y)!)
    }
    const onArt = [...hits].some(target => target.closest('.hero-field'))
    const blocksScroll = [...hits].some(target => {
      for (let element: Element | null = target; element; element = element.parentElement) {
        if (!/auto|manipulation|pan-y/.test(getComputedStyle(element).touchAction)) return true
      }
      return false
    })
    return { onArt, blocksScroll }
  })
  expect(landed).toEqual({ onArt: false, blocksScroll: false })
  expect(await page.locator('.sculpture-stage').evaluate(el => getComputedStyle(el).touchAction)).toBe('pan-y pinch-zoom')
  const cancelled = await page.locator('.sculpture-stage').evaluate(el => !el.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch', clientX: 160, clientY: 410, bubbles: true, cancelable: true })))
  expect(cancelled).toBe(false)
  // The way back home sits on top of the sculpture.
  await page.locator('.resume-back').tap()
  await expect(page).toHaveURL('/')
  await expect(page.locator('.city')).toBeVisible()
})
