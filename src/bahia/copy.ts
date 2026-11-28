import type { Lang } from '../content'

// Every claim here comes from content.ts, posts.ts, the current homepage, or
// the product's own repo and site (Intent: intentmac.vercel.app; PÚBLICO: publicopr.com;
// Helm: its landing page on the helm-relay worker).
export const EMAIL = 'jankarlo.faris@outlook.com'

type Text = Record<Lang, string>

/** One spoken request in the Intent panel: what you say, and the app command it presses. */
export type NotchLine = { say: string; did: string; effect: 'bigger' | 'center' | 'bold' }

export type FeaturedProject = {
  name: string
  /** An iPhone app's number in the order Jan started them (the maker's mark; ~/dink-club/marketing/jan-mark/apps.json). */
  number?: number
  link: string
  linkLabel: Text
  meta: Text
  body: Text
  note?: Text
  tech: string[]
  video?: { src: string; poster: string }
  pipeline?: Record<Lang, string[]>
  /** Intent: a drawn notch hears a few requests and the document changes. Commands use Word's English
   *  names in both languages, as Intent shows them; Spanish speech still presses English menus. */
  notch?: { app: string; doc: string; lines: Record<Lang, NotchLine[]> }
  /** Helm: a drawn Mac mirrored on an iPhone; a tap on the phone moves the Mac's cursor, then a spoken request. */
  helm?: { say: Text }
  /** Route-board stops along the foot of the frame (PÚBLICO). */
  route?: string[]
  /** Brand color for the frame's edge and glow; the page keeps its one accent. */
  tint?: string
  stats?: { value: string; label: Text }[]
}

export type SmallProject = {
  name: string
  number?: number
  link: string
  linkLabel: Text
  meta: Text
  body: Text
  image?: { src: string; alt: Text }
  code?: string
}

