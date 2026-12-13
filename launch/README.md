# Dog Pass launch film

**The doorbell started it.** A 22-second product film about a greeting, three barks and a fictional reply. Both cuts use 60 fps H.264 video and 48 kHz stereo AAC.

| Cut | Video | Upload cover |
| --- | --- | --- |
| Widescreen, 1920 × 1080 | [Watch or download](output/Dog-Pass-widescreen.mp4) | [JPG](output/Dog-Pass-widescreen.jpg) |
| Vertical, 1080 × 1920 | [Watch or download](output/Dog-Pass-vertical.mp4) | [JPG](output/Dog-Pass-vertical.jpg) |

[English captions](output/Dog-Pass.en.srt) fit both cuts. The widescreen end card includes a QR code for [Dog Pass](https://dog-pass.vercel.app/). The phone cut uses a larger web address.

## Render locally

Use Node 22.19 or later, FFmpeg with libx264, and FFprobe. The [HyperFrames CLI](https://github.com/heygen-com/hyperframes) is pinned in this folder. No desktop app, API key, paid service or microphone is required. The first run can download a headless browser.

Start at the Dog Pass repository root. The app provides React, Playwright, Sharp, the three typefaces and the actual device components.

```sh
yarn install --frozen-lockfile
yarn playwright install chromium
cd launch
npm ci
npm run assets
npm run build
npm run check
npm run render
npm run verify
```

`npm run render` renders the masters into `output/masters/`, then creates smaller two-pass distribution copies in `output/`. Only the distribution copies, covers and captions belong in Git. `npm run verify` checks the streams, decodes every frame, checks audio timing against the score when available and extracts the covers at 3.25 seconds.

## Edit and preview

- `npm run preview -- landscape` or `npm run preview -- portrait` starts the local HyperFrames editor. Stop it with Ctrl+C.
- `npm run frames` makes a contact sheet for each cut. `npm run proof -- portrait` renders a lower-frame-rate draft.
- `npm run render -- portrait` renders one orientation. `npm run export` re-encodes both existing masters without rendering again.
- Edit the source files below and run `npm run build` to refresh both compositions. The build regenerates `build/landscape` and `build/portrait`, so keep lasting edits in `src/`. Rerun `npm run assets` after changing the app UI, receipt, demo data or destination URL.

| File | What it controls |
| --- | --- |
| `src/index.html` and `src/film.css` | Copy, typography and the two layouts |
| `src/film.mjs` | The seekable GSAP timeline, pixel animation and meters |
| `src/motion.mjs` and `src/device.mjs` | Camera moves, Three.js geometry, key travel and LCD playback |
| `src/mock-device.jsx` and `src/prepare.mjs` | Reproducible app states, display textures, receipt, URL and QR code |
| `src/sound.mjs` | Music, sound effects, voice conversion and waveform data |

## Assets and sound

The app supplies its own original artwork, sound engine and fictional reply. The film uses a fixed demonstration receipt with no user data. The pixel dog comes from [dogArt.ts](../src/ui/dogArt.ts) and the paper and paw stamp come from [ReceiptGenerator.ts](../src/session/ReceiptGenerator.ts).

The one-word synthetic greeting in `src/hello.wav` was generated locally with the [Kokoro 82M ONNX model](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX), voice `af_heart`. The app's [analyzer](../src/audio/AudioAnalyzer.ts) and [synthesizer](../src/audio/Synth.ts) turn it into the woof heard in the film. The original score and sound effects are synthesized locally on every build.
