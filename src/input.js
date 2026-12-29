/**
 * Reusable keyboard and pointer input manager.
 * Tracks held keys, single-frame pressed/released edges, and pointer state.
 */
export class InputManager {
  constructor(targetElement) {
    this.target = targetElement;
    this.keys = new Set();
    this.justPressed = new Set();
    this.justReleased = new Set();

    this.pointer = {
      x: 0,
      y: 0,
      isDown: false,
      inside: false,
    };

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onPointerLeave = this._handlePointerLeave.bind(this);
    this._onBlur = this._handleBlur.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);

    this.target.addEventListener('pointermove', this._onPointerMove);
    this.target.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    this.target.addEventListener('pointerleave', this._onPointerLeave);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);

    this.target.removeEventListener('pointermove', this._onPointerMove);
    this.target.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.target.removeEventListener('pointerleave', this._onPointerLeave);
  }

  /**
   * Call once at the end of every update frame to clear edge triggers.
   */
  endFrame() {
    this.justPressed.clear();
    this.justReleased.clear();
  }

  isDown(code) {
    return this.keys.has(code);
  }

  wasPressed(code) {
    return this.justPressed.has(code);
  }

  wasReleased(code) {
    return this.justReleased.has(code);
  }

  _handleKeyDown(event) {
    if (!this.keys.has(event.code)) {
      this.justPressed.add(event.code);
    }
    this.keys.add(event.code);
  }

  _handleKeyUp(event) {
    this.keys.delete(event.code);
    this.justReleased.add(event.code);
  }

  _updatePointerCoords(event) {
    const rect = this.target.getBoundingClientRect();
    this.pointer.x = event.clientX - rect.left;
    this.pointer.y = event.clientY - rect.top;
  }

  _handlePointerMove(event) {
    this._updatePointerCoords(event);
    this.pointer.inside = true;
  }

  _handlePointerDown(event) {
    this._updatePointerCoords(event);
    this.pointer.isDown = true;
    this.pointer.inside = true;
  }

  _handlePointerUp() {
    this.pointer.isDown = false;
  }

  _handlePointerLeave() {
    this.pointer.inside = false;
  }

  _handleBlur() {
    this.keys.clear();
    this.justPressed.clear();
    this.justReleased.clear();
    this.pointer.isDown = false;
  }
}
