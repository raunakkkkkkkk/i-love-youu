import type { Layout } from '../portrait/types';
import { center } from '../portrait/layout';
import type { Snapshot } from '../sequence/timeline';
import { smooth } from './tour';

export interface CameraState {
  scale: number;
  tx: number;
  ty: number;
}

export class StageCamera {
  private state: CameraState = { scale: 1, tx: 0, ty: 0 };
  private fit = 1;
  private w = 1;
  private h = 1;
  private readonly layout: Layout;
  constructor(layout: Layout) {
    this.layout = layout;
  }

  setViewport(w: number, h: number) {
    this.w = w;
    this.h = h;
    const b = this.layout.bounds;
    this.fit = Math.min(w / ((b.maxX - b.minX) * 0.432), h / ((b.maxY - b.minY) * 0.483));
    const box = this.layout.opening.bbox;
    return Math.min(
      44,
      (w * 0.877) / ((box.maxX - box.minX) * this.fit),
      (h * 0.238) / ((box.maxY - box.minY) * this.fit),
    );
  }

  frame(s: Snapshot) {
    const { worldWidth: w, worldHeight: h, bounds: b, opening } = this.layout;
    const eye = this.layout.stops[1]!;
    const baseX = (b.minX + b.maxX) * 0.5 + 2 + 24 * smooth(this.w / this.h, 0.6, 1.45);
    const baseY = (center(eye).y + (b.minY + (b.maxY - b.minY) * 0.283)) * 0.5;
    const anchor = center(opening);
    // Start recentering while the view is still wide, before the macro dive.
    const close = 1 - Math.pow(1 - s.macro, 5);
    const t = s.motionTime;
    // Interpolate camera distance first so the return opens up before
    // travelling from the very bottom of the source back to the face.
    const pan = t > 16.8 ? 1 - Math.pow(1 - s.follow, 1.45) : s.follow;
    const hands = smooth(t, 14.94, 16.01);
    const x = baseX + (anchor.x - baseX) * close + pan * (s.tour.x * w - baseX + hands * 13);
    const y = baseY + (anchor.y - baseY) * close + pan * (s.tour.y * h - baseY - hands * 19);
    const scale = this.fit * s.zoom;
    const driftX = Math.sin(t * 1.72) * 0.065 * pan * Math.min(this.w, this.h);
    const driftY = Math.cos(t * 1.51) * 0.044 * pan * this.h;
    this.state.scale = scale;
    this.state.tx = this.w * 0.5 - x * scale + driftX;
    this.state.ty = this.h * 0.5 - y * scale + driftY;
    return this.state;
  }

  screenToWorld(x: number, y: number) {
    const { scale, tx, ty } = this.state;
    return { x: (x - tx) / scale, y: (y - ty) / scale };
  }
  worldToScreen(x: number, y: number) {
    const { scale, tx, ty } = this.state;
    return { x: x * scale + tx, y: y * scale + ty };
  }
}
