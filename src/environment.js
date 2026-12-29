import { CONFIG } from './config.js';

/**
 * Phase 2: Dark Abyssal Underwater Trench Environment
 * Cinematic sci-fi scene with parallax trench walls, hydrothermal vents,
 * industrial structures, glowing machinery, volumetric lighting, bubbles,
 * and floating marine particles.
 */
export class Environment {
  constructor() {
    this.width = 1;
    this.height = 1;
    this.cameraX = 0;
    this.cameraY = 0;

    this.farRidges = [];
    this.midStructures = [];
    this.vents = [];
    this.bubbles = [];
    this.particles = [];
    this.beacons = [];
    this.foregroundRocks = [];
    this.machinery = [];
  }

  /**
   * Initialize or regenerate procedural environment elements for the viewport.
   */
  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this._buildScene();
  }

  _buildScene() {
    const w = this.width;
    const h = this.height;
    const floorY = h * 0.84;

    // Far parallax trench silhouette
    this.farRidges = this._generateRidgeLine(w * 1.4, h * 0.56, 48, 95, 18);

    // Mid-ground industrial rigs & submerged towers
    this.midStructures = [];
    const rigCount = Math.max(3, Math.floor(w / 280));
    for (let i = 0; i < rigCount; i++) {
      const x = (i + 0.5) * (w / rigCount) + (Math.random() - 0.5) * 70;
      const towerH = h * (0.34 + Math.random() * 0.2);
      const towerW = 34 + Math.random() * 28;
      this.midStructures.push({
        x,
        y: floorY - towerH + 40,
        w: towerW,
        h: towerH,
        hasCrane: Math.random() > 0.35,
        craneDir: Math.random() > 0.5 ? 1 : -1,
        beaconPhase: Math.random() * Math.PI * 2,
      });
    }

    // Hydrothermal vents along the trench floor
    this.vents = [];
    const ventPositions = [0.16, 0.38, 0.62, 0.84];
    ventPositions.forEach((ratio, idx) => {
      const ventH = 68 + (idx % 2) * 34 + Math.random() * 22;
      const baseW = 54 + Math.random() * 24;
      this.vents.push({
        x: w * ratio,
        y: floorY + 8,
        w: baseW,
        h: ventH,
        pulsePhase: idx * 1.7 + Math.random(),
        glowRadius: 95 + Math.random() * 45,
      });
    });

    // Foreground glowing industrial machinery / thermopile pylons
    this.machinery = [
      { x: w * 0.08, y: floorY - 46, w: 66, h: 74, type: 'pylon', phase: 0.4 },
      { x: w * 0.27, y: floorY - 26, w: 112, h: 46, type: 'manifold', phase: 1.5 },
      { x: w * 0.50, y: floorY - 58, w: 86, h: 86, type: 'core', phase: 2.3 },
      { x: w * 0.73, y: floorY - 30, w: 108, h: 48, type: 'manifold', phase: 3.1 },
      { x: w * 0.92, y: floorY - 48, w: 68, h: 76, type: 'pylon', phase: 4.0 },
    ];

    // Foreground jagged basalt rocks
    this.foregroundRocks = this._generateRidgeLine(w * 1.4, floorY + 4, 22, 34, 16);

    // Warning beacons
    this.beacons = this.midStructures.map((s) => ({
      x: s.x + s.w * 0.5,
      y: s.y - 6,
      phase: s.beaconPhase,
      color: Math.random() > 0.35 ? CONFIG.colors.red : CONFIG.colors.orange,
    }));

    // Seed floating marine particles (multi-depth)
    this.particles = Array.from({ length: CONFIG.ambientParticleCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      depth: 0.25 + Math.random() * 0.75,
      radius: 0.8 + Math.random() * 2.1,
      speedY: 4 + Math.random() * 14,
      driftX: (Math.random() - 0.5) * 12,
      wobblePhase: Math.random() * Math.PI * 2,
      alpha: 0.16 + Math.random() * 0.48,
      tint: Math.random() > 0.82 ? 'orange' : 'cyan',
    }));

    // Seed rising bubbles spawned from vents
    this.bubbles = Array.from({ length: CONFIG.bubbleCount }, () =>
      this._createBubble(true)
    );
  }

  _generateRidgeLine(totalWidth, baseY, minAmp, maxAmp, segments) {
    const pts = [];
    const step = totalWidth / segments;
    for (let i = 0; i <= segments; i++) {
      const jitter = (Math.random() - 0.5) * maxAmp;
      const ridgeDip = Math.sin((i / segments) * Math.PI) * minAmp * 0.7;
      pts.push({
        x: i * step - totalWidth * 0.14,
        y: baseY - ridgeDip + jitter,
      });
    }
    return pts;
  }

  _createBubble(randomHeight = false) {
    const vent = this.vents.length
      ? this.vents[Math.floor(Math.random() * this.vents.length)]
      : { x: this.width * 0.5, y: this.height * 0.8, h: 60 };

    const mouthY = vent.y - vent.h;
    return {
      x: vent.x + (Math.random() - 0.5) * 18,
      y: randomHeight ? mouthY - Math.random() * this.height * 0.75 : mouthY,
      radius: 1.8 + Math.random() * 5.2,
      speedY: 36 + Math.random() * 54,
      wobbleAmp: 12 + Math.random() * 22,
      wobbleSpeed: 1.5 + Math.random() * 2.5,
      wobblePhase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.55,
      isEmber: Math.random() > 0.78,
    };
  }

  /**
   * Update parallax camera offset, bubbles, and floating marine snow.
   */
  update(dt, elapsed, pointer) {
    const w = this.width;
    const h = this.height;

    // Gentle parallax following pointer plus slow abyssal camera drift
    const normX = pointer && pointer.inside ? (pointer.x / w - 0.5) * 2 : 0;
    const normY = pointer && pointer.inside ? (pointer.y / h - 0.5) * 2 : 0;
    const targetX = normX * 36 + Math.sin(elapsed * 0.18) * 18;
    const targetY = normY * 14 + Math.cos(elapsed * 0.14) * 6;

    this.cameraX += (targetX - this.cameraX) * Math.min(1, dt * 2.5);
    this.cameraY += (targetY - this.cameraY) * Math.min(1, dt * 2.5);

    // Update floating particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.y -= p.speedY * p.depth * dt;
      p.x += (p.driftX + Math.sin(elapsed * 0.8 + p.wobblePhase) * 6) * dt;

      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
    }

    // Update hydrothermal vent bubbles & embers
    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      b.y -= b.speedY * dt;
      b.x += Math.sin(elapsed * b.wobbleSpeed + b.wobblePhase) * b.wobbleAmp * dt;

      if (b.y < -20) {
        this.bubbles[i] = this._createBubble(false);
      }
    }
  }

  /**
   * Expose simplified AABB colliders for vents and foreground machinery
   * so gameplay entities can perform collision detection.
   */
  getColliders() {
    const ox = -this.cameraX * 0.5;
    const oy = -this.cameraY * 0.35;
    const mx = -this.cameraX * 0.58;
    const my = -this.cameraY * 0.4;

    const list = [];
    for (let i = 0; i < this.vents.length; i++) {
      const v = this.vents[i];
      list.push({
        x: v.x - v.w * 0.32 + ox,
        y: v.y - v.h + oy,
        w: v.w * 0.64,
        h: v.h + 12,
      });
    }
    for (let i = 0; i < this.machinery.length; i++) {
      const m = this.machinery[i];
      list.push({
        x: m.x - m.w * 0.5 + mx,
        y: m.y + my,
        w: m.w,
        h: m.h,
      });
    }
    return list;
  }

  /**
   * Render the full layered abyssal trench scene.
   */
  render(ctx, elapsed) {
    this._drawDepthGradient(ctx);
    this._drawLightShafts(ctx, elapsed);
    this._drawParallaxRidges(ctx, this.farRidges, 0.18, '#040b16', '#0a1f36');
    this._drawMidIndustrialLayer(ctx, elapsed);
    this._drawHydrothermalVents(ctx, elapsed);
    this._drawForegroundMachinery(ctx, elapsed);
    this._drawParallaxRidges(ctx, this.foregroundRocks, 0.65, '#03070e', '#07111d');
    this._drawParticles(ctx);
    this._drawBubbles(ctx);
    this._drawVignette(ctx);
  }

  _drawDepthGradient(ctx) {
    const { width: w, height: h } = this;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, CONFIG.colors.bgTop);
    grad.addColorStop(0.38, CONFIG.colors.bgMid);
    grad.addColorStop(0.76, CONFIG.colors.bgAbyss);
    grad.addColorStop(1, CONFIG.colors.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle deep cyan horizon glow from upper trench opening
    const topGlow = ctx.createRadialGradient(w * 0.5, -h * 0.08, 20, w * 0.5, h * 0.1, w * 0.65);
    topGlow.addColorStop(0, 'rgba(34, 211, 238, 0.16)');
    topGlow.addColorStop(0.5, 'rgba(14, 72, 112, 0.08)');
    topGlow.addColorStop(1, 'rgba(3, 8, 18, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, w, h);
  }

  _drawLightShafts(ctx, elapsed) {
    const { width: w, height: h } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    const shafts = [
      { x: 0.22, width: 170, angle: 0.18, alpha: 0.075, speed: 0.35 },
      { x: 0.52, width: 240, angle: -0.06, alpha: 0.09, speed: 0.25 },
      { x: 0.78, width: 150, angle: -0.22, alpha: 0.065, speed: 0.42 },
    ];

    for (const s of shafts) {
      const sway = Math.sin(elapsed * s.speed) * 24 - this.cameraX * 0.1;
      const topX = w * s.x + sway;
      const spread = s.width * 1.9;
      const bottomX = topX + Math.sin(s.angle) * h;

      const grad = ctx.createLinearGradient(topX, 0, bottomX, h * 0.9);
      grad.addColorStop(0, `rgba(95, 224, 248, ${s.alpha})`);
      grad.addColorStop(0.55, `rgba(28, 142, 182, ${s.alpha * 0.42})`);
      grad.addColorStop(1, 'rgba(10, 40, 68, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(topX - s.width * 0.35, 0);
      ctx.lineTo(topX + s.width * 0.35, 0);
      ctx.lineTo(bottomX + spread * 0.55, h);
      ctx.lineTo(bottomX - spread * 0.55, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawParallaxRidges(ctx, pts, depthFactor, fillBottom, fillTop) {
    if (!pts.length) return;
    const { width: w, height: h } = this;
    const ox = -this.cameraX * depthFactor;
    const oy = -this.cameraY * depthFactor * 0.45;

    ctx.save();
    ctx.translate(ox, oy);

    const grad = ctx.createLinearGradient(0, h * 0.4, 0, h);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBottom);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, h + 60);
    for (let i = 0; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.lineTo(pts[pts.length - 1].x, h + 60);
    ctx.closePath();
    ctx.fill();

    // Subtle rim highlight along ridge crest
    ctx.strokeStyle = depthFactor < 0.4 ? 'rgba(56, 189, 248, 0.14)' : 'rgba(255, 122, 61, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();

    ctx.restore();
  }

  _drawMidIndustrialLayer(ctx, elapsed) {
    const ox = -this.cameraX * 0.34;
    const oy = -this.cameraY * 0.25;

    ctx.save();
    ctx.translate(ox, oy);

    // Connecting horizontal deep-sea conduits/pipes
    if (this.midStructures.length > 1) {
      ctx.strokeStyle = 'rgba(20, 44, 68, 0.9)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let i = 0; i < this.midStructures.length; i++) {
        const s = this.midStructures[i];
        const py = s.y + s.h * 0.36;
        if (i === 0) ctx.moveTo(s.x - 160, py);
        ctx.lineTo(s.x + s.w * 0.5, py);
      }
      ctx.lineTo(this.width + 200, this.midStructures[this.midStructures.length - 1].y + this.midStructures[this.midStructures.length - 1].h * 0.36);
      ctx.stroke();

      // Faint animated cyan energy line inside the pipe
      ctx.strokeStyle = 'rgba(56, 224, 248, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([18, 28]);
      ctx.lineDashOffset = -elapsed * 32;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const s of this.midStructures) {
      // Tower silhouette
      ctx.fillStyle = '#071424';
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(s.x, s.y, s.w, s.h);

      // Cross-bracing truss lines
      ctx.strokeStyle = 'rgba(22, 62, 92, 0.65)';
      ctx.beginPath();
      const bays = 4;
      for (let b = 0; b < bays; b++) {
        const by1 = s.y + (s.h / bays) * b;
        const by2 = s.y + (s.h / bays) * (b + 1);
        ctx.moveTo(s.x, by1);
        ctx.lineTo(s.x + s.w, by2);
        ctx.moveTo(s.x + s.w, by1);
        ctx.lineTo(s.x, by2);
      }
      ctx.stroke();

      // Crane arm
      if (s.hasCrane) {
        const cy = s.y + 16;
        const len = 58 * s.craneDir;
        ctx.strokeStyle = '#0d2238';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s.x + s.w * 0.5, cy);
        ctx.lineTo(s.x + s.w * 0.5 + len, cy - 12);
        ctx.stroke();
      }

      // Glowing cyan viewport slits
      ctx.fillStyle = 'rgba(56, 224, 248, 0.45)';
      for (let r = 0; r < 3; r++) {
        ctx.fillRect(s.x + s.w * 0.22, s.y + 22 + r * 28, s.w * 0.56, 4);
      }
    }

    // Blinking red/orange warning beacons
    for (const b of this.beacons) {
      const pulse = 0.45 + 0.55 * Math.sin(elapsed * 2.8 + b.phase);
      const glow = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, 18 * (0.7 + pulse * 0.5));
      glow.addColorStop(0, b.color);
      glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.globalAlpha = 0.35 + pulse * 0.55;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff5ee';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawHydrothermalVents(ctx, elapsed) {
    const ox = -this.cameraX * 0.5;
    const oy = -this.cameraY * 0.35;

    ctx.save();
    ctx.translate(ox, oy);

    for (const v of this.vents) {
      const pulse = 0.8 + 0.2 * Math.sin(elapsed * 2.2 + v.pulsePhase);
      const mouthX = v.x;
      const mouthY = v.y - v.h;

      // Ambient orange/red thermal plume glow
      const glow = ctx.createRadialGradient(
        mouthX,
        mouthY,
        4,
        mouthX,
        mouthY - 22,
        v.glowRadius * pulse
      );
      glow.addColorStop(0, 'rgba(255, 118, 42, 0.52)');
      glow.addColorStop(0.35, 'rgba(220, 48, 38, 0.24)');
      glow.addColorStop(1, 'rgba(180, 20, 20, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mouthX, mouthY - 12, v.glowRadius * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Chimney body
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.moveTo(v.x - v.w * 0.55, v.y + 18);
      ctx.lineTo(v.x - v.w * 0.28, v.y - v.h * 0.55);
      ctx.lineTo(v.x - v.w * 0.16, mouthY);
      ctx.lineTo(v.x + v.w * 0.16, mouthY);
      ctx.lineTo(v.x + v.w * 0.3, v.y - v.h * 0.52);
      ctx.lineTo(v.x + v.w * 0.58, v.y + 18);
      ctx.closePath();
      ctx.fill();

      // Glowing molten fissures on the vent chimney
      ctx.strokeStyle = `rgba(255, 112, 42, ${0.55 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(v.x - 4, mouthY + 4);
      ctx.lineTo(v.x - 9, v.y - v.h * 0.45);
      ctx.lineTo(v.x - 2, v.y - v.h * 0.18);
      ctx.moveTo(v.x + 5, mouthY + 6);
      ctx.lineTo(v.x + 11, v.y - v.h * 0.4);
      ctx.stroke();

      // Hot glowing crater rim
      ctx.fillStyle = CONFIG.colors.orange;
      ctx.globalAlpha = 0.78 * pulse;
      ctx.beginPath();
      ctx.ellipse(mouthX, mouthY + 2, v.w * 0.16, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  _drawForegroundMachinery(ctx, elapsed) {
    const ox = -this.cameraX * 0.58;
    const oy = -this.cameraY * 0.4;

    ctx.save();
    ctx.translate(ox, oy);

    for (const m of this.machinery) {
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 2.1 + m.phase);

      // Base industrial casing
      ctx.fillStyle = '#081320';
      ctx.fillRect(m.x - m.w * 0.5, m.y, m.w, m.h);
      ctx.strokeStyle = 'rgba(56, 200, 232, 0.38)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(m.x - m.w * 0.5, m.y, m.w, m.h);

      if (m.type === 'core') {
        // Central glowing thermopile reactor core
        const cy = m.y + m.h * 0.42;
        const glow = ctx.createRadialGradient(m.x, cy, 4, m.x, cy, 52 * pulse);
        glow.addColorStop(0, 'rgba(56, 224, 248, 0.55)');
        glow.addColorStop(0.5, 'rgba(255, 118, 42, 0.25)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(m.x, cy, 52 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = CONFIG.colors.cyan;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(m.x, cy, 16, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = CONFIG.colors.orange;
        ctx.beginPath();
        ctx.arc(m.x, cy, 6 + pulse * 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (m.type === 'pylon') {
        // Vertical glowing cyan & orange status strips
        ctx.fillStyle = `rgba(56, 224, 248, ${0.45 + 0.35 * pulse})`;
        ctx.fillRect(m.x - 10, m.y + 12, 6, m.h - 24);
        ctx.fillStyle = `rgba(255, 122, 61, ${0.45 + 0.4 * pulse})`;
        ctx.fillRect(m.x + 4, m.y + 18, 6, m.h - 32);
      } else {
        // Manifold thermal coils
        const coilCount = 3;
        for (let i = 0; i < coilCount; i++) {
          const cx = m.x - m.w * 0.28 + i * (m.w * 0.28);
          ctx.fillStyle = i === 1 ? CONFIG.colors.orange : CONFIG.colors.cyan;
          ctx.globalAlpha = 0.5 + 0.4 * Math.sin(elapsed * 3 + m.phase + i);
          ctx.fillRect(cx - 8, m.y + 12, 16, 10);
        }
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();
  }

  _drawParticles(ctx) {
    ctx.save();
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const px = p.x - this.cameraX * p.depth * 0.4;
      const py = p.y - this.cameraY * p.depth * 0.25;

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.tint === 'orange' ? CONFIG.colors.orange : CONFIG.colors.particle;
      ctx.beginPath();
      ctx.arc(px, py, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBubbles(ctx) {
    const ox = -this.cameraX * 0.5;
    const oy = -this.cameraY * 0.35;

    ctx.save();
    ctx.translate(ox, oy);
    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      if (b.isEmber) {
        ctx.globalAlpha = b.alpha;
        ctx.fillStyle = CONFIG.colors.orange;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = b.alpha;
        ctx.strokeStyle = 'rgba(130, 232, 250, 0.72)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp specular highlight
        ctx.fillStyle = 'rgba(225, 250, 255, 0.75)';
        ctx.beginPath();
        ctx.arc(b.x - b.radius * 0.32, b.y - b.radius * 0.32, b.radius * 0.26, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawVignette(ctx) {
    const { width: w, height: h } = this;
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.48,
      Math.min(w, h) * 0.32,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(2, 5, 12, 0.62)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}
