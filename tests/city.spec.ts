import { expect, test, type Page } from '@playwright/test'
import { moveFor } from '../src/city/requests'

/** Opens the test homepage and waits until the city stands, or until the page has decided to go without it. */
async function openCity(page: Page, path = '/lab/city', ready = 'city') {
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

test('every screen fits, and no words sit under the bar, in both languages', async ({ page }) => {
  test.setTimeout(120_000)
  await calm(page)
  for (const path of ['/lab/city', '/es/lab/city']) {
    await openCity(page, path)
    for (const [width, height] of [[360, 640], [375, 553], [390, 664], [430, 814], [820, 1180], [1024, 768], [1440, 900]]) {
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
        return { hits, sideways: document.documentElement.scrollWidth - innerWidth }
      })
      expect(found, `${path} at ${width}x${height}`).toEqual({ hits: [], sideways: 0 })
    }
  }
})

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
  await expect(page).toHaveURL(/\/es\/lab\/city$/)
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
  await openCity(page, '/lab/city', 'flat')
  await expect(page.locator('h1')).toBeInViewport()
  await expect(page.locator('.c-project video')).toHaveCount(4)
  await ask(page, 'open Helm')
  await expect(page.locator('#helm h2')).toBeInViewport()
  await ask(page, 'fly me to Condado')
  await expect(page.locator('.c-say')).toContainText('Try a place in San Juan')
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
