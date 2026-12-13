# Dog Pass · DP-01

**Communicate and win.** An installable React and TypeScript audio device for playful use with familiar pets. The silent guide is for unfamiliar dogs. Dog Pass cannot translate a dog's thoughts, determine consent, predict a bite or guarantee safe passage.

[Watch the 22-second launch film](launch/output/Dog-Pass-widescreen.mp4) · [Vertical cut](launch/output/Dog-Pass-vertical.mp4) · [HyperFrames source and render instructions](launch/README.md)

## Run it

Use Yarn Classic 1.22.22 and a recent Node.js release compatible with Vite 8.

```sh
yarn install --frozen-lockfile
yarn dev
```

Use the localhost URL shown by Vite. Microphone access needs a secure context. For another device, serve over HTTPS. No API keys or accounts are required.

## Use it

The device opens in Talk. Hold the orange mic, say hi, then let go. Tap **Play woof** to hear a playful version of your voice. **How it works** opens a short guide with shortcuts to each mode.

Choose **Try demo** for a sample greeting and a fictional reply without using your microphone. Tap **See reply** to skip the sound. Choose **Your turn** to return to Talk or **Print receipt** to keep a labelled example. Both this demo and the shorter Listen sample keep their counts, quotes and receipts separate from your own session.

- **Talk** — Select a preset and explicitly play its simulated sound. Hold the centre button, speak, and release to preview your voice and an alternative simulation shaped by its rhythm. Record your own familiar words for Praise, Walk or Custom. Save cue stores a recording on this device. Use Settings to remove it.
- **Listen** — Hold the centre button to sample up to ten seconds. The display shows live input. Release to see the event count, possible class label and separate fictional line. Use Details to inspect the spectrum, timing and level. Star your preferred quote for the receipt. Demo measures a generated sample without requesting a microphone.
- **Guide** — Open the silent shortcut or switch modes. Entering Guide stops playback and capture, cancels pending work and mutes all sound. Step through the illustrations or open Topics.
- **End session** — Save a local receipt and print the 1080 × 1920 graphic. Copy or share it without sound. Open History to export again or delete a receipt.
- **Keyboard** — Tab between controls. Press and hold Space or Enter on the orange key. Escape closes the active panel.

Keep sound low. Stop if your pet moves away or seems uncomfortable. Never approach an unfamiliar dog to try the app.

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

The field guide draws on [CDC dog bite prevention](https://www.cdc.gov/healthy-pets/about/dogs.html), [CDC advice on undisturbed dogs](https://www.cdc.gov/natural-disasters/psa-toolkit/staying-safe-around-dogs.html), [CDC advice on avoiding exposures](https://www.cdc.gov/yellow-book/hcp/travel-associated-infections-diseases/rabies.html) and [Dogs Trust on pausing contact](https://www.dogstrust.org.uk/dog-advice/life-with-your-dog/at-home/settle-rescue-dog).
