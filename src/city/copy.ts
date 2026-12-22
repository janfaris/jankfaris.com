import type { Lang } from '../content'
import type { Moment } from './light'
import type { ScreenId } from './places'

type Text = Record<Lang, string>
export type Section = 'top' | ScreenId | 'more' | 'ship' | 'path' | 'hello'

/** The four projects on screens in the city, in flight order. Clips live in public/demos. */
export const work: { id: ScreenId; clip: string; name: string; link: string; state: Text; big: Text; what: Text; open: Text }[] = [
  {
    id: 'dink', clip: 'dinkclub', name: 'Dink Club', link: 'https://playdinkclub.com',
    state: { en: 'Free on the App Store', es: 'Gratis en el App Store' },
    big: { en: '3D pickleball for iPhone', es: 'Pickleball 3D para iPhone' },
    what: {
      en: 'I had never made a game. Two weeks after I started, this one was in the App Store, with online matches against friends, one on one or in pairs.',
      es: 'Nunca había hecho un juego. Dos semanas después de empezar ya estaba en el App Store, con partidos online contra tus panas, uno contra uno o en parejas.',
    },
    open: { en: 'Open Dink Club', es: 'Abrir Dink Club' },
  },
  {
    id: 'publico', clip: 'publico', name: 'PÚBLICO', link: 'https://publicopr.com',
    state: { en: 'Free beta on TestFlight', es: 'Beta gratis en TestFlight' },
    big: { en: '748 km of real San Juan streets', es: '748 km de calles reales de San Juan' },
    what: {
      en: 'Drive the same city you are flying over. Pick up riders on streets you know, get paid, and pass your friends on the weekly board.',
      es: 'Maneja la misma ciudad que estás sobrevolando. Recoge pasajeros por calles que conoces, cobra y pásales a tus panas en la tabla de la semana.',
    },
    open: { en: 'Open PÚBLICO', es: 'Abrir PÚBLICO' },
  },
  {
    id: 'helm', clip: 'helm', name: 'Helm', link: 'https://helm-relay.kept-opaque-relay-cloudflare.workers.dev',
    state: { en: 'Private beta', es: 'Beta privada' },
    big: { en: 'Your Mac, run from your iPhone', es: 'Tu Mac, manejada desde el iPhone' },
    what: {
      en: 'Use touch, keyboard or voice from anywhere. Say “Hey Helm” and an AI agent does the clicking for you.',
      es: 'Con toques, teclado o voz, desde donde estés. Di “Hey Helm” y un agente de IA hace los clics por ti.',
    },
    open: { en: 'Open Helm', es: 'Abrir Helm' },
  },
  {
    id: 'intent', clip: 'intent', name: 'Intent', link: 'https://intentmac.vercel.app',
    state: { en: 'Public beta for Mac', es: 'Beta pública para Mac' },
    big: { en: 'Say it, and the app does it', es: 'Dilo, y la app lo hace' },
    what: {
      en: 'Hold a key and talk, in English or Spanish. Intent presses the right menu or button. The bar at the bottom of this page works on the same idea.',
      es: 'Aguanta una tecla y habla, en español o en inglés. Intent le da al menú o al botón correcto. La barra de abajo parte de la misma idea.',
    },
    open: { en: 'Open Intent', es: 'Abrir Intent' },
  },
]

export const more: { name: string; link: string; what: Text; year: string }[] = [
  { name: 'Lupa', link: 'https://lupa-seven.vercel.app', year: '2026', what: { en: 'Audits local businesses, builds each one a demo site in Spanish, and pitches it over WhatsApp.', es: 'Audita negocios locales, le arma a cada uno una demo en español y la envía por WhatsApp.' } },
  { name: 'Vantage', link: 'https://vantagepr.vercel.app', year: '2025', what: { en: 'Find property in Puerto Rico by describing it out loud.', es: 'Encuentra propiedades en Puerto Rico describiéndolas en voz alta.' } },
  { name: 'demotape', link: 'https://github.com/janfaris/demotape', year: '2026', what: { en: 'Turns a JSON script into a product video. Open source on npm.', es: 'Convierte un guion JSON en un video de producto. Open source en npm.' } },
  { name: 'spanish-tone-spec', link: 'https://www.npmjs.com/package/spanish-tone-spec', year: '2026', what: { en: 'Helps an LLM write like a specific Spanish-speaking place. Open source on npm.', es: 'Ayuda a un LLM a escribir como se habla en un lugar específico. Open source en npm.' } },
  { name: 'Janga', link: 'https://apps.apple.com/us/app/janga/id6744530407', year: '2025', what: { en: 'Finds where to hang out. On the App Store.', es: 'Encuentra dónde janguear. En el App Store.' } },
  { name: 'Blok', link: 'https://www.blokpr.co', year: '2025', what: { en: 'Condo management inside WhatsApp.', es: 'Administración de condominios dentro de WhatsApp.' } },
  { name: 'Wandr', link: 'https://wandrtravelai.com', year: '2025', what: { en: 'Itineraries, flights and local events in one trip plan.', es: 'Itinerarios, vuelos y eventos locales en un solo plan.' } },
  { name: 'usableai', link: 'https://instagram.com/usableai', year: '2026', what: { en: 'Turns AI news into Spanish Instagram carousels.', es: 'Convierte noticias de IA en carruseles de Instagram en español.' } },
]

