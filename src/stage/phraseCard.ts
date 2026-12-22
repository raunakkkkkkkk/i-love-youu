import type { Translation } from '../portrait/types';
import { family } from '../portrait/fonts';
import { clamp } from '../sequence/timeline';

export function createPhraseCard() {
  const element = document.createElement('aside');
  element.className = 'phrase-card';
  element.setAttribute('role', 'status');
  const label = document.createElement('span');
  const phrase = document.createElement('bdi');
  phrase.dir = 'auto';
  element.append(label, phrase);
  const cursor = document.createElement('div');
  cursor.className = 'spot-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  let last: Translation | null = null;
  let width = 0,
    height = 0;
  function show(
    entry: Translation | null,
    x: number,
    y: number,
    opacity: number,
    cursorAlpha: number,
  ) {
    cursor.style.opacity = String(cursorAlpha);
    cursor.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    element.style.opacity = entry ? String(opacity) : '0';
    if (entry !== last) {
      last = entry;
      label.textContent = entry ? entry.language + ' · ' : '';
      phrase.textContent = entry?.text ?? '';
      if (!entry) return;
      phrase.style.fontFamily = '"' + family(entry) + '"';
      width = element.offsetWidth;
      height = element.offsetHeight;
    }
    if (!entry) return;
    const left = clamp(x + 16, 12, innerWidth - width - 12);
    const top = y + height + 52 > innerHeight ? y - height - 12 : y + 18;
    element.style.transform = 'translate(' + left + 'px,' + top + 'px)';
  }
  return { element, cursor, show };
}
