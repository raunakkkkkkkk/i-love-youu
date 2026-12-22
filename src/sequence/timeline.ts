import type { LandmarkFeature } from '../portrait/types';
import { sampleTourStop, smooth } from '../stage/tour';

export const SEQUENCE_DURATION = 24;
export const INTERACTIVE_SKIP_TIME = 7.85;
export const PHASES = [
  { id: 'opening', label: 'ZOOM OUT', start: 0, end: 1.5 },
  { id: 'pullback', label: 'ZOOM OUT', start: 1.5, end: 3.5 },
  { id: 'reveal', label: 'PORTRAIT', start: 3.5, end: 5.5 },
  { id: 'portrait', label: 'PORTRAIT', start: 5.5, end: 6.7 },
  { id: 'tour', label: 'SPOTLIGHT', start: 6.7, end: 17.2 },
  { id: 'return', label: 'ZOOM OUT', start: 17.2, end: 18.3 },
  { id: 'forever', label: 'FOREVER', start: 18.3, end: 20.6 },
  { id: 'home', label: 'ZOOM IN', start: 20.6, end: SEQUENCE_DURATION },
] as const;

export const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export function wrapTime(raw: number) {
  const t = raw % SEQUENCE_DURATION;
  return t < 0 ? t + SEQUENCE_DURATION : t;
}
function windowAt(t: number, a: number, b: number, c: number, d: number) {
  return smooth(t, a, b) * (1 - smooth(t, c, d));
}
export function sampleBeatPulse(t: number) {
  const pulse = (offset: number) => Math.exp(-Math.pow((t - offset) / 0.093, 2));
  return pulse(18.62) + 0.48 * pulse(18.86) + pulse(19.54) + 0.48 * pulse(19.78) + pulse(20.46);
}

interface TimelineOptions {
  totalPhrases: number;
  landmarks: readonly LandmarkFeature[];
  reducedMotion: boolean;
  openingZoom?: number;
}
export function evaluateTimeline(raw: number, options: TimelineOptions) {
  const t = wrapTime(raw);
  const phase = PHASES.find((p) => t < p.end)!;
  const tour = sampleTourStop(t, options.landmarks);
  const reduced = options.reducedMotion;
  const pull = smooth(t, 1.43, 5.11);
  const u = smooth(t, 20.6, 23.88);
  const home = u + 0.65 * u * (1 - u);
  const macro = reduced ? 0 : 1 - pull + home;
  const follow = reduced ? 0 : windowAt(t, 6.7, 7.92, 16.8, 18.23);
  const breath = reduced ? 0 : 0.012 * Math.sin(t * 1.65);
  const open = options.openingZoom ?? 40.4;
  const intro = 1 - 0.083 * windowAt(t, 0, 1.49, 2.1, 4.4);
  // Interpolate magnification in log space to keep the perceived speed even.
  const zoom =
    Math.pow(open * intro, macro) * (1 + breath * (1 - macro) + follow * (tour.zoom - 1));
  return {
    seqTime: t,
    phase,
    progress: t / SEQUENCE_DURATION,
    tour,
    zoom,
    follow,
    macro,
    counterValue: Math.round(39 + (options.totalPhrases - 39) * (1 - macro) ** 1.65),
    tagline1Opacity: reduced ? 0 : windowAt(t, 1.53, 1.99, 4.17, 4.77),
    tagline2Opacity: windowAt(t, 5.18, 5.55, 6.38, 6.78),
    beatLineOpacity: windowAt(t, 18.3, 18.6, 20.57, 20.96),
    beatPulse: reduced ? 0 : sampleBeatPulse(t),
    roseTint: smooth(macro, 0.035, 0.53),
    blur: reduced
      ? 0
      : 0.013 * (windowAt(t, 2.13, 3.08, 3.83, 4.82) + windowAt(t, 20.85, 21.59, 22.02, 23.05)),
    spotAlpha: reduced ? 0 : windowAt(t, 6.75, 7.55, 16.82, 17.38),
    motionTime: reduced ? 0 : t,
  };
}
export type Snapshot = ReturnType<typeof evaluateTimeline>;
