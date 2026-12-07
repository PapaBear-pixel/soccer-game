// input.js — keyboard and mouse state, polled once per frame by the match loop.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, inside: false, clicked: false, clickX: 0, clickY: 0 };
    this.consumedClick = true;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
      this.mouse.inside = true;
    });
    canvas.addEventListener('mouseleave', () => { this.mouse.inside = false; });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.clickX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.clickY = ((e.clientY - r.top) / r.height) * canvas.height;
      this.mouse.clicked = true;
      this.consumedClick = false;
    });
  }

  down(...names) {
    return names.some((n) => this.keys.has(n));
  }

  /** Movement vector from WASD or the arrow keys, normalised. */
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.down('a', 'ArrowLeft')) x -= 1;
    if (this.down('d', 'ArrowRight')) x += 1;
    if (this.down('w', 'ArrowUp')) y -= 1;
    if (this.down('s', 'ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  get sprint() {
    return this.down('Shift');
  }

  /** True once for each fresh key press of Enter / Space / J / X / R. */
  takePressed(key) {
    if (this.keys.has(key)) {
      this.keys.delete(key);
      return true;
    }
    return false;
  }

  /** True once for each fresh mouse click, with its canvas coordinates. */
  takeClick() {
    if (this.mouse.clicked && !this.consumedClick) {
      this.consumedClick = true;
      this.mouse.clicked = false;
      return { x: this.mouse.clickX, y: this.mouse.clickY };
    }
    return null;
  }
}
