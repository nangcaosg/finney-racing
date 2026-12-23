# Finney Racing

Run from the project folder with Node 22.12+ and npm. Use npm ci on a fresh checkout, then npm run dev. On Windows use npm.cmd if PowerShell blocks npm.ps1.

- npm test checks matching, collisions, assets, pack coverage and turbo thresholds.
- npm run build checks strict TypeScript and produces dist. Serve at the origin root over HTTPS. Allow the first service worker install to finish before disconnecting.
- npm run smoke runs the production preview on localhost port 4173. Set $env:BROWSER="chrome" in PowerShell for installed Chrome or install the Playwright Chromium shell. It reloads offline and tests eight gates, replay, topic selection and portrait steering.
- npm run android builds, syncs and patches SDK and ProGuard settings. Open android in Android Studio. Confirm the provisional application ID com.finney.racing before publishing.

## Visual handoff

Replace src/engine/index.ts behind createScene(host, onTurbo). Keep pause, steer and dispose. Lane numbers run from 0 to 2. Gates.tsx owns the moving accessible card buttons. Their approach animation is in src/style.css. The React controller owns round timing, recognition and scoring. Landscape art uses park.png and car.png with a canvas road overlay, Three.js damping and CSS gates in race.css. Both orientations are supported. Gameplay uses rear.png and Three.js lane markings in road.ts. The home view uses car.png. Round styling is in round.css.

## Data

The bundled Flashcards export supplied 203 pairs across 33 original topic IDs. src/data/topics.ts groups these into 17 Racing packs. To refresh, run node scripts/import.js "path-to-Flashcards-root" from a clean checkout. This regenerates words.json and racing_voice_map.json, overwriting alias edits. Review the phonetic syllable estimates and seed aliases before release. The voice map is keyed by original word ID. Each value contains aliases (string array), syllableCount (positive integer) and difficulty (easy or medium).

## Device checks

Tap works without microphone access. Web Speech requires processLocally and an installed en-US model. Unsupported WebViews fall back to tap. No remote speech service is configured. Test microphone consent, denial, backgrounding, Back, timer expiry and offline audio on a real Android device. Review Families and Data safety disclosures before distribution.



## Sound and between-gate play

After a word, use the three arrow buttons to steer through the open stretch. Gold stars award one point and rainbow gifts award five. Clouds leave scores intact. The microphone listens only at word gates. Web Audio starts on interaction and mixes the 115 BPM tune and synthesized effects locally. The master toggle also mutes the separate MP3 player.

Run npm run build followed by node scripts/standalone.cjs to create Finney-Racing.html. Use node scripts/audio-smoke.js with Chrome installed for the offline audio test. It simulates a local speech event and checks real MP3 playback, music gain targets and mute behavior. npm run smoke covers a full round with the interludes.
