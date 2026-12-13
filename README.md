# Dog Pass · DP-01

**Communicate and win.** Dog Pass is a pocket guide for people who feel nervous walking near street dogs. It opens in silence. At home, it doubles as a playful sound toy for you and your own dog.

[Open Dog Pass](https://dog-pass.vercel.app/) · [Send the silent guide to a friend](https://dog-pass.vercel.app/guide/) · [Play with a familiar pet](https://dog-pass.vercel.app/#talk) · [FAQ](https://dog-pass.vercel.app/faq/)

![Dog Pass showing the silent street dog guide](public/previews/home.jpg)

## When there’s a dog on your street

Give it space. If a dog approaches, stand still, turn slightly sideways and avoid staring. Don’t run, shout or play sounds at it. Wait for it to move away or back away slowly. If a friend is scared, offer to wait with them or take another route. [CDC dog bite prevention](https://www.cdc.gov/healthy-pets/about/dogs.html) and the [AVMA guide](https://ebusiness.avma.org/Files/ProductDownloads/mcm-client-brochures-21-dog-bite-prevention.pdf) inform these tips.

Tap **What to do** for illustrated steps, or use a situation key such as **In my way**, **Close by**, **Barking** or **Friend**. **Share guide** sends a link through the phone’s share sheet or offers a link to copy. The [reading version](https://dog-pass.vercel.app/guide/) needs no JavaScript, sign-in or microphone. Load it once online for offline access in browsers that support service workers.

Dog Pass cannot tell whether it is safe to pass a dog, predict a bite or establish consent. **After a bite or scratch**, immediately wash the wound with soap and water for at least 15 minutes and seek urgent medical care for a rabies assessment. See [WHO guidance](https://www.who.int/news-room/fact-sheets/detail/rabies).

## With your own dog

Tap **Talk to my dog** and choose **Play example**. “Want a walk?” becomes a simulated bark. A sample response gets the fictional caption “I was ready three naps ago.” The example never opens the mic. It has separate counts and a labelled receipt.

1. **Talk.** Hold the orange mic, say a familiar phrase and let go. Tap **Original** to hear your voice or **Play woof** for a synthetic bark shaped by your rhythm. Preset keys work without a recording. **Save cue** keeps a recording on this device.
2. **Listen.** Hold the mic during a bark for up to ten seconds. Release to see sound measurements and a separate, made-up reply. **Details** shows timing, frequency and relative level. The star selects a favourite line.
3. **End session.** Print a local receipt. Save a 1080 × 1920 PNG, copy the text or share it without audio. Use History to reopen or delete receipts.

The app cannot translate a dog’s thoughts. Keep the volume low and stop if your pet moves away or seems uneasy. Never approach a dog to test the app.

Use Tab to move between controls. Hold Space or Enter on the orange mic to record. In Guide the orange button advances one illustration. Escape closes panels.

## Launch film

[Watch the 32-second launch film](launch/output/Dog-Pass-widescreen.mp4) · [Vertical cut](launch/output/Dog-Pass-vertical.mp4) · [20-second silent street guide](launch/output/Dog-Pass-guide.mp4) · [HyperFrames source, captions and covers](launch/README.md)

## Run it

Use Yarn Classic 1.22.22 and a recent Node.js release compatible with Vite 8.

```sh
yarn install --frozen-lockfile
yarn dev
```

Use the localhost URL shown by Vite. Microphone access needs a secure context. For another device, serve over HTTPS. No API keys or accounts are required.

## Build and verify

```sh
yarn typecheck
yarn test
yarn build
yarn playwright install chromium webkit
yarn test:browser
yarn preview
```

The browser tests serve the production build on 127.0.0.1 port 4173. They use generated MediaStreams and simulated permission outcomes, so no real microphone is required. To reproduce screenshots, run the dev server on port 5173, then run `node scripts/inspect.mjs review` in a separate terminal. Screenshots are written in `test-results/pass-review/`.

Deploy the complete `dist/` directory at the origin root on a static HTTPS host. Preserve JavaScript and WebAssembly MIME types. Revalidate `index.html` and `sw.js` on updates. The production service worker precaches the UI, fonts, illustrations and capture worklet. The large optional classifier runtime and model are fetched on demand and cached after use. When unavailable, Listen still provides local signal measurements.

## Search, answers and previews

The app builds three public HTML pages. The device’s first screen is rendered at build time. The illustrated guide and FAQ are readable even with JavaScript disabled. Each page has its own title, description, canonical URL, Open Graph image, large X card, structured data and Markdown alternative. The FAQ schema comes from the same questions and answers readers see.

| Resource | Source |
| --- | --- |
| [Device](https://dog-pass.vercel.app/), [guide](https://dog-pass.vercel.app/guide/) and [FAQ](https://dog-pass.vercel.app/faq/) | `src/content.ts`, `scripts/site.ts`, `public/field.css` |
| [robots.txt](https://dog-pass.vercel.app/robots.txt) and [sitemap.xml](https://dog-pass.vercel.app/sitemap.xml) | `public/robots.txt`, `public/sitemap.xml` |
| [llms.txt](https://dog-pass.vercel.app/llms.txt), [full text](https://dog-pass.vercel.app/llms-full.txt) and per-page Markdown | `public/llms.txt` and `scripts/site.ts` |
| [Install manifest](https://dog-pass.vercel.app/manifest.webmanifest), icons and [social preview](https://dog-pass.vercel.app/previews/home.jpg) | `public/manifest.webmanifest`, `vite.config.ts`, `scripts/previews.mjs` |

After changing the device layout, install Playwright’s Chromium and run `yarn previews` to refresh three 1200 × 630 social cards and two install screenshots. Then run `yarn build`. The preview images are excluded from offline precaching. The [llms.txt proposal](https://llmstxt.org/) provides a human-readable content index. Search engines and answer services decide how to index and present the public pages.

See [AGENT.md](AGENT.md) for the product brief and [AGENTS.md](AGENTS.md) for development and release checks.

## Audio and storage

- Vercel production builds enable [Web Analytics](https://vercel.com/docs/analytics/quickstart) for online page views. The analytics filter drops custom events, paths, query strings and fragments. No audio or session content is sent to analytics. Local builds and previews leave analytics disabled.

- The device state machine is in `src/machine.ts`. `src/useDevice.ts` orchestrates asynchronous capture and playback. Mode changes abort pending permission, analysis and playback work. A late permission grant immediately releases the returned tracks.
- `public/capture.js` captures mono PCM via AudioWorklet. MediaRecorder is a fallback. Recordings are held in memory until discarded, except for individually saved cues. IndexedDB holds cues and receipt metadata in separate stores. Local storage holds preferences and the first-run flag. Clearing site data removes local records.
- The 20 ms RMS envelope drives sound events. The event threshold follows background and peak levels, merges gaps up to 100 ms and ignores isolated frames. A 1024-point Hann-windowed FFT estimates spectral bands and centroid. A dominant band is reported only for concentrated peaks. The noise estimate is a lower percentile, which can include steady foreground sounds.
- A dedicated worker runs the local YAMNet classifier, reads its embedded category names, and reports the highest non-silence model score only when it reaches the application's 0.65 display threshold. The worker restricts fetch to local model resources. It never infers intent. Speech, mechanical noise or music may produce incorrect labels. No score is presented as certainty.
- All demo and simulated vocal sounds and interface effects are original procedural audio. Demo samples go through the signal analyzer and skip model classification. Fictional quotes come from a local library and are unrelated to the animal's thoughts.

## Assets and references

The dog, emblem, control icons, visual guide, receipt artwork and sound synthesis were created for this project. Space Grotesk, IBM Plex Mono and Jersey 10 are locally bundled via Fontsource under the SIL Open Font License. Build output contains third-party licenses under `/licenses/`.

The optional [YAMNet model](https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/1/yamnet.tflite) is Google's MediaPipe float32 version 1, distributed under Apache 2.0. Its embedded `yamnet_label_list.txt` contains the AudioSet class names. The recorded SHA-256 is `4d8b4a53282dc83ef04e3e7dbc4fbc98082e34e44ed798e16c3a0cdd4c584faf`. See [MediaPipe Audio Classifier](https://ai.google.dev/edge/mediapipe/solutions/audio/audio_classifier) and [YAMNet](https://github.com/tensorflow/models/tree/master/research/audioset/yamnet).

The street guide cites the CDC, AVMA and WHO above. The familiar-pet tips also draw on [Dogs Trust on giving a dog space and choice](https://www.dogstrust.org.uk/dog-advice/life-with-your-dog/at-home/settle-rescue-dog). The Department of Canine Affairs is the fictional manufacturer of DP-01.
