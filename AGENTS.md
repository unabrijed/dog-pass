# Working on Dog Pass

Read [the product brief](AGENT.md) and [README](README.md) for the two use cases and design intent. This repository contains a browser-only React, TypeScript and Vite app. The optional on-device classifier is a sound model. The product has no chatbot, server-side inference, login or audio upload.

## Run and verify

- Use Yarn Classic in the repository root. Install with `yarn install --frozen-lockfile` and start with `yarn dev`.
- Run `yarn test`, then `yarn build` for TypeScript, static HTML and the offline cache. Run `yarn playwright install chromium webkit` when the browsers are missing, then `yarn test:browser`. The tests serve `dist/` on port 4173 and use synthetic microphone streams.
- Inspect the app at 360 × 800, 390 × 844, 430 × 932, 768 × 1024 and 1440 × 900. With the dev server running, `node scripts/inspect.mjs review` writes local screenshots. Set `APP_URL` to use a different server.
- `yarn previews` regenerates the tracked social and install images from the device. Refresh them for visible changes, then rebuild. Avoid committing temporary tests, credentials, recorded cues or personal receipts.

## Code map

| Area | Files |
| --- | --- |
| Device state, recording and cancellation | `src/machine.ts`, `src/useDevice.ts`, `src/audio/`, `public/capture.js` |
| Physical controls, display and illustrations | `src/ui/`, `src/device.css`, `src/lcd.css`, `src/panels.css` |
| Guide copy, sources and public URL | `src/content.ts` |
| Receipts, local cues and history | `src/session/` |
| Public HTML, social metadata, schema and Markdown | `scripts/site.ts`, `scripts/field.js`, `public/field.css`, `vite.config.ts` |
| App installation, offline routes and previews | `public/manifest.webmanifest`, `scripts/cache.mjs`, `scripts/service-worker.js`, `scripts/previews.mjs` |

## Invariants to check

1. The root opens silently in Guide. Entering Guide stops every active sound, ends capture and cancels pending work. Guide must work with denied microphone access, offline after caching and without audio support.
2. Only an explicit user action may start playback or request a microphone. Stop all tracks on cancellation and tab changes. Keep recordings in memory unless the user saves a cue.
3. Keep sample interactions separate from live counts and receipts. Never expose recordings, quotes, location, receipt IDs or URL parameters to analytics. Keep Vercel Analytics limited to the production device’s anonymous root page view.
4. Keep guide sharing independent of stored sessions. Test the share sheet, clipboard fallback and selectable URL. The printed guide and FAQ must retain useful content without client JavaScript.
5. When URLs change, update canonical links, the sitemap, robots file, llms.txt, share links, browser tests and offline routing together. Keep structured answers in sync with visible content and avoid fabricated ratings or endorsements.

The app deploys from the repository root on Vercel. Publish only as requested and verify the public alias after deployment. The separate film project lives under `launch/` and is excluded from the web deployment. See its [own README](launch/README.md) before changing film assets.
