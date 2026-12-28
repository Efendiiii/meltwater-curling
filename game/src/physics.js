// Stone physics: ice friction, curl that grows as the stone slows,
// sweeping that stretches the run and straightens the line, and collisions.
import { FRICTION, STONE_R, SHEET, BACK_X } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: Math.random() * 6.28, trail: [], live: true, thrown: false };
}

export const speedOf = (s) => Math.hypot(s.vx, s.vy);

// One integration step for a sliding stone. sweep is 0..1 of brush power.
export function stepStone(s, dt, sweep = 0) {
  const v = speedOf(s);
  if (v <= 0) return;
  const drag = FRICTION * (1 - 0.38 * sweep);
  // Curl: sideways acceleration from the turn, stronger late in the run.
  const curl = s.spin * (2600 / (v + 90)) * (1 - 0.5 * sweep);
  const px = -s.vy / v, py = s.vx / v; // left-hand perpendicular
  s.vx += (px * curl - (s.vx / v) * drag) * dt;
  s.vy += (py * curl - (s.vy / v) * drag) * dt;
  const v2 = speedOf(s);
  if (v2 < 4 || (v - drag * dt) <= 0 && v < 26) { s.vx = 0; s.vy = 0; return; }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.angle += s.spin * dt * 1.6;
}

// Simulate a thrown stone alone, for the aim line and the stopping marker.
export function predictPath(x, y, angle, speed, spin) {
  const ghost = { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, spin, angle: 0 };
  const points = [{ x, y }];
  for (let i = 0; i < 900 && speedOf(ghost) > 0; i++) {
    stepStone(ghost, 1 / 60, 0);
    if (i % 7 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (ghost.x > BACK_X + 30) break;
  }
  points.push({ x: ghost.x, y: ghost.y });
  return { points, rest: { x: ghost.x, y: ghost.y } };
}

// Elastic stone-on-stone collision with a little energy loss.
export function collideStones(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = STONE_R * 2;
  if (dist === 0 || dist >= min) return false;
  const nx = dx / dist, ny = dy / dist;
  const overlap = (min - dist) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return true;
  const impulse = rel * 0.94;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  b.spin = a.spin * 0.35;
  return true;
}

export function settleStones(stones, dt, sweep, onHit) {
  for (const s of stones) if (s.live) stepStone(s, dt, s.sweeping ? sweep : 0);
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        if (!a.live || !b.live) continue;
        const before = speedOf(a) + speedOf(b);
        if (collideStones(a, b) && before > 30 && onHit) onHit(Math.min(1, before / 420));
      }
    }
  }
}

export function outOfPlay(s) {
  return s.x - STONE_R > BACK_X || s.y < SHEET.y - 6 || s.y > SHEET.y + SHEET.h + 6 || s.x < SHEET.x - 30;
}

export const anyMoving = (stones) => stones.some((s) => s.live && speedOf(s) > 0);
