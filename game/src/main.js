// main.js — boots Lagos Street Strikers: canvas, loop, menu keys and the
// screenshot scenes (?scene=kickoff|goal|fulltime) used to capture the game.
import { CANVAS } from './config.js';
import { Crowd } from './crowd.js';
import { Input } from './input.js';
import { Match } from './match.js';
import { SoundFX } from './audio.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sfx = new SoundFX();
const crowd = new Crowd();
const match = new Match(sfx, crowd);
const input = new Input(canvas);

let last = performance.now();
let time = 0;

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  time += dt;
  match.update(input, dt);
  render(ctx, match, crowd, time);
  requestAnimationFrame(frame);
}

function kickOffFromMenu() {
  sfx.unlock();
  if (match.phase === 'menu') match.startMatch();
  else if (match.phase === 'fulltime') match.startMatch();
}

canvas.addEventListener('mousedown', () => {
  sfx.unlock();
  kickOffFromMenu();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') kickOffFromMenu();
  if ((e.key === 'r' || e.key === 'R') && match.phase === 'fulltime') match.startMatch();
});

// Screenshot scenes: real game states, reached through the game's own code.
// ?scene=kickoff — match in play from the kickoff (demo AI plays both sides).
// ?scene=goal — a Lagos goal, crowd erupting, GOAL banner on screen.
// ?scene=fulltime — the final whistle, result screen up.
function applyScene() {
  const scene = new URLSearchParams(location.search).get('scene');
  if (!scene) return;
  match.demo = true;
  match.startMatch();
  if (scene === 'kickoff') {
    // Let the demo play a few seconds so the shot shows a live move.
    setTimeout(() => { match.demo = false; }, 9000);
  } else if (scene === 'goal') {
    match.score = [0, 0];
    match.elapsedMs = 41_000;
    match.onGoal(0); // scores, so the board reads 1–0 with the crowd erupting
    match.ball.x = 880;
    match.ball.y = 320;
    match.ball.z = 0;
  } else if (scene === 'fulltime') {
    match.score = [3, 2];
    match.elapsedMs = 120_000;
    match.stats.shots = [9, 6];
    match.stats.passes = [42, 35];
    match.stats.tackles = [11, 9];
    match.stats.possessionMs = [68_000, 52_000];
    match.endMatch();
  }
}

// Exposed for automated play-testing only: the game itself never calls these.
window.__game = { match, crowd, input, sfx };

applyScene();
requestAnimationFrame(frame);
