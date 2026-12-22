import { expect, test, type Page } from '@playwright/test'
import { moveFor } from '../src/city/requests'

/** Opens the homepage and waits until the city stands, or until the page has decided to go without it. */
async function openCity(page: Page, path = '/', ready = 'city') {
  await page.goto(path)
  await expect(page.locator('.city')).toHaveAttribute('data-ready', ready, { timeout: 40_000 })
  await page.evaluate(() => document.fonts.ready)
}
async function ask(page: Page, words: string) {
  await page.locator('.c-field input').fill(words)
  await page.locator('.c-field input').press('Enter')
}
const calm = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' })

test('requests in both languages reach the right place', () => {
  const cases: [string, unknown][] = [
    ['Make it sunset', { act: 'light', to: 'sunset' }], ['Ponlo al atardecer', { act: 'light', to: 'sunset' }], ['what time is it there', { act: 'light', to: 'now' }],
    ['Fly me to El Morro', { act: 'fly', to: 'morro' }], ['Llévame a Santurce', { act: 'fly', to: 'santurce' }], ['Viejo San Juan', { act: 'fly', to: 'oldsanjuan' }],
    ['Show me the iPhone game', { act: 'go', to: 'dink' }], ['Enséñame el juego de iPhone', { act: 'go', to: 'dink' }], ['open publico', { act: 'go', to: 'publico' }],
    ['Show me your projects', { act: 'go', to: 'dink' }], ['what is Lupa?', { act: 'go', to: 'more' }], ['otros proyectos', { act: 'go', to: 'more' }],
    ['How do you ship with agents?', { act: 'go', to: 'ship' }], ['¿Cómo construyes tus apps?', { act: 'go', to: 'ship' }],
    ['where do you work', { act: 'go', to: 'path' }], ['¿Dónde trabajas?', { act: 'go', to: 'path' }], ['I want to hire you', { act: 'go', to: 'hello' }],
    ['copy your email', { act: 'copy' }], ['copia el correo', { act: 'copy' }],
    ['Ponlo en español', { act: 'lang', to: 'es' }], ['Put it in English', { act: 'lang', to: 'en' }],
    ['what is the meaning of life', null], ['constructor', null],
  ]
  for (const [words, move] of cases) expect(moveFor(words), words).toEqual(move)
})

for (const path of ['/', '/es']) {
  test(`every screen fits, and no words sit under the bar (${path})`, async ({ page }) => {
    test.setTimeout(90_000)
    await calm(page)
    await openCity(page, path)
    for (const [width, height] of [[320, 568], [360, 640], [375, 553], [390, 664], [430, 814], [667, 375], [844, 340], [820, 1180], [1024, 768], [1440, 900]]) {
      await page.setViewportSize({ width, height })
      const found = await page.evaluate(async () => {
        const hits: string[] = [], bar = document.querySelector('.c-ask')!, head = document.querySelector('.c-brand')!
        for (const stop of document.querySelectorAll<HTMLElement>('[data-stop]')) {
          scrollTo(0, stop.offsetTop + (stop.id === 'top' ? 0 : (stop.offsetHeight - innerHeight) * .4))
          await new Promise(done => setTimeout(done, 120))
          const under = bar.getBoundingClientRect(), over = head.getBoundingClientRect()
          for (const words of stop.querySelectorAll<HTMLElement>('h2, p, a, button')) {
            const box = words.getBoundingClientRect()
            if (!box.width) continue
            const hidden = (box.bottom > under.top + 1 && box.right > under.left && box.left < under.right) || box.top < over.bottom || box.right > innerWidth + 1
            if (hidden) hits.push(`${stop.id}: ${words.textContent}`)
          }
        }
        const lastButton = document.querySelector('.c-acts')!.getBoundingClientRect(), footer = document.querySelector('.c-end footer p')!.getBoundingClientRect()
        return { hits, sideways: document.documentElement.scrollWidth - innerWidth, overlap: footer.top < lastButton.bottom + 8 }
      })
      expect(found, `${path} at ${width}x${height}`).toEqual({ hits: [], sideways: 0, overlap: false })
    }
  })
}

