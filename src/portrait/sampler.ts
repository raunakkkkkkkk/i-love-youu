import { PORTRAIT_CONFIG } from './config';
import type { GridCell, PortraitGrid } from './types';

export interface SampleOptions {
  cols?: number;
  alphaThreshold?: number;
}

// Keep exact source pixel bounds alongside the lower resolution layout grid.
export function samplePixelData(
  data: Uint8ClampedArray,
  sourceWidth: number,
  sourceHeight: number,
  options: SampleOptions = {},
): PortraitGrid {
  const cols = Math.min(sourceWidth, options.cols ?? PORTRAIT_CONFIG.cols);
  const rows = Math.max(1, Math.round(cols * (sourceHeight / sourceWidth)));
  const alphaThreshold = options.alphaThreshold ?? PORTRAIT_CONFIG.alphaThreshold;

  const cellW = sourceWidth / cols;
  const cellH = sourceHeight / rows;
  const cells: GridCell[] = new Array(cols * rows);

  let totalFg = 0;
  let minX = sourceWidth,
    minY = sourceHeight,
    maxX = 0,
    maxY = 0;

  for (let row = 0; row < rows; row++) {
    const y0 = Math.floor(row * cellH);
    const y1 = Math.max(y0 + 1, Math.min(sourceHeight, Math.floor((row + 1) * cellH)));

    for (let col = 0; col < cols; col++) {
      const x0 = Math.floor(col * cellW);
      const x1 = Math.max(x0 + 1, Math.min(sourceWidth, Math.floor((col + 1) * cellW)));

      let total = 0;
      let fg = 0;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumLum = 0;

      for (let y = y0; y < y1; y++) {
        const rowOffset = y * sourceWidth;
        for (let x = x0; x < x1; x++) {
          const i = (rowOffset + x) * 4;
          const a = data[i + 3] ?? 0;
          total++;
          if (a >= alphaThreshold) {
            const r = data[i] ?? 0;
            const g = data[i + 1] ?? 0;
            const b = data[i + 2] ?? 0;
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x + 1);
            maxY = Math.max(maxY, y + 1);
            fg++;
            sumR += r;
            sumG += g;
            sumB += b;
            sumLum += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          }
        }
      }

      totalFg += fg;
      const coverage = total > 0 ? fg / total : 0;
      const luminance = fg > 0 ? sumLum / fg : 0;
      const r = fg > 0 ? Math.round(sumR / fg) : 11;
      const g = fg > 0 ? Math.round(sumG / fg) : 8;
      const b = fg > 0 ? Math.round(sumB / fg) : 16;

      cells[row * cols + col] = { col, row, coverage, luminance, r, g, b };
    }
  }

  return {
    cols,
    rows,
    sourceWidth,
    sourceHeight,
    cells,
    bounds: { minX, minY, maxX, maxY },
    figureCoveragePct: (totalFg / Math.max(1, sourceWidth * sourceHeight)) * 100,
  };
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load portrait source: ${url}`));
    img.src = url;
  });
}

export async function samplePortraitFromImage(
  img: HTMLImageElement,
  options: SampleOptions = {},
): Promise<PortraitGrid> {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Could not acquire 2D context for portrait sampling.');
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return samplePixelData(imageData.data, canvas.width, canvas.height, options);
}
