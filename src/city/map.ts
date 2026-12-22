/**
 * Reads the map files written by scripts/build_city.py: buildings, streets and coastline of San Juan from
 * Overture Maps / OpenStreetMap, in metres around 66.090 W, 18.450 N (x runs east, z runs south, y is up).
 * The two files describe one format, so change them together.
 */
type Head = { W: number; H: number; x0: number; z0: number; res: number; buildings: number; corners: number; streets: number; points: number }

export type CityMap = Head & {
  /** Quarter metres to the waterline at each grid point, positive on land. */
  shore: Int16Array
  /** Ground height in quarter metres at each grid point. */
  ground: Uint8Array
  /** Corners per building; a building with n corners has n - 2 roof triangles. */
  sides: Uint8Array
  /** Ground height under each building and its own height, in tenths of a metre. */
  base: Int16Array
  tall: Int16Array
  /** Corner positions in fifths of a metre, and the roof triangles that index them. */
  x: Int16Array
  z: Int16Array
  roof: Uint8Array
  /** Points per street, whether it is a main one, and the points in fifths of a metre. */
  lengths: Int16Array
  main: Uint8Array
  sx: Int16Array
  sz: Int16Array
  sy: Int16Array
  /** Ground height in metres anywhere on the map. */
  heightAt(x: number, z: number): number
}

async function unpack(response: Response) {
  if (!response.ok) throw new Error(`The map did not load (${response.status})`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  // Some servers unzip the file on the way. Look at the bytes instead of trusting the headers.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes
  const plain = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(plain).arrayBuffer())
}

export async function loadMap(url: string, signal: AbortSignal): Promise<CityMap> {
  const raw = await unpack(await fetch(url, { signal }))
  const size = new DataView(raw.buffer).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + size))) as Head
  const { W, H, x0, z0, res, buildings, corners, streets, points } = head

  let at = 4 + size
  const bytes = (n: number) => raw.subarray(at, at += n)
  // 16-bit numbers are stored as all their low bytes, then all their high bytes.
  const halves = (n: number) => {
    const low = bytes(n), high = bytes(n), out = new Int16Array(n)
    for (let i = 0; i < n; i++) out[i] = low[i] | high[i] << 8
    return out
  }
  const running = (n: number) => {
    const out = halves(n)
    for (let i = 1; i < n; i++) out[i] += out[i - 1]
    return out
  }
  // Grids hold each value's difference from what its left and upper neighbours predict.
  const grid = <T extends Int16Array | Uint8Array>(v: T) => {
    for (let i = 1; i < v.length; i++) v[i] += i < W ? v[i - 1] : i % W ? v[i - 1] + v[i - W] - v[i - W - 1] : v[i - W]
    return v
  }

  const shore = grid(halves(W * H)), ground = grid(bytes(W * H).slice())
  const clamp = (v: number, most: number) => Math.min(most, Math.max(0, v | 0))
  return {
    ...head, shore, ground,
    sides: bytes(buildings), base: running(buildings), tall: halves(buildings),
    x: running(corners), z: running(corners), roof: bytes((corners - 2 * buildings) * 3),
    lengths: halves(streets), main: bytes(streets), sx: running(points), sz: running(points), sy: running(points),
    heightAt: (x, z) => ground[clamp((z - z0) / res, H - 1) * W + clamp((x - x0) / res, W - 1)] / 4,
  }
}
