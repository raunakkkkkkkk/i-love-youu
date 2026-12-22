import { PORTRAIT_CONFIG } from './config';
import type { Metrics } from './fonts';
import { createSeededRng, shuffleSeeded } from './seed';
import type { GlyphItem, LandmarkFeature, Layout, PortraitGrid, Translation } from './types';

interface LayoutOptions {
  seed?: number;
  metrics?: Metrics;
  features?: LandmarkFeature[];
  aspect?: number;
  targetCount?: number;
}

export function center(g: GlyphItem) {
  const b = g.bbox;
  return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
}

export function buildPortraitLayout(
  grid: PortraitGrid,
  entries: Translation[],
  options: LayoutOptions = {},
): Layout {
  if (!entries.length || !grid.figureCoveragePct) throw new Error('Empty portrait or translations');
  const { sourceWidth: w, sourceHeight: h, bounds } = grid;
  const rng = createSeededRng(options.seed ?? PORTRAIT_CONFIG.seed);
  let pool: Translation[] = [];
  const byId = new Map(entries.map((e) => [e.id, e]));
  const next = () => {
    if (!pool.length) pool = shuffleSeeded(entries, rng);
    return pool.pop()!;
  };
  const measure: Metrics =
    options.metrics ??
    ((e) => ({
      width: [...e.text].length * 0.56,
      height: 0.95,
      baseline: 0.35,
    }));
  const area = (w * h * grid.figureCoveragePct) / 100;
  const advance = Math.sqrt(area / ((options.targetCount ?? 11700) * 6.3));
  const origin = PORTRAIT_CONFIG.opening;
  const features = options.features ?? [];
  const rows: GlyphItem[][] = [];
  const glyphs: GlyphItem[] = [];
  const stops: GlyphItem[] = [];
  let opening: GlyphItem | undefined;
  const cellAt = (x: number, y: number) =>
    grid.cells[Math.floor((y * grid.rows) / h) * grid.cols + Math.floor((x * grid.cols) / w)]!;
  // The centre line and its neighbours scale together on narrow phones.
  const aspect = options.aspect ?? 1.6;
  const closeStep = advance * Math.min(1.28, Math.max(0.54, aspect * 0.84 + 0.17));
  const nearby = [
    'es-003',
    'ru-014',
    'ar-010',
    'pt-011',
    'el-015',
    'fr-002',
    'ja-006',
    'en-001',
    'it-005',
    'zh-hans-013',
    'de-004',
    'ko-007',
    'tr-012',
    'bn-009',
    'sv-019',
  ];
  const lines: { y: number; step: number; index: number }[] = [];
  for (const dir of [-1, 1]) {
    let edge = origin.y * h - closeStep * 0.5;
    for (let i = dir < 0 ? -1 : 0; ; i += dir) {
      const step =
        closeStep + (advance - closeStep) * Math.min(1, Math.max(0, (Math.abs(i) - 7) / 9));
      const y = edge + dir * step * 0.5;
      if (y < step / 2 || y > h - step / 2) break;
      if (y > bounds.minY - step && y < bounds.maxY + step) lines.push({ y, step, index: i });
      edge += dir * step;
    }
  }
  lines.sort((a, b) => a.y - b.y);
  const anchors = new Map<number, number>();
  features.forEach((feature, k) => {
    const line = lines.reduce((a, b) =>
      b.index !== 0 &&
      !anchors.has(b.index) &&
      Math.abs(b.y - feature.y * h) < Math.abs(a.y - feature.y * h)
        ? b
        : a,
    );
    anchors.set(line.index, k);
  });
  for (const { y, step, index } of lines) {
    const row: GlyphItem[] = [];
    const gap = step * 0.21;
    const k = anchors.get(index);
    const feature = k === undefined ? undefined : features[k];
    const featured = byId.get(nearby[index + 7] ?? '');
    const anchor = byId.get(feature?.phrase ?? '') ?? featured ?? next();
    const x0 = feature ? feature.x * w : origin.x * w + (featured ? 0 : (rng() - 0.5) * step * 6);
    // Pack outwards to both sides of the focal phrase, retaining partially
    // visible edge words. The exact silhouette is applied at fragment level.
    function place(entry: Translation, edge: number, dir: number, hero = false) {
      const cell = cellAt(Math.min(w - 0.01, Math.max(0, edge)), y);
      const weight = hero || rng() < 0.66 + 0.23 * cell.luminance ? 700 : 400;
      const m = measure(entry, weight);
      const size = step * Math.min(0.91 / m.height, hero ? 0.93 : 0.86 + rng() * 0.07);
      const width = m.width * size;
      const left = edge + (dir - 1) * width * 0.5;
      const right = left + width;
      let visible = false;
      for (let px = Math.max(0, left); px < Math.min(w, right); px += w / grid.cols) {
        if (cellAt(px, y).coverage > 0) {
          visible = true;
          break;
        }
      }
      if (visible && left >= 0 && right <= w) {
        const g: GlyphItem = {
          id: glyphs.length,
          entry,
          size,
          weight,
          rose: hero ? Math.abs(index) % 2 === 1 : rng() < 0.46,
          bbox: { minX: left, maxX: right, minY: y - step * 0.5, maxY: y + step * 0.5 },
        };
        glyphs.push(g);
        row.push(g);
        if (dir === 0 && !index) opening = g;
        if (dir === 0 && k !== undefined) stops[k] = g;
      }
      return { left, right };
    }
    const first = place(anchor, x0, 0, !!featured || !!feature);
    let left = first.left - gap * (index === 0 ? 2 : 1),
      right = first.right + gap * (index === 0 ? 2 : 1);
    while (left > bounds.minX) left = place(next(), left, -1).left - gap;
    while (right < bounds.maxX) right = place(next(), right, 1).right + gap;
    if (row.length) rows.push(row.sort((a, b) => a.bbox.minX - b.bbox.minX));
  }
  if (!opening || features.some((_, i) => !stops[i]))
    throw new Error('Focal phrase outside portrait');
  return { worldWidth: w, worldHeight: h, bounds, glyphs, rows, opening, stops };
}

export function hitTestGlyph(layout: Layout, x: number, y: number) {
  let lo = 0,
    hi = layout.rows.length;
  while (lo < hi) {
    const i = (lo + hi) >> 1;
    const row = layout.rows[i]!;
    const b = row[0]!.bbox;
    if (y < b.minY) hi = i;
    else if (y > b.maxY) lo = i + 1;
    else return row.find((g) => x >= g.bbox.minX && x <= g.bbox.maxX) ?? null;
  }
  return null;
}
