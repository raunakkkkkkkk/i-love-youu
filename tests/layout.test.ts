import { describe, expect, it } from 'vitest';
import translations from '../src/content/translations.json';
import { buildPortraitLayout, hitTestGlyph } from '../src/portrait/layout';
import { samplePixelData } from '../src/portrait/sampler';
import type { Translation } from '../src/portrait/types';

function makeSyntheticCutout(width: number, height: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  const cx = width * 0.56;
  const cy = height * 0.5;
  const rx = width * 0.3;
  const ry = height * 0.38;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny > 1) {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
        data[i + 3] = 0;
      } else {
        const tone = Math.round(30 + (y / height) * 200);
        data[i] = tone;
        data[i + 1] = Math.max(15, tone - 15);
        data[i + 2] = Math.max(15, tone - 20);
        data[i + 3] = 255;
      }
    }
  }
  return data;
}

describe('v2 portrait layout engine', () => {
  const entries = translations as Translation[];
  const scriptByLang = new Map(entries.map((e) => [e.language, e.script]));
  const grid = samplePixelData(makeSyntheticCutout(180, 240), 180, 240, { cols: 150 });

  it('reports figure coverage percentage and skips background completely', () => {
    expect(grid.figureCoveragePct).toBeGreaterThan(25);
    expect(grid.figureCoveragePct).toBeLessThan(45);
    const layout = buildPortraitLayout(grid, entries, { seed: 20261222 });
    expect(layout.glyphs.length).toBeGreaterThan(600);
    expect(grid.bounds).toEqual({ minX: 47, maxX: 155, minY: 29, maxY: 212 });
    expect(layout.opening.entry.id).toBe('en-001');
    expect(new Set(layout.glyphs.map((g) => g.entry.id)).size).toBe(116);
    for (const row of layout.rows) {
      expect(row.every((g, i) => !i || row[i - 1]!.bbox.maxX < g.bbox.minX)).toBe(true);
    }
    // Top-left corner (0,0) is transparent background -> zero glyphs there
    expect(hitTestGlyph(layout, 20, 20)).toBeNull();
  });

  it('is strictly deterministic for a fixed seed and completes under 1 second', () => {
    const t0 = performance.now();
    const a = buildPortraitLayout(grid, entries, { seed: 777 });
    const elapsed = performance.now() - t0;
    const b = buildPortraitLayout(grid, entries, { seed: 777 });

    expect(elapsed).toBeLessThan(1000);
    expect(a.glyphs.length).toBe(b.glyphs.length);
    for (let i = 0; i < Math.min(200, a.glyphs.length); i++) {
      expect(a.glyphs[i]).toEqual(b.glyphs[i]);
    }
  });

  it('keeps every glyph inside world bounds with matching script', () => {
    const layout = buildPortraitLayout(grid, entries, { seed: 20261222 });
    for (const g of layout.glyphs) {
      expect(g.bbox.minX).toBeGreaterThanOrEqual(0);
      expect(g.bbox.minY).toBeGreaterThanOrEqual(0);
      expect(g.bbox.maxX).toBeLessThanOrEqual(layout.worldWidth);
      expect(g.bbox.maxY).toBeLessThanOrEqual(layout.worldHeight);
      expect(scriptByLang.get(g.entry.language)).toBe(g.entry.script);
    }

    const sample = layout.glyphs[Math.floor(layout.glyphs.length / 2)]!;
    const hit = hitTestGlyph(
      layout,
      (sample.bbox.minX + sample.bbox.maxX) * 0.5,
      (sample.bbox.minY + sample.bbox.maxY) * 0.5,
    );
    expect(hit).not.toBeNull();
  });
});