export const featured: FeaturedProject[] = [
  {
    name: 'Dink Club',
    number: 7,
    link: 'https://playdinkclub.com',
    linkLabel: { en: 'Open Dink Club', es: 'Abrir Dink Club' },
    meta: { en: 'Game · App Store · 2026', es: 'Juego · App Store · 2026' },
    body: {
      en: 'Pickleball for iPhone at a beach club. Climb a ladder of eight rivals, or play your friends online, one against one or in pairs.',
      es: 'Pickleball para iPhone en un club de playa. Sube una escalera de ocho rivales o juega online con tus panas, uno contra uno o en parejas.',
    },
    note: {
      en: 'Free on the App Store. Clip recorded in the game.',
      es: 'Gratis en el App Store. Clip grabado en el juego.',
    },
    tech: ['Unity 6', 'Cloudflare Workers', 'Game Center'],
    video: { src: '/demos/dinkclub.mp4', poster: '/demos/dinkclub.jpg' },
    tint: '#ffe34d',
    stats: [
      { value: '8', label: { en: 'rivals on the ladder', es: 'rivales en la escalera' } },
      { value: '1v1 · 2v2', label: { en: 'online with friends', es: 'online con tus panas' } },
    ],
  },
  {
    name: 'PÚBLICO',
    number: 4,
    link: 'https://publicopr.com',
    linkLabel: { en: 'Open PÚBLICO', es: 'Abrir PÚBLICO' },
    meta: { en: 'Game · TestFlight beta · 2026', es: 'Juego · Beta en TestFlight · 2026' },
    body: {
      en: 'Drive the real San Juan, street by street. Pick up riders on streets you know, get paid, and pass your friends on the weekly board.',
      es: 'Maneja el San Juan real, calle por calle. Recoge pasajeros por calles que conoces, cobra y pásale a tus panas en la tabla de la semana.',
    },
    note: {
      en: 'Free public beta for iPhone, iPad, and Apple TV, in Spanish and English. Clip recorded in the game’s Apple TV version; car models by Quaternius / Kay Lousberg (CC0) and Poly by Google (CC BY 3.0, modified).',
      es: 'Beta pública y gratis para iPhone, iPad y Apple TV, en español y en inglés. Clip grabado en la versión del juego para Apple TV; carros de Quaternius / Kay Lousberg (CC0) y Poly by Google (CC BY 3.0, modificados).',
    },
    tech: ['Unity 6', 'Cloudflare Workers', 'OpenStreetMap'],
    video: { src: '/demos/publico.mp4', poster: '/demos/publico.jpg' },
    route: ['Viejo San Juan', 'Puerta de Tierra', 'Condado', 'Santurce', 'Hato Rey', 'Isla Grande', 'Ocean Park', 'Miramar'],
    tint: '#ffd400',
    stats: [
      { value: '748 km', label: { en: 'of real San Juan streets', es: 'de calles reales de San Juan' } },
      { value: '43', label: { en: 'landmarks to collect', es: 'sitios conocidos para coleccionar' } },
    ],
  },
  {
    name: 'Helm',
    number: 6,
    link: 'https://helm-relay.kept-opaque-relay-cloudflare.workers.dev',
    linkLabel: { en: 'Open Helm', es: 'Abrir Helm' },
    meta: { en: 'iPhone + Mac app · Private beta · 2026', es: 'App para iPhone y Mac · Beta privada · 2026' },
    body: {
      en: 'Your Mac in your hand. Helm streams your Mac to your iPhone, and you run it by touch, keyboard, or voice, from anywhere. Say “Hey Helm” and an AI agent does the clicking for you.',
      es: 'Tu Mac en tu mano. Helm transmite tu Mac a tu iPhone y lo manejas con toques, teclado o voz, desde donde estés. Di “Hey Helm” y un agente de IA hace los clics por ti.',
    },
    note: {
      en: 'Private beta on TestFlight. Face ID before every session, and a new iPhone can’t connect until you approve it on the Mac.',
      es: 'Beta privada en TestFlight. Pide Face ID en cada sesión, y un iPhone nuevo no se conecta hasta que lo apruebas desde tu Mac.',
    },
    tech: ['Swift', 'ScreenCaptureKit', 'HEVC', 'Cloudflare Workers', 'Computer-use agent'],
    helm: { say: { en: 'Hey Helm, answer Luis’s email', es: 'Hey Helm, contesta el email de Luis' } },
  },
  {
    name: 'Intent',
    link: 'https://intentmac.vercel.app',
    linkLabel: { en: 'Open Intent', es: 'Abrir Intent' },
    meta: { en: 'Mac app · Public beta · 2026', es: 'App para Mac · Beta pública · 2026' },
    body: {
      en: 'Talk to the apps on your Mac. Hold a key and say what you want, in English or Spanish. Intent presses the matching menu or button, finds the part of a document you described, or carries the work into the next app.',
      es: 'Háblale a las apps de tu Mac. Aguanta una tecla y di lo que quieres, en español o en inglés. Intent le da al menú o al botón que corresponde, encuentra la parte del documento que describiste o pasa el trabajo a la próxima app.',
    },
    note: {
      en: 'Public beta for Apple Silicon Macs. Your voice becomes text on your Mac, and Intent never sends, buys, deletes, or signs in for you.',
      es: 'Beta pública para Macs con Apple Silicon. Tu voz se convierte en texto en tu Mac, e Intent nunca envía, compra, borra ni inicia sesión por ti.',
    },
    tech: ['Swift', 'SpeechAnalyzer', 'Accessibility API', 'LLM routing'],
    notch: {
      app: 'Word',
      doc: 'Q4 Launch Plan',
      lines: {
        en: [
          { say: 'make the title bigger', did: 'Grow Font', effect: 'bigger' },
          { say: 'center it', did: 'Center', effect: 'center' },
          { say: 'ponlo en negrita', did: 'Bold', effect: 'bold' },
        ],
        es: [
          { say: 'agranda el título', did: 'Grow Font', effect: 'bigger' },
          { say: 'céntralo', did: 'Center', effect: 'center' },
          { say: 'make it bold', did: 'Bold', effect: 'bold' },
        ],
      },
    },
  },
  {
    name: 'Lupa',
    link: 'https://lupa-seven.vercel.app',
    linkLabel: { en: 'Open Lupa', es: 'Abrir Lupa' },
    meta: { en: 'Internal tool · 2026', es: 'Herramienta interna · 2026' },
    body: {
      en: 'Turns a weak website into a concrete sales conversation. Lupa audits local businesses, builds a personalized Spanish demo for each lead, and sends the pitch over WhatsApp.',
      es: 'Convierte una web con problemas en una propuesta concreta. Lupa audita negocios locales, genera una demo personalizada en español para cada prospecto y envía la propuesta por WhatsApp.',
    },
    note: {
      en: 'Used by me and my partner to pitch local businesses in Puerto Rico.',
      es: 'Mi socio y yo lo usamos para presentar propuestas a negocios locales en Puerto Rico.',
    },
    tech: ['Next.js 16', 'React 19', 'Gemini 3', 'Supabase', 'Stripe'],
    pipeline: {
      en: ['Maps search', 'AI audit', 'Spanish demo site', 'WhatsApp pitch'],
      es: ['Búsqueda en Maps', 'Auditoría IA', 'Demo en español', 'Pitch por WhatsApp'],
    },
    stats: [
      { value: '120+', label: { en: 'demo sites generated', es: 'sitios demo generados' } },
      { value: '7', label: { en: 'business categories', es: 'categorías de negocio' } },
    ],
  },
  {
    name: 'Vantage',
    link: 'https://vantagepr.vercel.app',
    linkLabel: { en: 'Open Vantage', es: 'Abrir Vantage' },
    meta: { en: 'Real estate · 2025', es: 'Bienes raíces · 2025' },
    body: {
      en: 'Find properties in Puerto Rico by describing them aloud. Voice search, listings, and tools for agents.',
      es: 'Encuentra propiedades en Puerto Rico describiéndolas en voz alta. Búsqueda por voz, listings y herramientas para agentes.',
    },
    tech: ['Next.js', 'Claude', 'ElevenLabs', 'Stripe'],
    video: { src: '/demos/vantage.mp4', poster: '/demos/vantage.jpg' },
  },
  {
    name: 'demotape',
    link: 'https://github.com/janfaris/demotape',
    linkLabel: { en: 'View on GitHub', es: 'Ver en GitHub' },
    meta: { en: 'Open source · npm · 2026', es: 'Open source · npm · 2026' },
    body: {
      en: 'Recording a new demo should not mean repeating every click by hand. A CLI that turns a JSON script into a video, handling login, page readiness, and export formats.',
      es: 'Grabar otra demo no debería exigir repetir cada clic a mano. Un CLI que convierte un guion JSON en video: maneja el login, espera a que cargue la página y exporta en varios formatos.',
    },
    note: { en: 'This clip was recorded with demotape.', es: 'Este clip se grabó con demotape.' },
    tech: ['TypeScript', 'Playwright', 'FFmpeg', 'Zod'],
    video: { src: '/demos/demotape.mp4', poster: '/demos/demotape.jpg' },
  },
]

