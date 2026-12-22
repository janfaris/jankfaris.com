import { test, expect, type Page } from '@playwright/test'

// The dial map (/apps/classic): every iPhone app on a dial that is spun by hand. Runs in Chrome and in Safari's engine
// (the iphone-webkit project). What a script cannot feel is not checked here: the sound and the buzz.

const name = (page: Page) => page.locator('.dm-name .sr-only')

async function spin(page: Page) {
  const box = (await page.locator('.dm-box').boundingBox())!
  const wide = (page.viewportSize()!.width >= 860)
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2, r = box.width * 0.36
  const start = wide ? Math.PI : -Math.PI / 2
  await page.mouse.move(cx + r * Math.cos(start), cy + r * Math.sin(start))
  await page.mouse.down()
  for (let i = 1; i <= 12; i++) {
    const angle = start + i * 0.075
    await page.mouse.move(cx + r * Math.cos(angle), cy + r * Math.sin(angle))
    await page.waitForTimeout(16)
  }
  await page.mouse.up()
}

test('opens on the newest app and a spin carries it to another', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(String(error)))
  await page.goto('/apps/classic')
  await expect(name(page)).toHaveText('Dink Club', { timeout: 8000 })
  await spin(page)
  await expect(name(page)).not.toHaveText('Dink Club', { timeout: 6000 })
  // It settles on an hour: the address says which, and the name stops changing.
  await expect.poll(() => page.evaluate(() => window.location.hash), { timeout: 6000 }).toMatch(/^#([1-9]|1[0-2])$/)
  let before = ''
  await expect.poll(async () => {
    const now = await name(page).innerText(), same = now === before
    before = now
    return same
  }, { intervals: [900], timeout: 12000 }).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  expect(errors).toEqual([])
})

test('arrow keys and the buttons step one app at a time', async ({ page }) => {
  await page.goto('/apps/classic#4')
  await expect(name(page)).toHaveText('PÚBLICO', { timeout: 8000 })
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.dm-no')).toContainText('Nº 6')
  await page.locator('.dm-step').first().click()
  await expect(name(page)).toHaveText('PÚBLICO')
  await expect(page.locator('.dm-go')).toHaveAttribute('href', 'https://publicopr.com')
  await expect(page.locator('.dm-clip')).toHaveClass(/is-on/)
})

test('on a short phone screen nothing sits on top of anything else', async ({ page }) => {
  // The folded iPhone Duo in Safari, with its toolbars showing: about 376 by 570 (seen 2026-11-28, when the
  // link button, the arrows and the hint all landed on each other there).
  await page.setViewportSize({ width: 376, height: 570 })
  for (const hour of [7, 4]) {
    await page.goto(`/apps/classic#${hour}`)
    await expect(page.locator('.dm-go')).toBeVisible({ timeout: 8000 })
    await page.waitForTimeout(2600)
    const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!
    const row = await box('.dm-row'), point = await box('.dm-pointer i'), top = await box('.dm-top'), no = await box('.dm-no')
    expect(row.y + row.height, `Nº ${hour}: the link row ends above the pointer`).toBeLessThanOrEqual(point.y + 2)
    expect(no.y, `Nº ${hour}: the words start under the top bar`).toBeGreaterThanOrEqual(top.y + top.height - 2)
    for (const step of await page.locator('.dm-step').all()) {
      const b = (await step.boundingBox())!
      expect(b.y, `Nº ${hour}: an arrow is under the link row`).toBeGreaterThanOrEqual(row.y + row.height)
    }
  }
})

test('a tap on a number sends the dial to it', async ({ page }) => {
  await page.goto('/apps/classic#7')
  await expect(name(page)).toHaveText('Dink Club', { timeout: 8000 })
  await page.waitForTimeout(2600)
  const box = (await page.locator('.dm-box').boundingBox())!
  const wide = page.viewportSize()!.width >= 860
  // Nº 7 rests under the pointer (on top on a phone, on the left on a wide screen); Nº 6 is one hour back from it.
  const angle = ((wide ? 180 : -90) - 30) * Math.PI / 180, r = box.width * 0.352
  await page.mouse.click(box.x + box.width / 2 + r * Math.cos(angle), box.y + box.height / 2 + r * Math.sin(angle))
  await expect(name(page)).toHaveText('Helm', { timeout: 6000 })
})

