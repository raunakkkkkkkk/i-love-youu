import type { LandmarkFeature } from '../portrait/types';

export function smooth(t: number, start: number, end: number) {
  const u = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

export function sampleTourStop(t: number, features: readonly LandmarkFeature[]) {
  let i = 0;
  while (i + 1 < features.length && t > features[i]!.leave) i++;
  const prev = features[Math.max(0, i - 1)]!;
  const next = features[i]!;
  const u = i === 0 ? 1 : smooth(t, prev.leave, next.arrival);
  const stopIndex = u < 0.5 ? i - 1 : i;
  const sweep = 4 * u * (1 - u);
  return {
    active: t >= 6.7 && t < 17.7,
    x: prev.x + (next.x - prev.x) * u,
    y: prev.y + (next.y - prev.y) * u,
    zoom: prev.zoom + (next.zoom - prev.zoom) * u - sweep * (next.id === 'hands' ? 0.57 : 0.14),
    feature: features[stopIndex]!,
    stopIndex,
    // Hide the label in transit instead of cycling through hundreds of words.
    label: 1 - smooth(sweep, 0.06, 0.7),
  };
}
