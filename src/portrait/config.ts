import source from '../assets/source/portrait-cutout.png';

export const PORTRAIT_CONFIG = {
  source,
  cols: 480,
  alphaThreshold: 16,
  seed: 20261222,
  maxDpr: 2.5,
  // Point inside the forehead, in uncropped photograph coordinates.
  opening: { x: 0.586, y: 0.347 },
} as const;
