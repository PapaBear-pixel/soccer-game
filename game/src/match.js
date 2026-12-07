// match.js — the match itself: phases, the clock, possession, passing,
// shooting, tackling, stamina and the score. The human plays the home team.
import {
  BALL,
  GOAL,
  GOAL_CELEBRATION_MS,
  MATCH_MS,
  PITCH,
  PITCH_CX,
  PITCH_CY,
  PLAYER,
  TEAMS,
} from './config.js';
import { bestPassTarget, carrierDecision, currentSpeed, shotAim, updateAiPlayer } from './ai.js';
import { makeTeams, resetPositions } from './players.js';
import { clamp, dist, stepBall, steerPlayer } from './physics.js';

export class Match {
  constructor(sfx, crowd) {
    this.sfx = sfx;
    this.crowd = crowd;
    this.players = makeTeams();
    this.ball = { x: PITCH_CX, y: PITCH_CY, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: null };
    this.phase = 'menu'; // menu | play | goal | fulltime
    this.elapsedMs = 0;
    this.score = [0, 0];
    this.goalTimerMs = 0;
    this.lastScorer = null;
    this.controlled = 2; // index into players: the human's forward at kickoff
    this.demo = false; // when true, the AI plays both teams (for screenshots)
    this.stats = { shots: [0, 0], passes: [0, 0], possessionMs: [0, 0], tackles: [0, 0] };
    this.message = '';
    this.messageTimerMs = 0;
    this.banner = '';
    this.bannerTimerMs = 0;
    this.kickoffTeam = 0;
  }

