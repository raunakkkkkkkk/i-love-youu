import { smooth } from './tour';

// Visitor motion overrides the automatic cursor. Ease the last position
// back to the moving landmark once the pointer has been idle for 1.4 s.
export class Spotlight {
  private x = 0;
  private y = 0;
  private last = -Infinity;
  private pinned = false;
  move(x: number, y: number, now: number, pin = false) {
    if (this.pinned && !pin) return;
    this.x = x;
    this.y = y;
    this.last = now;
    this.pinned = pin;
  }
  reset() {
    this.pinned = false;
    this.last = -Infinity;
  }
  sample(autoX: number, autoY: number, now: number) {
    const mix = this.pinned ? 1 : 1 - smooth(now - this.last, 1400, 2170);
    return {
      x: autoX + (this.x - autoX) * mix,
      y: autoY + (this.y - autoY) * mix,
      manual: mix > 0,
      pinned: this.pinned,
      mix,
    };
  }
}
