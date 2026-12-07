// Mouse and keyboard input, translated into field coordinates. A click is a point in the
// 1280x720 playfield; hover is tracked the same way so the renderer can label hotspots.
export function createInput(canvas, toField) {
  let mouse = { x: -1, y: -1 };
  let clicked = null;
  const keys = new Set();

  canvas.addEventListener('pointermove', (event) => {
    mouse = toField(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicked = toField(event.clientX, event.clientY);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('blur', () => {
    mouse = { x: -1, y: -1 };
  });

  return {
    mouse() {
      return mouse;
    },
    takeClick() {
      const c = clicked;
      clicked = null;
      return c;
    },
    takeKey(code) {
      if (!keys.has(code)) return false;
      keys.delete(code);
      return true;
    },
  };
}
