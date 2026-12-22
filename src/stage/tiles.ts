import { family, type Metrics } from '../portrait/fonts';
import { center } from '../portrait/layout';
import type { Bounds, Layout } from '../portrait/types';

export interface InkPlate {
  canvas: HTMLCanvasElement;
  bounds: Bounds;
}

// Two overlapping, continuous resolutions of the *same* text. Only the small
// opening region needs print resolution. No tile creation during playback.
export function rasterize(
  layout: Layout,
  metrics: Metrics,
  detail: boolean,
  limit: number,
): InkPlate {
  const focal = center(layout.opening);
  const bounds = detail
    ? { minX: focal.x - 50, minY: focal.y - 54, maxX: focal.x + 50, maxY: focal.y + 54 }
    : layout.bounds;
  const { minX, minY, maxX, maxY } = bounds;
  const canvas = document.createElement('canvas');
  const scale = Math.min(detail ? 32 : 3.6, limit / Math.max(maxX - minX, maxY - minY));
  canvas.width = Math.round((maxX - minX) * scale);
  canvas.height = Math.round((maxY - minY) * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(canvas.width / (maxX - minX), canvas.height / (maxY - minY));
  ctx.translate(-minX, -minY);
  ctx.textAlign = 'center';
  ctx.textRendering = 'geometricPrecision';
  for (const g of layout.glyphs) {
    const b = g.bbox;
    if (b.maxX < minX || b.minX > maxX || b.minY > maxY || b.maxY < minY) continue;
    const { entry, size, weight } = g;
    const { x, y } = center(g);
    ctx.direction = /Arabic|Hebrew/.test(entry.script) ? 'rtl' : 'ltr';
    ctx.font = weight + ' 100px "' + family(entry) + '"';
    ctx.save();
    ctx.translate(x, y + metrics(entry, weight).baseline * size);
    ctx.scale(size / 100, size / 100);
    ctx.fillStyle = g.rose ? (g.id % 3 ? '#f27697' : '#f39ab0') : '#fff6f2';
    if (g === layout.opening) {
      const gap = ctx.measureText('I love ').width - ctx.measureText(entry.text).width * 0.5 - 12;
      const split = ctx.createLinearGradient(gap - 1, 0, gap + 1, 0);
      split.addColorStop(0, '#f06b90');
      split.addColorStop(1, '#fff6f2');
      ctx.fillStyle = split;
    }
    ctx.fillText(entry.text, 0, 0);
    ctx.restore();
  }
  return { canvas, bounds };
}

// A shelf-packed atlas holds one shaped run per translation and weight.
// Give words visible in the opening extra resolution. The GPU redraws
// the same immutable instances at screen resolution for every camera pose.
export function makeAtlas(layout: Layout, metrics: Metrics, limit: number) {
  const anchor = center(layout.opening);
  const slots = new Map<
    string,
    { x: number; y: number; w: number; h: number; em: number; id: number }
  >();
  const keys: string[] = [];
  for (const g of layout.glyphs) {
    const p = center(g);
    const dx = Math.max(0, Math.abs(p.x - anchor.x) - (g.bbox.maxX - g.bbox.minX) / 2);
    const dy = Math.abs(p.y - anchor.y);
    const scale = Math.min(210, Math.max(43, Math.round((g.size * 1200) / Math.max(1, dx, dy))));
    const key = g.entry.id + '-' + g.weight;
    keys.push(key);
    if ((slots.get(key)?.em ?? 0) < scale)
      slots.set(key, { x: 0, y: 0, w: 0, h: 0, em: scale, id: g.id });
  }
  const ordered = [...slots.values()].sort((a, b) => b.em - a.em);
  const canvas = document.createElement('canvas');
  canvas.width = limit;
  canvas.height = 0;
  const pad = 8;
  for (let factor = 1; factor > 0.2; factor *= 0.92) {
    let x = 0,
      y = 0,
      row = 0;
    for (const slot of ordered) {
      const g = layout.glyphs[slot.id]!;
      const m = metrics(g.entry, g.weight);
      const em = Math.min(slot.em * factor, (limit - pad * 2) / m.width);
      slot.w = m.width * em;
      slot.h = m.height * em;
      const width = Math.ceil(slot.w) + pad * 2;
      if (x + width > limit) {
        y += row;
        row = 0;
        x = 0;
      }
      slot.x = x + pad;
      slot.y = y + pad;
      x += width;
      row = Math.max(row, Math.ceil(slot.h) + pad * 2);
    }
    if (y + row <= limit) {
      canvas.height = y + row;
      break;
    }
  }
  if (!canvas.height) throw new Error('Insufficient atlas space');
  const ctx = canvas.getContext('2d')!;
  ctx.textAlign = 'center';
  ctx.textRendering = 'geometricPrecision';
  ctx.fillStyle = '#fff';
  for (const s of ordered) {
    const { entry, weight } = layout.glyphs[s.id]!;
    const m = metrics(entry, weight);
    const em = s.w / m.width;
    ctx.direction = /Arabic|Hebrew/.test(entry.script) ? 'rtl' : 'ltr';
    ctx.font = weight + ' 100px "' + family(entry) + '"';
    ctx.save();
    ctx.translate(s.x + s.w / 2, s.y + s.h / 2 + m.baseline * em);
    ctx.scale(em / 100, em / 100);
    ctx.fillText(entry.text, 0, 0);
    ctx.restore();
  }
  const instances = new Float32Array(layout.glyphs.length * 9);
  for (const g of layout.glyphs) {
    const s = slots.get(keys[g.id]!)!;
    const m = metrics(g.entry, g.weight);
    const b = g.bbox;
    const y = (b.minY + b.maxY) / 2;
    const h = m.height * g.size;
    const color = g === layout.opening ? 3 : g.rose ? (g.id % 3 ? 1 : 2) : 0;
    instances.set(
      [
        b.minX,
        y - h / 2,
        b.maxX - b.minX,
        h,
        s.x / canvas.width,
        s.y / canvas.height,
        s.w / canvas.width,
        s.h / canvas.height,
        color,
      ],
      g.id * 9,
    );
  }
  return { canvas, instances };
}
