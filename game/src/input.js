// Input handling: mouse + keyboard. Maps to game actions.
import { W, H } from './render.js';

export function createInput(canvas, state, actions) {
  const mouse = { x: 0, y: 0, down: false };

  function toCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    mouse.x = p.x; mouse.y = p.y;
    actions.onHover(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.x = -1; mouse.y = -1;
    actions.onHover(-1, -1);
  });
  canvas.addEventListener('mousedown', (e) => {
    canvas.focus();
    const p = toCanvas(e);
    mouse.x = p.x; mouse.y = p.y; mouse.down = true;
    actions.onClick(p.x, p.y);
  });
  canvas.addEventListener('mouseup', () => { mouse.down = false; });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key;
    if (key === 'Enter') { actions.onEnter(); e.preventDefault(); return; }
    if (key === 'e' || key === 'E') { actions.onEndTurn(); e.preventDefault(); return; }
    if (key >= '1' && key <= '9') { actions.onNumber(parseInt(key, 10)); e.preventDefault(); return; }
  });

  // touch support (basic)
  canvas.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    if (!t) return;
    const p = toCanvas(t);
    mouse.x = p.x; mouse.y = p.y;
    actions.onClick(p.x, p.y);
    e.preventDefault();
  }, { passive: false });

  return mouse;
}

export function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export function pointInCircle(px, py, c) {
  const dx = px - c.x;
  const dy = py - c.y;
  return dx*dx + dy*dy <= c.r*c.r;
}
