import { dialApps, nearestStop } from '../apps'

// Clock positions on the original mark are permanent app IDs. In the player
// each released app gets one equally spaced detent, newest first.
export const collection = [...dialApps].reverse()
export const count = collection.length
export const wrap = (x: number) => ((x % count) + count) % count
export const distance = (delta: number) => wrap(delta + count / 2) - count / 2

export function currentIndex() {
  const raw = Number(window.location.hash.slice(1))
  if (!Number.isInteger(raw) || raw < 1 || raw > 12) return 0
  return collection.findIndex(app => app.n === nearestStop(raw))
}

export const playerCopy = {
  en: {
    collection: 'iPhone apps', back: 'Back to the original dial', sound: 'Dial sound',
    mute: 'Sound off', unmute: 'Sound on', switches: 'Leer en español', picker: 'Select an app',
    spin: 'Turn the dial', prev: 'Previous app', next: 'Next app', play: 'Play', pause: 'Pause',
    preview: 'Preview', expand: 'Enlarge preview', shrink: 'Exit large preview', seek: 'Seek',
    link: 'Copy link to this app', copied: 'Link copied', diagram: 'Illustration',
    exhibit: 'Original icon', unavailable: 'Video unavailable', dialHint: 'Drag the dial or use the arrow keys',
    credits: 'About this clip', voice: 'Hey Helm, answer Luis’s email',
  },
  es: {
    collection: 'Apps para iPhone', back: 'Volver al dial original', sound: 'Sonido del dial',
    mute: 'Sin sonido', unmute: 'Con sonido', switches: 'Read in English', picker: 'Elige una app',
    spin: 'Gira el dial', prev: 'App anterior', next: 'Próxima app', play: 'Reproducir', pause: 'Pausar',
    preview: 'Vista previa', expand: 'Ampliar vista previa', shrink: 'Salir de la vista ampliada', seek: 'Avanzar',
    link: 'Copiar enlace de esta app', copied: 'Enlace copiado', diagram: 'Ilustración',
    exhibit: 'Ícono original', unavailable: 'Video no disponible', dialHint: 'Gira el dial o usa las flechas',
    credits: 'Sobre el video', voice: 'Hey Helm, contesta el email de Luis',
  },
}

// Short variants keep the text, transport and wheel at fixed landmarks even
// when the visitor spins quickly between stops in either language.
export const descriptions: Record<number, { en: string; es: string }> = {
  7: {
    en: 'Beachside pickleball for iPhone. Face eight rivals or play online with friends.',
    es: 'Pickleball en la playa. Reta a ocho rivales o juega en línea con tus panas.',
  },
  6: {
    en: 'Control your Mac from your iPhone by touch, keyboard or voice.',
    es: 'Controla tu Mac desde el iPhone con la voz, el teclado o la pantalla táctil.',
  },
  4: {
    en: 'Pick up riders on 748 km of real streets in San Juan, Puerto Rico.',
    es: 'Recoge pasajeros en 748 km de calles reales de San Juan, Puerto Rico.',
  },
  3: {
    en: 'Find a place to hang out with friends in Puerto Rico.',
    es: 'Encuentra dónde janguear con tus panas en Puerto Rico.',
  },
  1: {
    en: 'The first iPhone app I shipped on the App Store.',
    es: 'Mi primera app para iPhone en el App Store.',
  },
}