export const alsoShipped: SmallProject[] = [
  {
    name: 'Janga',
    number: 3,
    link: 'https://apps.apple.com/us/app/janga/id6744530407',
    linkLabel: { en: 'View on the App Store', es: 'Ver en el App Store' },
    meta: { en: 'iOS app · 2025', es: 'App iOS · 2025' },
    body: { en: 'Helps people find where to hang out. Live on the App Store.', es: 'Ayuda a encontrar dónde janguear. Disponible en el App Store.' },
    image: { src: '/demos/janga.jpg', alt: { en: 'Janga App Store artwork', es: 'Arte de Janga en el App Store' } },
  },
  {
    name: 'Blok',
    link: 'https://www.blokpr.co',
    linkLabel: { en: 'Open Blok', es: 'Abrir Blok' },
    meta: { en: 'PropTech · 2025', es: 'PropTech · 2025' },
    body: {
      en: 'Brings condo management into WhatsApp, where residents and administrators already communicate.',
      es: 'Lleva la administración del condominio a WhatsApp, donde ya se comunican residentes y administradores.',
    },
    image: { src: '/demos/blok.jpg', alt: { en: 'Blok product screen', es: 'Pantalla de Blok' } },
  },
  {
    name: 'Wandr',
    link: 'https://wandrtravelai.com',
    linkLabel: { en: 'Open Wandr', es: 'Abrir Wandr' },
    meta: { en: 'Travel · 2025', es: 'Viajes · 2025' },
    body: {
      en: 'Brings itineraries, flights, and local events into one AI-assisted trip plan.',
      es: 'Reúne itinerarios, vuelos y eventos locales en un plan de viaje asistido por IA.',
    },
    image: { src: '/demos/wandr.jpg', alt: { en: 'Wandr product screen', es: 'Pantalla de Wandr' } },
  },
  {
    name: 'spanish-tone-spec',
    link: 'https://www.npmjs.com/package/spanish-tone-spec',
    linkLabel: { en: 'View on npm', es: 'Ver en npm' },
    meta: { en: 'Open source · npm · 2026', es: 'Open source · npm · 2026' },
    body: {
      en: 'Helps LLMs write for a specific Spanish-speaking region, with tone controlled in the prompt.',
      es: 'Ayuda a los LLMs a escribir para una región hispanohablante específica; el tono se controla desde el prompt.',
    },
    code: 'npm i spanish-tone-spec',
  },
  {
    name: 'usableai',
    link: 'https://instagram.com/usableai',
    linkLabel: { en: 'See @usableai', es: 'Ver @usableai' },
    meta: { en: 'Content engine · 2026', es: 'Motor de contenido · 2026' },
    body: {
      en: 'Turns curated AI news into Spanish Instagram carousels with visual QA. The private engine behind @usableai.',
      es: 'Convierte noticias curadas de IA en carruseles en español con QA visual. El motor privado detrás de @usableai.',
    },
  },
]

