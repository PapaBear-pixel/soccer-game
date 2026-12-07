// players.js — builds the two 5-a-side teams from the formation in config.js.
import { FORMATION, PITCH, PLAYER_NAMES, TEAMS } from './config.js';

export function makePlayer(teamIndex, slot) {
  const team = TEAMS[teamIndex];
  const spot = FORMATION[slot];
  // fx runs from the team's own goal line, so the away team mirrors.
  const fx = team.attacksRight ? spot.fx : 1 - spot.fx;
  return {
    team: teamIndex,
    slot,
    role: spot.role,
    name: PLAYER_NAMES[teamIndex][slot],
    number: slot + 1,
    x: PITCH.x + PITCH.w * fx,
    y: PITCH.y + PITCH.h * spot.fy,
    homeX: PITCH.x + PITCH.w * fx,
    homeY: PITCH.y + PITCH.h * spot.fy,
    vx: 0,
    vy: 0,
    face: team.attacksRight ? 0 : Math.PI,
    stamina: 100,
    sprinting: false,
    stealTimer: 0,
    passCooldown: 0,
    shootCooldown: 0,
    decisionTimer: 0,
    dribbleDir: 0,
  };
}

export function makeTeams() {
  const players = [];
  for (let t = 0; t < 2; t++) {
    for (let s = 0; s < 5; s++) players.push(makePlayer(t, s));
  }
  return players;
}

/** Reset every player to their formation spot (used at kickoff and after a goal). */
export function resetPositions(players) {
  for (const p of players) {
    const spot = FORMATION[p.slot];
    const fx = TEAMS[p.team].attacksRight ? spot.fx : 1 - spot.fx;
    p.x = PITCH.x + PITCH.w * fx;
    p.y = PITCH.y + PITCH.h * spot.fy;
    p.homeX = p.x;
    p.homeY = p.y;
    p.vx = 0;
    p.vy = 0;
    p.stamina = 100;
    p.stealTimer = 0;
    p.passCooldown = 0;
  }
}

/** The goal a team attacks: 'right' for the home team, 'left' for the away team. */
export function attackGoalX(teamIndex) {
  return TEAMS[teamIndex].attacksRight ? PITCH.x + PITCH.w : PITCH.x;
}

/** The goal a team defends (its own goal line x and centre y). */
export function ownGoal(teamIndex) {
  const x = TEAMS[teamIndex].attacksRight ? PITCH.x : PITCH.x + PITCH.w;
  return { x, y: PITCH.y + PITCH.h / 2 };
}