test('the agent opens a project, changes the language in place, and says so when it is lost', async ({ page }) => {
  await calm(page)
  await openCity(page)
  await ask(page, 'open Intent')
  await expect(page.locator('.c-say')).toHaveText('Intent. You’re using the same idea now.')
  await expect(page.locator('#intent h2')).toBeInViewport()

  const place = await page.evaluate(() => {
    document.querySelector<HTMLCanvasElement>('.c-scene canvas')!.dataset.first = 'yes'
    return scrollY
  })
  await ask(page, 'Ponlo en español')
  await expect(page).toHaveURL(/\/es$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.locator('.c-say')).toHaveText('Ya está en español.')
  await expect(page.locator('#intent .c-btn')).toHaveText('Abrir Intent')
  // The same city keeps running, and the reader keeps their place.
  await expect(page.locator('.c-scene canvas')).toHaveAttribute('data-first', 'yes')
  expect(Math.abs(await page.evaluate(() => scrollY) - place)).toBeLessThan(200)

  await ask(page, 'zzz')
  await expect(page.locator('.c-say')).toContainText('Prueba con un lugar de San Juan')
})

test('dragging the sky moves the sun', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chrome', 'uses a mouse')
  await calm(page)
  await openCity(page)
  const clock = page.locator('.c-clock b'), before = await clock.textContent()
  await page.mouse.move(500, 420)
  await page.mouse.down()
  await page.mouse.move(900, 425, { steps: 5 })
  await page.mouse.up()
  await expect(clock).not.toHaveText(before!)
})

test('the release gate replays the build it blocked', async ({ page }) => {
  await calm(page)
  await openCity(page)
  await page.locator('.c-gate-foot button').click()
  await expect(page.locator('.c-gate .is-blocked')).toContainText('onboarding flows')
  await expect(page.locator('.c-gate-foot p')).toContainText('one onboarding check still expected the coins')
  await expect(page.locator('.c-gate-foot p')).toHaveText('The agent wrote the change. The gate caught what it forgot.', { timeout: 8000 })
  await expect(page.locator('.c-gate .is-pass')).toHaveCount(5)
})

test('without WebGL the page still reads, plays its clips and takes requests', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return /webgl/.test(type) ? null : Reflect.apply(original, this, [type, ...rest])
    } as typeof original
  })
  await calm(page)
  await openCity(page, '/', 'flat')
  await expect(page.locator('h1')).toBeInViewport()
  await expect(page.locator('.c-project video')).toHaveCount(4)
  for (const clip of await page.locator('.c-project video').all()) {
    await expect(clip).toHaveAttribute('playsinline', '')
    await expect(clip).toHaveAttribute('poster', /\.jpg$/)
  }
  await ask(page, 'open Helm')
  await expect(page.locator('#helm h2')).toBeInViewport()
  await ask(page, 'fly me to Condado')
  await expect(page.locator('.c-say')).toContainText('The 3D map can’t run in this browser')
  await expect(page.locator('.c-chips button')).toHaveText(['Show me the iPhone game', 'Ponlo en español'])
  // The clip never covers the words, and neither ends up under the bar.
  for (const [width, height] of [[375, 553], [390, 664], [667, 375], [844, 340], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    const covered = await page.evaluate(async () => {
      const bad: string[] = []
      for (const project of document.querySelectorAll<HTMLElement>('.c-project')) {
        scrollTo(0, project.offsetTop + (project.offsetHeight - innerHeight) * .4)
        await new Promise(done => setTimeout(done, 100))
        const words = project.querySelector('.c-cap')!.getBoundingClientRect(), clip = project.querySelector('video')!.getBoundingClientRect(), bar = document.querySelector('.c-field')!.getBoundingClientRect()
        const apart = clip.bottom <= words.top || clip.left >= words.right
        if (!apart || clip.height < 90 || words.top < 60 || (words.bottom > bar.top && words.right > bar.left)) bad.push(project.id)
      }
      return bad
    })
    expect(covered, `${width}x${height}`).toEqual([])
  }
})

