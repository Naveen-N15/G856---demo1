/**
 * Phase 5: Heat-Gradient Harvesting System
 * Generates usable energy from the temperature difference (ΔT) between
 * Thermopile Chambers A & B under valid pressure conditions, with a
 * proximity harvest boost when piloting near hydrothermal vents.
 */
export class HeatHarvester {
  constructor() {
    this.energy = 0;          // Total accumulated usable energy (kJ)
    this.outputRate = 0;      // Current generation rate (kW)
    this.active = false;
    this.status = 'STANDBY';  // 'HARVESTING' | 'VENT BOOST' | 'LOW ΔT' | 'OVERPRESSURE'
    this.nearVent = null;
    this.ventBoost = false;

    // Animated energy orbs flowing from active vent / chambers
    this.orbs = [];
    this._orbTimer = 0;
  }

  /**
   * Update harvesting calculations, vent proximity beam, and orb animations.
   */
  update(dt, chambers, player, vents = []) {
    const deltaT = Math.abs(chambers.A.temp - chambers.B.temp);
    const overpressure = chambers.A.pressure >= 92 || chambers.B.pressure >= 92;

    // Check if the player's maintenance unit is within harvesting range of a vent
    this.nearVent = null;
    let minDist = 175;
    for (let i = 0; i < vents.length; i++) {
      const v = vents[i];
      const mouthX = v.x;
      const mouthY = v.y - v.h;
      const dist = Math.hypot(player.x - mouthX, player.y - mouthY);
      if (dist < minDist) {
        minDist = dist;
        this.nearVent = { x: mouthX, y: mouthY, dist };
      }
    }
    this.ventBoost = this.nearVent !== null;

    // Determine valid chamber conditions & energy generation rate
    if (overpressure) {
      this.active = false;
      this.outputRate = 0;
      this.status = 'OVERPRESSURE';
    } else if (deltaT < 15) {
      this.active = false;
      this.outputRate = 0;
      this.status = 'LOW ΔT';
    } else {
      this.active = true;
      const baseRate = (deltaT - 10) * 0.42;
      this.outputRate = this.ventBoost ? baseRate * 1.8 : baseRate;
      this.energy += this.outputRate * dt;
      this.status = this.ventBoost ? 'VENT BOOST' : 'HARVESTING';
    }

    // Gently heat Chamber A slightly if player is actively siphoning a vent
    if (this.active && this.ventBoost) {
      chambers.A.temp = Math.min(100, chambers.A.temp + dt * 2.2);
    }

    // Spawn visual energy orbs when generating power
    if (this.active) {
      const spawnRate = this.ventBoost ? 14 : 6;
      this._orbTimer += dt * spawnRate;
      while (this._orbTimer >= 1) {
        this._orbTimer -= 1;
        const srcX = this.ventBoost ? this.nearVent.x : player.x;
        const srcY = this.ventBoost ? this.nearVent.y : player.y;
        this.orbs.push({
          x: srcX + (Math.random() - 0.5) * 14,
          y: srcY + (Math.random() - 0.5) * 10,
          targetX: player.x,
          targetY: player.y,
          speed: 140 + Math.random() * 90,
          life: 1,
          age: 0,
          color: this.ventBoost ? '#ff9f43' : '#38e0f8',
        });
      }
    }

    // Update energy orbs
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.age += dt;
      const dx = (this.ventBoost ? player.x : o.targetX) - o.x;
      const dy = (this.ventBoost ? player.y : o.targetY - 90) - o.y;
      const dist = Math.hypot(dx, dy) || 1;
      o.x += (dx / dist) * o.speed * dt;
      o.y += (dy / dist) * o.speed * dt;

      if (o.age >= o.life || (this.ventBoost && dist < 14)) {
        this.orbs.splice(i, 1);
      }
    }
  }

  /**
   * Render harvesting tether beam, glowing energy orbs, and rate badge.
   */
  render(ctx, player, elapsed) {
    // 1. Active vent-to-player harvest tether beam
    if (this.ventBoost && this.active && this.nearVent) {
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 12);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      ctx.strokeStyle = `rgba(255, 138, 61, ${0.55 * pulse})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(this.nearVent.x, this.nearVent.y);
      ctx.lineTo(player.x, player.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 240, 210, ${0.85 * pulse})`;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([10, 12]);
      ctx.lineDashOffset = -elapsed * 110;
      ctx.beginPath();
      ctx.moveTo(this.nearVent.x, this.nearVent.y);
      ctx.lineTo(player.x, player.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Energy orbs
    ctx.save();
    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      const alpha = Math.max(0, 1 - o.age / o.life);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = o.color;
      ctx.shadowColor = o.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(o.x, o.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Subtle floating +kW feedback above player when harvesting
    if (this.active) {
      ctx.save();
      ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = this.ventBoost ? '#ffaa55' : '#38e0f8';
      ctx.fillText(`+${this.outputRate.toFixed(1)} kW`, player.x, player.y - 34);
      ctx.restore();
    }
  }
}
