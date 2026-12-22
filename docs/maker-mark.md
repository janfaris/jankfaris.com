# The maker's mark: the dial

Jan's mark on everything he ships, chosen 2026-11-28: a blue dial (Ultramarine `#2438E8`) with his initials JKFG (Jan Karlo Faris García; JF until he asked for the full name the same day; stacked JK over FG under 28 px), sixty ticks,
"ANOTHER JAN FARIS APP · SAN JUAN · PUERTO RICO", and each app's number. It replaces the JFKG sticky note
(the old `badge.js` / `badge.svg`) and the teal favicon. On the homepage the dial also stands at the top beside his name, where the JF monogram was, and in the footer (both his asks of 2026-11-28); the monogram (`src/JFMark.tsx`) remains in the inner pages' footers.

The files here are copies. The source, the rules and the app numbers are in `~/dink-club/marketing/jan-mark/`
(`kit.py` builds `kit/`; read `kit/README.md`). Change them there and copy again.

| Served at | What |
|---|---|
| `/dial/v1.js` | The web tag: `<script src="https://www.janfaris.com/dial/v1.js" defer></script>` then `<jf-dial n="7"></jf-dial>`. A pinned version: a change in look ships as `v2.js`. |
| `/badge.js` | The same file, so pages that still use `<jf-badge>` now draw the dial. |
| `/dial/dial.svg`, `/dial/dial-mid.svg`, `/dial/dial-tiny.svg`, `/badge.svg` | The dial with no number: full, from 28 px, under 28 px. |
| `/favicon.svg`, `/apple-touch-icon.png` | The tiny dial; a square version for home screens. |

For a site whose security rules allow no inline styles (playdinkclub.com), do not load the tag: paste the static
snippet from the kit and its CSS, as that site's footer does.

## The site's own blue (2026-11-28)

Jan asked for the site's blue to match the mark. Two values, because ultramarine is too dark to read on the dark pages:

| Use | Value | Where |
|---|---|---|
| Fills that carry white words (buttons, selection) | `#2438E8` | `--accent` in `src/bahia/bahia.css`; `--indigo-deep` (dark) and `--indigo` (light) in `src/index.css` |
| Words, icons, focus rings and thin lines on dark | `#6F83FF` (6.2:1 on the homepage's night) | `--accent-text` in bahia.css; `--indigo` (dark) in index.css |

The homepage's particle field and the panels' cyan glints were left as they were: they are the bay, not the brand colour.

Each iPhone app’s number beside its meta line (`number` in `src/bahia/copy.ts`) opens its player entry. `scripts/make-og.mjs` draws the share picture with the dial.

## The cinematic player (2026-12-14)

The homepage (`src/city`) links to the cinematic iPhone app player at `/apps` and `/es/apps`. The blue-hour homepage that
came before it stays at `/lab/bahia` and `/es/lab/bahia`, out of search results.
It uses five equally spaced stops from `src/apps/apps.ts`, newest first. The app numbers stay
the same as on the maker’s mark. For example, `/apps#4` opens PÚBLICO.
The close control opens the original dial on the same app. The former local preview
addresses `/lab/player` and `/es/lab/player` redirect to the corresponding player.

The Git tag `rollback/pre-blue-hour-2026-12-14` preserves the full previous production
portfolio at `1f8dcaa`, including the Bahía particle homepage and the large blue dial.

## The original dial (2026-11-28)

`src/apps/DialMap.tsx` (+ `apps.ts`, `dial-map.css`), at `/apps/classic` and `/es/apps/classic`. The mark is a dial bigger than the
screen that is spun by hand (drag, scroll, arrow keys, the two buttons, a sideways swipe on the words). Each iPhone
app sits at its hour; the one under the pointer fills the screen, with its clip from `public/demos` where it has one.
`#4` in the address opens on that hour. The hours for the two private projects, 2 and 5, stay empty. The dial skips both.

It clicks (sound made in the page; the button remembers the choice). Touch: on Android `navigator.vibrate` buzzes each
tick and each lock. An iPhone cannot be buzzed by a web page: from iOS 26.5 Safari taps the phone only when a finger
itself flips a real switch, so the two arrows are switches under the finger and tap back, and a held drag uses the native switch on supported iPhones. A tap on a number sends the dial to it.

Short links live in `vercel.json`: `/7` goes to Dink Club, `/4` to PÚBLICO, `/3` to Janga, `/6` to Helm; `/1`, `/2`
and `/5` lead to the app player. Only `/1` selects a specific app, Flashher.
