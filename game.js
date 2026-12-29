import { DualBattery } from './src/batteries.js';
import { ThermopileChambers } from './src/chambers.js';
import { CONFIG } from './src/config.js';
import { AuxiliaryDoor } from './src/doors.js';
import { GameEngine } from './src/engine.js';
import { Environment } from './src/environment.js';
import { HeatHarvester } from './src/harvester.js';
import { InputManager } from './src/input.js';
import { Player } from './src/player.js';
import { Renderer } from './src/renderer.js';
import { GamePhase, GameState } from './src/state.js';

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
    this.hudEnergy = document.getElementById('hud-energy');
    this.hudHarvestStatus = document.getElementById('hud-harvest-status');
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
    this.chambers = new ThermopileChambers();
    this.harvester = new HeatHarvester();
    this.door = new AuxiliaryDoor();
    this.batteries = new DualBattery();
    this.chamberDock = document.getElementById('chamber-dock');
    this.engine = new GameEngine({
      onUpdate: this.update.bind(this),
      onRender: this.render.bind(this),
    });

    this._onResize = () => {
      this.environment.resize(this.renderer.width, this.renderer.height);
      this.door.resize(this.renderer.width, this.renderer.height);
      this.player.clampToBounds(this.renderer.width, this.renderer.height);
    };
  }

  init() {
    this.renderer.attach();
    this.environment.resize(this.renderer.width, this.renderer.height);
    this.door.resize(this.renderer.width, this.renderer.height);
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

    // Phase 4: Chamber A & B interactive controls
    document.getElementById('chA-heat').addEventListener('click', () => this.chambers.adjustTemp('A', 8));
    document.getElementById('chA-vent').addEventListener('click', () => this.chambers.adjustTemp('A', -8));
    document.getElementById('chA-flood').addEventListener('click', () => this.chambers.adjustBallast('A', 10));
    document.getElementById('chA-purge').addEventListener('click', () => this.chambers.adjustBallast('A', -10));

    document.getElementById('chB-heat').addEventListener('click', () => this.chambers.adjustTemp('B', 8));
    document.getElementById('chB-vent').addEventListener('click', () => this.chambers.adjustTemp('B', -8));
    document.getElementById('chB-flood').addEventListener('click', () => this.chambers.adjustBallast('B', 10));
    document.getElementById('chB-purge').addEventListener('click', () => this.chambers.adjustBallast('B', -10));

    document.getElementById('btn-transfer-ab').addEventListener('click', () => this.chambers.setTransfer(1));
    document.getElementById('btn-transfer-ba').addEventListener('click', () => this.chambers.setTransfer(-1));
    document.getElementById('btn-equalize').addEventListener('click', () => this.chambers.toggleEqualize());
  }

  _syncOverlays(phase) {
    this.overlayTitle.hidden = phase !== GamePhase.TITLE;
    this.overlayPause.hidden = phase !== GamePhase.PAUSED;
    const hideHud = phase === GamePhase.TITLE || phase === GamePhase.BOOT;
    this.hud.hidden = hideHud;
    this.chamberDock.hidden = hideHud;
  }

  _syncChamberUI() {
    const { A, B } = this.chambers;
    document.getElementById('chA-temp-val').textContent = `${Math.round(A.temp)}°C`;
    document.getElementById('chA-temp-bar').style.width = `${A.temp}%`;
    document.getElementById('chA-pres-bar').style.width = `${A.pressure}%`;
    document.getElementById('chA-pres-val').textContent = `${Math.round(A.pressure)}b`;
    document.getElementById('chA-ball-bar').style.width = `${A.ballast}%`;
    document.getElementById('chA-ball-val').textContent = `${Math.round(A.ballast)}%`;

    document.getElementById('chB-temp-val').textContent = `${Math.round(B.temp)}°C`;
    document.getElementById('chB-temp-bar').style.width = `${B.temp}%`;
    document.getElementById('chB-pres-bar').style.width = `${B.pressure}%`;
    document.getElementById('chB-pres-val').textContent = `${Math.round(B.pressure)}b`;
    document.getElementById('chB-ball-bar').style.width = `${B.ballast}%`;
    document.getElementById('chB-ball-val').textContent = `${Math.round(B.ballast)}%`;

    document.getElementById('btn-transfer-ab').classList.toggle('active', this.chambers.transferDir === 1);
    document.getElementById('btn-transfer-ba').classList.toggle('active', this.chambers.transferDir === -1);
    document.getElementById('btn-equalize').classList.toggle('active', this.chambers.equalizing);

    const status = this.chambers.equalizing
      ? 'EQUALIZING'
      : this.chambers.transferDir === 1
        ? 'A → B FLOW'
        : this.chambers.transferDir === -1
          ? 'B → A FLOW'
          : 'IDLE';
    document.getElementById('transfer-status').textContent = status;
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
        const wantsDash = this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight');
        const isMoving =
          this.input.isDown('KeyW') || this.input.isDown('KeyA') ||
          this.input.isDown('KeyS') || this.input.isDown('KeyD') ||
          this.input.isDown('ArrowUp') || this.input.isDown('ArrowLeft') ||
          this.input.isDown('ArrowDown') || this.input.isDown('ArrowRight') ||
          this.input.pointer.isDown;
        const dashActive = this.batteries.update(dt, wantsDash, isMoving, this.harvester.active);

        this.chambers.update(dt);
        this._syncChamberUI();
        this.player.update(
          dt,
          this.input,
          { width: this.renderer.width, height: this.renderer.height },
          this.environment.getColliders(),
          dashActive
        );
        this.harvester.update(dt, this.chambers, this.player, this.environment.vents);
        this.door.update(dt, this.player, this.input, this.harvester);

        // Sync dual battery HUD gauges
        const b1El = document.getElementById('bat1-bar');
        const b2El = document.getElementById('bat2-bar');
        b1El.style.width = `${this.batteries.bat1}%`;
        b2El.style.width = `${this.batteries.bat2}%`;
        b1El.classList.toggle('low', this.batteries.isLow(this.batteries.bat1));
        b2El.classList.toggle('low', this.batteries.isLow(this.batteries.bat2));
        document.getElementById('bat1-val').textContent = `${Math.round(this.batteries.bat1)}%`;
        document.getElementById('bat2-val').textContent = `${Math.round(this.batteries.bat2)}%`;
        // Map player vertical position to trench depth & chambers to thermal balance
        this.state.metrics.depth = 1200 + (this.player.y / Math.max(1, this.renderer.height)) * 1800;
        this.state.metrics.thermal = this.chambers.getThermalBalance();
        this.hudDepth.textContent = `${Math.floor(this.state.metrics.depth)} m`;
        this.hudThermal.textContent = `${Math.floor(this.state.metrics.thermal)} %`;
        this.hudEnergy.textContent = `${this.harvester.energy.toFixed(1)} kJ`;
        this.hudHarvestStatus.textContent = this.harvester.status;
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
    this.chambers.render(this.renderer.ctx, this.renderer.width, this.renderer.height, this.state.elapsed);
    this.door.render(this.renderer.ctx, this.renderer.width, this.renderer.height, this.state.elapsed);
    this.harvester.render(this.renderer.ctx, this.player, this.state.elapsed);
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
