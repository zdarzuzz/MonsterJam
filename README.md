# Monster Jam

An original browser-based musical meadow built with React, CSS, HTML and the Web Audio API.

## Run locally

```sh
npm install
npm run dev
node --test tests/*.test.js
npm run build
```

## Architecture

- `src/monsters.js` — nine character species, diatonic pitches and original harmonized step patterns.
- `src/ensemble.js` — individual performer identity, 12×8 meadow capacity, five-second egg regeneration, save migration and adaptive ensemble gain.
- `src/timbres.js` — additive/modal acoustic sound modelling, with exciter spectra corresponding to selectable wave shapes.
- `public/sounds/` — five original, generated and edited one-shot Foley sounds (creature call, whisper, earthy stomp, twig crack, wing flutter), mono PCM WAV.
- `src/audio.js` — hybrid Web Audio sample playback and acoustic oscillator modelling, ADSR, filter resonance, distortion, shared delay and convolution-reverb buses with individual sends, per-voice mixer, master compressor and audio recording.
- `src/main.jsx` — meadow grid, drag and drop, inspector, tutorial, transport, save/import/share and loading.
- `src/style.css` — responsive layout, six-frame performance loops, interface feedback and visual effects.
- `public/art/` — original generated meadow, nine original individual egg illustrations, individual sleep illustrations and 6×3 transparent performance atlases, compressed as WebP.

## Musical system

Four melodic species have eight editable diatonic pitches (C–C) and selectable oscillator spectra. Their tones model bowed wood, a marimba, plucked strings, and small bells. Five unpitched species each have eight sample-register variations; they play original dry creature voices and woodland Foley rather than chromatic pitches. Every species has an eight-step sequencer. The default 96 BPM arrangement has C major for steps 1–4 and Am7 for steps 5–8, a shared light swing, quieter offbeats and complementary entrances. A species can appear multiple times: every instance has separate settings, synchronized phrasing, slight variation and adaptive volume. Manual edits can create other harmonies and rhythms.

Each egg is a separate hand-drawn cutout based on its performer’s silhouette and material: fur, feathers, folded wings, leaves, bells, moss or bark. The hatchery regenerates each species five seconds after placement. A 12×8 grid supports up to 96 performers, with compact sprites in crowded arrangements. Fatigue is optional; performers rest and resume on a step boundary. Six-pose animated loops follow tempo, with gentle CSS easing between performance gestures.

User settings persist locally; a share link encodes a composition in its fragment. Version 1 and 2 stock arrangements and untouched default mix/envelope settings migrate automatically; individualized patterns and custom values are preserved. Recording uses the browser's supported MediaRecorder format (typically WebM/Opus or M4A). Click sounds are not included.

Use the meadow's “Очистить поляну” button to stop the ensemble, send walking creatures to the edges and flying creatures upwards, then reset all eggs and free every cell. “Вернуть ансамбль” restores the previous individual settings until a new monster is placed. An active audio recording is finished before the reset.

Select any performer to show its settings and the small **Удалить** button at the bottom right of the character. It removes only that performer and its audio channel, leaving the rest of the arrangement intact. A brief soap-bubble burst animates the removed character without affecting playback.

## Hosting

The production build uses a relative Vite base. Runtime art and audio paths are resolved into absolute URLs against the page address, so stylesheets in assets/ cannot accidentally resolve monster images from the wrong directory. The same build works on a dedicated domain and under any GitHub Pages project subdirectory. The complete static site is generated in `dist/` with `npm run build`.

### GitHub Pages

1. Create a repository and push the contents of this folder to its main branch.
2. In Settings → Pages, select **Deploy from a branch**, branch **main**, folder **/docs**. Save.
3. For later updates, run `npm ci` and `npm run build:pages`, commit both changed sources and the generated `docs/` folder, then push.

Both the full source and the ready-built static website are included; do not commit node_modules.
