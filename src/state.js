/**
 * Game state constants and lightweight state manager.
 */
export const GamePhase = Object.freeze({
  BOOT: 'BOOT',
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
});

export class GameState {
  constructor(initialPhase = GamePhase.BOOT) {
    this.phase = initialPhase;
    this.elapsed = 0;
    this.frameCount = 0;
    this.showDebug = true;
    this._listeners = new Set();

    // Reserved placeholders for future gameplay phases
    this.metrics = {
      depth: 0,
      thermal: 100,
    };
  }

  /**
   * Transition to a new phase and notify subscribers.
   * @param {string} nextPhase
   */
  setPhase(nextPhase) {
    if (this.phase === nextPhase) return;
    const prevPhase = this.phase;
    this.phase = nextPhase;
    for (const listener of this._listeners) {
      listener(nextPhase, prevPhase);
    }
  }

  /**
   * Subscribe to phase changes. Returns an unsubscribe function.
   * @param {(next: string, prev: string) => void} callback
   */
  onPhaseChange(callback) {
    this._listeners.add(callback);
    return () => this._listeners.delete(callback);
  }

  is(phase) {
    return this.phase === phase;
  }
}
