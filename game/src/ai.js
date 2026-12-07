// ai.js — the brains for every player the human is not controlling:
// pressing, marking, supporting runs, dribbling, passing and shooting.
import { GOAL, PITCH, PITCH_CY, PLAYER } from './config.js';
import { attackGoalX, ownGoal } from './players.js';
import { clamp, dist, steerPlayer } from './physics.js';

function teamOf(players, team) {
  return players.filter((p) => p.team === team);
}

function nearestTo(players, x, y, exclude = null) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p === exclude) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/** Speed a player can reach right now: sprinting costs stamina, tired legs are slower. */
export function currentSpeed(p, sprint) {
  let s = sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  if (p.stamina < 25) s *= PLAYER.lowStaminaSpeed;
  else if (p.stamina < 55) s *= 0.88;
  return s;
}

function drainStamina(p, sprint, dt) {
  if (sprint && p.stamina > 0) {
    p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
    p.sprinting = true;
  } else {
    p.stamina = Math.min(100, p.stamina + PLAYER.regen * dt);
    p.sprinting = false;
  }
}

/**
 * Decide what an AI carrier does with the ball. Returns an action the match
 * loop executes: {type:'dribble',x,y} | {type:'pass',to} | {type:'shoot'}.
 */
export function carrierDecision(p, ball, players, dt) {
  p.decisionTimer -= dt;
  const goalX = attackGoalX(p.team);
  const goalD = dist(p.x, p.y, goalX, PITCH_CY);
  const foes = teamOf(players, 1 - p.team);
  const nearestFoe = nearestTo(foes, p.x, p.y);
  const pressure = nearestFoe ? dist(p.x, p.y, nearestFoe.x, nearestFoe.y) : 999;

  if (p.decisionTimer <= 0) {
    p.decisionTimer = 0.25 + Math.random() * 0.2;
    // Shoot when close and roughly in front of goal, or when the keeper is beaten.
    const inFront = Math.abs(p.y - PITCH_CY) < 150;
    if (goalD < 260 && inFront && p.shootCooldown <= 0) return { type: 'shoot' };
    // Pass when pressed hard, or when a team-mate is clearly freer upfield.
    if (pressure < 42) {
      const mate = bestPassTarget(p, players);
      if (mate) return { type: 'pass', to: mate };
    }
    // Pick a dribbling lane that bends away from the nearest defender.
    const dir = p.team === 0 ? 1 : -1;
    const dodge = nearestFoe ? clamp((p.y - nearestFoe.y) / 60, -1, 1) : 0;
    p.dribbleDir = clamp(dodge + (Math.random() - 0.5) * 0.5, -1, 1);
    void dir;
  }
  const dir = p.team === 0 ? 1 : -1;
  const tx = p.x + dir * 120;
  const ty = clamp(p.y + p.dribbleDir * 90, PITCH.y + 24, PITCH.y + PITCH.h - 24);
  return { type: 'dribble', x: tx, y: ty };
}

/** The team-mate best placed to receive: upfield, open, and roughly in the aim. */
export function bestPassTarget(p, players, aimX = null, aimY = null) {
  const mates = teamOf(players, p.team).filter((m) => m !== p && m.role !== 'GK');
  let best = null;
  let bestScore = -Infinity;
  const dir = p.team === 0 ? 1 : -1;
  for (const m of mates) {
    const forward = (m.x - p.x) * dir;
    const foes = teamOf(players, 1 - p.team);
    const nearestFoe = nearestTo(foes, m.x, m.y);
    const space = nearestFoe ? dist(m.x, m.y, nearestFoe.x, nearestFoe.y) : 200;
    let score = forward * 0.6 + Math.min(space, 160) * 1.4 - dist(p.x, p.y, m.x, m.y) * 0.25;
    if (aimX !== null) {
      const aimDx = aimX - p.x;
      const aimDy = aimY - p.y;
      const aimLen = Math.hypot(aimDx, aimDy) || 1;
      const toDx = m.x - p.x;
      const toDy = m.y - p.y;
      const toLen = Math.hypot(toDx, toDy) || 1;
      const alignment = (aimDx * toDx + aimDy * toDy) / (aimLen * toLen);
      score += alignment * 320;
    }
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

/** Move one AI player for a frame. `hasBall` is the team that owns the ball (0/1/null). */
export function updateAiPlayer(p, ball, players, hasBall, dt) {
  const mates = teamOf(players, p.team);
  const foes = teamOf(players, 1 - p.team);
  const goal = ownGoal(p.team);
  const attackX = attackGoalX(p.team);
  const dir = p.team === 0 ? 1 : -1;

  // --- goalkeeper: shuffle along the goal line, tracking the ball, and rush
  // out only when a loose ball is close to the box.
  if (p.role === 'GK') {
    const anchorX = goal.x + (p.team === 0 ? 26 : -26);
    let ty = clamp(ball.y, PITCH_CY - 70, PITCH_CY + 70);
    let tx = anchorX;
    if (hasBall === null && dist(ball.x, ball.y, goal.x, PITCH_CY) < 170) {
      tx = ball.x;
      ty = ball.y;
    }
    steerPlayer(p, tx, ty, currentSpeed(p, false) * 0.85, dt);
    drainStamina(p, false, dt);
    return null;
  }

  // --- our team has the ball: support the carrier, don't crowd them.
  if (hasBall === p.team) {
    const carrier = ball.owner;
    if (carrier === p) return carrierDecision(p, ball, players, dt);
    // Run into space ahead of the ball, spread across the pitch.
    const lane = p.slot % 2 === 0 ? -1 : 1;
    const tx = clamp(ball.x + dir * (90 + p.slot * 28), PITCH.x + 30, PITCH.x + PITCH.w - 30);
    const ty = clamp(PITCH_CY + lane * (70 + p.slot * 34), PITCH.y + 24, PITCH.y + PITCH.h - 24);
    steerPlayer(p, tx, ty, currentSpeed(p, false), dt);
    drainStamina(p, false, dt);
    return null;
  }

  // --- defending: the nearest outfielder presses the carrier, the rest mark
  // space between the ball and our goal, goal-side of their man.
  const presser = nearestTo(mates.filter((m) => m.role !== 'GK'), ball.x, ball.y);
  if (presser === p) {
    const target = ball.owner ?? ball;
    const sprint = dist(p.x, p.y, target.x, target.y) > 90 && p.stamina > 30;
    steerPlayer(p, target.x, target.y, currentSpeed(p, sprint), dt);
    drainStamina(p, sprint, dt);
  } else {
    const shift = clamp((ball.x - PITCH.x - PITCH.w / 2) / (PITCH.w / 2), -1, 1) * 130 * dir;
    const tx = clamp(p.homeX + shift, PITCH.x + 24, PITCH.x + PITCH.w - 24);
    const ty = clamp(p.homeY + (ball.y - PITCH_CY) * 0.35, PITCH.y + 24, PITCH.y + PITCH.h - 24);
    steerPlayer(p, tx, ty, currentSpeed(p, false), dt);
    drainStamina(p, false, dt);
  }
  return null;
}

/** Where a shot from `p` should be aimed: inside the goal mouth, biased by aim. */
export function shotAim(p, aimY = null) {
  const goalX = attackGoalX(p.team);
  const spread = GOAL.halfWidth - 12;
  let y = PITCH_CY + (Math.random() * 2 - 1) * spread * 0.6;
  if (aimY !== null) y = clamp(aimY, PITCH_CY - spread, PITCH_CY + spread);
  return { x: goalX, y };
}
