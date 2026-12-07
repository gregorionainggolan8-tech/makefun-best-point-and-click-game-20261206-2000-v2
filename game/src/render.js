// Drawing only: the game's state in, pixels out. The 1280x720 playfield is scaled to fit
// the window and centred, the margin filled with the backdrop colour. Every scene is
// painted from code — gradients, layered shapes and canvas text — with no image files.
//
// The painter never changes the world; it reads the world's room, hero, flags, pocket
// and open dialogue line, and paints what is there.
import {
  STAGE_W, STAGE_H, FLOOR_Y, HERO_SCALE,
  INK, WALL, WALL_DARK, FLOOR, FLOOR_DARK, WOOD, WOOD_DARK,
  BRASS, BRASS_LIGHT, COPPER, CREAM, TEXT, FADED, TEAL, ROSE,
  DUSK_TOP, DUSK_LOW, NIGHT_TOP, STAR, PANEL, PANEL_EDGE, TALK_BG, POCKET_BG,
  MAGPIE, MAGPIE_PALE, MAGPIE_BLUE, LEAF, LEAF_DARK, STONE,
  SERIF, SANS,
} from './config.js';
import { CATALOG, COG, PEARL, WINDER, SCORE, LAMP, WORKSHOP, GARDEN } from './state.js';

export const VIEW_TITLE = 'title';
export const VIEW_PLAY = 'play';
export const VIEW_WIN = 'win';

