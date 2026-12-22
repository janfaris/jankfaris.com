import { test, expect, type Page } from '@playwright/test'

// The homepage's four projects. With WebGL their clips play on screens inside the 3D city, where there is no box to
// measure. Without it each clip is a video next to its words, and that is the layout checked here.
async function openProjects(page: Page, path: string) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return /webgl/.test(type) ? null : Reflect.apply(original, this, [type, ...rest])
    } as typeof original
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(path)
  await expect(page.locator('.city')).toHaveAttribute('data-ready', 'flat')
  await page.evaluate(() => document.fonts.ready)
  const projects = page.locator('.c-project')
  await expect(projects.locator('video')).toHaveCount(4)
  return projects
}

for (const lang of ['en', 'es']) {
  test(`every featured project stacks and stays readable on mobile (${lang})`, async ({ page }) => {
    const projects = await openProjects(page, lang === 'es' ? '/es' : '/')
    for (const width of [320, 390, 440, 760]) {
      await page.setViewportSize({ width, height: 844 })
      for (const project of await projects.all()) {
        const box = await project.locator('.c-hold').boundingBox()
        const media = await project.locator('video').boundingBox()
        const copy = await project.locator('.c-cap').boundingBox()
        expect(box).toBeTruthy()
        expect(media).toBeTruthy()
        expect(copy).toBeTruthy()
        const detail = `${width}px: ${await project.locator('h2').innerText()}`
        expect(copy!.y, detail).toBeGreaterThanOrEqual(media!.y + media!.height + 17)
        expect(copy!.width, detail).toBeGreaterThanOrEqual(Math.min(box!.width - 2 * copy!.x, 680) - 1)
        // Global overflow clipping can hide a broken grid, so check each child.
        for (const child of await project.locator('video, .c-cap, .c-cap h2, .c-cap p, .c-cap a').all()) {
          const bounds = await child.boundingBox()
          expect(bounds, detail).toBeTruthy()
          expect(bounds!.x, detail).toBeGreaterThanOrEqual(0)
          expect(bounds!.x + bounds!.width, detail).toBeLessThanOrEqual(width + 1)
        }
      }
    }
  })
}

test('desktop keeps wide project media beside the words', async ({ page }) => {
  const projects = await openProjects(page, '/')
  for (const width of [761, 981, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    for (const project of await projects.all()) {
      const media = (await project.locator('video').boundingBox())!
      const copy = (await project.locator('.c-cap').boundingBox())!
      const detail = `${width}px: ${await project.locator('h2').innerText()}`
      expect(copy.x + copy.width, detail).toBeLessThanOrEqual(media.x)
      expect(media.x + media.width, detail).toBeLessThanOrEqual(width)
      expect(media.width, detail).toBeGreaterThanOrEqual(copy.width - 1)
    }
  }
})