export const stops = [
  {
    company: 'Pratt & Whitney',
    role: 'Software Engineer',
    period: { en: '2021 - 2023', es: '2021 - 2023' },
    body: {
      en: 'F-135 DevSecOps. Cut build time 90% by automating and securing CI/CD.',
      es: 'DevSecOps para el F-135. Reduje el build time 90% automatizando y asegurando CI/CD.',
    },
  },
  {
    company: 'Xtillion',
    role: 'Associate Engineer',
    period: { en: '2024 - 2025', es: '2024 - 2025' },
    body: {
      en: 'Led a 12-month migration from SQL Server and SSRS to Retool, Snowflake, dbt, and GitHub Actions, generating 5,000+ reports daily.',
      es: 'Lideré una migración de 12 meses de SQL Server y SSRS a Retool, Snowflake, dbt y GitHub Actions, que genera 5,000+ reportes diarios.',
    },
  },
  {
    company: 'Microsoft',
    role: 'Software Engineer II',
    period: { en: '2025 - 2026', es: '2025 - 2026' },
    body: {
      en: 'Trust Platform, Commerce Core. Built PRPilot, an autonomous PR-review agent across 7+ repositories that processed 50-100 PRs a week.',
      es: 'Trust Platform, Commerce Core. Construí PRPilot, un agente autónomo que revisaba PRs en 7+ repositorios y procesaba 50-100 PRs por semana.',
    },
  },
  {
    company: 'Cencora',
    role: 'Lead AI Engineer',
    period: { en: 'Aug 2026 - Present', es: 'Ago 2026 - Presente' },
    body: {
      en: 'Leading the engineering and production delivery of AI capabilities for healthcare and pharmaceutical supply-chain analytics.',
      es: 'Liderando la ingeniería y la puesta en producción de capacidades de IA para salud y analítica de la cadena de suministro farmacéutica.',
    },
  },
]

