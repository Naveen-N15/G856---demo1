import { CONFIG } from './config.js';

/**
 * Reusable main game loop engine powered by requestAnimationFrame.
 * Decouples frame timing and lifecycle from game-specific logic.
 */
export class GameEngine {
  /**
   * @param {object} options
   * @param {(dt: number, elapsed: number) => void} options.onUpdate
   * @param {(fps: number, dt: number) => void} options.onRender
   */
  constructor({ onUpdate, onRender }) {
    this.onUpdate = onUpdate;
    this.onRender = onRender;

    this._running = false;
    this._rafId = 0;
    this._lastTimestamp = 0;
    this._elapsed = 0;
    this._lastDt = 0;
    this._fps = 60;

    this._tick = this._loop.bind(this);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTimestamp = performance.now();
    this._rafId = window.requestAnimationFrame(this._tick);
  }

  stop() {
    if (!this._running) return;
    this._running = false;
    window.cancelAnimationFrame(this._rafId);
    this._rafId = 0;
  }

  get elapsed() {
    return this._elapsed;
  }

  get fps() {
    return this._fps;
  }

  get lastDt() {
    return this._lastDt;
  }

  _loop(timestamp) {
    if (!this._running) return;

    const rawDt = (timestamp - this._lastTimestamp) / 1000;
    this._lastTimestamp = timestamp;

    const dt = Math.min(Math.max(rawDt, 0), CONFIG.maxDeltaTime);
    this._lastDt = dt;
    this._elapsed += dt;

    // Smoothed FPS readout
    if (rawDt > 0) {
      const instantFps = 1 / rawDt;
      this._fps = this._fps * 0.9 + instantFps * 0.1;
    }

    this.onUpdate(dt, this._elapsed);
    this.onRender(this._fps, dt);

    this._rafId = window.requestAnimationFrame(this._tick);
  }
}
