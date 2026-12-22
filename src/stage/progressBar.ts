import type { Snapshot } from '../sequence/timeline';

const chapters = ['WORD', 'PORTRAIT', 'HAIR', 'EYES', 'SMILE', 'CHEEK', 'HANDS', 'FOREVER', 'WORD'];
const starts = [0, 3.5, 6.7, 8.5, 10.5, 12.5, 14.5, 18.3, 20.6];

export function createProgressBar() {
  const element = document.createElement('div');
  element.className = 'hud-progress';
  const labels = chapters.map((text) => {
    const el = document.createElement('span');
    el.textContent = text;
    element.append(el);
    return el;
  });
  const fill = document.createElement('i');
  element.append(fill);
  let current = -1;
  function update(s: Snapshot) {
    let next = 0;
    while (next + 1 < starts.length && s.seqTime >= starts[next + 1]!) next++;
    fill.style.opacity = String(Math.min(1, (1 - s.progress) * 65));
    if (current !== next) {
      labels[current]?.classList.remove('active');
      labels[next]!.classList.add('active');
      current = next;
    }
    fill.style.transform = 'scaleX(' + s.progress + ')';
  }
  return { element, update };
}
