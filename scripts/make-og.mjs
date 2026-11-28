// The picture links to janfaris.com show when shared: 1200x630, the page's night, Jan's name and line, and the
// maker's mark (public/dial/dial.svg).  node scripts/make-og.mjs  ->  public/og-image.png
// (scripts/generate-og.mjs is the old one: it waits for a part of the old homepage that is no longer drawn.)
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const font = pathToFileURL(resolve(root, 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')).href
const dial = readFileSync(resolve(root, 'public/dial/dial.svg'), 'utf8')
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Archivo; src: url(${font}) format('woff2'); font-weight: 100 900; font-stretch: 62% 125%; }
html, body { margin: 0; }
body { width: 1200px; height: 630px; background: radial-gradient(120% 90% at 78% 40%, #0a1640 0%, #02060c 62%); color: #eef3fb; font-family: Archivo, sans-serif; position: relative; overflow: hidden; }
.eyebrow { position: absolute; left: 80px; top: 92px; font: 500 22px/1 ui-monospace, Menlo, monospace; letter-spacing: .14em; text-transform: uppercase; color: #9aa8c4; }
h1 { position: absolute; left: 76px; top: 150px; margin: 0; font-size: 132px; line-height: .92; font-weight: 800; font-stretch: 112%; letter-spacing: -.04em; }
p { position: absolute; left: 80px; top: 430px; margin: 0; width: 600px; font-size: 32px; line-height: 1.25; font-weight: 450; color: #c8d2e6; }
.site { position: absolute; left: 80px; bottom: 56px; font: 500 22px/1 ui-monospace, Menlo, monospace; letter-spacing: .06em; color: #6F83FF; }
.dial { position: absolute; right: 84px; top: 135px; width: 360px; height: 360px; filter: drop-shadow(0 18px 40px rgba(36, 56, 232, .45)); }
.dial svg { width: 100%; height: 100%; display: block; }
</style></head><body>
<div class="eyebrow">AI engineer · San Juan, Puerto Rico</div>
<h1>Jan<br>Faris</h1>
<p>Ships real products with AI agents, and shares what works and what breaks.</p>
<div class="site">janfaris.com</div>
<div class="dial">${dial}</div>
</body></html>`
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
// From a file, not setContent: a page with no address may not load a font from disk.
const file = resolve(root, '.og.html')
writeFileSync(file, html)
await page.goto(pathToFileURL(file).href, { waitUntil: 'load' })
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: resolve(root, 'public/og-image.png') })
await browser.close()
rmSync(file)
console.log('wrote public/og-image.png')