export const career: { company: string; when: Text; what: Text }[] = [
  { company: 'Cencora', when: { en: '2026 to now', es: '2026 a hoy' }, what: { en: 'Lead AI Engineer. Production AI for healthcare and pharmaceutical supply-chain analytics.', es: 'Lead AI Engineer. IA en producción para salud y analítica de la cadena de suministro farmacéutica.' } },
  { company: 'Microsoft', when: { en: '2025 to 2026', es: '2025 a 2026' }, what: { en: 'Built PRPilot, an autonomous agent that reviewed pull requests across 7+ repositories.', es: 'Construí PRPilot, un agente autónomo que revisaba pull requests en 7+ repositorios.' } },
  { company: 'Xtillion', when: { en: '2024 to 2025', es: '2024 a 2025' }, what: { en: 'Led a 12-month data migration that now generates 5,000+ reports a day.', es: 'Lideré una migración de datos de 12 meses que genera 5,000+ reportes al día.' } },
  { company: 'Pratt & Whitney', when: { en: '2021 to 2023', es: '2021 a 2023' }, what: { en: 'DevSecOps for the F-135 engine. Cut build time by 90%.', es: 'DevSecOps para el motor F-135. Reduje el build time 90%.' } },
]

/** Dink Club's release gate, from Ship Note 009. */
export const gates: { big: Text; what: Text }[] = [
  { big: { en: '245', es: '245' }, what: { en: 'tests', es: 'tests' } },
  { big: { en: '18', es: '18' }, what: { en: 'onboarding flows', es: 'flujos de onboarding' } },
  { big: { en: '1', es: '1' }, what: { en: 'fresh install', es: 'instalación nueva' } },
  { big: { en: 'old', es: 'lo' }, what: { en: 'player saves load', es: 'guardado carga bien' } },
  { big: { en: '1', es: '1' }, what: { en: 'full match', es: 'partido completo' } },
  { big: { en: 'me', es: 'yo' }, what: { en: 'saying yes', es: 'diciendo que sí' } },
]
export const gateLines: Record<Lang, [idle: string, first: string, blocked: string, fixed: string]> = {
  en: [
    'No pass on record, no build. After the checks, it still waits for me.', '245 tests pass.',
    'Blocked. Day 2’s gift had changed from 20 coins to a free hat, and one onboarding check still expected the coins.',
    'The agent wrote the change. The gate caught what it forgot.',
  ],
  es: [
    'Si no pasa, no hay build. Y después de las pruebas, todavía me espera a mí.', 'Las 245 pruebas pasan.',
    'Bloqueado. El regalo del día 2 había cambiado de 20 monedas a un sombrero gratis, y una prueba del onboarding todavía esperaba las monedas.',
    'El agente hizo el cambio. El script encontró lo que se le olvidó.',
  ],
}

