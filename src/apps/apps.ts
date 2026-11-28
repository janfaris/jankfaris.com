import type { Lang } from '../content'

type Text = Record<Lang, string>

/** Whether an app is on the App Store now, in a beta, or was on the App Store once. */
export type AppState = 'live' | 'beta' | 'past'

export type DialApp = {
  /** Its number: the order Jan started his iPhone apps (~/dink-club/marketing/jan-mark/apps.json). It never changes. */
  n: number
  name: string
  year: number
  state: AppState
  words: Text
  say: Text
  link?: string
  go?: Text
  /** The colour the night takes behind it. */
  glow: string
  clip?: string
  still?: string
  /** A drawing to stand behind an app that has no clip: Flashher's own icon, Helm's mirrored Mac, and for Janga,
   * which finds places to go, pins on a sweep. (Janga's only picture is a title card that repeats its name.) */
  stage?: 'bolt' | 'helm' | 'pins'
}

/** Only apps that shipped or are hosted somewhere (Jan, 2026-11-28: "lets just put the ones that are shipped or hosted,
 * but keep flashher and janga"). Nº 2 and Nº 5 were started and never public: their numbers stay theirs, and their
 * hours on the dial stay empty. */
export const dialApps: DialApp[] = [
  {
    n: 1, name: 'Flashher', year: 2020, state: 'past',
    words: { en: 'Released 2020', es: 'Lanzada en 2020' },
    say: { en: 'My first iPhone app. Released in 2020.', es: 'Mi primera app de iPhone. La lancé en 2020.' },
    glow: '#ffc61a', stage: 'bolt',
  },
  {
    n: 3, name: 'Janga', year: 2025, state: 'live',
    words: { en: 'On the App Store', es: 'En el App Store' },
    say: { en: 'Helps people find where to hang out. Live on the App Store.', es: 'Ayuda a encontrar dónde janguear. Disponible en el App Store.' },
    link: 'https://apps.apple.com/us/app/janga/id6744530407', go: { en: 'View Janga', es: 'Ver Janga' },
    glow: '#7a3df0', stage: 'pins',
  },
  {
    n: 4, name: 'PÚBLICO', year: 2026, state: 'beta',
    words: { en: 'TestFlight beta', es: 'Beta en TestFlight' },
    say: {
      en: 'Drive the real San Juan, street by street. Pick up riders on streets you know, get paid, and pass your friends on the weekly board.',
      es: 'Maneja el San Juan real, calle por calle. Recoge pasajeros por calles que conoces, cobra y pásale a tus panas en la tabla de la semana.',
    },
    link: 'https://publicopr.com', go: { en: 'Open PÚBLICO', es: 'Abrir PÚBLICO' },
    glow: '#ffd400', clip: '/demos/publico.mp4', still: '/demos/publico.jpg',
  },
  {
    n: 6, name: 'Helm', year: 2026, state: 'beta',
    words: { en: 'Private beta', es: 'Beta privada' },
    say: {
      en: 'Your Mac in your hand. Helm streams your Mac to your iPhone, and you run it by touch, keyboard, or voice.',
      es: 'Tu Mac en tu mano. Helm transmite tu Mac a tu iPhone y lo manejas con toques, teclado o voz.',
    },
    link: 'https://helm-relay.kept-opaque-relay-cloudflare.workers.dev', go: { en: 'Open Helm', es: 'Abrir Helm' },
    glow: '#6F83FF', stage: 'helm',
  },
  {
    n: 7, name: 'Dink Club', year: 2026, state: 'live',
    words: { en: 'On the App Store', es: 'En el App Store' },
    say: {
      en: 'Pickleball for iPhone at a beach club. Climb a ladder of eight rivals, or play your friends online.',
      es: 'Pickleball para iPhone en un club de playa. Sube una escalera de ocho rivales o juega online con tus panas.',
    },
    link: 'https://playdinkclub.com', go: { en: 'Open Dink Club', es: 'Abrir Dink Club' },
    glow: '#ffb347', clip: '/demos/dinkclub.mp4', still: '/demos/dinkclub.jpg',
  },
]

export const dialCopy = {
  en: {
    title: 'Apps — Jan Faris',
    description: 'The iPhone apps Jan Faris has shipped, on one dial you can spin: Dink Club, PÚBLICO, Helm, Janga and Flashher.',
    eyebrow: 'My iPhone apps, numbered in the order I started them',
    home: 'Jan Faris',
    started: 'started',
    hintWide: 'Drag the dial, scroll, or press ← →',
    hintNarrow: 'Spin the dial',
    soundOn: 'Sound on', soundOff: 'Sound off',
    prev: 'The app before', next: 'The app after',
    slider: 'Spin the dial to pick an app',
    switchTo: 'ES', switchLabel: 'Leer en español',
  },
  es: {
    title: 'Apps — Jan Faris',
    description: 'Las apps de iPhone que Jan Faris ha lanzado, en un dial que puedes girar: Dink Club, PÚBLICO, Helm, Janga y Flashher.',
    eyebrow: 'Mis apps de iPhone, numeradas en el orden en que las empecé',
    home: 'Jan Faris',
    started: 'empezada en',
    hintWide: 'Arrastra el dial, haz scroll o usa ← →',
    hintNarrow: 'Gira el dial',
    soundOn: 'Sonido on', soundOff: 'Sonido off',
    prev: 'La app anterior', next: 'La app siguiente',
    slider: 'Gira el dial para escoger una app',
    switchTo: 'EN', switchLabel: 'Read in English',
  },
} as const

/** The hours the dial rests on: one for each app. */
export const dialStops = dialApps.map(app => app.n)
export const appAt = (n: number) => dialApps.find(app => app.n === n)
/** The app's hour nearest to a place on the dial (hours, any real number); halfway, the later one. */
export const nearestStop = (hour: number) => {
  let best = dialStops[0], gap = 99
  for (const stop of dialStops) {
    const away = Math.abs(((stop - hour) % 12 + 18) % 12 - 6)
    if (away < gap - 1e-6 || (Math.abs(away - gap) <= 1e-6 && ((stop - hour) % 12 + 12) % 12 <= 6)) { best = stop; gap = away }
  }
  return best
}
