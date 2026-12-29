/**
 * Phase 4: Interconnected Thermopile Chambers (A & B)
 * Tracks independent temperature, pressure, and ballast values,
 * handles thermal energy transfer between chambers, and renders
 * an animated energy conduit on the canvas.
 */
export class ThermopileChambers {
  constructor() {
    this.A = {
      id: 'A',
      label: 'CHAMBER A · PORT',
      temp: 78,     // °C (20–100)
      pressure: 64, // bar (15–100)
      ballast: 42,  // % (0–100)
    };

    this.B = {
      id: 'B',
      label: 'CHAMBER B · STBD',
      temp: 34,     // °C (20–100)
      pressure: 46, // bar (15–100)
      ballast: 58,  // % (0–100)
    };

    // -1 = B -> A, 0 = idle, +1 = A -> B
    this.transferDir = 0;
    this.transferRate = 18; // °C/sec equivalent
    this.equalizing = false;

    // Animated conduit pulse particles
    this.pulses = Array.from({ length: 10 }, (_, i) => ({
      t: i / 10,
    }));
  }

  getChamber(id) {
    return id === 'A' ? this.A : this.B;
  }

  adjustTemp(id, delta) {
    const c = this.getChamber(id);
    c.temp = this._clamp(c.temp + delta, 20, 100);
    c.pressure = this._clamp(c.pressure + delta * 0.45, 15, 100);
  }

  adjustBallast(id, delta) {
    const c = this.getChamber(id);
    c.ballast = this._clamp(c.ballast + delta, 0, 100);
    c.pressure = this._clamp(c.pressure + delta * 0.25, 15, 100);
  }

  setTransfer(dir) {
    this.equalizing = false;
    this.transferDir = this.transferDir === dir ? 0 : dir;
  }

  toggleEqualize() {
    this.equalizing = !this.equalizing;
    if (this.equalizing) this.transferDir = 0;
  }

  /**
   * Overall thermal balance metric (0–100%) for the top HUD.
   */
  getThermalBalance() {
    const diff = Math.abs(this.A.temp - this.B.temp);
    return Math.round(this._clamp(100 - diff, 0, 100));
  }

  update(dt) {
    // Active directional thermal transfer
    if (this.transferDir === 1 && this.A.temp > 20 && this.B.temp < 100) {
      const amount = Math.min(this.transferRate * dt, this.A.temp - 20, 100 - this.B.temp);
      this.A.temp -= amount;
      this.B.temp += amount;
      this.A.pressure = this._clamp(this.A.pressure - amount * 0.3, 15, 100);
      this.B.pressure = this._clamp(this.B.pressure + amount * 0.3, 15, 100);
    } else if (this.transferDir === -1 && this.B.temp > 20 && this.A.temp < 100) {
      const amount = Math.min(this.transferRate * dt, this.B.temp - 20, 100 - this.A.temp);
      this.B.temp -= amount;
      this.A.temp += amount;
      this.B.pressure = this._clamp(this.B.pressure - amount * 0.3, 15, 100);
      this.A.pressure = this._clamp(this.A.pressure + amount * 0.3, 15, 100);
    } else if (this.transferDir !== 0) {
      this.transferDir = 0;
    }

    // Equalize mode gently converges temp & pressure
    if (this.equalizing) {
      const avgT = (this.A.temp + this.B.temp) * 0.5;
      const avgP = (this.A.pressure + this.B.pressure) * 0.5;
      const step = Math.min(1, dt * 1.4);
      this.A.temp += (avgT - this.A.temp) * step;
      this.B.temp += (avgT - this.B.temp) * step;
      this.A.pressure += (avgP - this.A.pressure) * step;
      this.B.pressure += (avgP - this.B.pressure) * step;

      if (Math.abs(this.A.temp - this.B.temp) < 0.4) {
        this.equalizing = false;
      }
    }

    // Ambient pressure drift toward equilibrium based on temp & ballast
    for (const c of [this.A, this.B]) {
      const targetP = 18 + c.temp * 0.52 + c.ballast * 0.28;
      c.pressure = this._clamp(c.pressure + (targetP - c.pressure) * dt * 0.4, 15, 100);
    }

    // Advance animated conduit pulses
    const flowDir = this.equalizing
      ? (this.A.temp > this.B.temp ? 1 : -1)
      : this.transferDir;

    if (flowDir !== 0) {
      for (const p of this.pulses) {
        p.t = (p.t + flowDir * dt * 0.85 + 1) % 1;
      }
    }
  }

  /**
   * Draw an interconnected glowing conduit bridge in the upper trench
   * reflecting real-time chamber heat & transfer flow.
   */
  render(ctx, width, height, elapsed) {
    const ax = width * 0.28;
    const bx = width * 0.72;
    const cy = height * 0.78;
    const pulse = 0.7 + 0.3 * Math.sin(elapsed * 3.5);

    ctx.save();
    // Main conduit pipe
    ctx.strokeStyle = 'rgba(18, 42, 68, 0.9)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(ax, cy);
    ctx.lineTo(bx, cy);
    ctx.stroke();

    // Inner thermal glow gradient matching A & B temperatures
    const grad = ctx.createLinearGradient(ax, cy, bx, cy);
    grad.addColorStop(0, this._tempToColor(this.A.temp));
    grad.addColorStop(1, this._tempToColor(this.B.temp));
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.65 * pulse;
    ctx.beginPath();
    ctx.moveTo(ax, cy);
    ctx.lineTo(bx, cy);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Animated flowing energy pulses
    const active = this.transferDir !== 0 || this.equalizing;
    if (active) {
      for (const p of this.pulses) {
        const px = ax + (bx - ax) * p.t;
        ctx.fillStyle = '#fff3e0';
        ctx.shadowColor = '#ff7a3d';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, cy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }

    // Chamber node rings
    this._drawNode(ctx, ax, cy, 'A', this.A.temp, pulse);
    this._drawNode(ctx, bx, cy, 'B', this.B.temp, pulse);
    ctx.restore();
  }

  _drawNode(ctx, x, y, label, temp, pulse) {
    const color = this._tempToColor(temp);
    ctx.fillStyle = '#071424';
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.75 + 0.25 * pulse;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#eef6fa';
    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 0.5);
  }

  _tempToColor(temp) {
    if (temp >= 75) return '#ef4444';
    if (temp >= 52) return '#ff7a3d';
    return '#38e0f8';
  }

  _clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }
}
