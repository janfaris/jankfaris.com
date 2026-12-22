const at = (lon: number, lat: number): [number, number] => [(lon + 66.090) * 105598, -(lat - 18.450) * 110574]

export type Spot = { name: string; p: [number, number]; from: [number, number, number] }

/** Where the agent can fly: a point on the map, and where the camera circles from. */
export const places = {
  morro: { name: 'El Morro', p: at(-66.1236, 18.4709), from: [-330, 170, -330] },
  oldsanjuan: { name: 'Viejo San Juan', p: at(-66.1168, 18.4655), from: [-420, 230, -480] },
  capitolio: { name: 'El Capitolio', p: at(-66.1060, 18.4672), from: [-120, 120, -330] },
  escambron: { name: 'El Escambrón', p: at(-66.0890, 18.4655), from: [-380, 170, -330] },
  condado: { name: 'Condado', p: at(-66.0725, 18.4568), from: [-420, 190, -420] },
  miramar: { name: 'Miramar', p: at(-66.0815, 18.4530), from: [-380, 190, 330] },
  islagrande: { name: 'Isla Grande', p: at(-66.0975, 18.4570), from: [-460, 230, 330] },
  santurce: { name: 'Santurce', p: at(-66.0675, 18.4500), from: [-420, 220, -380] },
  oceanpark: { name: 'Ocean Park', p: at(-66.0500, 18.4515), from: [-380, 190, -420] },
  hatorey: { name: 'Hato Rey', p: at(-66.0580, 18.4240), from: [-420, 230, -470] },
} satisfies Record<string, Spot>
export type Place = keyof typeof places

/**
 * The four screens standing in the city, at spots where no real building blocks the view (checked against the
 * footprints). `dir` is the way the visitor looks at each one, in degrees from south.
 */
export const screens = [
  { id: 'dink', clip: 'dinkclub', p: at(-66.0868, 18.4668), y: 95, dir: 22 },
  { id: 'publico', clip: 'publico', p: at(-66.07363, 18.45641), y: 102, dir: -6 },
  { id: 'helm', clip: 'helm', p: at(-66.06907, 18.44717), y: 104, dir: -18 },
  { id: 'intent', clip: 'intent', p: at(-66.05603, 18.42729), y: 104, dir: 12 },
] as const
export type ScreenId = (typeof screens)[number]['id']
