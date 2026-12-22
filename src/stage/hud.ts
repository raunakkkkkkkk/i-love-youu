import copy from '../content/copy.json';
import type { Snapshot } from '../sequence/timeline';
import { createProgressBar } from './progressBar';

export function createStageHud(count: number) {
  const root = document.createElement('div');
  root.className = 'stage-hud';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `<div>${copy.fileTitle}<br>${copy.openingWord} × <b></b><br>languages ${count}</div>
    <div class="hud-right"><time></time><br><span></span><br>zoom <b></b></div>`;
  const counter = root.querySelector('b')!;
  const clock = root.querySelector('time')!;
  const status = root.querySelector('span')!;
  const zoom = root.querySelector('.hud-right b')!;
  const progress = createProgressBar();
  root.append(progress.element);
  const format = new Intl.NumberFormat('en-US');
  function set(el: Element, text: string) {
    if (el.textContent !== text) el.textContent = text;
  }
  function update(s: Snapshot) {
    set(counter, format.format(s.counterValue));
    set(clock, '00:' + String(Math.floor(s.seqTime)).padStart(2, '0'));
    set(status, s.phase.label);
    set(zoom, s.zoom.toFixed(1) + '×');
    progress.update(s);
  }
  return { root, update };
}
