# FOREVER (v2 — Reel-Stage Main Page)

A dark, cinematic, single-page interactive typographic portrait website. A dense field of **`4,422` multilingual `"I love you"` phrases** across **116 languages and 24 Unicode script families** renders through a **WebGL2 spotlight compositing stage** over a greyscale-to-colour portrait, followed by a vertical continuation containing a 3D love letter, outdoor scrapbook, language explorer, midnight garden, and gentle quiz.

## Highlights

- **Opening Word-Rush (~4 s)**: Large cream and blush phrases fly past from depth around the `FOREVER` wordmark, settling into an italic serif intro line and `Enter` control (skippable, reduced-motion safe).
- **WebGL2 Reel Stage**:
  - Raw WebGL2 compositing fragment shader (`u_spotCenter`, `u_spotRadius`, `u_spotStrength`, `u_blur`, `u_photoAlpha`).
  - Greyscale silver-toned portrait outside the spotlight; luminous natural colour, warmed blush ink, slight optical scale lift, and edge glow halo inside the spotlight.
  - 512-unit world tiles rasterised offscreen via Canvas 2D at `1x`, `4x`, `16x`, or `32x` detail with a `64`-tile LRU cache and smooth photo blur beyond `3x` zoom.
  - Automatic Canvas 2D fallback (`src/stage/fallback2d.ts`) if WebGL2 is unavailable.
  - Zoom from `1.0x` to `30.0x` via wheel, pinch, `+`/`−`, double-click/tap, or HUD buttons.
- **Spotlight, Phrase Card & Visited Grid**:
  - Spatial bucket hit-testing (`200` world-unit buckets) picking the closest glyph centre.
  - Bottom phrase card displaying English & native language name, large native script (handwritten face for Latin), `"I love you"`, romanisation, and writing system. Tap/click pins until dismissed.
  - `64 × 64` visited grid tracking 1-second dwell rests for the HUD `revealed X%` readout.
