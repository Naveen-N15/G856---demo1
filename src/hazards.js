/**
 * Phase 9: Moving Crushing Depth Gradient Hazards
 * Sweeping high-pressure zones that damage the player hull unless
 * avoided through strategic movement, thermopile balance, or high-speed dashing.
 */
export class DepthHazards {
  constructor() {
    this.zones = [];
    this.hull = 100;
    this.underPressure = false;
    this.warningPulse = 0;
  }

  reset(width, height, sector = 1) {
    this.hull = 100;
    this.underPressure = false;
    this.warningPulse = 0;
    this.zones = [];

    const count = Math.min(4, 1 + Math.ceil(sector * 0.6));
    for (let i = 0; i < count; i++) {
      const vertical = i % 2 === 0;
      this.zones.push({
        vertical,
        pos: vertical ? width * (0.28 + i * 0.22) : height * (0.28 + i * 0.18),
        size: vertical ? 96 : 84,
        speed: (vertical ? 62 : 48) + sector * 12,
        dir: i % 2 === 0 ? 1 : -1,
        phase: i * 1.4,
      });
    }
  }

  /**
   * Update moving hazard bands, check player overlap, and return true on failure.
   */
  update(dt, width, height, player, thermalBalance = 50) {
    this.underPressure = false;
    this.warningPulse += dt * 7;

    for (let i = 0; i < this.zones.length; i++) {
      const z = this.zones[i];
      z.pos += z.speed * z.dir * dt;

      if (z.vertical) {
        const minX = 110;
        const maxX = Math.max(minX + 60, width - 160);
        if (z.pos < minX) {
          z.pos = minX;
          z.dir = 1;
        } else if (z.pos > maxX) {
          z.pos = maxX;
          z.dir = -1;
        }

        if (Math.abs(player.x - z.pos) < z.size * 0.5 + player.radius * 0.6) {
          this.underPressure = true;
        }
      } else {
        const minY = 90;
        const maxY = Math.max(minY + 60, height - 180);
        if (z.pos < minY) {
          z.pos = minY;
          z.dir = 1;
        } else if (z.pos > maxY) {
          z.pos = maxY;
          z.dir = -1;
        }

        if (Math.abs(player.y - z.pos) < z.size * 0.5 + player.radius * 0.6) {
          this.underPressure = true;
        }
      }
    }

    // Dashing grants temporary pressure deflection!
    const dashing = player.dashTimer > 0;
    if (this.underPressure && !dashing) {
      const mitigation = 0.55 + (1 - thermalBalance / 100) * 0.45;
      this.hull = Math.max(0, this.hull - 38 * mitigation * dt);
    } else if (!this.underPressure && thermalBalance > 60) {
      // Gentle hull recovery when chambers are well balanced
      this.hull = Math.min(100, this.hull + 4.5 * dt);
    }

    return this.hull <= 0;
  }

  /**
   * Render animated crushing pressure gradients, warning borders, and screen vignette.
   */
  render(ctx, width, height, elapsed) {
    const pulse = 0.55 + 0.45 * Math.sin(elapsed * 6);
    ctx.save();

    for (let i = 0; i < this.zones.length; i++) {
      const z = this.zones[i];
      if (z.vertical) {
        const x = z.pos - z.size * 0.5;
        const grad = ctx.createLinearGradient(x, 0, x + z.size, 0);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        grad.addColorStop(0.25, `rgba(239, 68, 68, ${0.22 * pulse})`);
        grad.addColorStop(0.5, `rgba(255, 86, 48, ${0.34 * pulse})`);
        grad.addColorStop(0.75, `rgba(239, 68, 68, ${0.22 * pulse})`);
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');

        ctx.fillStyle = grad;
        ctx.fillRect(x, 0, z.size, height);

        ctx.strokeStyle = `rgba(255, 112, 67, ${0.55 * pulse})`;
        ctx.setLineDash([12, 16]);
        ctx.lineDashOffset = -elapsed * 45;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(z.pos - z.size * 0.36, 0);
        ctx.lineTo(z.pos - z.size * 0.36, height);
        ctx.moveTo(z.pos + z.size * 0.36, 0);
        ctx.lineTo(z.pos + z.size * 0.36, height);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const y = z.pos - z.size * 0.5;
        const grad = ctx.createLinearGradient(0, y, 0, y + z.size);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        grad.addColorStop(0.5, `rgba(239, 68, 68, ${0.28 * pulse})`);
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, y, width, z.size);

        ctx.strokeStyle = `rgba(255, 112, 67, ${0.48 * pulse})`;
        ctx.setLineDash([14, 18]);
        ctx.lineDashOffset = elapsed * 40;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, z.pos);
        ctx.lineTo(width, z.pos);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Screen-edge red crushing pressure warning
    if (this.underPressure) {
      const vig = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.28,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      vig.addColorStop(0, 'rgba(239, 68, 68, 0)');
      vig.addColorStop(1, `rgba(220, 38, 38, ${0.45 * pulse})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);

      ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText(`⚠ CRUSHING PRESSURE · HULL ${Math.round(this.hull)}%`, width * 0.5, 76);
    }

    ctx.restore();
  }
}