const en = {
  metaTitle: 'Jan Faris | AI engineer in Puerto Rico',
  metaDescription: 'Jan Faris ships real products with AI agents from San Juan, Puerto Rico: Dink Club, PÚBLICO, Helm and more. Lead AI Engineer at Cencora, previously Microsoft.',
  skip: 'Skip to the work',
  nav: { label: 'Main', work: 'Work', ship: 'How I ship', path: 'Career', hello: 'Say hello', other: 'Español' },
  lead: 'I ship real products with AI agents, from San Juan, Puerto Rico.',
  role: 'Lead AI Engineer at Cencora. Before that, Microsoft.',
  inSanJuan: 'in San Juan',
  drag: 'Drag the sky to move the sun.',
  fact: 'The city is real: 32,449 buildings and 660 km of streets, from open map data.',
  moreTitle: 'Eight more, all shipped or hosted',
  shipTitle: 'The agent writes the code. A script decides if it ships.',
  shipBody: 'Dink Club is built by Claude Code on a Mac at home, and I steer it from my phone. Every build has to get through this gate, about 25 minutes of checks, before anything reaches Apple.',
  replay: 'Replay the build it blocked',
  shipLink: 'Read the full setup in Ship Note 009',
  pathTitle: 'From jet engines to AI agents',
  helloTitle: 'Say hello',
  helloBody: 'For useful AI, open source, or the tech community in Puerto Rico.',
  linkedin: 'Message me on LinkedIn',
  copied: 'Copied',
  notes: 'Ship Notes',
  apps: 'iPhone apps',
  resume: 'Résumé',
  motionOff: 'Reduce motion',
  motionOn: 'Turn motion on',
  credit: 'Map data',
  ask: 'Tell the page what to do',
  askShort: 'Tell it what to do',
  go: 'Go',
  mic: 'Say it out loud',
  noVoice: 'Voice isn’t available here. Type it instead.',
  agent: 'agent',
  /** The first two move the city, so they only show when it runs. */
  chips: ['Make it sunset', 'Fly me to El Morro', 'Show me the iPhone game', 'Ponlo en español'],
}
const es: typeof en = {
  metaTitle: 'Jan Faris | Ingeniero de IA en Puerto Rico',
  metaDescription: 'Jan Faris lanza productos reales con agentes de IA desde San Juan, Puerto Rico: Dink Club, PÚBLICO, Helm y más. Lead AI Engineer en Cencora, antes en Microsoft.',
  skip: 'Ir a los proyectos',
  nav: { label: 'Principal', work: 'Proyectos', ship: 'Cómo lanzo', path: 'Carrera', hello: 'Escríbeme', other: 'English' },
  lead: 'Lanzo productos reales con agentes de IA, desde San Juan, Puerto Rico.',
  role: 'Lead AI Engineer en Cencora. Antes, en Microsoft.',
  inSanJuan: 'en San Juan',
  drag: 'Arrastra el cielo para mover el sol.',
  fact: 'La ciudad es real: 32,449 edificios y 660 km de calles, con datos abiertos.',
  moreTitle: 'Ocho más, todos lanzados o en línea',
  shipTitle: 'El agente escribe el código. Un script decide si sale.',
  shipBody: 'Dink Club lo construye Claude Code en una Mac en casa, y yo lo dirijo desde el teléfono. Cada build tiene que pasar por aquí, unos 25 minutos de pruebas, antes de que algo le llegue a Apple.',
  replay: 'Ver el build que bloqueó',
  shipLink: 'Lee cómo funciona en la Ship Note 009',
  pathTitle: 'De motores de avión a agentes de IA',
  helloTitle: 'Escríbeme',
  helloBody: 'Para hablar de IA útil, open source o la comunidad tech de Puerto Rico.',
  linkedin: 'Mensaje por LinkedIn',
  copied: 'Copiado',
  notes: 'Ship Notes',
  apps: 'Apps para iPhone',
  resume: 'Résumé',
  motionOff: 'Reducir movimiento',
  motionOn: 'Activar movimiento',
  credit: 'Datos del mapa',
  ask: 'Dile a la página qué hacer',
  askShort: 'Dile qué hacer',
  go: 'Dale',
  mic: 'Dilo en voz alta',
  noVoice: 'Aquí no hay voz disponible. Escríbelo.',
  agent: 'agente',
  chips: ['Ponlo al atardecer', 'Llévame a El Morro', 'Enséñame el juego de iPhone', 'Put it in English'],
}
export const copy: Record<Lang, typeof en> = { en, es }

/** What the agent says once it has done something. */
export const said: Record<Lang, { light: Record<Moment, string>; go: Record<Section, string>; fly(place: string): string; lang: string; copy: string; lost: string; noCity: string }> = {
  en: {
    light: { sunset: 'Sunset, today, in San Juan.', sunrise: 'Sunrise, today, in San Juan.', night: 'Night. The windows come on.', noon: 'Midday. Short shadows.', now: 'This is the light there right now.' },
    go: {
      top: 'Back to the start.', dink: 'Dink Club. That’s real footage from the game.', publico: 'PÚBLICO, standing on the street you see in the clip.', helm: 'Helm. A Mac, run from an iPhone.', intent: 'Intent. You’re using the same idea now.',
      more: 'The other eight.', ship: 'This is the gate every build has to pass.', path: 'Where Jan has worked, newest first.', hello: 'Message Jan on LinkedIn, or copy the email.',
    },
    fly: place => `${place}. Scroll to come back.`, lang: 'It’s in English.', copy: 'Email copied.',
    lost: 'Try a place in San Juan, a project, “sunset”, or “español”.',
    noCity: 'The 3D map can’t run in this browser. Try a project, “career”, or “español”.',
  },
  es: {
    light: { sunset: 'El atardecer de hoy en San Juan.', sunrise: 'El amanecer de hoy en San Juan.', night: 'De noche. Se prenden las ventanas.', noon: 'Mediodía. Sombras cortas.', now: 'Así está la luz allá ahora mismo.' },
    go: {
      top: 'De vuelta al principio.', dink: 'Dink Club. Eso es el juego de verdad.', publico: 'PÚBLICO, parado en la calle que ves en el clip.', helm: 'Helm. Una Mac, manejada desde el iPhone.', intent: 'Intent. Ahora mismo estás usando la misma idea.',
      more: 'Los otros ocho.', ship: 'Por aquí tiene que pasar cada build.', path: 'Dónde ha trabajado Jan, lo más reciente primero.', hello: 'Escríbele a Jan por LinkedIn, o copia el email.',
    },
    fly: place => `${place}. Haz scroll para volver.`, lang: 'Ya está en español.', copy: 'Email copiado.',
    lost: 'Prueba con un lugar de San Juan, un proyecto, “atardecer” o “english”.',
    noCity: 'El mapa 3D no corre en este navegador. Prueba con un proyecto, “carrera” o “english”.',
  },
}
