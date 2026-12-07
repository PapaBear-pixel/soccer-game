// render.js — draws everything: the stands, the marked pitch, the goals,
// the two kits, the ball and the scoreboard, clock and banners.
import { CANVAS, GOAL, HUD, PITCH, PITCH_CX, PITCH_CY, TEAMS } from './config.js';
import { clamp } from './physics.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, PITCH.y);
  ctx.lineTo(PITCH_CX, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 3, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes, spots and corner arcs on both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 118), PITCH_CY - 130, 118, 260);
    ctx.strokeRect(Math.min(gx, gx + dir * 52), PITCH_CY - 78, 52, 156);
    ctx.beginPath();
    ctx.arc(gx + dir * 82, PITCH_CY, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 118, PITCH_CY, 58, side === 0 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, side === 0 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
    ctx.stroke();
    const cy = side === 0 ? PITCH.y : PITCH.y + PITCH.h;
    const cyDir = side === 0 ? 1 : -1;
    ctx.beginPath();
    ctx.arc(gx, cy, 12, side === 0 ? 0 : -Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    void cyDir;
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const out = side === 0 ? -GOAL.depth : GOAL.depth;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + out), PITCH_CY - GOAL.halfWidth, GOAL.depth, GOAL.halfWidth * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const y = PITCH_CY - GOAL.halfWidth + (GOAL.halfWidth * 2 * i) / 6;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + out, y);
      ctx.stroke();
    }
    for (let i = 0; i <= 2; i++) {
      const x = gx + (out * i) / 2;
      ctx.beginPath();
      ctx.moveTo(x, PITCH_CY - GOAL.halfWidth);
      ctx.lineTo(x, PITCH_CY + GOAL.halfWidth);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx - 3, PITCH_CY - GOAL.halfWidth - 3, 6, 6);
    ctx.fillRect(gx - 3, PITCH_CY + GOAL.halfWidth - 3, 6, 6);
    ctx.fillRect(gx - 2, PITCH_CY - GOAL.halfWidth, 4, GOAL.halfWidth * 2);
  }
}

function drawPlayer(ctx, p, controlled, time) {
  const team = TEAMS[p.team];
  // Stamina ring under the controlled player, and a marker above them.
  if (controlled) {
    ctx.strokeStyle = '#f5c518';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f5c518';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 26);
    ctx.lineTo(p.x - 6, p.y - 34);
    ctx.lineTo(p.x + 6, p.y - 34);
    ctx.closePath();
    ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 11, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: shirt with trim, shorts, head.
  const bob = Math.hypot(p.vx, p.vy) > 40 ? Math.sin(time * 14 + p.slot) * 1.5 : 0;
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob * 0.3, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.shirtTrim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob * 0.3, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 8, 6.5, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = team.skin[p.slot];
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4 + bob * 0.3, 6, 0, Math.PI * 2);
  ctx.fill();
  // Facing tick and number.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.face) * 15, p.y + Math.sin(p.face) * 15);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 1 + bob * 0.3);
  // Stamina bar under the controlled player.
  if (controlled) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(p.x - 18, p.y + 22, 36, 5);
    ctx.fillStyle = p.stamina > 25 ? '#7CFC00' : '#ff5340';
    ctx.fillRect(p.x - 17, p.y + 23, 34 * clamp(p.stamina / 100, 0, 1), 3);
  }
}

