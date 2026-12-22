import type { Lang } from '../content'
import type { Section } from './copy'
import type { Moment } from './light'
import type { Place } from './places'

export type Move =
  | { act: 'go'; to: Section }
  | { act: 'fly'; to: Place }
  | { act: 'light'; to: Moment }
  | { act: 'lang'; to: Lang }
  | { act: 'copy' }

const go = (to: Section): Move => ({ act: 'go', to })
const fly = (to: Place): Move => ({ act: 'fly', to })
const light = (to: Moment): Move => ({ act: 'light', to })

/** What a visitor can ask for, in English or Spanish. The first line that matches wins, so narrow ones come first. */
const rules: [RegExp, Move][] = [
  [/espa[nñ]ol|spanish/i, { act: 'lang', to: 'es' }],
  [/ingl[eé]s|english/i, { act: 'lang', to: 'en' }],
  [/hato rey|milla de oro/i, fly('hatorey')],
  [/condado/i, fly('condado')],
  [/santurce|placita/i, fly('santurce')],
  [/ocean park/i, fly('oceanpark')],
  [/miramar/i, fly('miramar')],
  [/isla grande/i, fly('islagrande')],
  [/escambr/i, fly('escambron')],
  [/capitol/i, fly('capitolio')],
  [/morro/i, fly('morro')],
  [/viejo san juan|old san juan/i, fly('oldsanjuan')],
  [/dink|pickle|iphone game|juego de iphone/i, go('dink')],
  [/p[uú]blico\b/i, go('publico')],
  [/\bhelm\b/i, go('helm')],
  [/\bintent\b/i, go('intent')],
  [/lupa|vantage|demotape|tone.?spec|\bjanga\b|\bblok\b|wandr|usableai|(more|other|otros|m[aá]s) (projects|apps|proyectos)/i, go('more')],
  [/sunset|golden hour|atardecer|puesta/i, light('sunset')],
  [/sunrise|dawn|amanecer/i, light('sunrise')],
  [/\bnight\b|noche/i, light('night')],
  [/\bnoon\b|midday|mediod[ií]a/i, light('noon')],
  [/right now|what time|qu[eé] hora|ahora mismo/i, light('now')],
  [/how.*(ship|build)|c[oó]mo.*(lanz|constru)|release gate/i, go('ship')],
  [/copy.*email|copia.*(email|correo)/i, { act: 'copy' }],
  [/career|carrera|experienc|r[eé]sum[eé]|\bcv\b|curr[ií]culum|microsoft|cencora|xtillion|pratt|where.*work|d[oó]nde.*trabaj/i, go('path')],
  [/contact|e-?mail|correo|linkedin|\bhire\b|contrat|say hello|escr[ií]b|(talk|write|message) (to )?(jan|you|him)|hablar/i, go('hello')],
  [/\b(projects?|proyectos?|portfolio|portafolio|your work|the work|apps?)\b/i, go('dink')],
  [/^(home|top|inicio|back to the top)$/i, go('top')],
]
export const moveFor = (text: string) => rules.find(([words]) => words.test(text))?.[1] ?? null