test('project clips play only while their screen is in view, and follow live reduced-motion changes', async ({ page }) => {
  test.setTimeout(120_000)
  // The clips are pictures on the city's screens and never join the document, so keep each one as the page makes it.
  await page.addInitScript(() => {
    const clips: HTMLVideoElement[] = [], create = document.createElement
    Object.assign(window, { clips })
    document.createElement = function (this: Document, ...args: Parameters<typeof create>) {
      const element = Reflect.apply(create, this, args)
      if (element instanceof HTMLVideoElement) clips.push(element)
      return element
    } as typeof create
  })
  const playing = () => page.evaluate(() => (window as typeof window & { clips: HTMLVideoElement[] }).clips
    .filter(clip => !clip.paused).map(clip => new URL(clip.src).pathname))
  const moving = () => page.evaluate(() => (window as typeof window & { clips: HTMLVideoElement[] }).clips.some(clip => !clip.paused && clip.currentTime > 0))
  const show = (id: string) => page.locator(`#${id}`).evaluate((section: HTMLElement) => scrollTo(0, section.offsetTop + (section.offsetHeight - innerHeight) * .4))
  await calm(page)
  await openCity(page)
  expect(await playing()).toEqual([])
  await show('dink')
  await page.waitForTimeout(1000)
  expect(await playing()).toEqual([])
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(playing, { timeout: 40_000 }).toEqual(['/demos/dinkclub.mp4'])
  await expect.poll(moving, { timeout: 15_000 }).toBe(true)
  expect(await page.evaluate(() => (window as typeof window & { clips: HTMLVideoElement[] }).clips.every(clip => clip.muted && clip.playsInline))).toBe(true)
  await show('helm')
  await expect.poll(playing).toEqual(['/demos/helm.mp4'])
  await show('path')
  await expect.poll(playing).toEqual([])
  await show('helm')
  await expect.poll(playing).toEqual(['/demos/helm.mp4'])
  await calm(page)
  await expect.poll(playing).toEqual([])
})

test('links shared from earlier homepages still land in the right place', async ({ page }) => {
  await calm(page)
  for (const [link, section] of [['/#about', '#path'], ['/es#contact', '#hello'], ['/?view=work', '#dink']]) {
    await openCity(page, link)
    await expect(page.locator(`${section} h2`), link).toBeInViewport()
  }
  await page.goto('/es/?view=writing')
  await expect(page).toHaveURL(/\/es\/writing$/)
  await page.goto('/es/lab/city')
  await expect(page).toHaveURL(/\/es$/)
})

test('motion can be turned off and on again, and the apps are one link away', async ({ page }) => {
  await openCity(page)
  const root = page.locator('.city'), motion = page.locator('.c-end footer button')
  await motion.click()
  await expect(root).toHaveAttribute('data-reduced', 'true')
  await expect(root).toHaveAttribute('data-ready', 'city', { timeout: 40_000 })
  await expect(page.locator('.c-scene canvas')).toHaveCount(1)
  await page.reload()
  await expect(root).toHaveAttribute('data-reduced', 'true')
  await motion.click()
  await expect(root).not.toHaveAttribute('data-reduced')
  await page.locator('.c-end footer a', { hasText: 'iPhone apps' }).click()
  await expect(page).toHaveURL(/\/apps(#\d)?$/)
  await expect(page.locator('html')).not.toHaveClass(/city-route/)
})

test('leaving hands the site back its own look, and the map credit stays on the page', async ({ page }) => {
  await calm(page)
  await openCity(page)
  await expect(page.locator('.c-end footer')).toContainText('OpenStreetMap contributors')
  await expect(page.locator('.c-end footer')).toContainText('Overture Maps Foundation')
  await page.locator('.c-end footer a', { hasText: 'Ship Notes' }).click()
  await expect(page).toHaveURL(/\/writing$/)
  await expect(page.locator('html')).toHaveClass(/(^| )light( |$)/)
  await expect(page.locator('html')).not.toHaveClass(/city-route/)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f5f4ed')
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--top'))).toBe('')
})
