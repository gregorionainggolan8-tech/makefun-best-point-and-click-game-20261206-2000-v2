// Boot and the one loop: input is read every frame, Nora walks toward her target in fixed
// steps, and the renderer paints what is there. The game moves between three screens:
// title, play and win. A dialogue line, when open, eats the next click (or Space) first.
//
// ?seed=N fixes the decorative sparkle. ?shot=start|workshop|garden|finale (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, FIELD } from './config.js';
import { createRandom } from './random.js';
import { createGame, ITEMS } from './state.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261206;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame();
const renderer = createRenderer(canvas, createRandom(seed));
const sound = createSound();

function toField(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const ox = (canvas.width - FIELD.width * scale) / 2;
  const oy = (canvas.height - FIELD.height * scale) / 2;
  return {
    x: (clientX * ratio - rect.left * ratio - ox) / scale,
    y: (clientY * ratio - rect.top * ratio - oy) / scale,
  };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const staged = stageShot(name, game);
  window.__clockmaker = { game, screen: () => staged.screen };
  let painted = 0;
  function paint() {
    renderer.draw(game, staged.screen, staged.hover);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, toField);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    game.start();
    screen = SCREEN_PLAY;
    announce('Playing. Finish the music box before the festival.');
  }

  function inventoryHit(point) {
    const inv = renderer.INVENTORY;
    if (point.y < inv.y || point.y > inv.y + inv.h) return -1;
    for (let i = 0; i < 6; i += 1) {
      const sx = inv.x + 150 + i * (inv.slot + inv.gap);
      if (point.x >= sx && point.x <= sx + inv.slot) return i;
    }
    return -1;
  }

  function hintHit(point) {
    const h = renderer.HINT;
    return point.x >= h.x && point.x <= h.x + h.w && point.y >= h.y && point.y <= h.y + h.h;
  }

  function handleClick(point) {
    sound.unlock();
    if (screen === SCREEN_TITLE) {
      sound.click();
      startGame();
      return;
    }
    if (screen === SCREEN_WIN) return;
    if (game.dialogueOpen()) {
      game.advanceDialogue();
      sound.click();
      return;
    }
    if (hintHit(point)) {
      game.say('Nora', game.state.objective);
      return;
    }
    const slot = inventoryHit(point);
    if (slot !== -1) {
      const item = game.state.inventory[slot];
      if (item) {
        game.state.selected = game.state.selected === item ? null : item;
        announce(`${ITEMS[item].name} selected. Click the world to use it.`);
        sound.click();
      }
      return;
    }
    const before = game.state.inventory.length;
    const result = game.clickAt(point.x, point.y);
    if (result.kind === 'walk') sound.click();
    if (game.state.inventory.length > before) sound.pickup();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const click = input.takeClick();
    if (click) handleClick(click);
    if (input.takeKey('Space') || input.takeKey('Enter')) {
      if (screen === SCREEN_TITLE) startGame();
      else if (game.dialogueOpen()) game.advanceDialogue();
      else if (screen === SCREEN_WIN) { /* R restarts; Space does nothing here. */ }
    }
    if (input.takeKey('KeyR') && (screen === SCREEN_WIN || screen === SCREEN_PLAY)) {
      const keepBest = best;
      game.reset();
      best = keepBest;
      screen = SCREEN_TITLE;
      announce('The Clockmaker\'s Last Melody. Click to start.');
    }

    if (screen === SCREEN_PLAY) {
      const wasWon = game.state.flags.won;
      game.update(dt);
      if (game.state.flags.won && !wasWon) {
        screen = SCREEN_WIN;
        sound.win();
        if (best === 0 || game.state.clicks < best) {
          best = game.state.clicks;
          saveBest(best);
        }
        announce('The melody returns. You finished the music box.');
      }
    }

    const mouse = input.mouse();
    let hover = null;
    if (screen === SCREEN_PLAY && !game.dialogueOpen()) {
      const hotspot = game.hotspotAt(mouse.x, mouse.y);
      hover = { x: mouse.x, y: mouse.y, hotspot, hint: hintHit(mouse) };
      canvas.style.cursor = hotspot || hintHit(mouse) ? 'pointer' : 'default';
    }
    renderer.draw(game, screen, hover);
  }

  announce('The Clockmaker\'s Last Melody. Click to start.');
  window.__clockmaker = { game, screen: () => screen };
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
