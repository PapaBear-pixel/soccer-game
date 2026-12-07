// crowd.js — the stands around the pitch: a sea of dots that bounces and
// roars when a goal goes in, and ripples in a wave after one.
import { PITCH } from './config.js';
import { mulberry32 } from './physics.js';

const SHIRT_COLORS = ['#f5c518', '#ffffff', '#c8102e', '#0a7a3d', '#e67e22', '#3498db', '#e84393', '#f1c40f'];

export class Crowd {
  constructor() {
    this.excitement = 0; // 0 calm .. 1 erupting
    this.wave = -1; // x position of a travelling wave, -1 when none
    this.fans = [];
    const rng = mulberry32(20261207);
    // Fans sit in the strips above, below, left and right of the pitch.
    const strips = [
      { x0: PITCH.x, x1: PITCH.x + PITCH.w, y0: 56, y1: PITCH.y - 6, step: 11 },
      { x0: PITCH.x, x1: PITCH.x + PITCH.w, y0: PITCH.y + PITCH.h + 6, y1: 632, step: 11 },
      { x0: 6, x1: PITCH.x - 6, y0: PITCH.y, y1: PITCH.y + PITCH.h, step: 11 },
      { x0: PITCH.x + PITCH.w + 6, x1: 954, y0: PITCH.y, y1: PITCH.y + PITCH.h, step: 11 },
    ];
    for (const s of strips) {
      for (let y = s.y0 + 4; y < s.y1; y += s.step) {
        for (let x = s.x0 + 4; x < s.x1; x += s.step) {
          this.fans.push({
            x: x + (rng() - 0.5) * 4,
            y: y + (rng() - 0.5) * 4,
            color: SHIRT_COLORS[Math.floor(rng() * SHIRT_COLORS.length)],
            phase: rng() * Math.PI * 2,
            size: 2.4 + rng() * 1.6,
          });
        }
      }
    }
  }

  celebrate() {
    this.excitement = 1;
    this.wave = 0;
  }

  update(dt) {
    this.excitement = Math.max(0, this.excitement - dt * 0.25);
    if (this.wave >= 0) {
      this.wave += dt * 260;
      if (this.wave > 1000) this.wave = -1;
    }
  }

  draw(ctx, time) {
    for (const f of this.fans) {
      let lift = Math.sin(time * 2.2 + f.phase) * 0.7;
      if (this.excitement > 0.05) {
        lift = -Math.abs(Math.sin(time * 9 + f.phase)) * (2 + this.excitement * 7);
      }
      if (this.wave >= 0) {
        const d = Math.abs(f.x - this.wave);
        if (d < 46) lift -= (1 - d / 46) * 9;
      }
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y + lift, f.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
