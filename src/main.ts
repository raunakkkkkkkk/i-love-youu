import './styles/tokens.css';
import './styles/base.css';
import './styles/stage.css';
import copy from './content/copy.json';
import landmarks from './content/landmarks.json';
import data from './content/translations.json';
import { PORTRAIT_CONFIG } from './portrait/config';
import { createMetrics, loadFonts } from './portrait/fonts';
import { buildPortraitLayout, center, hitTestGlyph } from './portrait/layout';
import { loadImage, samplePortraitFromImage } from './portrait/sampler';
import type { Translation } from './portrait/types';
import {
  clamp,
  evaluateTimeline,
  INTERACTIVE_SKIP_TIME,
  SEQUENCE_DURATION,
  wrapTime,
} from './sequence/timeline';
import { StageCamera } from './stage/camera';
import { createStageHud } from './stage/hud';
import { createPhraseCard } from './stage/phraseCard';
import { StageRenderer } from './stage/renderer';
import { Spotlight } from './stage/spotlight';

async function bootstrap() {
  const app = document.querySelector<HTMLElement>('#app')!;
  const entries = data as Translation[];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const [photo] = await Promise.all([loadImage(PORTRAIT_CONFIG.source), loadFonts(entries)]);
  const grid = await samplePortraitFromImage(photo);
  const metrics = createMetrics(entries);
  const layout = buildPortraitLayout(grid, entries, {
    metrics,
    features: landmarks.features,
    aspect: innerWidth / innerHeight,
    targetCount: Math.round(clamp(innerHeight * devicePixelRatio * 11, 10600, 12600)),
  });
  const renderer = new StageRenderer(layout, photo, metrics);
  const canvas = renderer.canvas;
  canvas.className = 'stage-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    'Portrait formed from I love you in 116 languages. Space pauses or resumes. Left and right step half a second. R restarts. Escape dismisses a phrase.',
  );
  const camera = new StageCamera(layout);
  const hud = createStageHud(entries.length);
  const card = createPhraseCard();
  const light = new Spotlight();
  const options = {
    totalPhrases: layout.glyphs.length,
    reducedMotion: reduced.matches,
    openingZoom: 40,
    landmarks: landmarks.features.map((f, i) => {
      const point = center(layout.stops[i]!);
      return { ...f, x: point.x / layout.worldWidth, y: point.y / layout.worldHeight };
    }),
  };
  const vignette = document.createElement('div');
  vignette.className = 'stage-vignette';
  function line(text: string, className: string) {
    const el = document.createElement('p');
    el.textContent = text;
    el.className = className;
    return el;
  }
  const first = line(copy.taglineLine1, 'stage-tagline-line');
  const second = line(copy.taglineLine2, 'stage-tagline-line');
  const finale = document.createElement('div');
  finale.className = 'stage-beat-wrap';
  const beat = line(copy.beatLine, 'stage-beat-line');
  finale.append(beat, line(copy.beatSubline, 'stage-beat-subline'));
  app.append(canvas, vignette, first, second, finale, hud.root, card.cursor, card.element);

  const raw = parseFloat(new URLSearchParams(location.search).get('t') ?? '');
  let paused = Number.isFinite(raw);
  let t = paused ? wrapTime(clamp(raw, 0, SEQUENCE_DURATION)) : 0;
  let raf = 0,
    last = 0,
    frames = 0,
    start = 0,
    fps = 0;
  let w = 1,
    h = 1,
    dpr = 1;
  let dismissed = -1;
  let pinned: Translation | null = null;
  let spotPayload: Translation | null = null;
  let snap = evaluateTimeline(t, options);
  let spot = light.sample(0, 0, 0);
  function resize() {
    w = app.clientWidth;
    h = app.clientHeight;
    dpr = Math.min(devicePixelRatio, PORTRAIT_CONFIG.maxDpr, Math.sqrt(3200000 / (w * h)));
    options.openingZoom = camera.setViewport(w, h);
    schedule();
  }
  function schedule() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    raf = 0;
    if (document.hidden) return;
    if (!paused && last) t = wrapTime(t + Math.max(0, now - last) / 1000);
    last = now;
    if (!start) start = now;
    frames++;
    if (now - start >= 1000) {
      fps = Math.round((frames * 1000) / (now - start));
      frames = 0;
      start = now;
    }
    snap = evaluateTimeline(t, options);
    const s = snap;
    const state = camera.frame(s);
    const auto = camera.worldToScreen(s.tour.x * layout.worldWidth, s.tour.y * layout.worldHeight);
    if (!s.spotAlpha) {
      light.reset();
      pinned = null;
      dismissed = -1;
    }
    spot = light.sample(auto.x, auto.y, now);
    const world = camera.screenToWorld(spot.x, spot.y);
    const fade = s.spotAlpha * (spot.manual ? spot.mix : s.tour.label);
    spotPayload = null;
    if (fade > 0.04 && dismissed !== s.tour.stopIndex) {
      spotPayload =
        pinned ??
        (spot.manual
          ? (hitTestGlyph(layout, world.x, world.y)?.entry ?? null)
          : layout.stops[s.tour.stopIndex]!.entry);
    }
    renderer.render({
      camera: state,
      viewW: w,
      viewH: h,
      dpr,
      spotX: spot.x,
      spotY: spot.y,
      spotRadius: Math.min(Math.min(w, h) * 0.356, h * 0.295),
      snap: s,
    });
    card.show(spotPayload, spot.x, spot.y, fade, s.spotAlpha);
    hud.update(s);
    first.style.opacity = String(s.tagline1Opacity);
    second.style.opacity = String(s.tagline2Opacity);
    finale.style.opacity = String(s.beatLineOpacity);
    if (s.beatLineOpacity) {
      beat.style.transform = options.reducedMotion
        ? 'none'
        : 'scale(' + (1 + s.beatPulse * 0.028) + ')';
      beat.style.setProperty('--pulse', String(s.beatPulse));
    }
    if (!paused) schedule();
  }
  function seek(to: number) {
    t = wrapTime(to);
    last = 0;
    pinned = null;
    light.reset();
    dismissed = -1;
    schedule();
  }
  app.addEventListener('pointermove', (e) => {
    if (!snap.spotAlpha || pinned) return;
    dismissed = -1;
    light.move(e.clientX, e.clientY, performance.now());
    schedule();
  });
  app.addEventListener('click', (e) => {
    if (t < 6.7 && !reduced.matches) {
      seek(INTERACTIVE_SKIP_TIME);
      return;
    }
    if (!snap.spotAlpha) return;
    const point = camera.screenToWorld(e.clientX, e.clientY);
    pinned = pinned ? null : (hitTestGlyph(layout, point.x, point.y)?.entry ?? null);
    dismissed = -1;
    light.reset();
    light.move(e.clientX, e.clientY, performance.now(), !!pinned);
    schedule();
  });
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.key.toLowerCase()) {
      case ' ':
        paused = !paused;
        last = 0;
        schedule();
        break;
      case 'arrowleft':
        seek(t - 0.5);
        break;
      case 'arrowright':
        seek(t + 0.5);
        break;
      case 'r':
        seek(0);
        break;
      case 'escape':
        pinned = null;
        light.reset();
        dismissed = snap.tour.stopIndex;
        schedule();
        break;
      default:
        return;
    }
    e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => {
    last = 0;
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else schedule();
  });
  reduced.addEventListener('change', () => {
    options.reducedMotion = reduced.matches;
    schedule();
  });
  window.addEventListener('resize', resize);
  resize();
  cancelAnimationFrame(raf);
  draw(performance.now());
  last = 0;
  (window as unknown as Record<string, unknown>).__FOREVER__ = () => ({
    ready: true,
    seqTime: snap.seqTime,
    paused,
    phase: snap.phase.id,
    hudLabel: snap.phase.label,
    zoom: snap.zoom,
    counterValue: snap.counterValue,
    beatPulse: snap.beatPulse,
    tourActive: !!snap.spotAlpha,
    tourStopIndex: snap.tour.stopIndex,
    feature: snap.tour.feature.id,
    spot,
    spotPayload,
    cardVisible: !!spotPayload,
    cardPinned: !!pinned,
    cardSummary: card.element.textContent,
    rendererMode: renderer.mode,
    glyphCount: layout.glyphs.length,
    fps,
    figureCoveragePct: grid.figureCoveragePct,
    bounds: layout.bounds,
  });
}
void bootstrap();
