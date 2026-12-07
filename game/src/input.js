// Pointer and keyboard input, translated into playfield coordinates. A tap is a point in
// the 1280 by 720 field; the hover position is tracked the same way so the painter can
// label the hotspot under the mouse.
//
// One tap is kept at a time: reading it consumes it, so a single press never answers
// twice. Keys are the same — pressing Space once advances one line of dialogue.

export class Pointer {
  constructor(canvas, toField) {
    this.pos = { x: -1, y: -1 };
    this.queuedTap = null;
    this.down = new Set();
    this.toField = toField;

    canvas.addEventListener('pointermove', (event) => {
      this.pos = toField(event.clientX, event.clientY);
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.queuedTap = toField(event.clientX, event.clientY);
    });
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.down.add(event.code);
      if (event.code === 'Space') event.preventDefault();
    });
    window.addEventListener('blur', () => {
      this.pos = { x: -1, y: -1 };
    });
  }

  cursor() {
    return this.pos;
  }

  nextTap() {
    const tap = this.queuedTap;
    this.queuedTap = null;
    return tap;
  }

  pressed(code) {
    if (!this.down.has(code)) return false;
    this.down.delete(code);
    return true;
  }
}

export function createPointer(canvas, toField) {
  return new Pointer(canvas, toField);
}
