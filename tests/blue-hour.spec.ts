import { expect, test, type Page } from '@playwright/test'

// The homepage until December 2026, kept at /lab/bahia.
async function openHome(page: Page, path = '/lab/bahia') {
  await page.goto(path)
  await expect(page.locator('.b-name')).toHaveText('Jan Faris')
  await page.evaluate(() => document.fonts.ready)
}

test('the first screen fits on short phones and desktops in both languages', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of ['/lab/bahia', '/es/lab/bahia']) {
    await openHome(page, path)
    await expect(page.locator('.b-hero-sub')).toContainText('Cencora')
    await expect(page.locator('.b-painting img')).toHaveJSProperty('complete', true)
    await expect(page.locator('.b-harbor canvas')).toHaveCount(0)
    for (const [width, height] of [[320, 568], [375, 570], [390, 664], [430, 932], [768, 1024], [1366, 768], [1440, 900]]) {
      await page.setViewportSize({ width, height })
      const dimensions = await page.evaluate(() => {
        const bounds = (q: string) => document.querySelector(q)!.getBoundingClientRect()
        const targets = ['.b-name', '.b-hero-sub', '.b-ctas', '.b-reel-trigger', '.b-hero-foot .b-sound', '.b-brand', '.b-lang', '.b-panel', '.b-also li', '.b-email']
        return {
          excess: document.documentElement.scrollWidth - innerWidth,
          clipped: targets.filter(q => [...document.querySelectorAll(q)].some(el => {
            const b = el.getBoundingClientRect()
            return b.x < -1 || b.right > innerWidth + 1
          })),
          overlap: bounds('.b-reel-trigger').right > bounds('.b-hero-foot .b-sound').left,
          below: bounds('.b-reel-trigger').bottom - innerHeight,
        }
      })
      expect(dimensions, path + ' at ' + width).toMatchObject({ excess: 0, clipped: [], overlap: false })
      expect(dimensions.below, path + ' at ' + width).toBeLessThanOrEqual(1)
    }
  }
})

test('reel plays the selected clip, supports stepping and closes back to its trigger', async ({ page }) => {
  await openHome(page)
  const trigger = page.locator('.b-reel-trigger')
  await trigger.focus()
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading')).toHaveText('Dink Club')
  await expect.poll(() => dialog.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0)
  await dialog.getByRole('button', { name: 'Next project' }).click()
  await expect(dialog.getByRole('heading')).toHaveText('PÚBLICO')
  await expect(dialog.locator('video')).toHaveAttribute('src', '/demos/publico.mp4')
  await dialog.getByRole('button', { name: 'Previous project' }).click()
  await expect(dialog.getByRole('heading')).toHaveText('Dink Club')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(page.locator('body')).not.toHaveCSS('overflow-y', 'hidden')
})

test('work link, filters, build details and app numbers work without horizontal scrolling', async ({ page }) => {
  await openHome(page)
  await page.locator('.b-ctas a').first().click()
  await expect(page.locator('#b-work-title')).toBeInViewport()
  await expect(page.locator('.b-panel')).toHaveCount(7)
  await expect(page.locator('.b-also li')).toHaveCount(5)
  await page.locator('.b-filters').getByText('Open source').click()
  await expect(page.locator('.b-panel')).toHaveCount(1)
  await expect(page.locator('.b-panel h3')).toHaveText('demotape')
  await page.locator('.b-video').click()
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('demotape')
  await page.getByRole('button', { name: 'Close reel' }).click()
  await page.locator('.b-filters').getByText('Games').click()
  await expect(page.locator('.b-panel')).toHaveCount(2)
  await page.locator('.b-panel').last().locator('summary').click()
  await expect(page.getByText('748 km')).toBeVisible()
  await expect(page.locator('.b-panel').last().locator('.b-no')).toHaveAttribute('href', '/apps#4')
  await page.locator('.b-lang').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.locator('.b-panel').last().locator('.b-no')).toHaveAttribute('href', '/es/apps#4')
})

test('menu closes on navigation, and motion follows the system and the local switch', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await openHome(page, '/es/lab/bahia')
  await page.getByRole('button', { name: 'Menú' }).click()
  await page.locator('#b-menu').getByText('Trabajo').click()
  await expect(page.locator('#b-menu')).toHaveCount(0)
  await expect(page.locator('#b-work-title')).toBeInViewport()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.b-harbor canvas')).toHaveCount(0)
  await expect(page.locator('.b-isla-map')).toHaveCount(1)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(page.locator('.b-harbor canvas')).toHaveCount(1)
  await page.locator('.b-motion-switch').click()
  await expect(page.locator('.b-harbor canvas')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.b-motion-switch')).toHaveAttribute('aria-pressed', 'true')
})

test('the light show runs once, can be replayed, and pauses behind the reel', async ({ page }) => {
  await openHome(page)
  const sky = page.locator('.b-night')
  await expect(page.locator('.b-painting canvas')).toHaveAttribute('data-renderer', /webgl2|2d/)
  await expect(sky).toHaveAttribute('data-phase', 'flag', { timeout: 11000 })
  await expect(sky).toHaveAttribute('data-phase', 'signature', { timeout: 9000 })
  await expect(sky).toHaveAttribute('data-phase', 'idle')
  await page.getByRole('button', { name: 'Light the bay' }).click()
  await expect(sky).toHaveAttribute('data-phase', 'meteor')
  await page.locator('.b-reel-trigger').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.waitForTimeout(1350)
  await expect(sky).toHaveAttribute('data-phase', 'meteor')
  await page.keyboard.press('Escape')
  await expect(sky).toHaveAttribute('data-phase', 'burst')
})

test('without WebGL, reduced motion permits only an explicit one-off show', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = new Proxy(original, {
      apply: (getContext, canvas, args) => String(args[0]).startsWith('webgl') ? null : Reflect.apply(getContext, canvas, args),
    })
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openHome(page, '/es/lab/bahia')
  await expect(page.locator('.b-night')).toHaveCount(0)
  const show = page.locator('.b-light-bay')
  await show.click()
  await expect(page.locator('.b-painting canvas')).toHaveAttribute('data-renderer', '2d')
  await expect(page.locator('.b-night')).toHaveAttribute('data-phase', 'burst')
  await show.click()
  await expect(page.locator('.b-night')).toHaveCount(0)
  await expect(page.locator('.b-motion-switch')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('.b-ctas a').first().click()
  await expect(page.locator('.b-video').first()).toBeInViewport()
  await expect(page.locator('.b-video video[src]')).toHaveCount(0)
})

test('previews load on interaction, and only the active clip plays', async ({ page, isMobile }) => {
  await openHome(page)
  const players = page.locator('.b-video video')
  await expect(page.locator('.b-video video[src]')).toHaveCount(0)
  const playing = page.locator('.b-video video.is-playing')
  for (const i of [0, 1]) {
    const button = page.locator('.b-video').nth(i)
    await button.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }))
    if (!isMobile) {
      // Keep the pointer stationary while the preview settles. Locator.hover()
      // also scrolls the transformed frame, which can move it off the pointer.
      const box = (await button.boundingBox())!
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await expect.poll(() => button.evaluate(el => el.matches(':hover'))).toBe(true)
    }
    await expect(playing).toHaveCount(1)
    await expect(players.nth(i)).toHaveClass(/is-playing/)
    await expect.poll(() => players.nth(i).evaluate((v: HTMLVideoElement) => v.muted && !v.paused && v.currentTime > 0)).toBe(true)
  }
  await page.locator('.b-video').nth(1).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(playing).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(playing).toHaveCount(0)
})
