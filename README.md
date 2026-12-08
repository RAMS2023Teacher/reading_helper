# Reading Helper

A reading support for kids. Paste a passage, and it shows in large, well-spaced
text. Tap any word to break it into parts and hear each part, then the whole word.

## Use it

Open `index.html` in Chrome. There is nothing to install, and nothing leaves the
device: no accounts, no uploads. Settings and the last passage are remembered in
the browser.

## What it does

- **Reading view:** text size, letter/word/line spacing, page color, voice speed, and a
  choice of voice (the most natural-sounding voice on the device is picked first).
- **Line guide:** keeps one line clear and fades the rest. Move it with the arrow keys,
  the mouse, the ▲ ▼ buttons, or by tapping a line.
- **Word card:** tap a word to see it split.
  - Longer words split into syllables: `but-ter-fly`.
  - One-syllable words split into starting sound + the rest: `sh-ip`.
  - Irregular words (`said`, `the`, `was`) are shown whole.

## Fixing a word that splits badly

Word splitting is rules plus a list of exceptions in `js/syllables.js`. To fix a
word, add it to `EXCEPTIONS` with hyphens where the breaks go (`lem-on`). Words to
show whole go in `HEART_WORDS`. How a part is pronounced can be adjusted in
`SYLLABLE_SOUNDS` and `ONSET_SOUNDS`.

Run the tests with `npm test`. `npm run build` packs everything into the single file
`reading-helper.html` for sharing without a web host.

## Planned

- Moving the line guide by webcam gaze.
- Listen-along mode that follows the child reading aloud.

This is a reading support. It does not diagnose or treat vision or reading conditions.
