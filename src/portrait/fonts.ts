import '@fontsource/cormorant-garamond/600-italic.css';
import '@fontsource/cormorant-garamond/700-italic.css';
import '@fontsource/noto-serif/400.css';
import '@fontsource/noto-serif/700.css';
import '@fontsource/noto-sans/400.css';
import '@fontsource/noto-sans/700.css';
import '@fontsource/noto-sans-devanagari/400.css';
import '@fontsource/noto-sans-devanagari/700.css';
import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-bengali/700.css';
import '@fontsource/noto-sans-arabic/400.css';
import '@fontsource/noto-sans-arabic/700.css';
import '../styles/cjk-fonts.css';
import '@fontsource/noto-sans-tamil/400.css';
import '@fontsource/noto-sans-tamil/700.css';
import '@fontsource/noto-sans-telugu/400.css';
import '@fontsource/noto-sans-telugu/700.css';
import '@fontsource/noto-sans-gujarati/400.css';
import '@fontsource/noto-sans-gujarati/700.css';
import '@fontsource/noto-sans-kannada/400.css';
import '@fontsource/noto-sans-kannada/700.css';
import '@fontsource/noto-sans-malayalam/400.css';
import '@fontsource/noto-sans-malayalam/700.css';
import '@fontsource/noto-sans-gurmukhi/400.css';
import '@fontsource/noto-sans-gurmukhi/700.css';
import '@fontsource/noto-sans-oriya/400.css';
import '@fontsource/noto-sans-oriya/700.css';
import '@fontsource/noto-sans-sinhala/400.css';
import '@fontsource/noto-sans-sinhala/700.css';
import '@fontsource/noto-sans-thai/400.css';
import '@fontsource/noto-sans-thai/700.css';
import '@fontsource/noto-sans-hebrew/400.css';
import '@fontsource/noto-sans-hebrew/700.css';
import '@fontsource/noto-sans-georgian/400.css';
import '@fontsource/noto-sans-georgian/700.css';
import '@fontsource/noto-sans-armenian/400.css';
import '@fontsource/noto-sans-armenian/700.css';
import '@fontsource/noto-sans-ethiopic/400.css';
import '@fontsource/noto-sans-ethiopic/700.css';
import '@fontsource/noto-sans-khmer/400.css';
import '@fontsource/noto-sans-khmer/700.css';
import '@fontsource/noto-sans-myanmar/400.css';
import '@fontsource/noto-sans-myanmar/700.css';

import type { Translation } from './types';

export function family(entry: Translation) {
  switch (entry.script) {
    case 'Latin':
    case 'Cyrillic':
    case 'Greek':
      return 'Noto Serif';
    case 'Japanese':
      return 'Noto Sans JP';
    case 'Hangul':
      return 'Noto Sans KR';
    case 'Han':
      return entry.id.includes('hant') ? 'Noto Sans TC' : 'Noto Sans SC';
    case 'Odia':
      return 'Noto Sans Oriya';
    default:
      return 'Noto Sans ' + entry.script;
  }
}

export async function loadFonts(entries: Translation[]) {
  const samples = new Map<string, string>();
  for (const entry of entries) {
    const name = family(entry);
    samples.set(name, (samples.get(name) ?? '') + entry.text);
  }
  const loads = ['600', '700'].map((weight) =>
    document.fonts.load('italic ' + weight + ' 48px "Cormorant Garamond"', 'I love you, forever.'),
  );
  for (const [name, sample] of samples) {
    for (const weight of [400, 700]) {
      loads.push(document.fonts.load(weight + ' 64px "' + name + '"', sample));
    }
  }
  await Promise.all(loads);
  await document.fonts.ready;
}

// Shape whole phrases, including ligatures, combining marks and RTL runs.
export function createMetrics(entries: Translation[]) {
  const ctx = document.createElement('canvas').getContext('2d')!;
  const metrics = new Map<string, { width: number; height: number; baseline: number }>();
  for (const entry of entries) {
    for (const weight of [400, 700]) {
      ctx.font = weight + ' 100px "' + family(entry) + '"';
      ctx.direction = /Arabic|Hebrew/.test(entry.script) ? 'rtl' : 'ltr';
      ctx.textAlign = 'center';
      const m = ctx.measureText(entry.text);
      metrics.set(entry.id + weight, {
        width: Math.max(m.width, 2 * m.actualBoundingBoxLeft, 2 * m.actualBoundingBoxRight) / 100,
        height: (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 100,
        baseline: (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 200,
      });
    }
  }
  return (entry: Translation, weight: number) => metrics.get(entry.id + weight)!;
}

export type Metrics = ReturnType<typeof createMetrics>;