const TALK_BOX = { x: 90, y: 512, w: 1100, h: 96 };
const POCKET = { x: 90, y: 620, w: 1100, h: 76, slot: 64, gap: 12 };
const HELP_BTN = { x: 1216, y: 16, w: 48, h: 48 };

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function oval(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function dot(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function wrapLines(ctx, value, maxWidth) {
  const words = value.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const joined = current === '' ? word : `${current} ${word}`;
    if (ctx.measureText(joined).width > maxWidth && current !== '') {
      lines.push(current);
      current = word;
    } else {
      current = joined;
    }
  }
  if (current !== '') lines.push(current);
  return lines;
}

export function makePainter(canvas, rand) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const sparkles = [];
  for (let i = 0; i < 40; i += 1) {
    sparkles.push({
      x: rand() * STAGE_W,
      y: 60 + rand() * 420,
      phase: rand() * Math.PI * 2,
      size: 1 + rand() * 2,
    });
  }
  let clock = 0;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const pxW = Math.round(window.innerWidth * dpr);
    const pxH = Math.round(window.innerHeight * dpr);
    canvas.width = pxW;
    canvas.height = pxH;
    view.scale = Math.min(pxW / STAGE_W, pxH / STAGE_H);
    view.x = (pxW - STAGE_W * view.scale) / 2;
    view.y = (pxH - STAGE_H * view.scale) / 2;
  }

  function label(value, x, y, size, color, align, font) {
    ctx.font = `${size}px ${font || SERIF}`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(value, x, y);
  }

  // ---- shared painted pieces ----

  function paintSky(top, bottom, withStars) {
    const grad = ctx.createLinearGradient(0, 0, 0, 460);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, STAGE_W, 460);
    if (withStars) {
      ctx.fillStyle = STAR;
      for (const s of sparkles) {
        ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(clock * 0.7 + s.phase));
        dot(ctx, s.x, s.y % 300, s.size);
      }
      ctx.globalAlpha = 1;
    }
  }

  function paintFloor() {
    ctx.fillStyle = FLOOR;
    ctx.fillRect(0, FLOOR_Y, STAGE_W, STAGE_H - FLOOR_Y);
    ctx.fillStyle = FLOOR_DARK;
    for (let y = FLOOR_Y + 26; y < STAGE_H; y += 30) ctx.fillRect(0, y, STAGE_W, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, FLOOR_Y, STAGE_W, 6);
  }

  function paintClock(x, y, r, hour, minute) {
    ctx.fillStyle = BRASS;
    dot(ctx, x, y, r + 5);
    ctx.fillStyle = CREAM;
    dot(ctx, x, y, r);
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillStyle = WOOD_DARK;
      dot(ctx, x + Math.sin(a) * (r - 7), y - Math.cos(a) * (r - 7), 2);
    }
    const hourAngle = ((hour % 12) / 12) * Math.PI * 2;
    const minuteAngle = (minute / 60) * Math.PI * 2;
    ctx.strokeStyle = '#241a20';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(hourAngle) * r * 0.5, y - Math.cos(hourAngle) * r * 0.5);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(minuteAngle) * r * 0.8, y - Math.cos(minuteAngle) * r * 0.8);
    ctx.stroke();
    ctx.fillStyle = ROSE;
    dot(ctx, x, y, 4);
  }

  function paintBox(x, y, w, h, flags) {
    // A wooden box with a brass-trimmed lid, a little crank on its side, and — once it is
    // whole — a curl of golden notes rising from it.
    ctx.fillStyle = WOOD_DARK;
    rounded(ctx, x - 6, y - 6, w + 12, h + 12, 8);
    ctx.fill();
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#8a5a34');
    grad.addColorStop(1, '#5d3d22');
    ctx.fillStyle = grad;
    rounded(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = BRASS;
    ctx.fillRect(x, y + h * 0.42, w, 5);
    ctx.fillStyle = flags.fitted ? BRASS_LIGHT : '#6e5a44';
    dot(ctx, x + w - 14, y + h * 0.62, 9);
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + w - 14, y + h * 0.62, 15, 0, Math.PI * 2);
    ctx.stroke();
    if (flags.wound) {
      ctx.fillStyle = CREAM;
      ctx.fillRect(x + 14, y - 26, w - 28, 26);
      ctx.fillStyle = BRASS;
      ctx.fillRect(x + 14, y - 26, w - 28, 4);
    }
    if (flags.ready) {
      ctx.fillStyle = BRASS_LIGHT;
      ctx.font = '28px Georgia, serif';
      ctx.textAlign = 'center';
      const notes = ['♪', '♫', '♪'];
      for (let i = 0; i < 3; i += 1) {
        const bob = Math.sin(clock * 2 + i * 1.3) * 6;
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(clock * 2 + i);
        ctx.fillText(notes[i], x + w / 2 + (i - 1) * 26, y - 40 + bob - i * 8);
      }
      ctx.globalAlpha = 1;
    }
  }

  function paintMagpie(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // Tail, body, wing, head, beak — a magpie in black, white and a flash of blue.
    ctx.fillStyle = MAGPIE;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.quadraticCurveTo(-34, 34, -44, 52);
    ctx.quadraticCurveTo(-26, 52, -8, 30);
    ctx.closePath();
    ctx.fill();
    oval(ctx, 0, 0, 26, 20);
    ctx.fillStyle = MAGPIE_PALE;
    oval(ctx, 4, 6, 18, 12);
    ctx.fillStyle = MAGPIE_BLUE;
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.quadraticCurveTo(-30, -4, -26, 14);
    ctx.quadraticCurveTo(-12, 10, -4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = MAGPIE;
    dot(ctx, 16, -20, 13);
    ctx.fillStyle = MAGPIE_PALE;
    oval(ctx, 20, -24, 7, 5);
    ctx.fillStyle = '#f2c94c';
    dot(ctx, 23, -23, 2.5);
    ctx.fillStyle = BRASS_LIGHT;
    ctx.beginPath();
    ctx.moveTo(28, -20);
    ctx.lineTo(40, -16);
    ctx.lineTo(28, -13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = MAGPIE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 20);
    ctx.lineTo(-6, 30);
    ctx.moveTo(6, 20);
    ctx.lineTo(6, 30);
    ctx.stroke();
    ctx.restore();
  }

  function paintHero(x, facing, walking) {
    const bob = walking ? Math.sin(clock * 10) * 3 : Math.sin(clock * 2) * 1.5;
    const ground = FLOOR_Y + 6;
    ctx.save();
    ctx.translate(x, ground + bob * 0.3);
    ctx.scale(facing * HERO_SCALE, HERO_SCALE);
    // Dress, apron, arms, head and hair — Nora, apprentice clockmaker.
    ctx.fillStyle = TEAL;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.quadraticCurveTo(-24, -52, -12, -58);
    ctx.lineTo(12, -58);
    ctx.quadraticCurveTo(24, -52, 20, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.beginPath();
    ctx.moveTo(-12, -56);
    ctx.lineTo(12, -56);
    ctx.lineTo(8, -20);
    ctx.lineTo(-8, -20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8b98a';
    ctx.fillRect(-16, -56, 7, 26);
    ctx.fillRect(9, -56, 7, 26);
    ctx.fillStyle = ROSE;
    ctx.beginPath();
    ctx.moveTo(-16, -30);
    ctx.lineTo(-24, -18);
    ctx.lineTo(-12, -22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8b98a';
    dot(ctx, 0, -74, 15);
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.arc(0, -78, 15, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-14, -72, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-15, -92, 30, 10);
    ctx.fillStyle = BRASS;
    dot(ctx, 0, -96, 4);
    ctx.fillStyle = '#241a20';
    dot(ctx, 6, -76, 1.8);
    ctx.restore();
  }

  // ---- scenes ----

  function paintWorkshop(world) {
    const p = world.progress;
    ctx.fillStyle = WALL;
    ctx.fillRect(0, 0, STAGE_W, FLOOR_Y);
    ctx.fillStyle = WALL_DARK;
    for (let x = 0; x < STAGE_W; x += 90) ctx.fillRect(x, 0, 4, FLOOR_Y);
    paintFloor();
    // Window with the dusk sky.
    const winRect = { x: 700, y: 100, w: 130, h: 170 };
    const winGrad = ctx.createLinearGradient(0, winRect.y, 0, winRect.y + winRect.h);
    winGrad.addColorStop(0, DUSK_TOP);
    winGrad.addColorStop(1, DUSK_LOW);
    ctx.fillStyle = winGrad;
    ctx.fillRect(winRect.x, winRect.y, winRect.w, winRect.h);
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(760, 100, 8, 170);
    ctx.fillRect(700, 180, 130, 8);
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 10;
    ctx.strokeRect(winRect.x, winRect.y, winRect.w, winRect.h);
    ctx.fillStyle = STAR;
    dot(ctx, 730, 130, 3);
    dot(ctx, 790, 150, 2);
    dot(ctx, 745, 165, 2);
    // Wall of clocks.
    const clockSpots = [[470, 140, 42], [560, 130, 30], [640, 150, 36]];
    for (const [cx, cy, cr] of clockSpots) paintClock(cx, cy, cr, 6, 52);
    ctx.fillStyle = WOOD_DARK;
    rounded(ctx, 420, 200, 280, 26, 6);
    ctx.fill();
    label('A wall of clocks', 560, 252, 15, FADED, 'center', SANS);
    // Coat on its hook.
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(100, 170, 8, 14);
    ctx.fillStyle = '#3f5a4a';
    ctx.beginPath();
    ctx.moveTo(66, 190);
    ctx.quadraticCurveTo(104, 170, 142, 190);
    ctx.lineTo(150, 380);
    ctx.lineTo(58, 380);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = BRASS_LIGHT;
    for (const by of [240, 290]) dot(ctx, 104, by, 5);
    // Garden door.
    ctx.fillStyle = WOOD;
    ctx.fillRect(330, 300, 90, 260);
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(330, 300, 90, 12);
    ctx.fillStyle = BRASS;
    dot(ctx, 400, 430, 6);
    label('garden', 375, 330, 15, CREAM, 'center', SANS);
    // Workbench with drawer.
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(110, 380, 240, 16);
    ctx.fillStyle = WOOD;
    ctx.fillRect(120, 396, 220, 90);
    ctx.fillStyle = p.drawer ? '#2c1c12' : WOOD_DARK;
    ctx.fillRect(140, 410, 180, 46);
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 3;
    ctx.strokeRect(140, 410, 180, 46);
    ctx.fillStyle = BRASS;
    ctx.fillRect(215, 428, 30, 6);
    if (p.drawer && !p.cog) {
      ctx.fillStyle = BRASS_LIGHT;
      dot(ctx, 180, 433, 10);
      ctx.strokeStyle = BRASS;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(180, 433, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Tools and jars on the bench.
    ctx.fillStyle = COPPER;
    ctx.fillRect(130, 356, 8, 24);
    ctx.fillRect(300, 350, 26, 30);
    ctx.fillStyle = 'rgba(245,233,208,0.75)';
    ctx.fillRect(306, 356, 14, 18);
    // Music box on its pedestal.
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(900, 440, 130, 16);
    ctx.fillRect(930, 456, 70, 104);
    paintBox(880, 300, 170, 130, p);
    if (!p.fitted) {
      label('something is missing…', 965, 290, 15, FADED, 'center', SANS);
    }
    // Pip the magpie on his brass stand.
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(1145, 310);
    ctx.lineTo(1145, 240);
    ctx.stroke();
    ctx.fillStyle = BRASS;
    oval(ctx, 1145, 236, 34, 8);
    paintMagpie(1145, 210, 1);
    // Stairs.
    ctx.fillStyle = WOOD_DARK;
    for (let step = 0; step < 5; step += 1) {
      ctx.fillRect(1180, 520 - step * 40, 90 - step * 12, 14);
    }
    label('attic ↑', 1205, 320, 14, FADED, 'center', SANS);
    // Warm lamp glow.
    const glow = ctx.createRadialGradient(640, 300, 40, 640, 300, 620);
    glow.addColorStop(0, 'rgba(242,201,76,0.10)');
    glow.addColorStop(1, 'rgba(242,201,76,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }

  function paintGarden(world) {
    const p = world.progress;
    paintSky(DUSK_TOP, DUSK_LOW, true);
    // Distant rooftops and festival lanterns.
    ctx.fillStyle = '#241d3a';
    for (let x = -20; x < STAGE_W; x += 130) {
      ctx.beginPath();
      ctx.moveTo(x, 470);
      ctx.lineTo(x + 65, 400);
      ctx.lineTo(x + 130, 470);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = BRASS_LIGHT;
    for (let i = 0; i < 8; i += 1) {
      const lx = 90 + i * 150;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(clock * 1.5 + i);
      dot(ctx, lx, 430 + (i % 2) * 14, 5);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = LEAF_DARK;
    ctx.fillRect(0, 470, STAGE_W, 250);
    ctx.fillStyle = '#35582f';
    ctx.fillRect(0, 470, STAGE_W, 10);
    // Apple tree with the nest.
    ctx.fillStyle = '#4a3226';
    ctx.fillRect(1010, 300, 34, 180);
    ctx.fillStyle = LEAF;
    dot(ctx, 1027, 210, 90);
    dot(ctx, 950, 250, 60);
    dot(ctx, 1105, 250, 60);
    ctx.fillStyle = ROSE;
    const apples = [[980, 200], [1060, 180], [1100, 240], [960, 260], [1030, 240]];
    for (const [ax, ay] of apples) dot(ctx, ax, ay, 6);
    // The nest, with a glint of brass while the key is still in it.
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath();
    ctx.ellipse(1027, 150, 62, 20, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#54371f';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(1027 + i * 22, 150);
      ctx.lineTo(1027 + i * 26, 132);
      ctx.stroke();
    }
    if (!p.winder) {
      ctx.fillStyle = BRASS_LIGHT;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(clock * 3);
      dot(ctx, 1027, 138, 6);
      ctx.globalAlpha = 1;
    }
    // Fountain.
    ctx.fillStyle = STONE;
    oval(ctx, 580, 480, 110, 34);
    ctx.fillStyle = '#7fa8b8';
    oval(ctx, 580, 472, 92, 24);
    ctx.fillStyle = '#a8c8d8';
    oval(ctx, 580, 470, 60, 16);
    ctx.fillStyle = STONE;
    ctx.fillRect(566, 400, 28, 70);
    oval(ctx, 580, 398, 40, 12);
    // Potting shed.
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(90, 300, 150, 180);
    ctx.fillStyle = WOOD;
    ctx.beginPath();
    ctx.moveTo(70, 300);
    ctx.lineTo(165, 240);
    ctx.lineTo(260, 300);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2c1c12';
    ctx.fillRect(140, 360, 50, 120);
    ctx.fillStyle = BRASS;
    dot(ctx, 182, 420, 5);
    // Gate back to the workshop.
    ctx.fillStyle = WOOD;
    ctx.fillRect(1180, 380, 90, 180);
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 4;
    ctx.strokeRect(1180, 380, 90, 180);
    label('workshop', 1205, 370, 14, CREAM, 'center', SANS);
  }

  function paintAttic(world) {
    const p = world.progress;
    paintSky(NIGHT_TOP, '#3a2a55', true);
    // Festival lanterns below the window.
    const lanternTints = ['#f2c94c', '#c96a7a', '#7fb8a8'];
    for (let i = 0; i < 10; i += 1) {
      const lx = 60 + i * 130;
      ctx.fillStyle = lanternTints[i % 3];
      ctx.globalAlpha = 0.55 + 0.4 * Math.sin(clock * 1.2 + i * 2);
      dot(ctx, lx, 640 + (i % 2) * 18, 7);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#241a20';
    ctx.fillRect(0, 0, STAGE_W, FLOOR_Y);
    paintFloor();
    // Big attic window: stars and the town's lights.
    const winGrad = ctx.createLinearGradient(0, 80, 0, 300);
    winGrad.addColorStop(0, NIGHT_TOP);
    winGrad.addColorStop(1, '#5a3a72');
    ctx.fillStyle = winGrad;
    ctx.fillRect(880, 80, 220, 220);
    ctx.fillStyle = STAR;
    dot(ctx, 920, 120, 3);
    dot(ctx, 1000, 100, 2);
    dot(ctx, 1060, 160, 3);
    dot(ctx, 950, 200, 2);
    ctx.fillStyle = '#f2c94c';
    dot(ctx, 1050, 250, 4);
    dot(ctx, 980, 270, 4);
    dot(ctx, 910, 260, 4);
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 10;
    ctx.strokeRect(880, 80, 220, 220);
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(985, 80, 8, 220);
    ctx.fillRect(880, 185, 220, 8);
    // Table with the music box.
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(540, 450, 220, 16);
    ctx.fillRect(560, 466, 16, 94);
    ctx.fillRect(724, 466, 16, 94);
    paintBox(560, 300, 170, 130, p);
    // A paper lantern waiting on the sill by the window.
    if (!p.lamp) {
      ctx.fillStyle = '#f2c94c';
      ctx.globalAlpha = 0.85 + 0.15 * Math.sin(clock * 1.8);
      ctx.beginPath();
      ctx.ellipse(1165, 350, 26, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#c96a3b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(1165, 350, 26, 34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1142, 336);
      ctx.lineTo(1188, 336);
      ctx.moveTo(1142, 364);
      ctx.lineTo(1188, 364);
      ctx.stroke();
    }
    // Stairs down.
    ctx.fillStyle = WOOD_DARK;
    for (let step = 0; step < 5; step += 1) {
      ctx.fillRect(90, 520 - step * 40, 90 - step * 12, 14);
    }
    label('down ↓', 135, 320, 15, FADED, 'center', SANS);
    if (p.done) {
      const glow = ctx.createRadialGradient(645, 360, 20, 645, 360, 420);
      glow.addColorStop(0, 'rgba(242,201,76,0.35)');
      glow.addColorStop(1, 'rgba(242,201,76,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }
  }

  // ---- HUD: objective, hint, dialogue, inventory ----

  function paintGoal(world) {
    ctx.font = `16px ${SANS}`;
    ctx.fillStyle = 'rgba(23,16,25,0.72)';
    const w = ctx.measureText(world.goal).width + 64;
    rounded(ctx, 16, 14, Math.min(w, 900), 34, 17);
    ctx.fill();
    ctx.fillStyle = BRASS_LIGHT;
    label('✦ ', 30, 37, 16, BRASS_LIGHT, 'left', SANS);
    label(world.goal, 52, 37, 16, TEXT, 'left', SANS);
    ctx.fillStyle = 'rgba(23,16,25,0.72)';
    rounded(ctx, HELP_BTN.x, HELP_BTN.y, HELP_BTN.w, HELP_BTN.h, 12);
    ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 2;
    rounded(ctx, HELP_BTN.x, HELP_BTN.y, HELP_BTN.w, HELP_BTN.h, 12);
    ctx.stroke();
    label('?', HELP_BTN.x + 24, HELP_BTN.y + 34, 26, BRASS_LIGHT, 'center', SANS);
  }

  function paintTalk(world) {
    const line = world.lineNow();
    if (!line) return;
    ctx.fillStyle = TALK_BG;
    rounded(ctx, TALK_BOX.x, TALK_BOX.y, TALK_BOX.w, TALK_BOX.h, 12);
    ctx.fill();
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 2;
    rounded(ctx, TALK_BOX.x, TALK_BOX.y, TALK_BOX.w, TALK_BOX.h, 12);
    ctx.stroke();
    const color = line.who === 'Pip' ? '#7fb8d8' : BRASS_LIGHT;
    label(line.who, TALK_BOX.x + 24, TALK_BOX.y + 30, 19, color, 'left');
    ctx.font = `20px ${SERIF}`;
    ctx.fillStyle = TEXT;
    ctx.textAlign = 'left';
    const lines = wrapLines(ctx, line.text, TALK_BOX.w - 48);
    for (let i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], TALK_BOX.x + 24, TALK_BOX.y + 58 + i * 26);
    }
    label('click to continue ▸', TALK_BOX.x + TALK_BOX.w - 20, TALK_BOX.y + TALK_BOX.h - 12, 13, FADED, 'right', SANS);
  }

  function paintIcon(item, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    if (item === COG) {
      ctx.fillStyle = BRASS_LIGHT;
      dot(ctx, 0, 0, size * 0.42);
      ctx.fillStyle = POCKET_BG;
      dot(ctx, 0, 0, size * 0.16);
      ctx.strokeStyle = BRASS_LIGHT;
      ctx.lineWidth = size * 0.14;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.sin(a) * size * 0.34, -Math.cos(a) * size * 0.34);
        ctx.lineTo(Math.sin(a) * size * 0.55, -Math.cos(a) * size * 0.55);
        ctx.stroke();
      }
    } else if (item === PEARL) {
      ctx.fillStyle = '#efe6d8';
      dot(ctx, 0, 0, size * 0.4);
      ctx.strokeStyle = '#b8a888';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#8d8578';
      const holes = [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]];
      for (const [hx, hy] of holes) dot(ctx, hx * size, hy * size, 2);
    } else if (item === WINDER) {
      ctx.strokeStyle = BRASS_LIGHT;
      ctx.lineWidth = size * 0.12;
      ctx.beginPath();
      ctx.arc(-size * 0.18, 0, size * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size * 0.5, 0);
      ctx.moveTo(size * 0.32, 0);
      ctx.lineTo(size * 0.32, size * 0.2);
      ctx.moveTo(size * 0.48, 0);
      ctx.lineTo(size * 0.48, size * 0.2);
      ctx.stroke();
    } else if (item === SCORE) {
      ctx.fillStyle = CREAM;
      ctx.fillRect(-size * 0.34, -size * 0.42, size * 0.68, size * 0.84);
      ctx.strokeStyle = '#8d8578';
      ctx.lineWidth = 1;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-size * 0.26, i * size * 0.2);
        ctx.lineTo(size * 0.26, i * size * 0.2);
        ctx.stroke();
      }
      ctx.fillStyle = '#241a20';
      ctx.font = `${Math.round(size * 0.42)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('♪', size * 0.1, size * 0.1);
    } else if (item === LAMP) {
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.34, size * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c96a3b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.34, size * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-size * 0.3, -size * 0.18);
      ctx.lineTo(size * 0.3, -size * 0.18);
      ctx.moveTo(-size * 0.3, size * 0.18);
      ctx.lineTo(size * 0.3, size * 0.18);
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintPocket(world) {
    ctx.fillStyle = POCKET_BG;
    rounded(ctx, POCKET.x, POCKET.y, POCKET.w, POCKET.h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,164,65,0.5)';
    ctx.lineWidth = 1;
    rounded(ctx, POCKET.x, POCKET.y, POCKET.w, POCKET.h, 12);
    ctx.stroke();
    label('INVENTORY', POCKET.x + 18, POCKET.y + 46, 14, FADED, 'left', SANS);
    const items = world.pocket;
    for (let i = 0; i < 6; i += 1) {
      const sx = POCKET.x + 150 + i * (POCKET.slot + POCKET.gap);
      const sy = POCKET.y + 8;
      const picked = world.chosen === items[i];
      ctx.fillStyle = picked ? 'rgba(242,201,76,0.28)' : 'rgba(245,233,208,0.07)';
      rounded(ctx, sx, sy, POCKET.slot, POCKET.slot, 8);
      ctx.fill();
      ctx.strokeStyle = picked ? BRASS_LIGHT : 'rgba(245,233,208,0.25)';
      ctx.lineWidth = picked ? 2 : 1;
      rounded(ctx, sx, sy, POCKET.slot, POCKET.slot, 8);
      ctx.stroke();
      if (items[i]) {
        paintIcon(items[i], sx + POCKET.slot / 2, sy + POCKET.slot / 2 - 6, 44);
        ctx.font = `11px ${SANS}`;
        ctx.fillStyle = TEXT;
        ctx.textAlign = 'center';
        ctx.fillText(CATALOG[items[i]].label, sx + POCKET.slot / 2, sy + POCKET.slot - 6);
      }
    }
    if (items.length === 0) {
      label('Empty — click things in the room to pick them up.', POCKET.x + 150, POCKET.y + 46, 15, FADED, 'left', SANS);
    }
  }

  function paintHints(world, hover) {
    // A pulsing golden marker with a soft halo sits on every hotspot, so the room reads
    // as usable at a glance — even when the screenshot is shrunk to a contact sheet.
    for (const spot of world.spotsHere()) {
      const r = spot.rect;
      const cx = r[0] + r[2] / 2;
      const cy = r[1] + 12;
      const pulse = 0.45 + 0.35 * Math.sin(clock * 2.4 + cx);
      ctx.fillStyle = BRASS_LIGHT;
      ctx.globalAlpha = pulse * 0.25;
      dot(ctx, cx, cy, 11);
      ctx.globalAlpha = pulse;
      dot(ctx, cx, cy, 5);
      ctx.globalAlpha = 1;
    }
    if (hover && hover.spot) {
      const r = hover.spot.rect;
      ctx.strokeStyle = BRASS_LIGHT;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      rounded(ctx, r[0], r[1], r[2], r[3], 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `15px ${SANS}`;
      const w = ctx.measureText(hover.spot.label).width + 24;
      const lx = Math.max(8, Math.min(STAGE_W - w - 8, hover.x + 14));
      const ly = Math.max(8, hover.y - 34);
      ctx.fillStyle = 'rgba(23,16,25,0.9)';
      rounded(ctx, lx, ly, w, 26, 8);
      ctx.fill();
      label(hover.spot.label, lx + 12, ly + 18, 15, BRASS_LIGHT, 'left', SANS);
    }
    if (hover && hover.help) {
      ctx.font = `15px ${SANS}`;
      const w = ctx.measureText('What should I do next?').width + 24;
      ctx.fillStyle = 'rgba(23,16,25,0.9)';
      rounded(ctx, HELP_BTN.x - w - 8, HELP_BTN.y + 10, w, 26, 8);
      ctx.fill();
      label('What should I do next?', HELP_BTN.x - w + 4, HELP_BTN.y + 28, 15, TEXT, 'left', SANS);
    }
  }

  function paintTitle(world) {
    paintWorkshop(world);
    ctx.fillStyle = 'rgba(23,16,25,0.78)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    label('THE CLOCKMAKER\'S', STAGE_W / 2, 250, 44, BRASS_LIGHT, 'center');
    label('LAST MELODY', STAGE_W / 2, 310, 64, TEXT, 'center');
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(440, 340);
    ctx.lineTo(840, 340);
    ctx.stroke();
    label('A point-and-click adventure in Bellwick', STAGE_W / 2, 378, 22, FADED, 'center');
    label('Click to walk, talk and use things. Click an inventory item,', STAGE_W / 2, 440, 18, TEXT, 'center', SANS);
    label('then click the world to use it there. Finish the music box before the festival.', STAGE_W / 2, 466, 18, TEXT, 'center', SANS);
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(clock * 2);
    label('— click anywhere to begin —', STAGE_W / 2, 540, 20, BRASS_LIGHT, 'center', SANS);
    ctx.globalAlpha = 1;
  }

  function paintEnding(world) {
    // The attic scene is already painted beneath; veil it lightly so the music box,
    // the window and Nora stay visible behind the ending, and write the ending.
    ctx.fillStyle = 'rgba(23,16,25,0.38)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    label('♪ The melody returns ♪', STAGE_W / 2, 205, 44, BRASS_LIGHT, 'center');
    label('The Winter Melody drifts over Bellwick,', STAGE_W / 2, 275, 22, TEXT, 'center');
    label('and somewhere, Grandfather is humming along.', STAGE_W / 2, 307, 22, TEXT, 'center');
    const seconds = Math.max(0, Math.round((world.endedAt - world.beganAt) / 1000));
    label(`Finished in ${world.taps} clicks and ${seconds} seconds.`, STAGE_W / 2, 360, 18, FADED, 'center', SANS);
    label('Thank you for playing — press R to play again.', STAGE_W / 2, 430, 18, BRASS_LIGHT, 'center', SANS);
  }

  /** Paint one frame. `hover` is {x, y, spot, help} in field coordinates, or null. */
  function paint(world, screen, hover) {
    clock += 1 / 60;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === VIEW_TITLE) {
      paintTitle(world);
      return;
    }
    if (world.room === WORKSHOP) paintWorkshop(world);
    else if (world.room === GARDEN) paintGarden(world);
    else paintAttic(world);
    paintHero(world.heroX, world.heroDir, world.moving);
    paintHints(world, hover);
    paintGoal(world);
    if (screen === VIEW_WIN) paintEnding(world);
    paintTalk(world);
    paintPocket(world);
  }

  resize();
  window.addEventListener('resize', resize);
  return { paint, pocket: POCKET, talk: TALK_BOX, help: HELP_BTN };
}
