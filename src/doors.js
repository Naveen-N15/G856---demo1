/**
 * Phase 6: Interactive Auxiliary Bulkhead Doors
 * Requires harvested thermopile energy to charge and open.
 * States: LOCKED -> CHARGING -> POWERED -> OPENING -> OPENED
 * Flying through an OPENED door advances the sector/level.
 */
export const DoorState = Object.freeze({
  LOCKED: 'LOCKED',
  CHARGING: 'CHARGING',
  POWERED: 'POWERED',
  OPENING: 'OPENING',
  OPENED: 'OPENED',
});

export class AuxiliaryDoor {
  constructor() {
    this.state = DoorState.LOCKED;
    this.sector = 1;
    this.charge = 0;
    this.requiredEnergy = 45; // kJ needed to unlock Sector 1 door
    this.openProgress = 0;    // 0 = closed, 1 = fully open
    this.poweredTimer = 0;
    this.sectorBannerTimer = 0;
    this.x = 0;
    this.y = 0;
    this.w = 72;
    this.h = 160;
    this.playerInRange = false;
  }

  resize(width, height) {
    this.x = width - this.w * 0.5 - 22;
    this.y = height * 0.44;
  }

  /**
   * Solid collider when the bulkhead door is not yet open.
   */
  getCollider() {
    if (this.state === DoorState.OPENED || this.state === DoorState.OPENING) {
      return null;
    }
    return {
      x: this.x - this.w * 0.42,
      y: this.y - this.h * 0.5,
      w: this.w * 0.84,
      h: this.h,
    };
  }

  resetForNextSector() {
    this.sector += 1;
    this.state = DoorState.LOCKED;
    this.charge = 0;
    this.openProgress = 0;
    this.poweredTimer = 0;
    this.requiredEnergy = 45 + (this.sector - 1) * 25;
    this.sectorBannerTimer = 2.4;
  }

  /**
   * Update door charging, mechanical opening, and level progression.
   * Returns true if the player passed through to the next sector.
   */
  update(dt, player, input, harvester) {
    if (this.sectorBannerTimer > 0) {
      this.sectorBannerTimer = Math.max(0, this.sectorBannerTimer - dt);
    }

    const dist = Math.hypot(player.x - this.x, player.y - this.y);
    this.playerInRange = dist < 130;

    // Player presses E while near door to feed harvested energy
    const interacting = this.playerInRange && input.isDown('KeyE');

    if (this.state === DoorState.LOCKED) {
      if (interacting && harvester.energy > 0.2) {
        this.state = DoorState.CHARGING;
      }
    } else if (this.state === DoorState.CHARGING) {
      if (interacting && harvester.energy > 0.1) {
        const drain = Math.min(28 * dt, harvester.energy, this.requiredEnergy - this.charge);
        harvester.energy = Math.max(0, harvester.energy - drain);
        this.charge += drain;
        if (this.charge >= this.requiredEnergy - 0.05) {
          this.charge = this.requiredEnergy;
          this.state = DoorState.POWERED;
          this.poweredTimer = 0.65;
        }
      } else {
        this.state = DoorState.LOCKED;
      }
    } else if (this.state === DoorState.POWERED) {
      this.poweredTimer -= dt;
      if (this.poweredTimer <= 0) {
        this.state = DoorState.OPENING;
      }
    } else if (this.state === DoorState.OPENING) {
      this.openProgress = Math.min(1, this.openProgress + dt * 0.85);
      if (this.openProgress >= 1) {
        this.state = DoorState.OPENED;
      }
    } else if (this.state === DoorState.OPENED) {
      // Entering the open bulkhead advances to the next sector
      if (dist < 46) {
        this.resetForNextSector();
        player.x = 120;
        player.vx = 60;
        return true;
      }
    }

    return false;
  }

  /**
   * Render the bulkhead frame, sliding blast doors, charge ring, and prompts.
   */
  render(ctx, width, height, elapsed) {
    const x = this.x;
    const y = this.y;
    const w = this.w;
    const h = this.h;
    const halfH = h * 0.5;
    const slideOffset = this.openProgress * (halfH - 8);
    const pulse = 0.65 + 0.35 * Math.sin(elapsed * 5);

    const stateColor =
      this.state === DoorState.OPENED || this.state === DoorState.OPENING
        ? '#38e0f8'
        : this.state === DoorState.POWERED
          ? '#4ade80'
          : this.state === DoorState.CHARGING
            ? '#ff9f43'
            : '#ef4444';

    ctx.save();

    // Open glowing airlock interior behind the doors
    const innerGlow = ctx.createLinearGradient(x - w * 0.5, y, x + w * 0.5, y);
    innerGlow.addColorStop(0, `rgba(56, 224, 248, ${0.18 * this.openProgress})`);
    innerGlow.addColorStop(1, `rgba(14, 165, 233, ${0.42 * this.openProgress})`);
    ctx.fillStyle = this.openProgress > 0.05 ? innerGlow : '#030812';
    ctx.fillRect(x - w * 0.42, y - halfH + 8, w * 0.84, h - 16);

    // Top sliding blast leaf
    ctx.fillStyle = '#0e1f33';
    ctx.strokeStyle = 'rgba(114, 184, 214, 0.45)';
    ctx.lineWidth = 1.5;
    const topLeafH = Math.max(8, halfH - slideOffset);
    ctx.fillRect(x - w * 0.42, y - halfH, w * 0.84, topLeafH);
    ctx.strokeRect(x - w * 0.42, y - halfH, w * 0.84, topLeafH);

    // Bottom sliding blast leaf
    const botLeafH = Math.max(8, halfH - slideOffset);
    ctx.fillRect(x - w * 0.42, y + halfH - botLeafH, w * 0.84, botLeafH);
    ctx.strokeRect(x - w * 0.42, y + halfH - botLeafH, w * 0.84, botLeafH);

    // Armored bulkhead frame
    ctx.strokeStyle = stateColor;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.7 + 0.3 * pulse;
    ctx.strokeRect(x - w * 0.5, y - halfH - 4, w, h + 8);
    ctx.globalAlpha = 1;

    // Charge progress bar along left edge of frame
    const pct = Math.min(1, this.charge / Math.max(1, this.requiredEnergy));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(x - w * 0.5 - 10, y - halfH, 5, h);
    ctx.fillStyle = stateColor;
    ctx.fillRect(x - w * 0.5 - 10, y + halfH - h * pct, 5, h * pct);

    // State badge & interactive prompt
    ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = stateColor;
    ctx.fillText(this.state, x, y - halfH - 14);

    if (this.playerInRange && (this.state === DoorState.LOCKED || this.state === DoorState.CHARGING)) {
      ctx.fillStyle = '#eef6fa';
      ctx.fillText(`HOLD [E] ${Math.round(this.charge)}/${this.requiredEnergy} kJ`, x - 26, y + halfH + 22);
    } else if (this.state === DoorState.OPENED) {
      ctx.fillStyle = '#38e0f8';
      ctx.fillText('ENTER →', x - 12, y + halfH + 22);
    }

    // Brief sector transition banner
    if (this.sectorBannerTimer > 0) {
      ctx.globalAlpha = Math.min(1, this.sectorBannerTimer);
      ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#eef6fa';
      ctx.fillText(`SECTOR ${this.sector}`, width * 0.5, height * 0.22);
      ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#38e0f8';
      ctx.fillText(`AUXILIARY DOOR UNLOCK REQUIREMENT: ${this.requiredEnergy} kJ`, width * 0.5, height * 0.22 + 24);
    }

    ctx.restore();
  }
}
