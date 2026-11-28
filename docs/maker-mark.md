# The maker's mark: the dial

Jan's mark on everything he ships, chosen 2026-11-28: a blue dial (Ultramarine `#2438E8`) with JF, sixty ticks,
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

Each iPhone app's number shows beside its meta line (`number` in `src/bahia/copy.ts`), with one sentence under the work
heading that explains the gaps. `scripts/make-og.mjs` draws the share picture with the dial.
