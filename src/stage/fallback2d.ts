import type { Snapshot } from '../sequence/timeline';
import type { CameraState } from './camera';
import type { InkPlate } from './tiles';

export interface StageDrawParams {
  camera: CameraState;
  viewW: number;
  viewH: number;
  dpr: number;
  spotX: number;
  spotY: number;
  spotRadius: number;
  snap: Snapshot;
}

export class Fallback2DRenderer {
  private ctx: CanvasRenderingContext2D;
  private grey: InkPlate;
  private ink: InkPlate;
  private detail: InkPlate;
  private photo: HTMLImageElement;
  private light = document.createElement('canvas');

  constructor(canvas: HTMLCanvasElement, photo: HTMLImageElement, ink: InkPlate, detail: InkPlate) {
    this.ctx = canvas.getContext('2d')!;
    this.ink = ink;
    this.detail = detail;
    this.photo = photo;
    const grey = document.createElement('canvas');
    grey.width = ink.canvas.width;
    grey.height = ink.canvas.height;
    this.grey = { canvas: grey, bounds: ink.bounds };
    const b = ink.bounds;
    const ctx = grey.getContext('2d')!;
    ctx.filter = 'grayscale(1) contrast(1.55) brightness(1.3)';
    ctx.drawImage(
      photo,
      b.minX,
      b.minY,
      b.maxX - b.minX,
      b.maxY - b.minY,
      0,
      0,
      grey.width,
      grey.height,
    );
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(ink.canvas, 0, 0);
    const mask = ink.canvas.getContext('2d')!;
    mask.globalCompositeOperation = 'destination-in';
    mask.drawImage(
      photo,
      b.minX,
      b.minY,
      b.maxX - b.minX,
      b.maxY - b.minY,
      0,
      0,
      grey.width,
      grey.height,
    );
  }

  render(p: StageDrawParams) {
    const { ctx, light } = this;
    const { camera: c, dpr, spotRadius: r, spotX: x, spotY: y, snap: s } = p;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, p.viewW, p.viewH);
    ctx.save();
    ctx.translate(c.tx, c.ty);
    ctx.scale(c.scale, c.scale);
    const paint = (plate: InkPlate, alpha: number) => {
      if (alpha <= 0) return;
      const b = plate.bounds;
      ctx.globalAlpha = alpha;
      ctx.drawImage(plate.canvas, b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY);
    };
    ctx.globalCompositeOperation = 'lighter';
    paint(this.grey, 1 - s.roseTint);
    paint(this.grey, (1 - s.roseTint) * 0.53);
    const near = Math.min(1, Math.max(0, ((c.scale / Math.max(p.viewW, p.viewH)) * 90 - 1) * 2));
    paint(this.ink, s.roseTint * (1 - near));
    paint(this.detail, s.roseTint * near);
    ctx.restore();
    if (s.spotAlpha <= 0) return;
    const size = Math.ceil(2 * r * dpr);
    if (light.width !== size) light.width = light.height = size;
    const l = light.getContext('2d')!;
    l.setTransform(dpr, 0, 0, dpr, 0, 0);
    l.clearRect(0, 0, size, size);
    l.globalCompositeOperation = 'source-over';
    l.drawImage(
      this.photo,
      c.tx - x + r,
      c.ty - y + r,
      this.photo.width * c.scale,
      this.photo.height * c.scale,
    );
    l.globalCompositeOperation = 'destination-in';
    const gradient = l.createRadialGradient(r, r, 0, r, r, r);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.42, '#ffffffa0');
    gradient.addColorStop(1, '#ffffff00');
    l.fillStyle = gradient;
    l.fillRect(0, 0, size, size);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.74 * s.spotAlpha;
    ctx.drawImage(light, x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }
}