  get clockText() {
    const shown = Math.min(this.elapsedMs / MATCH_MS, 1) * 90;
    const min = Math.floor(shown);
    const sec = Math.floor((shown - min) * 60);
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  get possessionTeam() {
    return this.ball.owner ? this.ball.owner.team : null;
  }

  startMatch() {
    this.score = [0, 0];
    this.elapsedMs = 0;
    this.stats = { shots: [0, 0], passes: [0, 0], possessionMs: [0, 0], tackles: [0, 0] };
    this.kickoff(0);
    this.sfx.whistle(1);
  }

  kickoff(team) {
    this.kickoffTeam = team;
    resetPositions(this.players);
    this.ball.x = PITCH_CX;
    this.ball.y = PITCH_CY;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    const taker = this.players.find((p) => p.team === team && p.role === 'FW' && p.slot === 3);
    const partner = this.players.find((p) => p.team === team && p.role === 'FW' && p.slot === 4);
    // The taker stands on the centre spot with the ball, their partner beside them.
    taker.x = PITCH_CX - (team === 0 ? 24 : -24);
    taker.y = PITCH_CY;
    taker.face = team === 0 ? 0 : Math.PI;
    if (partner) {
      partner.x = PITCH_CX + (team === 0 ? 70 : -70);
      partner.y = PITCH_CY - 46;
    }
    this.ball.owner = taker;
    this.ball.lastTouch = taker;
    this.phase = 'play';
    this.controlled = team === 0 ? this.players.indexOf(taker) : this.pickDefender();
    this.showMessage(team === 0 ? 'Your kickoff — build the move!' : 'Eko kick off — win it back!');
  }

  pickDefender() {
    // The human defends with the outfielder nearest the ball.
    let best = 0;
    let bestD = Infinity;
    this.players.forEach((p, i) => {
      if (p.team !== 0 || p.role === 'GK') return;
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }

  showMessage(text, ms = 2600) {
    this.message = text;
    this.messageTimerMs = ms;
  }

  showBanner(text, ms = 2200) {
    this.banner = text;
    this.bannerTimerMs = ms;
  }

  /** Human input for one frame: move, sprint, pass, shoot. */
  controlHuman(input, dt) {
    const p = this.players[this.controlled];
    if (!p || this.phase !== 'play') return;
    const mv = input.moveVector();
    const sprint = input.sprint && p.stamina > 1;
    const speed = currentSpeed(p, sprint);
    if (mv.x !== 0 || mv.y !== 0) {
      const wantX = mv.x * speed;
      const wantY = mv.y * speed;
      p.vx += clamp(wantX - p.vx, -PLAYER.accel * dt, PLAYER.accel * dt);
      p.vy += clamp(wantY - p.vy, -PLAYER.accel * dt, PLAYER.accel * dt);
      p.x = clamp(p.x + p.vx * dt, PITCH.x + 8, PITCH.x + PITCH.w - 8);
      p.y = clamp(p.y + p.vy * dt, PITCH.y + 8, PITCH.y + PITCH.h - 8);
      p.face = Math.atan2(mv.y, mv.x);
    } else {
      p.vx *= Math.exp(-8 * dt);
      p.vy *= Math.exp(-8 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (sprint && (mv.x !== 0 || mv.y !== 0)) {
      p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
      p.sprinting = true;
    } else {
      p.stamina = Math.min(100, p.stamina + PLAYER.regen * dt);
      p.sprinting = false;
    }
    p.passCooldown = Math.max(0, p.passCooldown - dt);
    p.shootCooldown = Math.max(0, p.shootCooldown - dt);

    // Read the click once a frame so a click made while another player has the
    // ball never fires a stale pass later.
    const click = input.takeClick();
    const hasBall = this.ball.owner === p;
    if (hasBall) {
      // Mouse click passes toward the click; Space passes toward the mouse or
      // the nearest team-mate in the direction the player is running.
      if (click) this.doPass(p, click.x, click.y);
      else if (input.takePressed(' ')) {
        const aim = input.mouse.inside
          ? { x: input.mouse.x, y: input.mouse.y }
          : { x: p.x + Math.cos(p.face) * 200, y: p.y + Math.sin(p.face) * 200 };
        this.doPass(p, aim.x, aim.y);
      }
      // J or X shoots at goal, aimed with the mouse when it is over the pitch.
      if (input.takePressed('j') || input.takePressed('x')) {
        const aimY = input.mouse.inside ? input.mouse.y : null;
        this.doShoot(p, aimY);
      }
    }
  }

  doPass(p, aimX, aimY) {
    if (p.passCooldown > 0) return;
    const mate = bestPassTarget(p, this.players, aimX, aimY);
    if (!mate) return;
    const d = dist(p.x, p.y, mate.x, mate.y);
    const speed = Math.min(PLAYER.passSpeed + d * 0.9, 640);
    const lead = { x: mate.x + mate.vx * 0.18, y: mate.y + mate.vy * 0.18 };
    const a = Math.atan2(lead.y - p.y, lead.x - p.x);
    this.ball.owner = null;
    this.ball.lastTouch = p;
    this.ball.vx = Math.cos(a) * speed;
    this.ball.vy = Math.sin(a) * speed;
    this.ball.vz = d > 260 ? 70 : 0;
    this.ball.x = p.x + Math.cos(a) * 16;
    this.ball.y = p.y + Math.sin(a) * 16;
    p.passCooldown = 0.45;
    this.stats.passes[p.team]++;
    this.sfx.pass();
    this.controlled = this.players.indexOf(mate);
  }

  doShoot(p, aimY = null) {
    if (p.shootCooldown > 0) return;
    const aim = shotAim(p, aimY);
    const d = dist(p.x, p.y, aim.x, aim.y);
    const tired = p.stamina < 25 ? 0.8 : 1;
    const power = (PLAYER.shotPowerMin + (PLAYER.shotPowerMax - PLAYER.shotPowerMin) * clamp(1 - d / 700, 0, 1)) * tired;
    const a = Math.atan2(aim.y - p.y, aim.x - p.x);
    this.ball.owner = null;
    this.ball.lastTouch = p;
    this.ball.vx = Math.cos(a) * power;
    this.ball.vy = Math.sin(a) * power;
    // Lift the shot so it arcs and still arrives under the crossbar: pick vz
    // from the flight time to the goal line, aiming to be ~12px up on arrival.
    const flightT = Math.max(d / power, 0.05);
    this.ball.vz = clamp(12 / flightT + 270 * flightT, 40, 320);
    this.ball.x = p.x + Math.cos(a) * 16;
    this.ball.y = p.y + Math.sin(a) * 16;
    p.shootCooldown = 0.9;
    p.stamina = Math.max(0, p.stamina - 14);
    this.stats.shots[p.team]++;
    this.sfx.kick(power / PLAYER.shotPowerMax);
  }

  /** A defender standing on the carrier wins the ball back. */
  tryTackles(dt) {
    const carrier = this.ball.owner;
    if (!carrier) return;
    for (const p of this.players) {
      if (p.team === carrier.team) continue;
      if (dist(p.x, p.y, carrier.x, carrier.y) < PLAYER.radius + 6) {
        p.stealTimer += dt;
        if (p.stealTimer > 0.32) {
          this.ball.owner = p;
          this.ball.lastTouch = p;
          this.stats.tackles[p.team]++;
          p.stealTimer = 0;
          if (p.team === 0) this.controlled = this.players.indexOf(p);
          this.sfx.kick(0.4);
        }
      } else {
        p.stealTimer = Math.max(0, p.stealTimer - dt * 2);
      }
    }
  }

  /** A loose ball is trapped by the first player close enough and slow enough. */
  tryTrap() {
    if (this.ball.owner || this.ball.z > 12) return;
    const speed = Math.hypot(this.ball.vx, this.ball.vy);
    if (speed > BALL.trapSpeed) return;
    let best = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (p.passCooldown > 0.12) continue;
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < BALL.trapRadius + 4 && d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) {
      this.ball.owner = best;
      this.ball.lastTouch = best;
      this.ball.vx = 0;
      this.ball.vy = 0;
      this.ball.vz = 0;
      if (best.team === 0 && !this.demo) this.controlled = this.players.indexOf(best);
    }
  }

  onGoal(team) {
    this.score[team]++;
    this.lastScorer = team;
    this.phase = 'goal';
    this.goalTimerMs = GOAL_CELEBRATION_MS;
    this.ball.owner = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.crowd.celebrate();
    this.sfx.cheer();
    this.sfx.setCrowd(1);
    this.showBanner(team === 0 ? 'GOAL! LAGOS LEAD THE DANCE!' : 'GOAL FOR EKO — STINGING ONE', 2600);
    this.showMessage(
      team === 0 ? 'The crowd is on its feet!' : 'Win it back from the restart.',
      2600,
    );
  }

  endMatch() {
    this.phase = 'fulltime';
    this.ball.owner = null;
    this.message = '';
    this.messageTimerMs = 0;
    this.sfx.whistle(3);
    this.sfx.setCrowd(0.25);
    const [h, a] = this.score;
    this.showBanner(
      h > a ? 'FULL TIME — LAGOS WIN!' : h < a ? 'FULL TIME — EKO TAKE IT' : 'FULL TIME — ALL SQUARE',
      60000,
    );
  }

  update(input, dt) {
    this.crowd.update(dt);
    this.sfx.setCrowd(Math.max(this.crowd.excitement * 0.9, this.phase === 'play' ? 0.12 : 0.05));
    if (this.messageTimerMs > 0) this.messageTimerMs -= dt * 1000;
    if (this.bannerTimerMs > 0) this.bannerTimerMs -= dt * 1000;
    if (this.phase === 'menu' || this.phase === 'fulltime') return;
    if (this.phase === 'goal') {
      this.goalTimerMs -= dt * 1000;
      if (this.goalTimerMs <= 0) this.kickoff(1 - this.lastScorer);
      return;
    }

    // --- play
    this.elapsedMs += dt * 1000;
    if (this.elapsedMs >= MATCH_MS) {
      this.elapsedMs = MATCH_MS;
      this.endMatch();
      return;
    }
    const poss = this.possessionTeam;
    if (poss !== null) this.stats.possessionMs[poss] += dt * 1000;

    const human = this.demo ? null : this.players[this.controlled];
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      if (p === human) continue;
      const action = updateAiPlayer(p, this.ball, this.players, poss, dt);
      if (action && this.ball.owner === p) {
        if (action.type === 'pass' && action.to) this.doPass(p, action.to.x, action.to.y);
        else if (action.type === 'shoot') this.doShoot(p, null);
        else if (action.type === 'dribble') {
          const speed = currentSpeed(p, false);
          steerPlayer(p, action.x, action.y, speed, dt);
        }
      }
    }
    if (human) this.controlHuman(input, dt);

    // The ball follows its owner; otherwise it rolls free.
    if (this.ball.owner) {
      const o = this.ball.owner;
      this.ball.x = o.x + Math.cos(o.face) * 16;
      this.ball.y = o.y + Math.sin(o.face) * 16;
      this.ball.z = 0;
      this.ball.vx = 0;
      this.ball.vy = 0;
      this.ball.vz = 0;
    } else {
      const scorer = stepBall(this.ball, dt);
      if (scorer) {
        this.onGoal(scorer === 'home' ? 0 : 1);
        return;
      }
      this.tryTrap();
    }
    this.tryTackles(dt);

    // When defending, control passes to the home outfielder nearest the ball.
    if (!this.demo && this.possessionTeam !== 0) {
      const best = this.pickDefender();
      if (best !== this.controlled) this.controlled = best;
    }
    if (!this.demo && this.possessionTeam === 0 && this.ball.owner && this.ball.owner.team === 0) {
      this.controlled = this.players.indexOf(this.ball.owner);
    }
  }
}
