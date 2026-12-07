// config.js — every tuning constant for Lagos Street Strikers, in one place.
export const CANVAS = { w: 960, h: 640 };

// The pitch sits inside the canvas, ringed by the crowd stands.
export const PITCH = { x: 34, y: 70, w: 892, h: 500 };
export const PITCH_CX = PITCH.x + PITCH.w / 2;
export const PITCH_CY = PITCH.y + PITCH.h / 2;

// Goals: a mouth this wide on each end line, with a crossbar this high (ball z units).
export const GOAL = { halfWidth: 56, depth: 16, barZ: 26 };

// A real match is 90 minutes; here it is compressed into two real minutes.
export const MATCH_MS = 120_000;
export const GOAL_CELEBRATION_MS = 2_800;

export const BALL = {
  radius: 7,
  friction: 1.55, // rolling drag, per second
  airDrag: 0.35,
  gravity: 540, // px/s^2 pulling the ball's height back down
  maxSpeed: 780,
  trapSpeed: 430, // a ball slower than this can be trapped by a nearby player
  trapRadius: 15,
};

export const PLAYER = {
  radius: 13,
  walkSpeed: 168,
  sprintSpeed: 232,
  accel: 1_400,
  sprintDrain: 26, // stamina per second while sprinting
  regen: 11, // stamina per second while not sprinting
  lowStaminaSpeed: 0.72, // speed multiplier when stamina is under 25
  shotPowerMin: 500,
  shotPowerMax: 700,
  passSpeed: 400,
};

export const TEAMS = [
  {
    name: 'Lagos Street Strikers',
    short: 'LAG',
    shirt: '#0a7a3d',
    shirtTrim: '#f5c518',
    shorts: '#ffffff',
    skin: ['#7a4a21', '#5d3416', '#8d5a2b', '#6b3f1d', '#4a2a12'],
    attacksRight: true,
  },
  {
    name: 'Eko Island Rovers',
    short: 'EKO',
    shirt: '#c8102e',
    shirtTrim: '#ffffff',
    shorts: '#1c2733',
    skin: ['#6b3f1d', '#8d5a2b', '#5d3416', '#7a4a21', '#4a2a12'],
    attacksRight: false,
  },
];

// 5-a-side formations: [goalkeeper, defender, defender, forward, forward],
// given as fractions of the pitch from the team's own goal line.
export const FORMATION = [
  { role: 'GK', fx: 0.05, fy: 0.5 },
  { role: 'DF', fx: 0.24, fy: 0.26 },
  { role: 'DF', fx: 0.24, fy: 0.74 },
  { role: 'FW', fx: 0.46, fy: 0.32 },
  { role: 'FW', fx: 0.46, fy: 0.68 },
];

export const PLAYER_NAMES = [
  ['Tunde', 'Chidi', 'Adaeze', 'Bola', 'Emeka'],
  ['Femi', 'Ngozi', 'Sade', 'Kunle', 'Ife'],
];

export const HUD = { h: 52 };