export const socials = [
  { label: 'GitHub', href: 'https://github.com/janfaris' },
  { label: 'LinkedIn', href: 'https://linkedin.com/in/jan-faris-garcia' },
  { label: 'X', href: 'https://x.com/jankfaris' },
  { label: 'Instagram', href: 'https://www.instagram.com/jankfaris/' },
]

const en = {
  metaTitle: 'Jan Faris | AI engineer in Puerto Rico',
  metaDescription: 'Jan Faris ships real products with AI agents from San Juan, Puerto Rico: Dink Club, PÚBLICO, Helm and more. Lead AI Engineer at Cencora, previously Microsoft.',
  skip: 'Skip to content',
  nav: { work: 'Work', apps: 'Apps', notes: 'Ship Notes', resume: 'Résumé', menu: 'Menu', close: 'Close menu', switchLabel: 'Leer en español', switchTo: 'ES' },
  sound: { on: 'Sound on', off: 'Sound off', label: 'Night sounds: coquís and waves' },
  hello: 'Say hello',
  hero: {
    eyebrow: 'AI engineer in San Juan, Puerto Rico',
    sub: 'I ship real products with AI agents, and share what works and what breaks. Lead AI Engineer at Cencora, previously Microsoft.',
    work: 'See the work',
    follow: 'Follow the build on X',
    how: 'How I build',
  },
  island: {
    steps: [
      { title: 'Built in Puerto Rico.', body: 'I grew up here, and I build here. Local context is a moat, and Spanish-first software is bigger than people think.' },
      { title: 'Native, not translated.', body: 'Lupa pitches local businesses in Puerto Rican Spanish. I open-sourced the tone system behind it as spanish-tone-spec.' },
    ],
    caption: 'The glow on this page is a nod to Mosquito Bay in Vieques, where the water lights up when you move through it.',
    mapLabel: 'Map of Puerto Rico with San Juan marked',
  },
  work: {
    title: 'Things I’ve shipped.',
    sub: 'Twelve products built end to end. Two on npm, two on the App Store, and two in public beta.',
    numbers: 'My iPhone apps carry a number, in the order I started them. Seven so far. Three reached the App Store; the first, from 2020, isn’t shown here.',
    dial: 'Spin the dial',
    stats: [
      { value: '12', label: 'products shipped' },
      { value: '2', label: 'npm packages' },
      { value: '2', label: 'App Store apps' },
    ],
    also: 'Also shipped',
    pipeline: 'How it works',
    listening: 'Listening',
    notchLabel: 'Intent hears three requests, one in Spanish, and Word makes the title bigger, centers it, and makes it bold.',
    helmLabel: 'A Mac’s screen mirrored on an iPhone. A tap on the phone moves the Mac’s cursor, then a spoken “Hey Helm” request.',
  },
  path: {
    title: 'From jet engines to AI agents.',
    intro: 'Hey, I’m Jan. I’ve shipped software for jet engines, healthcare data, and Microsoft’s commerce platform. Now I’m Lead AI Engineer at Cencora.',
    resume: 'Full résumé',
    portrait: 'Jan Faris',
  },
  notes: {
    title: 'Ship Notes',
    sub: 'What I learn shipping AI products, written down and numbered.',
    all: 'All Ship Notes',
    english: 'EN',
    tool: 'Weighing an AI idea? Try',
    toolName: 'Should this be AI?',
    toolTail: 'a 3-minute decision tool.',
  },
  contact: {
    title: 'Good work starts with a conversation.',
    body: 'For conversations about useful AI, open source, or the tech community in Puerto Rico, say hello on LinkedIn or email me.',
    copy: 'Copy email',
    copied: 'Copied',
  },
  footer: 'Hecho en Puerto Rico · © 2026 Jan Faris',
  motionOff: 'Reduce motion',
  motionOn: 'Turn motion on',
}

