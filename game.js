import { CONFIG } from './config.js';
import { GameEngine } from './engine.js';
import { Environment } from './environment.js';
import { InputManager } from './input.js';
import { Player } from './player.js';
import { Renderer } from './renderer.js';
import { GamePhase, GameState } from './state.js';

/**
 * Nautilus Thermopile — Phase 3
 * Wires together state, input, responsive renderer, abyssal trench environment,
 * controllable maintenance unit, UI overlays, and main game loop.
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
    this.environment = new Environment();
    this.player = new Player(400, 260);
    this.engine = new GameEngine({
      onUpdate: this.update.bind(this),
      onRender: this.render.bind(this),
    });

    this._onResize = () => {
      this.environment.resize(this.renderer.width, this.renderer.height);
      this.player.clampToBounds(this.renderer.width, this.renderer.height);
    };
  }

  init() {
    this.renderer.attach();
    this.environment.resize(this.renderer.width, this.renderer.height);
    this.player.x = this.renderer.width * 0.5;
    this.player.y = this.renderer.height * 0.42;
    window.addEventListener('resize', this._onResize);

    this.input.attach();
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

  update(dt, elapsed) {
    // Global debug HUD toggle (~ / ` key so D stays free for movement)
    if (this.input.wasPressed('Backquote')) {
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
        this.state.elapsed = elapsed;
        this.state.frameCount += 1;
        this.environment.update(dt, elapsed, this.input.pointer);
        this.player.update(
          dt,
          this.input,
          { width: this.renderer.width, height: this.renderer.height },
          this.environment.getColliders()
        );
        // Map player vertical position to trench depth readout
        this.state.metrics.depth = 1200 + (this.player.y / Math.max(1, this.renderer.height)) * 1800;
        this.hudDepth.textContent = `${Math.floor(this.state.metrics.depth)} m`;
        this.hudThermal.textContent = `${Math.floor(this.state.metrics.thermal)} %`;
      }
    } else if (this.state.is(GamePhase.PAUSED)) {
      if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
        this.state.setPhase(GamePhase.PLAYING);
      }
    }

    // Keep the abyssal trench alive on the title screen
    if (this.state.is(GamePhase.TITLE)) {
      this.state.elapsed = elapsed;
      this.environment.update(dt * 0.75, elapsed, this.input.pointer);
    }

    this.input.endFrame();
  }

  render(fps, dt) {
    this.environment.render(this.renderer.ctx, this.state.elapsed);
    this.player.render(this.renderer.ctx);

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
