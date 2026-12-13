# Dog Pass launch film

**“Ever taken the long way home… because of a dog?”**

*On your street, at home* follows a walker who sees a dog ahead and pauses. Dog Pass opens its silent guide. When the walker shares the guide, a friend offers to take another route. Back home, the walker tries a playful example with their own dog.

| Cut | Video | Cover |
| --- | --- | --- |
| 35 seconds · widescreen · 1920 × 1080 | [Watch the launch film](output/Dog-Pass-widescreen.mp4) | [JPG](output/Dog-Pass-widescreen.jpg) |
| 35 seconds · vertical · 1080 × 1920 | [Watch the phone cut](output/Dog-Pass-vertical.mp4) | [JPG](output/Dog-Pass-vertical.jpg) |
| 23 seconds · vertical · 1080 × 1920 | [Share the silent guide](output/Dog-Pass-guide.mp4) | [JPG](output/Dog-Pass-guide.jpg) |

The [English captions](output/Dog-Pass.en.srt) fit both narrated videos. The guide cut contains only the street sequence and the end card. It has no audio track. All three files use H.264 at 60 fps, and the narrated versions include 48 kHz stereo AAC. The widescreen QR code opens [Dog Pass](https://dog-pass.vercel.app/). The illustrated [reading guide](https://dog-pass.vercel.app/guide/) is the link shown in the example conversation.

## Render locally

Use Node 22.19 or later, FFmpeg with libx264, and FFprobe. The [HyperFrames CLI](https://github.com/heygen-com/hyperframes) is pinned here. No desktop editor, API key, paid service or microphone is required. The first run can download a headless browser.

Start at the repository root. The app supplies React, Playwright, Sharp, the typefaces, the public link preview and the actual device components.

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

`npm run render` writes the two high-quality masters to `output/masters/` and creates the three smaller two-pass exports and captions in `output/`. The guide cut uses frames 0–1079 and 1800–2099 of the vertical master. The masters and temporary assets are ignored by Git. The whole `launch/` project is excluded from web deployment.

`npm run verify` checks file size, frame count, timing, audio, captions and fast-start metadata. It compares the closing syllables of the opening question, mic line and final invitation to the original voice takes, then checks that the music fades. It decodes every frame, checks the silent excerpt against the vertical film and extracts upload covers from the actual MP4s.

## Edit and preview

- See the [storyboard and timing](STORYBOARD.md). Keep edits in `src/`. Run `npm run build` after editing and `npm run assets` first if app screens, illustrations, demo content or URLs have changed.
- `npm run preview -- landscape` or `npm run preview -- portrait` opens the corresponding HyperFrames project. Stop the local preview with Ctrl+C.
- `npm run frames` makes a contact sheet for each cut. `npm run proof -- portrait` renders a lower-frame-rate draft.
- `npm run render -- portrait` creates both vertical exports. `npm run export` re-encodes both masters without rendering the animation again.

| Source | Contents |
| --- | --- |
| `src/index.html` and `src/film.css` | Text, hierarchy and the two layouts |
| `src/scenery.mjs` | The tracking shot, street corner and living room in original pixel art |
| `src/film.mjs` and `src/motion.mjs` | GSAP timeline, camera positions, device timing and sprite animation |
| `src/device.mjs` | Three.js geometry, lit keys, LCD textures and mode selector |
| `src/mock-device.jsx` and `src/prepare.mjs` | Reproducible React views, display geometry, brand marks and links |
| `src/voice/`, `src/lines.mjs` and `src/sound.mjs` | Local voice takes, English captions, original score, sound effects and example waveform |

## Sources and sound

The street sequence uses [the app’s guide copy](../src/content.ts) and [illustrations](../src/ui/GestureGuide.tsx). The footsteps, score and narrator belong to the film. Guide mode stays silent. The friend’s note is an illustrative personal message beside the app’s actual link preview.

The [pixel dog](../src/ui/dogArt.ts) wakes at home. The demo uses the [Walk preset](../src/audio/Synth.ts) and the [analyzer](../src/audio/AudioAnalyzer.ts) with the same example as [the app](../src/useDevice.ts). The measured events and fictional caption appear separately. The film contains no personal recordings or live sessions.

Narration was synthesized locally with the [Kokoro 82M ONNX model](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) and the `af_heart` voice. The WAV takes are included, so a rebuild needs no speech model. Space Grotesk, IBM Plex Mono and Jersey 10 come from the app’s bundled Fontsource packages.