const es: typeof en = {
  metaTitle: 'Jan Faris | Ingeniero de IA en Puerto Rico',
  metaDescription: 'Jan Faris lanza productos reales con agentes de IA desde San Juan, Puerto Rico: Dink Club, PÚBLICO, Helm y más. Lead AI Engineer en Cencora, antes en Microsoft.',
  skip: 'Saltar al contenido',
  nav: { work: 'Trabajo', apps: 'Apps', notes: 'Ship Notes', resume: 'Résumé', menu: 'Menú', close: 'Cerrar menú', switchLabel: 'Read in English', switchTo: 'EN' },
  sound: { on: 'Sonido sí', off: 'Sonido no', label: 'Sonidos de noche: coquíes y olas' },
  hello: 'Hablemos',
  hero: {
    eyebrow: 'Ingeniero de IA en San Juan, Puerto Rico',
    sub: 'Lanzo productos reales con agentes de IA y cuento lo que funciona y lo que se rompe. Lead AI Engineer en Cencora, antes en Microsoft.',
    follow: 'Sigue el build en X',
    how: 'Cómo construyo (en inglés)',
    work: 'Ver el trabajo',
  },
  island: {
    steps: [
      { title: 'Hecho en Puerto Rico.', body: 'Crecí aquí y construyo aquí. El contexto local es una ventaja, y el software en español primero es más grande de lo que parece.' },
      { title: 'Nativo, no traducido.', body: 'Lupa le presenta propuestas a negocios locales en español puertorriqueño. El sistema de tono detrás está en npm como spanish-tone-spec.' },
    ],
    caption: 'El brillo de esta página es un guiño a la Bahía Mosquito en Vieques, donde el agua se ilumina cuando te mueves en ella.',
    mapLabel: 'Mapa de Puerto Rico con San Juan marcado',
  },
  work: {
    title: 'Lo que he lanzado.',
    sub: 'Doce productos de principio a fin. Dos en npm, dos en el App Store y dos en beta pública.',
    numbers: 'Mis apps de iPhone llevan un número, en el orden en que las empecé. Van siete. Tres llegaron al App Store; la primera, de 2020, no está aquí.',
    dial: 'Gira el dial',
    stats: [
      { value: '12', label: 'productos lanzados' },
      { value: '2', label: 'paquetes npm' },
      { value: '2', label: 'apps en el App Store' },
    ],
    also: 'También lancé',
    pipeline: 'Cómo funciona',
    listening: 'Escuchando',
    notchLabel: 'Intent escucha tres peticiones, una en inglés, y Word agranda el título, lo centra y lo pone en negrita.',
    helmLabel: 'La pantalla de un Mac en un iPhone. Un toque en el teléfono mueve el cursor del Mac y luego se le pide algo con “Hey Helm”.',
  },
  path: {
    title: 'De motores de avión a agentes de IA.',
    intro: '¡Hola! Soy Jan. He lanzado software para motores de avión, datos de salud y la plataforma de comercio de Microsoft. Hoy soy Lead AI Engineer en Cencora.',
    resume: 'Résumé completo',
    portrait: 'Jan Faris',
  },
  notes: {
    title: 'Ship Notes',
    sub: 'Lo que aprendo lanzando productos de IA, por escrito y numerado.',
    all: 'Todas las Ship Notes',
    english: 'EN',
    tool: '¿Evaluando una idea con IA? Prueba',
    toolName: '¿Esto debería usar IA?',
    toolTail: 'una herramienta de decisión de 3 minutos.',
  },
  contact: {
    title: 'Las buenas ideas se conversan.',
    body: 'Para conversar sobre IA útil, open source o la comunidad tech de Puerto Rico, escríbeme por LinkedIn o por email.',
    copy: 'Copiar email',
    copied: 'Copiado',
  },
  footer: 'Hecho en Puerto Rico · © 2026 Jan Faris',
  motionOff: 'Reducir movimiento',
  motionOn: 'Activar movimiento',
}

export const copy: Record<Lang, typeof en> = { en, es }