// Only apps that shipped or are hosted are on the dial. Nº 2 and Nº 5 never went public: their hours are empty and the
// dial never rests there.
test('the dial rests only on apps, and steps round past the empty hours', async ({ page }) => {
  await page.goto('/apps/classic#2')
  await expect(name(page)).toHaveText('Janga', { timeout: 8000 })
  await page.goto('/apps/classic#7')
  await page.reload()
  await expect(name(page)).toHaveText('Dink Club', { timeout: 8000 })
  await page.waitForTimeout(2600)
  await page.keyboard.press('ArrowRight')
  await expect(name(page)).toHaveText('Flashher', { timeout: 6000 })
  await expect(page.locator('.dm-go')).toHaveCount(0)
  await page.keyboard.press('ArrowLeft')
  await expect(name(page)).toHaveText('Dink Club', { timeout: 6000 })
  for (const expected of ['Helm', 'PÚBLICO', 'Janga', 'Flashher']) {
    await page.keyboard.press('ArrowLeft')
    await expect(name(page)).toHaveText(expected, { timeout: 6000 })
  }
  // Left alone, it never shows anything but an app.
  await spin(page)
  await page.waitForTimeout(3500)
  expect(['Flashher', 'Janga', 'PÚBLICO', 'Helm', 'Dink Club']).toContain(await name(page).innerText())
  expect(await page.evaluate(() => window.location.hash)).toMatch(/^#(1|3|4|6|7)$/)
})

test('Spanish, and the way back to the homepage gives scrolling back', async ({ page }) => {
  await page.goto('/es/apps/classic#7')
  await expect(page.locator('.dm-state')).toHaveText('En el App Store', { timeout: 8000 })
  await page.locator('.dm-home').click()
  await expect(page).toHaveURL(/\/es\/?$/)
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('dial-route'))).toBe(false)
})

// An iPhone gets its ticks while dragging from an unseen switch over the dial (see "Touch" in DialMap.tsx). A script
// cannot feel the tap; this checks that the switch is there only where it is used, takes the finger, and goes back.
test('the unseen switch for iPhone ticks lies over the dial only where it is used', async ({ page }) => {
  await page.goto('/apps/classic')
  await expect(name(page)).toHaveText('Dink Club', { timeout: 8000 })
  const used = await page.evaluate(() => typeof navigator.vibrate !== 'function' && window.matchMedia('(pointer: coarse)').matches)
  const feel = page.locator('.dm-feel')
  test.info().annotations.push({ type: 'unseen switch', description: used ? 'used here' : 'not used here' })
  if (!used) { await expect(feel).toBeHidden(); return }
  // The two arrows keep their own switches on top: a tap on one must not land on the dial's.
  for (const step of await page.locator('.dm-step input').all()) {
    const at = (await step.boundingBox())!
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('.dm-step') !== null, { x: at.x + at.width / 2, y: at.y + at.height / 2 })).toBe(true)
  }
  await expect(feel).toHaveAttribute('switch', '')
  const box = (await page.locator('.dm-box').boundingBox())!
  const spot = { x: box.x + box.width / 2, y: box.y + box.height * 0.2 }
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.className, spot)).toBe('dm-feel')
  await spin(page)
  await expect(name(page)).not.toHaveText('Dink Club', { timeout: 6000 })
  expect(await feel.evaluate(node => (node as HTMLElement).style.transform)).toBe('')
})

// The ways in from the blue-hour homepage: the dial in the footer, and the number on each numbered app's card.
test('the blue-hour footer dial and the number chips open the player', async ({ page }) => {
  await page.goto('/lab/bahia')
  const chip = page.locator('a.b-no', { hasText: 'Nº 4' }).first()
  await chip.scrollIntoViewIfNeeded()
  await expect(chip).toHaveAttribute('href', '/apps#4')
  await chip.click()
  await expect(page).toHaveURL(/\/apps#4$/)
  await expect(page.locator('.ap-info h1')).toHaveText('PÚBLICO', { timeout: 8000 })
  await page.goto('/lab/bahia')
  const dial = page.locator('a.b-dial-link')
  await dial.scrollIntoViewIfNeeded()
  await dial.click()
  await expect(page).toHaveURL(/\/apps#7$/)
  await expect(page.locator('.ap-info h1')).toHaveText('Dink Club', { timeout: 8000 })
})