- **Landmark Tour**: Cycles through `src/content/landmarks.json` (`eyes`, `smile`, `hair`, `shoulder`, `hands`) — `1.2 s` ease, `2.5 s` hold — without changing zoom. Any pointer/touch/key press stops it.
- **Monospaced Corner HUD**: `FOREVER_LETTER.html`, `zoom`, `phrases · languages`, `revealed %`, pulsing `live` dot, section index, and build-time hidden audio toggle.
- **Keyboard Shortcuts**: Arrow keys move spotlight · `Enter` pins card · `Escape` closes card/modal · `+`/`−` zoom · `T` tour · `R` replay reveal · `M` mute/play sound.
- **Finale (< 12 s, skippable)**: Phrases gather toward centre while `portrait-outdoor.jpg` fades into full colour behind the final line and caption, with `Replay` and `Continue ↓`.
- **Vertical Continuation**: Letter (3D envelope with printed `I love you` anchor zoom-out/in timelines via GSAP in `src/sections/Letter.ts`, cursor-driven hover pull/tilt/glow and touch rubber-band/flick close via `src/effects/letterPull.ts`), Scrapbook (`portrait-outdoor.jpg` + 2 build-time crops + lightbox), Language Explorer, Midnight Garden (12 swaying SVG flowers), and 3-question Quiz.
- **Privacy & Security**: Zero analytics, zero trackers, zero third-party runtime requests, bundled local `@fontsource` fonts (lean CJK slices in `src/styles/cjk-fonts.css`), `noindex, nofollow`, `Disallow: /`, and strict `self`-only CSP in `netlify.toml`.

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start Vite dev server
npm run typecheck    # Strict TypeScript check
npm run build        # Typecheck + production static build to dist/
npm run preview      # Preview dist/ locally at http://127.0.0.1:4173
npm test             # Run Vitest unit tests (translations + layout)
npm run test:e2e     # Run Playwright smoke test (desktop Chromium)
```

If Playwright Chromium is not yet installed: `npx playwright install chromium`.

## Replacing Content (No Code Changes)

- `src/content/copy.json` — `introLine`, `finaleLine`, `finaleCaption`, and HUD/button labels.
- `src/content/landmarks.json` — normalised `[0..1]` coordinates and `phrase` IDs for `eyes`, `smile`, `hair`, `shoulder`, `hands`.
- `src/content/letter.md` — blank-line separated blocks: salutation, body paragraphs, closing line, handwritten signature.
- `src/content/memories.json` — Scrapbook captions/titles/dates for `scrapbook-full.webp`, `scrapbook-crop-face.webp`, `scrapbook-crop-detail.webp`.
- `src/content/quiz.json` — 3 questions with `options`, zero-based `correctIndex`, `hint`, and `warmFeedback`.
- `src/content/messages.json` — 12 Midnight Garden flower notes.
- `public/audio/theme.mp3` — optional background track. Sound is off by default and the HUD button stays hidden when absent at build time.

## Swapping the Portrait Source

1. Place a higher-resolution cutout PNG (ideally 3000+ px on the long edge) at `src/assets/source/portrait-cutout.png`.
2. Regenerate `src/assets/images/portrait-cutout.webp` (preserving alpha) and `src/assets/source/portrait-mask.png`.
3. Adjust `cols`, `minSize`, `maxSize`, `rowStep`, or `activeSource` in `src/portrait/config.ts` and re-check `debug/landmarks-overlay.png` and `debug/layout-preview.png`.

## Adding or Reviewing Languages

Edit `src/content/translations.json` using `{ id, language, nativeName?, script, text, romanisation, reviewStatus }`. Change `"reviewStatus"` from `"unverified"` to `"verified"` only after native-speaker review. If adding new CJK characters, add their matching `unicode-range` blocks from `@fontsource/noto-sans-{jp,kr,sc,tc}` into `src/styles/cjk-fonts.css` (or import the full CSS files in `src/main.ts`). Run `npm test` to verify Unicode script ranges.

## Deployment & Access Level

`npm run build` outputs a static `dist/` folder deployable directly to Netlify or Vercel (`netlify.toml` provides CSP, security headers, and `X-Robots-Tag: noindex, nofollow`).

- **To make public**: remove `noindex, nofollow` from `index.html`, change `public/robots.txt` to `Allow: /`, and remove `X-Robots-Tag` from `netlify.toml`.
- **To password-gate**: enable hosting-level auth (Cloudflare Zero Trust / Access, Netlify Pro password protection, Vercel Authentication) or encrypt `dist/` with StatiCrypt prior to deploy.

## Measured Performance & Verification

Measured against the production `dist/` build in Chromium:

| Metric | Measured Value |
| --- | --- |
| Renderer mode (desktop Chromium) | `webgl2` |
| Portrait phrase count | `4,422` (`COLS = 150`, `rowStep = 17`, `4000 × 5333` world) |
| Cutout figure coverage | `34.45%` (expected `25–45%`) |
| Overview FPS (automated Chromium audit) | `36 fps` (measured prior to final lazy-renderer tweak; idle `rAF` stops when stationary) |
| Letter Pull hover FPS (5 s solo Chromium capture) | **`59 fps`** (`294` frames / `5008 ms`, **`0` dropped frames**; `37 fps` / `2` dropped under parallel Playwright IPC worker load) |
| Letter Anchor Zoom open/close FPS (5 s headless Chromium) | **`39 fps`** (`194` frames / `5012 ms`, `19` dropped frames under headless software compositing at `8.6×` scale + `text-shadow` blur; expected smoother on hardware GPU) |
| Build time (`tsc --noEmit && vite build`) | `1.54 s` |
| CSS bundle | `139.43 kB` (`20.69 kB` gzip) |
| JS bundles (total gzip) | `61.70 kB` (`index` 17.82 kB + `stage-engine` 11.03 kB + `translations` 5.52 kB + `motion` 27.33 kB) |
| Unit & E2E tests | `6 / 6` Vitest passed · `3 / 3` Playwright passed (`smoke.spec.ts` + `letter.spec.ts`) |
| Responsive overflow (`360, 390, 768, 1024, 1440 px`) | `0` |
| External requests / Console / CSP / Page errors | `0` / `0` / `0` / `0` |
| Lighthouse Desktop — Performance | **97** (`FCP 0.4 s`, `LCP 0.4 s`, `CLS 0.002`, `TBT 150 ms`) |
| Lighthouse Desktop — Accessibility | **100** |
| Lighthouse Desktop — Best Practices | **100** |
| Lighthouse Desktop — SEO | `66` (expected due to intentional `noindex` / `Disallow: /`) |
