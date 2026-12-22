import type { Metrics } from '../portrait/fonts';
import type { Layout } from '../portrait/types';
import { Fallback2DRenderer, type StageDrawParams } from './fallback2d';
import { VERTEX, FRAGMENT, TEXT_VERTEX, TEXT_FRAGMENT } from './shaders';
import { makeAtlas, rasterize } from './tiles';

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Failed to create WebGL shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(log);
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext, vertSrc: string, fragSrc: string): WebGLProgram {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const prog = gl.createProgram();
  if (!prog) throw new Error('Failed to create WebGL program');
  gl.attachShader(prog, vert);
  gl.attachShader(prog, frag);
  gl.linkProgram(prog);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) || 'Unknown program link error';
    gl.deleteProgram(prog);
    throw new Error(log);
  }
  return prog;
}

export class StageRenderer {
  readonly canvas = document.createElement('canvas');
  readonly mode: 'canvas2d' | 'webgl2';
  private draw: (p: StageDrawParams) => void;
  constructor(layout: Layout, photo: HTMLImageElement, metrics: Metrics) {
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
    const mobile = Math.min(innerWidth, innerHeight) < 600;
    const limit = Math.min(gl?.getParameter(gl.MAX_TEXTURE_SIZE) ?? 3072, mobile ? 2520 : 3640);
    if (gl) {
      try {
        const atlas = makeAtlas(layout, metrics, limit);
        const init = () => {
          const program = createProgram(gl, VERTEX, FRAGMENT);
          gl.useProgram(program);
          const uniform = (name: string) => gl.getUniformLocation(program, name);
          const upload = (name: string, unit: number, source: TexImageSource) => {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit !== 0);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.uniform1i(uniform(name), unit);
          };
          upload('photo', 0, photo);
          gl.uniform2f(uniform('source'), layout.worldWidth, layout.worldHeight);
          gl.uniform1i(uniform('ink'), 1);
          const layer = gl.createTexture();
          const target = gl.createFramebuffer();
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, layer);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 5);
          let width = 0,
            height = 0;

          const words = createProgram(gl, TEXT_VERTEX, TEXT_FRAGMENT);
          gl.useProgram(words);
          const textCamera = gl.getUniformLocation(words, 'camera');
          const textView = gl.getUniformLocation(words, 'view');
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.uniform1i(gl.getUniformLocation(words, 'atlas'), 2);
          const vao = gl.createVertexArray();
          gl.bindVertexArray(vao);
          gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
          gl.bufferData(gl.ARRAY_BUFFER, atlas.instances, gl.STATIC_DRAW);
          for (let i = 0; i < 3; i++) {
            gl.enableVertexAttribArray(i);
            gl.vertexAttribPointer(i, i === 2 ? 1 : 4, gl.FLOAT, false, 36, i * 16);
            gl.vertexAttribDivisor(i, 1);
          }
          gl.activeTexture(gl.TEXTURE1);
          if (gl.getError() !== gl.NO_ERROR) throw new Error('Texture initialisation failed');
          const view = uniform('view'),
            frame = uniform('frame'),
            light = uniform('light');
          const time = uniform('time'),
            tint = uniform('tint'),
            blur = uniform('blur');
          return (p: StageDrawParams) => {
            const c = p.camera;
            gl.viewport(0, 0, this.canvas.width, this.canvas.height);
            gl.bindFramebuffer(gl.FRAMEBUFFER, target);
            if (width !== this.canvas.width || height !== this.canvas.height) {
              width = this.canvas.width;
              height = this.canvas.height;
              gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                gl.RGBA,
                width,
                height,
                0,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                null,
              );
              gl.framebufferTexture2D(
                gl.FRAMEBUFFER,
                gl.COLOR_ATTACHMENT0,
                gl.TEXTURE_2D,
                layer,
                0,
              );
            }
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.useProgram(words);
            gl.bindVertexArray(vao);
            gl.uniform3f(textCamera, c.tx, c.ty, c.scale);
            gl.uniform2f(textView, p.viewW, p.viewH);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, layout.glyphs.length);
            gl.bindVertexArray(null);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            if (p.snap.roseTint > 0) {
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
              gl.generateMipmap(gl.TEXTURE_2D);
            } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.useProgram(program);
            gl.uniform2f(view, p.viewW, p.viewH);
            gl.uniform4f(frame, c.tx, c.ty, c.scale, 0);
            gl.uniform4f(light, p.spotX, p.spotY, p.spotRadius, p.snap.spotAlpha);
            gl.uniform1f(time, p.snap.motionTime);
            gl.uniform1f(tint, p.snap.roseTint);
            gl.uniform1f(blur, p.snap.blur);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
          };
        };
        this.draw = init();
        this.mode = 'webgl2';
        this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
        this.canvas.addEventListener('webglcontextrestored', () => {
          this.draw = init();
          window.dispatchEvent(new Event('resize'));
        });
        return;
      } catch (error) {
        console.warn('Using 2D portrait renderer', error);
        // A WebGL canvas cannot subsequently supply a 2D context.
        this.canvas = document.createElement('canvas');
      }
    }
    this.mode = 'canvas2d';
    const ink = rasterize(layout, metrics, false, limit);
    const detail = rasterize(layout, metrics, true, limit);
    const fallback = new Fallback2DRenderer(this.canvas, photo, ink, detail);
    this.draw = (p) => fallback.render(p);
  }

  render(p: StageDrawParams) {
    const w = Math.round(p.viewW * p.dpr),
      h = Math.round(p.viewH * p.dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.draw(p);
  }
}
