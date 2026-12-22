/** The sun over San Juan by hour of today, and the colours it gives the city. */
export type Moment = 'sunrise' | 'noon' | 'sunset' | 'night' | 'now'
export type Colour = [number, number, number]
export type Light = { lit: Colour; shade: Colour; haze: Colour; top: Colour; middle: Colour; night: number }

const rad = Math.PI / 180

/** Puerto Rico keeps AST (UTC-4) all year. */
export const hourNow = () => {
  const d = new Date(Date.now() - 4 * 36e5)
  return d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600
}
export const wrapHour = (h: number) => ((h % 24) + 24) % 24
export const clockText = (hour: number) => {
  const h = wrapHour(hour), H = Math.floor(h), m = Math.floor(h * 60) % 60
  return `${H % 12 || 12}:${String(m).padStart(2, '0')} ${H < 12 ? 'AM' : 'PM'}`
}

/** Direction to the sun (x east, y up, z south) and its height in degrees. */
export function sunAt(hour: number) {
  const year = new Date().getUTCFullYear(), day = (Date.now() - Date.UTC(year, 0, 0)) / 864e5, lat = 18.45 * rad
  const b = 2 * Math.PI * (day - 81) / 364, minutes = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
  const tilt = 23.44 * rad * Math.sin(2 * Math.PI * (284 + day) / 365)
  const turn = (hour + (4 * (-66.09 + 60) + minutes) / 60 - 12) * 15 * rad
  const y = Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.cos(turn)
  return {
    x: -Math.cos(tilt) * Math.sin(turn), y,
    z: -(Math.cos(lat) * Math.sin(tilt) - Math.sin(lat) * Math.cos(tilt) * Math.cos(turn)),
    height: Math.asin(y) / rad,
  }
}

export function hourOf(moment: Moment) {
  if (moment === 'now') return hourNow()
  if (moment === 'noon') return 12.4
  if (moment === 'night') return 21.5
  const morning = moment === 'sunrise', from = morning ? 5 : 16
  for (let h = from; h < from + 5; h += .02) if (morning ? sunAt(h).height >= 3 : sunAt(h).height <= 2.6) return h
  return from
}

// Ultramarine holds all day; the sun only adds its own colour. First number: the sun's height in degrees.
const table: [number, Light][] = [
  [-12, { lit: [.17, .23, .74], shade: [.040, .058, .36], haze: [.115, .165, .70], top: [.018, .030, .27], middle: [.055, .085, .47], night: 1 }],
  [-5, { lit: [.26, .24, .78], shade: [.050, .070, .43], haze: [.46, .25, .72], top: [.040, .062, .42], middle: [.13, .13, .66], night: .9 }],
  [-.5, { lit: [.78, .38, .62], shade: [.070, .090, .53], haze: [.98, .47, .50], top: [.075, .115, .62], middle: [.32, .24, .84], night: .55 }],
  [5, { lit: [1.0, .62, .46], shade: [.085, .115, .61], haze: [1.0, .66, .52], top: [.095, .16, .78], middle: [.36, .36, .95], night: .12 }],
  [16, { lit: [.97, .92, 1.0], shade: [.070, .105, .60], haze: [.52, .58, 1.0], top: [.095, .17, .82], middle: [.17, .27, .95], night: 0 }],
  [32, { lit: [.90, .93, 1.0], shade: [.066, .104, .60], haze: [.33, .43, 1.0], top: [.090, .16, .80], middle: [.14, .22, .91], night: 0 }],
]
export function lightAt(height: number): Light {
  let i = 0
  while (i < table.length - 2 && height > table[i + 1][0]) i++
  const [low, a] = table[i], [high, b] = table[i + 1], f = Math.max(0, Math.min(1, (height - low) / (high - low)))
  const mix = (p: Colour, q: Colour) => p.map((v, k) => v + (q[k] - v) * f) as Colour
  return {
    lit: mix(a.lit, b.lit), shade: mix(a.shade, b.shade), haze: mix(a.haze, b.haze),
    top: mix(a.top, b.top), middle: mix(a.middle, b.middle), night: a.night + (b.night - a.night) * f,
  }
}
