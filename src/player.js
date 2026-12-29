import { CONFIG } from './config.js';

/**
 * Phase 3: Controllable Underwater Maintenance Unit
 * Smooth WASD / Arrow-key + optional Mouse thrust controls,
 * acceleration & water-drag deceleration, boundary clamping,
 * obstacle collision detection with feedback, and thruster animations.
 */
export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 22;

    // Movement tuning
    this.accel = 980;
    this.maxSpeed = 300;
    this.drag = 3.6;

    // Visual / animation state
    this.facing = 1; // 1 = right, -1 = left
    this.tilt = 0;
    this.aimAngle = 0;
    this.thrustPower = 0;
    this.propPhase = 0;
    this.hitFlash = 0;
    this.mouseThrusting = false;
    this.targetX = x;
    this.targetY = y;

    // Thruster wake bubbles
    this.wake = [];
    this._wakeTimer = 0;

    // Phase 8: High-speed dash state
    this.dashDuration = 0.32;   // seconds
    this.dashCooldown = 0.75;   // seconds
    this.dashSpeed = 620;
    this.dashTimer = 0;
    this.cooldownTimer = 0;
    this.dashDirX = 1;
    this.dashDirY = 0;
    this.trail = [];
    this.dashSparks = [];
    this.dashRing = 0;
  }

  /**
   * Reposition player safely inside new viewport bounds on resize.
   */
  clampToBounds(width, height) {
    const padX = this.radius + 12;
    const padTop = this.radius + 54; // keep clear of top HUD
    const padBottom = this.radius + 18;
    this.x = Math.min(Math.max(this.x, padX), Math.max(padX, width - padX));
    this.y = Math.min(Math.max(this.y, padTop), Math.max(padTop, height - padBottom));
  }

  /**
   * Update movement physics, controls, collisions, and animations.
   */
  update(dt, input, bounds, colliders = [], dashAllowed = false) {
    let dirX = 0;
    let dirY = 0;

    // Decrement dash & cooldown timers
    if (this.cooldownTimer > 0) this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
    if (this.dashRing > 0) this.dashRing = Math.max(0, this.dashRing - dt * 2.8);

    // Keyboard: WASD + Arrow keys
    if (input.isDown('KeyA') || input.isDown('ArrowLeft')) dirX -= 1;
    if (input.isDown('KeyD') || input.isDown('ArrowRight')) dirX += 1;
    if (input.isDown('KeyW') || input.isDown('ArrowUp')) dirY -= 1;
    if (input.isDown('KeyS') || input.isDown('ArrowDown')) dirY += 1;

    // Aim spotlight toward mouse cursor
    if (input.pointer.inside) {
      this.aimAngle = Math.atan2(input.pointer.y - this.y, input.pointer.x - this.x);
      this.targetX = input.pointer.x;
      this.targetY = input.pointer.y;
    }

    // Mouse hold-to-thrust if no keyboard direction is pressed
    this.mouseThrusting = false;
    if (dirX === 0 && dirY === 0 && input.pointer.isDown && input.pointer.inside) {
      const dx = input.pointer.x - this.x;
      const dy = input.pointer.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 14) {
        dirX = dx / dist;
        dirY = dy / dist;
        this.mouseThrusting = true;
      }
    }

    // Dedicated dash trigger (Space or Shift) with duration, cooldown & battery check
    const wantsDash =
      input.wasPressed('Space') || input.wasPressed('ShiftLeft') || input.wasPressed('ShiftRight');

    if (wantsDash && this.dashTimer <= 0 && this.cooldownTimer <= 0 && dashAllowed) {
      const mag = Math.hypot(dirX, dirY);
      if (mag > 0) {
        this.dashDirX = dirX / mag;
        this.dashDirY = dirY / mag;
      } else {
        this.dashDirX = Math.cos(this.aimAngle);
        this.dashDirY = Math.sin(this.aimAngle);
      }
      this.dashTimer = this.dashDuration;
      this.cooldownTimer = this.dashCooldown;
      this.dashRing = 1;
      if (Math.abs(this.dashDirX) > 0.1) {
        this.facing = this.dashDirX > 0 ? 1 : -1;
      }
    }

    const isDashing = this.dashTimer > 0;
    if (isDashing) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.vx = this.dashDirX * this.dashSpeed;
      this.vy = this.dashDirY * this.dashSpeed;
      this.thrustPower = 1.45;

      // Record ghost motion trail
      this.trail.push({
        x: this.x,
        y: this.y,
        tilt: this.tilt,
        facing: this.facing,
        life: 0.24,
        age: 0,
      });

      // Emit cavitation streak particles
      for (let s = 0; s < 2; s++) {
        this.dashSparks.push({
          x: this.x + (Math.random() - 0.5) * 18,
          y: this.y + (Math.random() - 0.5) * 18,
          vx: -this.dashDirX * (120 + Math.random() * 140),
          vy: -this.dashDirY * (120 + Math.random() * 140),
          life: 0.28 + Math.random() * 0.14,
          age: 0,
        });
      }
    } else {
      // Normalize diagonal keyboard input
      const mag = Math.hypot(dirX, dirY);
      if (mag > 0) {
        dirX /= mag;
        dirY /= mag;
        this.vx += dirX * this.accel * dt;
        this.vy += dirY * this.accel * dt;
        this.thrustPower = Math.min(1, this.thrustPower + dt * 6);
        if (Math.abs(dirX) > 0.1) {
          this.facing = dirX > 0 ? 1 : -1;
        }
      } else {
        this.thrustPower = Math.max(0, this.thrustPower - dt * 4);
      }

      // Water drag (exponential deceleration)
      const damping = Math.exp(-this.drag * dt);
      this.vx *= damping;
      this.vy *= damping;

      // Clamp cruise speed when not dashing
      const speedNow = Math.hypot(this.vx, this.vy);
      if (speedNow > this.maxSpeed) {
        const scale = this.maxSpeed / speedNow;
        this.vx *= scale;
        this.vy *= scale;
      }
    }

    const speed = Math.hypot(this.vx, this.vy);

    // Update motion trail & dash spark lifetimes
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].age += dt;
      if (this.trail[i].age >= this.trail[i].life) this.trail.splice(i, 1);
    }
    for (let i = this.dashSparks.length - 1; i >= 0; i--) {
      const sp = this.dashSparks[i];
      sp.age += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.age >= sp.life) this.dashSparks.splice(i, 1);
    }

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Boundary collisions with soft bounce
    const padX = this.radius + 12;
    const padTop = this.radius + 54;
    const padBottom = this.radius + 18;
    const bounce = -0.35;

    if (this.x < padX) {
      this.x = padX;
      this.vx *= bounce;
      this._triggerImpact(0.25);
    } else if (this.x > bounds.width - padX) {
      this.x = bounds.width - padX;
      this.vx *= bounce;
      this._triggerImpact(0.25);
    }

    if (this.y < padTop) {
      this.y = padTop;
      this.vy *= bounce;
    } else if (this.y > bounds.height - padBottom) {
      this.y = bounds.height - padBottom;
      this.vy *= bounce;
      this._triggerImpact(0.25);
    }

    // Obstacle collisions (vents & industrial machinery AABBs)
    for (let i = 0; i < colliders.length; i++) {
      this._resolveCircleRect(colliders[i]);
    }

    // Smooth hull tilt and propeller animation
    const targetTilt = (this.vy / this.maxSpeed) * 0.22 * this.facing + (this.vx / this.maxSpeed) * 0.08;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 8);
    this.propPhase += dt * (8 + this.thrustPower * 22);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 3.5);

    // Emit thruster wake bubbles when moving
    this._wakeTimer += dt * (speed > 24 ? 18 : 3);
    if (this._wakeTimer >= 1) {
      this._wakeTimer -= 1;
      const rearX = this.x - this.facing * 24;
      const rearY = this.y + (Math.random() - 0.5) * 10;
      this.wake.push({
        x: rearX,
        y: rearY,
        vx: -this.vx * 0.15 + (Math.random() - 0.5) * 16,
        vy: -12 - Math.random() * 18,
        r: 1.5 + Math.random() * 3.2,
        life: 0.75 + Math.random() * 0.45,
        age: 0,
      });
    }

    // Update wake particles
    for (let i = this.wake.length - 1; i >= 0; i--) {
      const p = this.wake[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.wake.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
  }

  _triggerImpact(strength = 0.6) {
    if (this.hitFlash < strength) {
      this.hitFlash = strength;
    }
  }

  _resolveCircleRect(rect) {
    const closestX = Math.max(rect.x, Math.min(this.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(this.y, rect.y + rect.h));
    const dx = this.x - closestX;
    const dy = this.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < this.radius * this.radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = this.radius - dist;
      const nx = dx / dist;
      const ny = dy / dist;

      // Push player out of obstacle
      this.x += nx * overlap;
      this.y += ny * overlap;

      // Reflect velocity along normal with damping
      const dot = this.vx * nx + this.vy * ny;
      if (dot < 0) {
        this.vx -= 1.35 * dot * nx;
        this.vy -= 1.35 * dot * ny;
        this.vx *= 0.85;
        this.vy *= 0.85;
        if (Math.abs(dot) > 45) {
          this._triggerImpact(0.85);
        }
      }
    }
  }

  /**
   * Render the maintenance unit, spotlight cone, wake bubbles, and mouse reticle.
   */
  render(ctx) {
    // 1. Thruster wake bubbles
    ctx.save();
    for (let i = 0; i < this.wake.length; i++) {
      const p = this.wake[i];
      const alpha = (1 - p.age / p.life) * 0.55;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = CONFIG.colors.cyan;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 1b. High-speed dash ghost motion trail
    if (this.trail.length) {
      ctx.save();
      for (let i = 0; i < this.trail.length; i++) {
        const t = this.trail[i];
        const alpha = (1 - t.age / t.life) * 0.28;
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(t.tilt);
        ctx.scale(t.facing, 1);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = CONFIG.colors.cyan;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 1c. Dash cavitation streak particles
    if (this.dashSparks.length) {
      ctx.save();
      ctx.strokeStyle = '#d6faff';
      ctx.lineWidth = 2;
      for (let i = 0; i < this.dashSparks.length; i++) {
        const sp = this.dashSparks[i];
        ctx.globalAlpha = (1 - sp.age / sp.life) * 0.85;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - sp.vx * 0.04, sp.y - sp.vy * 0.04);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 1d. Dash activation shockwave ring
    if (this.dashRing > 0.05) {
      ctx.save();
      ctx.strokeStyle = `rgba(56, 224, 248, ${this.dashRing * 0.75})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 18 + (1 - this.dashRing) * 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Mouse thrust target feedback line/reticle
    if (this.mouseThrusting) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 224, 248, 0.32)';
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.targetX, this.targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = CONFIG.colors.cyan;
      ctx.beginPath();
      ctx.arc(this.targetX, this.targetY, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Aimable cyan headlight spotlight cone
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.aimAngle);
    ctx.globalCompositeOperation = 'screen';
    const beam = ctx.createLinearGradient(16, 0, 210, 0);
    beam.addColorStop(0, 'rgba(95, 224, 248, 0.32)');
    beam.addColorStop(0.6, 'rgba(56, 189, 248, 0.1)');
    beam.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(16, -6);
    ctx.lineTo(210, -68);
    ctx.lineTo(210, 68);
    ctx.lineTo(16, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Maintenance unit hull
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);
    ctx.scale(this.facing, 1);

    // Thruster flame/jet plume
    if (this.thrustPower > 0.05) {
      const flicker = 0.8 + Math.sin(this.propPhase) * 0.2;
      const jetLen = (14 + this.thrustPower * 22) * flicker;
      const jet = ctx.createLinearGradient(-22, 0, -22 - jetLen, 0);
      jet.addColorStop(0, 'rgba(56, 224, 248, 0.92)');
      jet.addColorStop(0.55, 'rgba(255, 122, 61, 0.65)');
      jet.addColorStop(1, 'rgba(255, 122, 61, 0)');
      ctx.fillStyle = jet;
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.lineTo(-22 - jetLen, 0);
      ctx.lineTo(-22, 6);
      ctx.closePath();
      ctx.fill();
    }

    // Stabilizing top & bottom fins
    ctx.fillStyle = '#0c1d30';
    ctx.strokeStyle = 'rgba(56, 224, 248, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-10, -13);
    ctx.lineTo(-18, -22);
    ctx.lineTo(-2, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-10, 13);
    ctx.lineTo(-18, 22);
    ctx.lineTo(-2, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main armored hull
    ctx.fillStyle = this.hitFlash > 0.1 ? '#ff7a3d' : '#11263d';
    ctx.strokeStyle = this.hitFlash > 0.1 ? '#ffd6b0' : '#38e0f8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Accent armor stripe
    ctx.fillStyle = CONFIG.colors.orange;
    ctx.fillRect(-14, -2.5, 22, 5);

    // Glowing cyan cockpit dome
    ctx.fillStyle = 'rgba(56, 224, 248, 0.85)';
    ctx.beginPath();
    ctx.arc(10, -2, 7.5, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.fill();

    ctx.fillStyle = '#e0faff';
    ctx.beginPath();
    ctx.arc(12, -4.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Rear turbine nozzle
    ctx.fillStyle = '#081320';
    ctx.fillRect(-26, -6, 6, 12);

    ctx.restore();

    // 5. Collision impact ring feedback
    if (this.hitFlash > 0.05) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 122, 61, ${this.hitFlash * 0.8})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + (1 - this.hitFlash) * 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
