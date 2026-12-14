import type { Point } from './lights'

/**
 * Sample the outline of the actual headline with its loaded typeface. Using
 * individual glyph positions retains the italic overhangs and letter spacing.
 * Coordinates stay local to the heading, so scrolling never needs a new mask.
 */
export function signature(title: HTMLElement): Point[] {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const baseline = title.querySelector<HTMLElement>('.b-baseline')
  if (!ctx || !baseline) return []
  const rect = title.getBoundingClientRect()
  const padding = Math.ceil(rect.height * .25)
  canvas.width = Math.ceil(rect.width) + padding * 2
  canvas.height = Math.ceil(rect.height) + padding * 2
  const y = baseline.getBoundingClientRect().top - rect.top + padding
  for (const letter of title.querySelectorAll<HTMLElement>('.b-letter')) {
    const style = getComputedStyle(letter)
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    ctx.fillText(letter.textContent ?? '', letter.getBoundingClientRect().left - rect.left + padding, y)
  }
  const { width, height } = canvas
  const pixels = ctx.getImageData(0, 0, width, height).data
  const outline: Point[] = []
  const row = width * 4
  for (let x = 1; x < width - 1; x++) {
    for (let y = 1; y < height - 1; y++) {
      const i = (y * width + x) * 4 + 3
      if (pixels[i] < 128 && (pixels[i - 4] > 127 || pixels[i + 4] > 127 || pixels[i - row] > 127 || pixels[i + row] > 127)) {
        outline.push({ x: x - padding, y: y - padding })
      }
    }
  }
  return outline
}
