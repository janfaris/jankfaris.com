import { test, expect, type Page } from '@playwright/test'

const stops = ['Dink Club', 'Helm', 'PÚBLICO', 'Janga', 'Flashher']
const numbers = [7, 6, 4, 3, 1]

async function ready(page: Page, path = '/apps') {
  await page.goto(path)
  await expect(page.locator('.ap-wheel')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

async function check(page: Page, index: number) {
  await expect(page.locator('.ap-info h1')).toHaveText(stops[index])
  await expect(page.locator('.ap-index [aria-current]')).toHaveCount(1)
  await expect(page.locator('.ap-index [aria-current]')).toContainText(stops[index])
  await expect(page.locator('.ap-id.is-selected')).toHaveText(String(numbers[index]))
  await expect(page).toHaveURL(new RegExp('#' + numbers[index] + '$'))
  await expect(page.locator('.ap')).not.toHaveClass(/is-turning/)
  await expect(page.locator('.ap-slide:visible')).toHaveCount(1)
}

test('selections keep the original numbering and deep links in both languages', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await ready(page)
  await check(page, 0)
  await page.locator('.ap-index button').nth(2).click()
  await check(page, 2)
  await expect(page.locator('.ap-open')).toHaveAttribute('href', 'https://publicopr.com')
  await page.locator('.ap-lang').click()
  await expect(page).toHaveURL(/\/es\/apps#4$/)
  await expect(page.locator('.ap-meta')).toContainText('Beta en TestFlight')
  await page.reload()
  await check(page, 2)
  await page.locator('.ap-step').last().click()
  await check(page, 3)
  await page.keyboard.press('ArrowRight')
  await check(page, 4)
  await expect(page.locator('.ap-open')).toHaveCount(0)
  await page.keyboard.press('ArrowRight')
  await check(page, 0)
  await page.locator('.ap-wheel').focus()
  await page.keyboard.press('End')
  await check(page, 4)
  await page.keyboard.press('Home')
  await check(page, 0)
  await expect(page.locator('.ap-exit')).toHaveAttribute('href', '/es/apps/classic#7')
  expect(errors).toEqual([])
})

test('a drag moves both surfaces before release, and a screen swipe steps one app', async ({ page }) => {
  await ready(page)
  await check(page, 0)
  const wheel = page.locator('.ap-wheel')
  const box = (await wheel.boundingBox())!
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2, radius = box.width * .3
  const rotate = async (angle: number) => page.mouse.move(cx + Math.sin(angle) * radius, cy - Math.cos(angle) * radius, { steps: 5 })
  await rotate(0)
  await page.mouse.down()
  await rotate(-.55)
  await expect(page.locator('.ap-slide:visible')).toHaveCount(2)
  await rotate(-1.23)
  await page.waitForTimeout(135)
  await page.mouse.up()
  await check(page, 1)
  const picture = (await page.locator('.ap-screen').boundingBox())!
  const y = picture.y + picture.height * .52
  await page.mouse.move(picture.x + picture.width * .86, y)
  await page.mouse.down()
  await page.mouse.move(picture.x + picture.width * .06, y, { steps: 10 })
  await page.mouse.up()
  await check(page, 2)
  // Nº 3 is now the next engraved label clockwise from the top.
  await page.mouse.click(cx + Math.sin(Math.PI * .4) * radius, cy - Math.cos(Math.PI * .4) * radius)
  await check(page, 3)
})

test('play, pause, seek, enlarge, credits and return to the original dial', async ({ page }) => {
  await ready(page, '/apps#4')
  const screen = page.locator('.ap-screen')
  const playing = page.locator('.ap-slide.is-active video')
  await expect.poll(() => playing.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0)
  await screen.click()
  await expect.poll(() => playing.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
  const range = page.locator('.ap-transport input')
  await range.fill('6')
  await expect.poll(() => playing.evaluate((v: HTMLVideoElement) => Math.floor(v.currentTime))).toBe(6)
  await page.locator('.ap-expand').click()
  await expect(page.locator('.ap')).toHaveClass(/is-expanded/)
  await page.locator('.ap-credits button').click()
  await expect(page.locator('.ap-credits aside')).toContainText('Apple TV')
  await page.keyboard.press('Escape')
  await expect(page.locator('.ap-credits aside')).toHaveCount(0)
  await expect(page.locator('.ap')).toHaveClass(/is-expanded/)
  await page.keyboard.press('Escape')
  await expect(page.locator('.ap')).not.toHaveClass(/is-expanded/)
  await page.locator('.ap-play').click()
  await expect.poll(() => playing.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(6)
  await page.locator('.ap-exit').click()
  await expect(page).toHaveURL(/\/apps\/classic#4$/)
  await expect(page.locator('.dm-name .sr-only')).toHaveText('PÚBLICO')
  await expect(page.locator('html')).not.toHaveClass(/player-route/)
})

test('short screens keep the wheel stationary, direct jumps available and motion optional', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await ready(page, '/es/apps#2')
  await check(page, 3)
  for (const [width, height] of [[320, 568], [375, 570], [390, 664], [390, 844], [844, 390], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    const positions = await page.locator('.ap-index button').evaluateAll(async buttons => {
      const result = []
      for (const button of buttons) {
        ;(button as HTMLButtonElement).click()
        await new Promise(resolve => requestAnimationFrame(resolve))
        const wheel = document.querySelector('.ap-wheel')!.getBoundingClientRect()
        const app = document.querySelector('.ap')!
        result.push({ t: wheel.top, b: wheel.bottom, v: app.scrollHeight - app.clientHeight, w: app.scrollWidth - app.clientWidth })
      }
      return result
    })
    expect(new Set(positions.map(x => x.t)).size, String(width)).toBe(1)
    for (const { b, v, w } of positions) {
      expect(b, String(width)).toBeLessThanOrEqual(height + 1)
      expect(v, String(width)).toBeLessThanOrEqual(1)
      expect(w, String(width)).toBeLessThanOrEqual(1)
    }
  }
  await expect(page.locator('.ap video[src]')).toHaveCount(0)
  await page.locator('.ap-index button').first().click()
  await page.locator('.ap-play').click()
  await expect.poll(() => page.locator('.ap-slide.is-active video').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0)
})
