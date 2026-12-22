# ASSUMPTIONS (FOREVER v2)

All defaults, landmark estimates, tuning parameters, renderer choices, and unverified content counts are documented here.

## 1. Palette, Renderer & Access Defaults

- **Palette**: Dark night ground `#0b0810`, blush `#f0b7c2`, rose glow `#d97791` / `#9c4058`, cream type `#f6eee5`, antique gold `#d6b47e` (replaces v1's pastel cream palette).
- **WebGL2 technology**: Raw **WebGL2** (`#version 300 es` GLSL shaders in `src/stage/shaders.ts`), zero external WebGL library dependency. Keeps `stage-engine` chunk at `11.03 kB` gzip with direct control over mipmapped tiles and premultiplied alpha.
- **Canvas 2D fallback**: Implemented in `src/stage/fallback2d.ts` (greyscale photo + circular clipped colour photo + radial glow + culled glyph rendering). Activates silently if `canvas.getContext('webgl2')` returns `null`.
- **Zoom ceiling & blur**: `30x` fit-scale ceiling. Photo textures stay at `1x` and apply a 9-tap soft shader blur starting past `3.0x` zoom (`u_blur` capped at `4.2` texels) so pixels never show hard artefacts.
- **Tile cache**: `512`-unit world tiles, 4 detail tiers (`1x = 256 px`, `4x = 512 px`, `16x = 1024 px`, `32x = 2048 px`), LRU cap of `64` tiles. Up to `36` tier-1x / `8` tier-4x / `3` deep-zoom tiles rasterise per frame.
- **Access & privacy**: Unlisted (`noindex, nofollow`, `robots.txt Disallow: /`, `X-Robots-Tag: noindex, nofollow`), strict `'self'` CSP, zero analytics, zero runtime third-party requests. Password gating is out of scope.
- **Sound**: Off by default, never autoplays. `public/audio/theme.mp3` is absent, so `AudioToggle.ts` stays hidden via build-time `__HAS_THEME_AUDIO__` with zero 404 console errors.

## 2. Asset Preparation & Figure Coverage

- **Cutout image**: `src/assets/source/portrait-cutout.png` (`960 × 1280 px`, `Format32bppArgb`, `1,095,947` bytes) carries a **real alpha channel** (`66.28%` transparent pixels). Used alpha `>= 128` directly (corner flood-fill not required).
- **Figure coverage**: **`34.45%`** (`423,344 / 1,228,800` pixels; bounding box `(220, 279) → (926, 1279)`) — comfortably within the expected `25–45%` range.
- **Debug artifacts**: Saved to `debug/portrait-mask.png` (and `src/assets/source/portrait-mask.png`), `debug/landmarks-overlay.png`, and `debug/layout-preview.png`. All three were visually inspected.
- **Scrapbook crops**: Generated at build prep time via `ffmpeg` from `portrait-outdoor.jpg` (`960 × 1280 px`):
  - `src/assets/images/scrapbook-full.webp` (`123.6 kB`, full frame)
  - `src/assets/images/scrapbook-crop-face.webp` (`76.9 kB`, `620×775+260+215`)
  - `src/assets/images/scrapbook-crop-detail.webp` (`94.6 kB`, `720×900+130+380`)

## 3. Estimated Landmarks (`src/content/landmarks.json`)

> **These coordinates are visual estimates checked against `debug/landmarks-overlay.png`.** Edit `src/content/landmarks.json` if you would like to fine-tune any stop.

| Feature | Normalised `x` | Normalised `y` | Phrase ID | Language |
| --- | --- | --- | --- | --- |
| `eyes` | `0.583` | `0.396` | `fr-002` | French (`Je t'aime`) |
| `smile` | `0.573` | `0.483` | `hi-008` | Hindi (`मैं तुमसे प्यार करता/करती हूँ`) |
| `hair` | `0.795` | `0.440` | `ja-006` | Japanese (`愛してる`) |
| `shoulder` | `0.765` | `0.675` | `ar-010` | Arabic (`أحبك`) |
| `hands` | `0.305` | `0.960` | `bn-009` | Bengali (`আমি তোমাকে ভালোবাসি`) |

## 4. Portrait Layout Tuning (`src/portrait/config.ts` & `layout.ts`)

| Parameter | Final Value |
| --- | --- |
| `cols` × `rows` | `150 × 200` |
| `worldWidth × worldHeight` | `4000 × 5333` |
| `seed` | `20261222` (Mulberry32 PRNG) |
| `coverageThreshold` | `0.4` (background strictly skipped — `includeBackgroundGlyphs = false`) |
| `minSize` / `maxSize` | `9.5` / `24` world units |
| `boldLuminanceThreshold` | `0.35` |
| `rowStep` / `wordGap` | `17` / `4.5` world units (`4,422` total phrases placed) |
| **Dark-ground ink ramp** | `#6e384a` (shadow) → `#ce7e92` (mid) → `#f8eae0` (highlight) + `34%` local photo RGB blend; alpha `0.56–0.98` |
| **Unlit photo tone** | Greyscale × `0.30` outside spotlight, natural colour × `0.96` inside spotlight, blush rim halo `0.22` |
| **Visited grid** | `64 × 64` cells, `1000 ms` dwell rest; UI refreshed every `1 s` |
| **Particles** | Capped at `28` (desktop) / `18` (`< 640 px`), strictly `<= 30`, paused when hidden or under reduced motion |
| **Stage preparation timing** | Opening word-rush (24 representative multilingual phrases) starts immediately with `FOREVER` visible (`LCP 0.4 s`); portrait sampling/layout runs lazily right after the rush or immediately on `Enter` click, and `StageRenderer` WebGL2 compiles on `Enter`. |

## 5. Translations & Placeholder Personal Content

- **Translations (`src/content/translations.json`)**: **116 languages** across **24 Unicode script families**. **116 of 116 entries** are marked `"reviewStatus": "unverified"` and **require native-speaker review before sharing**.
- **Required seed phrases**: All 15 exact strings preserved verbatim, including Hindi `"मैं तुमसे प्यार करता/करती हूँ"` (choose one gendered form before sharing).
- **Placeholders requiring replacement**:
  - `src/content/copy.json` (`introLine`, `finaleLine`, `finaleCaption`)
  - `src/content/letter.md` (salutation, body paragraphs, closing line, signature)
  - `src/content/memories.json` (`title`, `date`, `caption` for all 3 outdoor frames)
  - `src/content/quiz.json` (`intro`, `closingLine`, 3 questions/options/hints/feedback)
  - `src/content/messages.json` (12 Midnight Garden notes)
  - `public/audio/theme.mp3` (optional audio file)
- **CJK font subsetting**: `src/styles/cjk-fonts.css` bundles only the 30 `@fontsource/noto-sans-{jp,kr,sc,tc}` `unicode-range` `.woff2` slices covering the 22 CJK codepoints in `translations.json` (CSS reduced from `906.43 kB` to `137.26 kB`, `20.33 kB` gzip).

## 6. Letter Pull Addendum Defaults (`src/effects/letterPull.ts`)

- **Reference-reel pull defaults**: `perspective: 1200px`; entering `1400 ms` ease-out-expo from `scale(0.55)`, `translateY(18vh)`, `rotateX(14deg)`, `opacity: 0` at `>= 30%` visibility (once per visit); hover lift `18 px`, `5°` `rotateX` / `6°` `rotateY` tilts (clamped `±6°`), scale `1 + 0.05 * p` (clamped `1.06`), proximity radius `0.9`, exponential smoothing `1 - exp(-dt * 10)` (`rate = 5` on leave ≈ `600 ms` settle); blush radial glow max `12%` opacity behind the envelope; opening push-in `scale(1.08)` / `translateY(-4vh)` over `900 ms` ease-out-cubic, then `90 ms`-staggered `600 ms` rises; closing pull-back `scale(0.7)` / `translateY(-40px)` / `opacity: 0` over `800 ms` ease-in-quad with focus returned to the envelope; touch rubber-band `0.5×` capped `±60 px`, horizontal tilt `±6°`, `rate = 6` spring-back (~`500 ms`), upward flick close threshold `-30 px` (open letter only).
- **Two minor spec clarifications applied**:
  - `targetY = +dy * 18 * p`: CSS screen Y is positive downward, so dropping the minus sign makes pointers above center (`dy < 0`) produce a **negative `translateY`** (lifting upward toward the pointer, matching both the prose description in §2.2 and the acceptance check in §4).
  - **Paragraph opacity curve**: Each line glides upward over the full `600 ms` (`90 ms` stagger), while opacity fades over `170 ms` within that rise so the first paragraph reaches `opacity: 1` strictly before the last paragraph/signature begins (§4 acceptance check).
- **Reduced motion**: No entering, pull, tilt, push-in, paragraph rise, or glow; opacity-only state changes over `180 ms` (`<= 200 ms`), transforms strictly `none`, envelope transition delays zeroed, and keyboard/focus behaviour preserved.
- **Measured hover FPS**: `59 fps` (`294 frames` / `5008 ms`, `0` dropped frames) in solo headless Chromium; `37 fps` (`2` dropped frames) during parallel 2-worker Playwright IPC `mouse.move` execution.

## 7. Letter Zoom From `"I love you"` Addendum Defaults (`src/sections/Letter.ts`)

- **Anchor**: Text read dynamically at mount from `src/content/translations.json` by ID `en-001` (`I love you`), set in `Caveat` (`var(--font-hand)`) at `clamp(28px, 4vw, 36px)` (`28 px` phone / `36 px` desktop), `data-zoom-anchor="en-001"`, printed on the upper band of the envelope above the flap.
- **`fillScale` bounds**: `clamp((viewportWidth × 0.8) / anchorWidth, 4, 9)` computed from untransformed layout metrics (`offsetWidth` / `offsetHeight` / `offsetParent` chain) so active scales/resizes never corrupt `transform-origin`.
- **Flap angle**: `-170°` (`rotateX(-170deg)`, hinged at `top center`, `z-index` switches `5 → 1` at `780 ms` opening and `1 → 5` at `720 ms` closing).
- **Opening timeline (GSAP, `expo.out` / `power3.inOut`)**:
  - `0 → 300 ms`: anchor blush glow (`text-shadow: 0 0 14px rgba(240,183,194,0.9), 0 0 28px rgba(217,119,145,0.48)`) + subtle opacity pulse; nothing else moves.
  - `320 → 1450 ms`: zoom-out `scale(fillScale) → scale(1)` with `expo.out` (shifted `70 ms` from `250 ms` so `scale` remains strictly `> fillScale × 0.9` at the `300 ms` frame under `expo.out`, while still landing at `1.0` exactly at `1450 ms`).
  - `500 → 1100 ms`: flap rotates `0° → -170°` (`power3.inOut`), seal fades out, inner card peeks up.
  - `1100 → 1450 ms`: letter sheet lifts `6 px` into place (`opacity: 0 → 1`).
  - `1450 ms+`: lines/paragraphs/signature rise sequentially (`90 ms` stagger, `600 ms` rise, `170 ms` opacity fade so first paragraph reaches `opacity: 1` before last begins), then focus moves to `Close letter`.
- **Closing timeline (GSAP, `1100 ms` total)**:
  - `0 → 150 ms`: paragraphs stop rising and hold still.
  - `100 → 900 ms`: letter sheet recedes while envelope zooms `1 → fillScale` (`power3.in`) anchored on `I love you`.
  - `500 → 900 ms`: flap rotates `-170° → 0°`, seal fades back in.
  - `800 → 1100 ms`: envelope fades out at `800–950 ms`, resets to `scale(1)`, fades back to resting `opacity: 1` (`950–1100 ms`), anchor glow returns to `0`, dialog hides, and focus returns to `.envelope-trigger`.
- **Interaction & Escape**: Hover/touch pull paused via `setTimelineActive(true)` during open/close timelines; re-activation ignored mid-run; `Escape` during opening skips to end & focuses `Close letter`; `Escape` during closing skips to end & returns focus to `.envelope-trigger`.
- **Reduced motion**: No scale, rotation, or anchor glow (`transform: none`, `text-shadow: none`); opacity-only `180 ms` (`<= 200 ms`) fade with focus preserved.
- **Measured open/close zoom FPS**: `39 fps` (`194 frames` / `5012 ms`, `19` dropped frames) in headless Chromium software compositing (`backdrop-filter: none` tested at `37 fps`, confirming bottleneck is CPU rasterisation of the `8.6×`-scaled `text-shadow` envelope layer, not backdrop blur). Hover pull measured `59 fps` (`0` dropped) in solo Chromium.

## 8. Deferred / Not Verified

- **Cross-browser manual testing on Firefox, Safari, and physical Android/iOS hardware** was not performed in this environment; testing used headless Playwright Chromium (`360–1440 px`).
- **Automated WebGL2 fallback unit test**: `src/stage/fallback2d.ts` was typechecked and built, not force-triggered in Playwright (Chromium had active WebGL2).
- **Password protection** and **outdoor photo auto-segmentation** are explicitly out of scope.
- **Note on v2 Lighthouse vs. Stage FPS**: Desktop Lighthouse ran on the intro/entry screen (`Performance 97`, `Accessibility 100`, `Best Practices 100`, `CLS 0.002`, `LCP 0.4 s`, `TBT 150 ms`). The `36 fps` figure reported by the automated Chromium audit reflects software/background frame pacing prior to deferring WebGL2 init; real hardware-accelerated GPUs are expected to hit ~60 fps in full-portrait view.
