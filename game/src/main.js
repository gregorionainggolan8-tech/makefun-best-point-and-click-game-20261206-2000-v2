// Boot and the one loop: input is read every frame, Nora walks toward her target in fixed
// steps, and the painter shows what is there. The game moves between three screens:
// title, play and win. A dialogue line, when open, eats the next tap (or Space) first.
//
// ?seed=N fixes the decorative sparkle. ?shot=start|workshop|garden|finale (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_TAPS_KEY, STAGE_W, STAGE_H } from './config.js';
import { seededRandom } from './random.js';
import { createWorld, CATALOG } from './state.js';
import { createPointer } from './input.js';
import { makePainter, VIEW_PLAY, VIEW_TITLE, VIEW_WIN } from './render.js';
import { makeChimes } from './sound.js';
import { stageScene } from './shots.js';

const FRAME_CAP = 0.25;
const DEFAULT_SEED = 20261206;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : DEFAULT_SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const painter = makePainter(canvas, seededRandom(seed));
const chimes = makeChimes();

function toStage(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const scale = Math.min(canvas.width / STAGE_W, canvas.height / STAGE_H);
  const ox = (canvas.width - STAGE_W * scale) / 2;
  const oy = (canvas.height - STAGE_H * scale) / 2;
  return {
    x: (clientX * ratio - rect.left * ratio - ox) / scale,
    y: (clientY * ratio - rect.top * ratio - oy) / scale,
  };
}

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_TAPS_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function storeBest(value) {
  try {
    window.localStorage.setItem(BEST_TAPS_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function playShot(name) {
  const staged = stageScene(name, world);
  window.__clockmaker = { world, screen: () => staged.screen };
  let painted = 0;
  function paintOnce() {
    painter.paint(world, staged.screen, staged.hover);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintOnce);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintOnce);
}

function playGame() {
  const pointer = createPointer(canvas, toStage);
  let screen = VIEW_TITLE;
  let best = loadBest();
  let last = performance.now();

  function say(message) {
    status.textContent = message;
  }

  function begin() {
    world.begin();
    screen = VIEW_PLAY;
    say('Playing. Finish the music box before the festival.');
  }

  function slotAt(point) {
    const strip = painter.pocket;
    if (point.y < strip.y || point.y > strip.y + strip.h) return -1;
    for (let i = 0; i < 6; i += 1) {
      const sx = strip.x + 150 + i * (strip.slot + strip.gap);
      if (point.x >= sx && point.x <= sx + strip.slot) return i;
    }
    return -1;
  }

  function helpAt(point) {
    const h = painter.help;
    return point.x >= h.x && point.x <= h.x + h.w && point.y >= h.y && point.y <= h.y + h.h;
  }

  function onTap(point) {
    chimes.resume();
    if (screen === VIEW_TITLE) {
      chimes.tick();
      begin();
      return;
    }
    if (screen === VIEW_WIN) return;
    if (world.lineOpen()) {
      world.nextLine();
      chimes.tick();
      return;
    }
    if (helpAt(point)) {
      world.talk('Nora', world.goal);
      return;
    }
    const slot = slotAt(point);
    if (slot !== -1) {
      const item = world.pocket[slot];
      if (item) {
        world.chosen = world.chosen === item ? null : item;
        say(`${CATALOG[item].label} selected. Click the world to use it.`);
        chimes.tick();
      }
      return;
    }
    const before = world.pocket.length;
    const result = world.tap(point.x, point.y);
    if (result.kind === 'walk') chimes.tick();
    if (world.pocket.length > before) chimes.chime();
  }

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, FRAME_CAP);
    last = now;

    const tap = pointer.nextTap();
    if (tap) onTap(tap);
    if (pointer.pressed('Space') || pointer.pressed('Enter')) {
      if (screen === VIEW_TITLE) begin();
      else if (world.lineOpen()) world.nextLine();
      else if (screen === VIEW_WIN) { /* R restarts; Space does nothing here. */ }
    }
    if (pointer.pressed('KeyR') && (screen === VIEW_WIN || screen === VIEW_PLAY)) {
      const keepBest = best;
      world.restart();
      best = keepBest;
      screen = VIEW_TITLE;
      say('The Clockmaker\'s Last Melody. Click to start.');
    }

    if (screen === VIEW_PLAY) {
      const wasDone = world.progress.done;
      world.tick(dt);
      if (world.progress.done && !wasDone) {
        screen = VIEW_WIN;
        chimes.melody();
        if (best === 0 || world.taps < best) {
          best = world.taps;
          storeBest(best);
        }
        say('The melody returns. You finished the music box.');
      }
    }

    const mouse = pointer.cursor();
    let hover = null;
    if (screen === VIEW_PLAY && !world.lineOpen()) {
      const spot = world.spotAt(mouse.x, mouse.y);
      hover = { x: mouse.x, y: mouse.y, spot, help: helpAt(mouse) };
      canvas.style.cursor = spot || helpAt(mouse) ? 'pointer' : 'default';
    }
    painter.paint(world, screen, hover);
  }

  say('The Clockmaker\'s Last Melody. Click to start.');
  window.__clockmaker = { world, screen: () => screen };
  requestAnimationFrame(tick);
}

if (shot) playShot(shot);
else playGame();
