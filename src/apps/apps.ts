import type { Lang } from '../content'

type Text = Record<Lang, string>

/** Whether an app is on the App Store, in a beta, or was never public. */
export type AppState = 'live' | 'beta' | 'none'

export type DialApp = {
  /** Its number: the order Jan started his iPhone apps (~/dink-club/marketing/jan-mark/apps.json). It never changes. */
  n: number
  /** Left out for an app that has never been public: the dial then says only that it is unreleased. */
  name?: string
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
}

export const dialApps: DialApp[] = [
  {
    n: 1, name: 'Flashher', year: 2020, state: 'none',
    words: { en: 'Released 2020', es: 'Lanzada en 2020' },
    say: { en: 'My first iPhone app. Released in 2020.', es: 'Mi primera app de iPhone. La lancé en 2020.' },
    glow: '#2438E8',
  },
  {
    n: 2, year: 2024, state: 'none',
    words: { en: 'Not released', es: 'Sin lanzar' },
    say: { en: 'Started in 2024. It never shipped.', es: 'La empecé en 2024. Nunca salió.' },
    glow: '#2438E8',
  },
  {
    n: 3, name: 'Janga', year: 2025, state: 'live',
    words: { en: 'On the App Store', es: 'En el App Store' },
    say: { en: 'Helps people find where to hang out. Live on the App Store.', es: 'Ayuda a encontrar dónde janguear. Disponible en el App Store.' },
    link: 'https://apps.apple.com/us/app/janga/id6744530407', go: { en: 'View Janga', es: 'Ver Janga' },
    glow: '#7a3df0', still: '/demos/janga.jpg',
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
    n: 5, year: 2026, state: 'none',
    words: { en: 'Not released', es: 'Sin lanzar' },
    say: { en: 'Started in 2026. Not out yet.', es: 'La empecé en 2026. Todavía no sale.' },
    glow: '#2438E8',
  },
  {
    n: 6, name: 'Helm', year: 2026, state: 'beta',
    words: { en: 'Private beta', es: 'Beta privada' },
    say: {
      en: 'Your Mac in your hand. Helm streams your Mac to your iPhone, and you run it by touch, keyboard, or voice.',
      es: 'Tu Mac en tu mano. Helm transmite tu Mac a tu iPhone y lo manejas con toques, teclado o voz.',
    },
    link: 'https://helm-relay.kept-opaque-relay-cloudflare.workers.dev', go: { en: 'Open Helm', es: 'Abrir Helm' },
    glow: '#6F83FF',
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
    description: 'Every iPhone app Jan Faris has started, on one dial you can spin: Dink Club, PÚBLICO, Helm, Janga and the ones that never shipped.',
    eyebrow: 'My iPhone apps, in the order I started them',
    home: 'Jan Faris',
    started: 'started',
    unreleased: 'Unreleased',
    open: { name: 'Next', words: 'Not started', say: 'An empty hour. Room for the next one.' },
    hintWide: 'Drag the dial, scroll, or press ← →',
    hintNarrow: 'Spin the dial',
    soundOn: 'Sound on', soundOff: 'Sound off',
    prev: 'The app before', next: 'The app after',
    slider: 'Spin the dial to pick an app',
    switchTo: 'ES', switchLabel: 'Leer en español',
  },
  es: {
    title: 'Apps — Jan Faris',
    description: 'Todas las apps de iPhone que Jan Faris ha empezado, en un dial que puedes girar: Dink Club, PÚBLICO, Helm, Janga y las que nunca salieron.',
    eyebrow: 'Mis apps de iPhone, en el orden en que las empecé',
    home: 'Jan Faris',
    started: 'empezada en',
    unreleased: 'Sin lanzar',
    open: { name: 'La próxima', words: 'Sin empezar', say: 'Una hora vacía. Espacio para la próxima.' },
    hintWide: 'Arrastra el dial, haz scroll o usa ← →',
    hintNarrow: 'Gira el dial',
    soundOn: 'Sonido on', soundOff: 'Sonido off',
    prev: 'La app anterior', next: 'La app siguiente',
    slider: 'Gira el dial para escoger una app',
    switchTo: 'EN', switchLabel: 'Read in English',
  },
} as const
