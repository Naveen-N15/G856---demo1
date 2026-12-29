import { CONFIG } from './config.js';
import { GameEngine } from './engine.js';
import { InputManager } from './input.js';
import { Renderer } from './renderer.js';
import { GamePhase, GameState } from './state.js';

/**
 * Nautilus Thermopile — Phase 1 Entry Point
 * Wires together state, input, responsive renderer, UI overlays, and main loop.
 */
class NautilusApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.hud = document.getElementById('hud');
    this.hudDepth = document.getElementById('hud-depth');
    this.hudThermal = document.getElementById('hud-thermal');
    this.overlayTitle = document.getElementById('overlay-title');
    this.overlayPause = document.getElementById('overlay-pause');

    this.btnStart = document.getElementById('btn-start');
    this.btnPause = document.getElementById('btn-pause');
    this.btnResume = document.getElementById('btn-resume');
    this.btnTitle = document.getElementById('btn-title');

    this.state = new GameState(GamePhase.BOOT);
    this.state.showDebug = CONFIG.defaults.showDebug;

    this.input = new InputManager(this.canvas);
    this.renderer = new Renderer(this.canvas);
    this.engine = new GameEngine({
      onUpdate: this.update.bind(this),
      onRender: this.render.bind(this),
    });

    this.particles = [];
  }

  init() {
    this.renderer.attach();
    this.input.attach();
    this._seedAmbientParticles();
    this._bindUI();

    this.state.onPhaseChange((phase) => this._syncOverlays(phase));
    this.state.setPhase(GamePhase.TITLE);

    this.engine.start();
  }

  _bindUI() {
    this.btnStart.addEventListener('click', () => {
      this.state.setPhase(GamePhase.PLAYING);
      this.canvas.focus();
    });

    this.btnPause.addEventListener('click', () => {
      if (this.state.is(GamePhase.PLAYING)) {
        this.state.setPhase(GamePhase.PAUSED);
      }
    });

    this.btnResume.addEventListener('click', () => {
      if (this.state.is(GamePhase.PAUSED)) {
        this.state.setPhase(GamePhase.PLAYING);
        this.canvas.focus();
      }
    });

    this.btnTitle.addEventListener('click', () => {
      this.state.setPhase(GamePhase.TITLE);
    });
  }

  _syncOverlays(phase) {
    this.overlayTitle.hidden = phase !== GamePhase.TITLE;
    this.overlayPause.hidden = phase !== GamePhase.PAUSED;
    this.hud.hidden = phase === GamePhase.TITLE || phase === GamePhase.BOOT;
  }

  _seedAmbientParticles() {
    const { width, height } = this.renderer;
    this.particles = Array.from({ length: CONFIG.ambientParticleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1 + Math.random() * 2.2,
      speedY: 8 + Math.random() * 18,
      driftX: (Math.random() - 0.5) * 10,
      alpha: 0.2 + Math.random() * 0.5,
    }));
  }

  _updateAmbientParticles(dt) {
    const { width, height } = this.renderer;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.y -= p.speedY * dt;
      p.x += p.driftX * dt;

      if (p.y < -6) {
        p.y = height + 6;
        p.x = Math.random() * width;
      }
      if (p.x < -6) p.x = width + 6;
      if (p.x > width + 6) p.x = -6;
    }
  }

  update(dt, elapsed) {
    // Global debug HUD toggle
    if (this.input.wasPressed('KeyD')) {
      this.state.showDebug = !this.state.showDebug;
    }

    // Phase shortcuts
    if (this.state.is(GamePhase.TITLE)) {
      if (this.input.wasPressed('Space') || this.input.wasPressed('Enter')) {
        this.state.setPhase(GamePhase.PLAYING);
      }
    } else if (this.state.is(GamePhase.PLAYING)) {
      if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
        this.state.setPhase(GamePhase.PAUSED);
      } else {
        // Placeholder simulation hook (Phase 2+ gameplay goes here)
        this.state.elapsed = elapsed;
        this.state.frameCount += 1;
        this._updateAmbientParticles(dt);
        this.hudDepth.textContent = `${Math.floor(this.state.metrics.depth)} m`;
        this.hudThermal.textContent = `${Math.floor(this.state.metrics.thermal)} %`;
      }
    } else if (this.state.is(GamePhase.PAUSED)) {
      if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
        this.state.setPhase(GamePhase.PLAYING);
      }
    }

    // Keep subtle background motion alive on the title screen
    if (this.state.is(GamePhase.TITLE)) {
      this.state.elapsed = elapsed;
      this._updateAmbientParticles(dt * 0.6);
    }

    this.input.endFrame();
  }

  render(fps, dt) {
    this.renderer.clearBackground();
    this.renderer.drawGrid(64);
    this.renderer.drawNautilusEmblem(this.state.elapsed);
    this.renderer.drawParticles(this.particles);

    if (this.state.showDebug) {
      this.renderer.drawDebugOverlay({
        fps,
        dt,
        phase: this.state.phase,
        pointer: this.input.pointer,
      });
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const app = new NautilusApp();
  app.init();
});
