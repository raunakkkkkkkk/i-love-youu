import { describe, it, expect } from 'vitest';
import { features } from '../src/content/landmarks.json';
import { evaluateTimeline, PHASES, SEQUENCE_DURATION, wrapTime } from '../src/sequence/timeline';
const at = (t: number, reducedMotion = false) =>
  evaluateTimeline(t, { landmarks: features, totalPhrases: 12000, reducedMotion });

describe('24 second portrait', () => {
  it('joins the last frame to the first including framing, ink and counter', () => {
    expect(SEQUENCE_DURATION).toBe(24);
    expect(at(24)).toEqual(at(0));
    expect(at(23.999).zoom).toBeCloseTo(at(0).zoom, 5);
    expect(at(23.999).roseTint).toBe(1);
    expect(at(23.999).counterValue).toBe(39);
    expect(wrapTime(-0.5)).toBe(23.5);
    expect(PHASES.map((p) => p.start)).toEqual([0, 1.5, 3.5, 5.5, 6.7, 17.2, 18.3, 20.6]);
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i - 1]!.end).toBe(PHASES[i]!.start);
  });
  it('keeps the movement continuous and counts the real layout', () => {
    let prior = at(0);
    for (let i = 1; i <= 24 * 60; i++) {
      const s = at(i / 60);
      expect(Math.abs(Math.log(s.zoom / prior.zoom))).toBeLessThan(0.04);
      if (i <= 300) expect(s.counterValue).toBeGreaterThanOrEqual(prior.counterValue);
      prior = s;
    }
    expect(at(6).counterValue).toBe(12000);
    expect(at(6).zoom).toBeCloseTo(1, 1);
    expect(at(6).roseTint).toBe(0);
  });
  it('visits each landmark and keeps the light on until the pullback', () => {
    for (const f of features) {
      const s = at(f.arrival);
      expect(s.tour.feature.id).toBe(f.id);
      expect(s.tour.x).toBeCloseTo(f.x);
      expect(s.tour.y).toBeCloseTo(f.y);
      expect(s.spotAlpha).toBe(1);
      expect(s.follow).toBeGreaterThan(0.97);
    }
    expect(at(17.2).spotAlpha).toBeGreaterThan(0);
    expect(at(18).spotAlpha).toBe(0);
  });
  it('times captions, pulse and reduced motion', () => {
    expect(at(3).tagline1Opacity).toBe(1);
    expect(at(6.2).tagline2Opacity).toBe(1);
    expect(at(19.54).beatPulse).toBeGreaterThan(0.99);
    expect(at(19.54).beatLineOpacity).toBe(1);
    expect(at(21).beatLineOpacity).toBe(0);
    for (const t of [0, 3, 9, 16, 19.54, 23])
      expect(at(t, true)).toMatchObject({
        zoom: 1,
        beatPulse: 0,
        spotAlpha: 0,
        blur: 0,
        follow: 0,
      });
  });
});
