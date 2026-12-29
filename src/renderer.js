import { CONFIG } from './config.js';

/**
 * Handles responsive high-DPI canvas sizing and Phase 1 rendering layers.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this._onResize = this.resize.bind(this);
  }

  attach() {
    this.resize();
    window.addEventListener('resize', this._onResize);
  }

  detach() {
    window.removeEventListener('resize', this._onResize);
  }

  /**
   * Match the backing store resolution to the viewport and devicePixelRatio.
   */
  resize() {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr);

    if (width === this.width && height === this.height && dpr === this.dpr) {
      return;
    }

    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = dpr;

    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Clear canvas with the abyssal background gradient.
   */
  clearBackground() {
    const { ctx, width, height } = this;
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, CONFIG.colors.bgTop);
    grad.addColorStop(0.55, CONFIG.colors.bgMid);
    grad.addColorStop(1, CONFIG.colors.bgBottom);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  /**
   * Subtle spatial grid to confirm responsive scaling across viewports.
   */
  drawGrid(spacing = 64) {
    const { ctx, width, height } = this;
    ctx.save();
    ctx.strokeStyle = CONFIG.colors.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = spacing; x < width; x += spacing) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = spacing; y < height; y += spacing) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }

    ctx.stroke();
    ctx.restore();
  }

  /**
   * Decorative nautilus spiral watermark centered in the viewport.
   */
  drawNautilusEmblem(elapsed) {
    const { ctx, width, height } = this;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const baseScale = Math.min(width, height) * 0.028;

    // Soft thermal core glow
    ctx.save();
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, baseScale * 8);
    glow.addColorStop(0, CONFIG.colors.thermalGlow);
    glow.addColorStop(1, 'rgba(255, 122, 61, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, baseScale * 8, 0, Math.PI * 2);
    ctx.fill();

    // Logarithmic spiral rotating slowly to verify the live game loop
    ctx.translate(cx, cy);
    ctx.rotate(elapsed * 0.08);
    ctx.strokeStyle = CONFIG.colors.spiral;
    ctx.lineWidth = 1.6;
    ctx.beginPath();

    const turns = 3.5;
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2 * turns;
      const r = baseScale * 0.22 * Math.exp(0.18 * t);
      const x = Math.cos(t) * r;
      const y = Math.sin(t) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draw ambient drifting dust/bubbles for Phase 1 placeholder atmosphere.
   */
  drawParticles(particles) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = CONFIG.colors.particle;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Optional debug telemetry overlay toggled with the D key.
   */
  drawDebugOverlay({ fps, dt, phase, pointer }) {
    const { ctx, width, height, dpr } = this;
    const lines = [
      `PHASE: ${phase}`,
      `FPS: ${fps.toFixed(0)}  DT: ${(dt * 1000).toFixed(1)} ms`,
      `CANVAS: ${width}x${height} (@${dpr.toFixed(2)}x)`,
      `POINTER: ${Math.round(pointer.x)}, ${Math.round(pointer.y)}`,
    ];

    ctx.save();
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    const padding = 10;
    const lineHeight = 16;
    const boxWidth = 248;
    const boxHeight = padding * 2 + lines.length * lineHeight;
    const x = 16;
    const y = height - boxHeight - 16;

    ctx.fillStyle = CONFIG.colors.debugBg;
    ctx.fillRect(x, y, boxWidth, boxHeight);

    ctx.strokeStyle = 'rgba(95, 209, 230, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, boxWidth - 1, boxHeight - 1);

    ctx.fillStyle = CONFIG.colors.debugText;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x + padding, y + padding + 11 + i * lineHeight);
    }
    ctx.restore();
  }
}
