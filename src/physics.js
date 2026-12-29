/**
 * Phase 10: Reusable 2D Physics & Collision System
 * Provides circle-circle, circle-rect, rect-rect detection,
 * solid obstacle resolution, and reliable boundary clamping.
 */
export function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

export function circleIntersectsCircle(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const rSum = a.radius + b.radius;
  return dx * dx + dy * dy < rSum * rSum;
}

export function circleIntersectsRect(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.h);
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy < circle.radius * circle.radius;
}

export function rectIntersectsRect(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * Push a circular body out of a solid axis-aligned rectangle and reflect velocity.
 * @returns {{ collided: boolean, impactSpeed: number, nx: number, ny: number }}
 */
export function resolveCircleRect(body, rect, restitution = 0.35, damping = 0.85) {
  const closestX = clamp(body.x, rect.x, rect.x + rect.w);
  const closestY = clamp(body.y, rect.y, rect.y + rect.h);
  const dx = body.x - closestX;
  const dy = body.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= body.radius * body.radius) {
    return { collided: false, impactSpeed: 0, nx: 0, ny: 0 };
  }

  const dist = Math.sqrt(distSq) || 0.001;
  const overlap = body.radius - dist;
  const nx = dx / dist;
  const ny = dy / dist;

  body.x += nx * overlap;
  body.y += ny * overlap;

  const dot = body.vx * nx + body.vy * ny;
  let impactSpeed = 0;
  if (dot < 0) {
    impactSpeed = Math.abs(dot);
    body.vx -= (1 + restitution) * dot * nx;
    body.vy -= (1 + restitution) * dot * ny;
    body.vx *= damping;
    body.vy *= damping;
  }

  return { collided: true, impactSpeed, nx, ny };
}

/**
 * Keep a circular body reliably inside rectangular world bounds.
 */
export function resolveCircleBounds(body, bounds, restitution = 0.35) {
  const minX = (bounds.minX ?? 0) + body.radius;
  const maxX = Math.max(minX, (bounds.maxX ?? bounds.width) - body.radius);
  const minY = (bounds.minY ?? 0) + body.radius;
  const maxY = Math.max(minY, (bounds.maxY ?? bounds.height) - body.radius);
  let hit = false;

  if (body.x < minX) {
    body.x = minX;
    if (body.vx < 0) body.vx *= -restitution;
    hit = true;
  } else if (body.x > maxX) {
    body.x = maxX;
    if (body.vx > 0) body.vx *= -restitution;
    hit = true;
  }

  if (body.y < minY) {
    body.y = minY;
    if (body.vy < 0) body.vy *= -restitution;
    hit = true;
  } else if (body.y > maxY) {
    body.y = maxY;
    if (body.vy > 0) body.vy *= -restitution;
    hit = true;
  }

  return hit;
}
