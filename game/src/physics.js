// physics.js — small vector helpers and the ball's movement, bounce and goals.
import { BALL, GOAL, PITCH, PITCH_CX, PITCH_CY } from './config.js';

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const angleTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);

/** A deterministic seeded PRNG (mulberry32) so crowd and decorations render the same. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Step the ball one frame. Returns 'home' | 'away' when the ball crosses a goal
 * line inside the mouth and under the bar, otherwise null. The ball bounces off
 * the pitch walls, the goal posts and the back of the net.
 */
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= BALL.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      if (Math.abs(ball.vz) > 90) ball.vz = -ball.vz * 0.45;
      else ball.vz = 0;
    }
  }
  const drag = ball.z > 0 ? BALL.airDrag : BALL.friction;
  const slow = Math.exp(-drag * dt);
  ball.vx *= slow;
  ball.vy *= slow;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }

  const inMouth = Math.abs(ball.y - PITCH_CY) < GOAL.halfWidth;
  const underBar = ball.z < GOAL.barZ;
  const left = PITCH.x;
  const right = PITCH.x + PITCH.w;

  if (ball.x - BALL.radius < left) {
    if (inMouth && underBar && ball.vx < 0) return 'away';
    ball.x = left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x + BALL.radius > right) {
    if (inMouth && underBar && ball.vx > 0) return 'home';
    ball.x = right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  if (ball.y - BALL.radius < PITCH.y) {
    ball.y = PITCH.y + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y + BALL.radius > PITCH.y + PITCH.h) {
    ball.y = PITCH.y + PITCH.h - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  return null;
}

/** Steer a player toward a target at up to `speed`, with acceleration. */
export function steerPlayer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx *= Math.exp(-8 * dt);
    p.vy *= Math.exp(-8 * dt);
    return;
  }
  const wantX = (dx / d) * speed;
  const wantY = (dy / d) * speed;
  const ax = clamp(wantX - p.vx, -1400 * dt, 1400 * dt);
  const ay = clamp(wantY - p.vy, -1400 * dt, 1400 * dt);
  p.vx += ax;
  p.vy += ay;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = clamp(p.x, PITCH.x + 8, PITCH.x + PITCH.w - 8);
  p.y = clamp(p.y, PITCH.y + 8, PITCH.y + PITCH.h - 8);
  if (Math.abs(p.vx) > 12 || Math.abs(p.vy) > 12) p.face = Math.atan2(p.vy, p.vx);
}

/** Where the ball will be in `t` seconds if it keeps rolling (for leading passes). */
export function ballLead(ball, t) {
  const slow = Math.exp(-BALL.friction * t);
  return { x: ball.x + (ball.vx * (1 - slow)) / BALL.friction, y: ball.y + (ball.vy * (1 - slow)) / BALL.friction };
}

export { PITCH_CX, PITCH_CY };
