/**
 * Phase 11: Interactive Machinery Consoles
 * Contextual keyboard ([E]) and mouse-click consoles for Thermopile Chambers,
 * Ballast Adjustment, Battery Recharge Stations, and Auxiliary Door Override.
 */
export class InteractiveConsoles {
  constructor() {
    this.consoles = [];
    this.feedback = [];
    this._wasMouseDown = false;
  }

  resize(width, height) {
    const floorY = height * 0.72;
    this.consoles = [
      {
        id: 'thermo',
        label: 'THERMO',
        prompt: '[E] / CLICK · BOOST ΔT',
        x: width * 0.14,
        y: floorY - 10,
        color: '#ff7a3d',
        cooldown: 0,
      },
      {
        id: 'ballast',
        label: 'BALLAST',
        prompt: '[E] / CLICK · SYNC BALLAST',
        x: width * 0.34,
        y: floorY + 12,
        color: '#e2b25c',
        cooldown: 0,
      },
      {
        id: 'recharge',
        label: 'RECHARGE',
        prompt: '[E] / CLICK · CHARGE BATS',
        x: width * 0.58,
        y: floorY + 6,
        color: '#38e0f8',
        cooldown: 0,
      },
      {
        id: 'doorlink',
        label: 'DOOR LINK',
        prompt: '[E] / CLICK · ROUTE 15 kJ',
        x: width * 0.80,
        y: floorY - 14,
        color: '#4ade80',
        cooldown: 0,
      },
    ];
  }

  update(dt, player, input, { chambers, batteries, harvester, door }) {
    const justClicked = input.pointer.isDown && !this._wasMouseDown;
    this._wasMouseDown = input.pointer.isDown;
    const keyPressed = input.wasPressed('KeyE');

    for (let i = 0; i < this.consoles.length; i++) {
      const c = this.consoles[i];
      if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - dt);

      const playerDist = Math.hypot(player.x - c.x, player.y - c.y);
      const mouseDist = input.pointer.inside
        ? Math.hypot(input.pointer.x - c.x, input.pointer.y - c.y)
        : Infinity;

      c.inRange = playerDist < 95;
      c.hovered = mouseDist < 36;

      const triggered =
        c.cooldown <= 0 &&
        ((c.inRange && keyPressed) || (c.hovered && justClicked));

      if (triggered) {
        c.cooldown = 0.6;
        if (c.id === 'thermo') {
          chambers.adjustTemp('A', 10);
          chambers.adjustTemp('B', -6);
          this._spawnFeedback(c.x, c.y - 34, '+THERMAL ΔT', c.color);
        } else if (c.id === 'ballast') {
          const avg = (chambers.A.ballast + chambers.B.ballast) * 0.5;
          chambers.A.ballast = avg;
          chambers.B.ballast = avg;
          this._spawnFeedback(c.x, c.y - 34, 'BALLAST SYNCED', c.color);
        } else if (c.id === 'recharge') {
          batteries.bat1 = Math.min(100, batteries.bat1 + 35);
          batteries.bat2 = Math.min(100, batteries.bat2 + 35);
          this._spawnFeedback(c.x, c.y - 34, '+35% BATTERIES', c.color);
        } else if (c.id === 'doorlink') {
          if (harvester.energy >= 5 && door.state === 'LOCKED') {
            const amt = Math.min(15, harvester.energy, door.requiredEnergy - door.charge);
            harvester.energy = Math.max(0, harvester.energy - amt);
            door.charge += amt;
            if (door.charge >= door.requiredEnergy - 0.05) {
              door.charge = door.requiredEnergy;
              door.state = 'POWERED';
              door.poweredTimer = 0.65;
            }
            this._spawnFeedback(c.x, c.y - 34, `ROUTED ${Math.round(amt)} kJ`, c.color);
          } else {
            this._spawnFeedback(c.x, c.y - 34, 'NEED ENERGY', '#ef4444');
          }
        }
      }
    }

    // Update floating feedback messages
    for (let i = this.feedback.length - 1; i >= 0; i--) {
      const f = this.feedback[i];
      f.age += dt;
      f.y -= 28 * dt;
      if (f.age >= f.life) this.feedback.splice(i, 1);
    }
  }

  _spawnFeedback(x, y, text, color) {
    this.feedback.push({ x, y, text, color, life: 1.25, age: 0 });
  }

  render(ctx, elapsed) {
    const pulse = 0.65 + 0.35 * Math.sin(elapsed * 4);
    ctx.save();

    for (let i = 0; i < this.consoles.length; i++) {
      const c = this.consoles[i];
      const active = c.inRange || c.hovered;

      // Pedestal
      ctx.fillStyle = '#091829';
      ctx.strokeStyle = active ? c.color : 'rgba(114, 184, 214, 0.32)';
      ctx.lineWidth = active ? 2 : 1.2;
      ctx.fillRect(c.x - 18, c.y - 14, 36, 28);
      ctx.strokeRect(c.x - 18, c.y - 14, 36, 28);

      // Glowing terminal screen
      ctx.fillStyle = c.color;
      ctx.globalAlpha = active ? 0.85 : 0.45 * pulse;
      ctx.fillRect(c.x - 11, c.y - 8, 22, 10);
      ctx.globalAlpha = 1;

      // Label
      ctx.font = 'bold 9px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#eef6fa' : 'rgba(200, 225, 240, 0.65)';
      ctx.fillText(c.label, c.x, c.y + 26);

      // Contextual interaction prompt
      if (active) {
        ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = c.color;
        ctx.fillText(c.prompt, c.x, c.y - 24);
      }
    }

    // Floating action feedback
    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < this.feedback.length; i++) {
      const f = this.feedback[i];
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }

    ctx.restore();
  }
}