function drawBall(ctx, ball) {
  const lift = ball.z;
  const scale = 1 + lift / 160;
  // Shadow stays on the grass and shrinks as the ball rises.
  ctx.fillStyle = `rgba(0,0,0,${0.35 - Math.min(lift / 400, 0.2)})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, 9 / scale, 3.5 / scale, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, 7 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, by, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 4.5, by - 3, 1.4, 0, Math.PI * 2);
  ctx.arc(ball.x + 4.5, by - 3, 1.4, 0, Math.PI * 2);
  ctx.arc(ball.x, by + 4.5, 1.4, 0, Math.PI * 2);
  ctx.fill();
  // Speed streak when the ball is flying.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 380) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 26, by - (ball.vy / speed) * 26);
    ctx.lineTo(ball.x - (ball.vx / speed) * 10, by - (ball.vy / speed) * 10);
    ctx.stroke();
  }
}

function drawScoreboard(ctx, match) {
  const [h, a] = match.score;
  ctx.fillStyle = '#101418';
  roundRect(ctx, 0, 0, CANVAS.w, HUD.h, 0);
  ctx.fill();
  ctx.fillStyle = '#f5c518';
  ctx.fillRect(0, HUD.h - 3, CANVAS.w, 3);
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('LAGOS STREET STRIKERS', 200, 20);
  ctx.fillStyle = '#0a7a3d';
  ctx.fillRect(330, 8, 300, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`LAG  ${h}  –  ${a}  EKO`, 480, 26);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#f5c518';
  ctx.fillText(match.phase === 'fulltime' ? 'FULL TIME' : match.clockText, 700, 20);
  ctx.fillStyle = '#9aa5b1';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Lagos Street Strikers vs Eko Island Rovers', 24, 42);
}

function drawBanner(ctx, match) {
  // The full-time screen carries its own title, so no banner may sit under it.
  if (!match.banner || match.bannerTimerMs <= 0 || match.phase === 'fulltime') return;
  const alpha = clamp(match.bannerTimerMs / 600, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 240, CANVAS.w, 96);
  ctx.fillStyle = '#f5c518';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(match.banner, CANVAS.w / 2, 288);
  ctx.restore();
}

function drawMessage(ctx, match) {
  if (!match.message || match.messageTimerMs <= 0) return;
  ctx.fillStyle = 'rgba(16,20,24,0.85)';
  const w = ctx.measureText(match.message).width + 36;
  roundRect(ctx, (CANVAS.w - w) / 2, 596, w, 30, 15);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(match.message, CANVAS.w / 2, 611);
}

function drawMenu(ctx) {
  ctx.fillStyle = 'rgba(8,12,10,0.72)';
  ctx.fillRect(0, HUD.h, CANVAS.w, CANVAS.h - HUD.h);
  ctx.fillStyle = '#f5c518';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LAGOS STREET STRIKERS', CANVAS.w / 2, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText('Five-a-side street football under the Lagos lights', CANVAS.w / 2, 244);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#cfe3d4';
  ctx.fillText('You are Lagos (green & gold) against the Eko Island Rovers (red).', CANVAS.w / 2, 300);
  ctx.fillText('Move with WASD or the arrow keys. Hold Shift to sprint — it drains stamina.', CANVAS.w / 2, 330);
  ctx.fillText('Space or click passes toward your aim. J shoots — aim with the mouse.', CANVAS.w / 2, 360);
  ctx.fillText('First to the final whistle wins. Two real minutes make a full 90.', CANVAS.w / 2, 390);
  ctx.fillStyle = '#f5c518';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Click or press Enter to kick off', CANVAS.w / 2, 452);
}

function drawFulltime(ctx, match) {
  ctx.fillStyle = 'rgba(8,12,10,0.78)';
  ctx.fillRect(0, HUD.h, CANVAS.w, CANVAS.h - HUD.h);
  const [h, a] = match.score;
  ctx.fillStyle = '#f5c518';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(h > a ? 'LAGOS WIN!' : h < a ? 'EKO TAKE IT' : 'ALL SQUARE', CANVAS.w / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`Lagos Street Strikers ${h} – ${a} Eko Island Rovers`, CANVAS.w / 2, 268);
  const s = match.stats;
  const possH = Math.round((s.possessionMs[0] / Math.max(s.possessionMs[0] + s.possessionMs[1], 1)) * 100);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#cfe3d4';
  ctx.fillText(`Shots  ${s.shots[0]} – ${s.shots[1]}      Passes  ${s.passes[0]} – ${s.passes[1]}      Tackles  ${s.tackles[0]} – ${s.tackles[1]}`, CANVAS.w / 2, 322);
  ctx.fillText(`Possession  ${possH}% – ${100 - possH}%`, CANVAS.w / 2, 352);
  ctx.fillStyle = '#f5c518';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R or click to play again', CANVAS.w / 2, 420);
}

export function render(ctx, match, crowd, time) {
  ctx.fillStyle = '#12261a';
  ctx.fillRect(0, 0, CANVAS.w, CANVAS.h);
  // Stands: a concrete apron, then the crowd dots.
  ctx.fillStyle = '#3a3f45';
  ctx.fillRect(0, HUD.h, CANVAS.w, 4);
  crowd.draw(ctx, time);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players, sorted so lower ones draw over higher ones.
  const players = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of players) {
    drawPlayer(ctx, p, match.phase === 'play' && match.players[match.controlled] === p && !match.demo, time);
  }
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match);
  drawBanner(ctx, match);
  drawMessage(ctx, match);
  if (match.phase === 'menu') drawMenu(ctx);
  if (match.phase === 'fulltime') drawFulltime(ctx, match);
}
