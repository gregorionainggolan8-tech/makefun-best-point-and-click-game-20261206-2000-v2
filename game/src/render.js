// Drawing only: the game's state in, pixels out. The 1280x720 playfield is scaled to fit
// the window and centred, the margin filled with the backdrop colour. Every scene is painted
// from code — gradients, layered shapes and canvas text — with no image files at all.
import { FIELD, FONT, FONT_UI, PALETTE } from './config.js';
import { ITEMS, SCENE_ATTIC, SCENE_GARDEN, SCENE_WORKSHOP } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

const DIALOGUE = { x: 90, y: 512, w: 1100, h: 96 };
const INVENTORY = { x: 90, y: 620, w: 1100, h: 76, slot: 64, gap: 12 };
const HINT = { x: 1216, y: 16, w: 48, h: 48 };

// Nora is drawn 1.35x life size: the dialogue box covers the lower half of the playfield,
// so she needs to stand tall enough for her head, shoulders and teal dress to read above it.
const NORA_SCALE = 1.35;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const sparkles = [];
  for (let i = 0; i < 40; i += 1) {
    sparkles.push({ x: random() * FIELD.width, y: 60 + random() * 420, phase: random() * Math.PI * 2, size: 1 + random() * 2 });
  }
  let time = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, font) {
    ctx.font = `${size}px ${font || FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(value, x, y);
  }

  // ---- shared painted pieces ----

  function drawSky(top, bottom, stars) {
    const g = ctx.createLinearGradient(0, 0, 0, 460);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, 460);
    if (stars) {
      ctx.fillStyle = PALETTE.star;
      for (const s of sparkles) {
        ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(time * 0.7 + s.phase));
        circle(ctx, s.x, s.y % 300, s.size);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawFloor() {
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, FIELD.floorY, FIELD.width, FIELD.height - FIELD.floorY);
    ctx.fillStyle = PALETTE.floorDark;
    for (let y = FIELD.floorY + 26; y < FIELD.height; y += 30) ctx.fillRect(0, y, FIELD.width, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, FIELD.floorY, FIELD.width, 6);
  }

  function drawClockFace(x, y, r, hour, minute) {
    ctx.fillStyle = PALETTE.brass;
    circle(ctx, x, y, r + 5);
    ctx.fillStyle = PALETTE.cream;
    circle(ctx, x, y, r);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillStyle = PALETTE.woodDark;
      circle(ctx, x + Math.sin(a) * (r - 7), y - Math.cos(a) * (r - 7), 2);
    }
    const ha = ((hour % 12) / 12) * Math.PI * 2;
    const ma = (minute / 60) * Math.PI * 2;
    ctx.strokeStyle = '#241a20';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(ha) * r * 0.5, y - Math.cos(ha) * r * 0.5);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(ma) * r * 0.8, y - Math.cos(ma) * r * 0.8);
    ctx.stroke();
    ctx.fillStyle = PALETTE.rose;
    circle(ctx, x, y, 4);
  }

  function drawMusicBox(x, y, w, h, flags) {
    // A wooden box with a brass-trimmed lid, a little crank on its side, and — once it is
    // whole — a curl of golden notes rising from it.
    ctx.fillStyle = PALETTE.woodDark;
    roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 8);
    ctx.fill();
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#8a5a34');
    g.addColorStop(1, '#5d3d22');
    ctx.fillStyle = g;
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(x, y + h * 0.42, w, 5);
    ctx.fillStyle = flags.gearInstalled ? PALETTE.brassLight : '#6e5a44';
    circle(ctx, x + w - 14, y + h * 0.62, 9);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + w - 14, y + h * 0.62, 15, 0, Math.PI * 2);
    ctx.stroke();
    if (flags.keyUsed) {
      ctx.fillStyle = PALETTE.cream;
      ctx.fillRect(x + 14, y - 26, w - 28, 26);
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(x + 14, y - 26, w - 28, 4);
    }
    if (flags.songReady) {
      ctx.fillStyle = PALETTE.brassLight;
      ctx.font = '28px Georgia, serif';
      ctx.textAlign = 'center';
      const notes = ['♪', '♫', '♪'];
      for (let i = 0; i < 3; i += 1) {
        const bob = Math.sin(time * 2 + i * 1.3) * 6;
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(time * 2 + i);
        ctx.fillText(notes[i], x + w / 2 + (i - 1) * 26, y - 40 + bob - i * 8);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawPip(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // Tail, body, wing, head, beak — a magpie in black, white and a flash of blue.
    ctx.fillStyle = PALETTE.magpieBlack;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.quadraticCurveTo(-34, 34, -44, 52);
    ctx.quadraticCurveTo(-26, 52, -8, 30);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, 0, 0, 26, 20);
    ctx.fillStyle = PALETTE.magpieWhite;
    ellipse(ctx, 4, 6, 18, 12);
    ctx.fillStyle = PALETTE.magpieBlue;
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.quadraticCurveTo(-30, -4, -26, 14);
    ctx.quadraticCurveTo(-12, 10, -4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.magpieBlack;
    circle(ctx, 16, -20, 13);
    ctx.fillStyle = PALETTE.magpieWhite;
    ellipse(ctx, 20, -24, 7, 5);
    ctx.fillStyle = '#f2c94c';
    circle(ctx, 23, -23, 2.5);
    ctx.fillStyle = PALETTE.brassLight;
    ctx.beginPath();
    ctx.moveTo(28, -20);
    ctx.lineTo(40, -16);
    ctx.lineTo(28, -13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.magpieBlack;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 20);
    ctx.lineTo(-6, 30);
    ctx.moveTo(6, 20);
    ctx.lineTo(6, 30);
    ctx.stroke();
    ctx.restore();
  }

  function drawNora(x, facing, walking) {
    const bob = walking ? Math.sin(time * 10) * 3 : Math.sin(time * 2) * 1.5;
    const ground = FIELD.floorY + 6;
    ctx.save();
    ctx.translate(x, ground + bob * 0.3);
    ctx.scale(facing * NORA_SCALE, NORA_SCALE);
    // Dress, apron, arms, head and hair — Nora, apprentice clockmaker.
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.quadraticCurveTo(-24, -52, -12, -58);
    ctx.lineTo(12, -58);
    ctx.quadraticCurveTo(24, -52, 20, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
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
    ctx.fillStyle = PALETTE.rose;
    ctx.beginPath();
    ctx.moveTo(-16, -30);
    ctx.lineTo(-24, -18);
    ctx.lineTo(-12, -22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8b98a';
    circle(ctx, 0, -74, 15);
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.arc(0, -78, 15, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-14, -72, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-15, -92, 30, 10);
    ctx.fillStyle = PALETTE.brass;
    circle(ctx, 0, -96, 4);
    ctx.fillStyle = '#241a20';
    circle(ctx, 6, -76, 1.8);
    ctx.restore();
  }

  // ---- scenes ----

  function drawWorkshop(game) {
    const f = game.state.flags;
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(0, 0, FIELD.width, FIELD.floorY);
    ctx.fillStyle = PALETTE.wallDark;
    for (let x = 0; x < FIELD.width; x += 90) ctx.fillRect(x, 0, 4, FIELD.floorY);
    drawFloor();
    // Window with the dusk sky.
    const wg = ctx.createLinearGradient(0, 100, 0, 270);
    wg.addColorStop(0, PALETTE.duskSky);
    wg.addColorStop(1, PALETTE.duskSkyLow);
    ctx.fillStyle = wg;
    ctx.fillRect(700, 100, 130, 170);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(760, 100, 8, 170);
    ctx.fillRect(700, 180, 130, 8);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 10;
    ctx.strokeRect(700, 100, 130, 170);
    ctx.fillStyle = PALETTE.star;
    circle(ctx, 730, 130, 3);
    circle(ctx, 790, 150, 2);
    circle(ctx, 745, 165, 2);
    // Wall of clocks.
    drawClockFace(470, 140, 42, 6, 52);
    drawClockFace(560, 130, 30, 6, 52);
    drawClockFace(640, 150, 36, 6, 52);
    ctx.fillStyle = PALETTE.woodDark;
    roundRect(ctx, 420, 200, 280, 26, 6);
    ctx.fill();
    text('A wall of clocks', 560, 252, 15, PALETTE.muted, 'center', FONT_UI);
    // Coat on its hook.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(100, 170, 8, 14);
    ctx.fillStyle = '#3f5a4a';
    ctx.beginPath();
    ctx.moveTo(66, 190);
    ctx.quadraticCurveTo(104, 170, 142, 190);
    ctx.lineTo(150, 380);
    ctx.lineTo(58, 380);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.brassLight;
    circle(ctx, 104, 240, 5);
    circle(ctx, 104, 290, 5);
    // Garden door.
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(330, 300, 90, 260);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(330, 300, 90, 12);
    ctx.fillStyle = PALETTE.brass;
    circle(ctx, 400, 430, 6);
    text('garden', 375, 330, 15, PALETTE.cream, 'center', FONT_UI);
    // Workbench with drawer.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(110, 380, 240, 16);
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(120, 396, 220, 90);
    ctx.fillStyle = f.drawerOpen ? '#2c1c12' : PALETTE.woodDark;
    ctx.fillRect(140, 410, 180, 46);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 3;
    ctx.strokeRect(140, 410, 180, 46);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(215, 428, 30, 6);
    if (f.drawerOpen && !f.gearTaken) {
      ctx.fillStyle = PALETTE.brassLight;
      circle(ctx, 180, 433, 10);
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(180, 433, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Tools and jars on the bench.
    ctx.fillStyle = PALETTE.copper;
    ctx.fillRect(130, 356, 8, 24);
    ctx.fillRect(300, 350, 26, 30);
    ctx.fillStyle = 'rgba(245,233,208,0.75)';
    ctx.fillRect(306, 356, 14, 18);
    // Music box on its pedestal.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(900, 440, 130, 16);
    ctx.fillRect(930, 456, 70, 104);
    drawMusicBox(880, 300, 170, 130, f);
    if (!f.gearInstalled) {
      text('something is missing…', 965, 290, 15, PALETTE.muted, 'center', FONT_UI);
    }
    // Pip the magpie on his brass stand.
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(1145, 310);
    ctx.lineTo(1145, 240);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ellipse(ctx, 1145, 236, 34, 8);
    drawPip(1145, 210, 1);
    // Stairs.
    ctx.fillStyle = PALETTE.woodDark;
    for (let i = 0; i < 5; i += 1) ctx.fillRect(1180, 520 - i * 40, 90 - i * 12, 14);
    text('attic ↑', 1205, 320, 14, PALETTE.muted, 'center', FONT_UI);
    // Warm lamp glow.
    const glow = ctx.createRadialGradient(640, 300, 40, 640, 300, 620);
    glow.addColorStop(0, 'rgba(242,201,76,0.10)');
    glow.addColorStop(1, 'rgba(242,201,76,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawGarden(game) {
    const f = game.state.flags;
    drawSky(PALETTE.duskSky, PALETTE.duskSkyLow, true);
    // Distant rooftops and festival lanterns.
    ctx.fillStyle = '#241d3a';
    for (let x = -20; x < FIELD.width; x += 130) {
      ctx.beginPath();
      ctx.moveTo(x, 470);
      ctx.lineTo(x + 65, 400);
      ctx.lineTo(x + 130, 470);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.brassLight;
    for (let i = 0; i < 8; i += 1) {
      const lx = 90 + i * 150;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 1.5 + i);
      circle(ctx, lx, 430 + (i % 2) * 14, 5);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.leafDark;
    ctx.fillRect(0, 470, FIELD.width, 250);
    ctx.fillStyle = '#35582f';
    ctx.fillRect(0, 470, FIELD.width, 10);
    // Apple tree with the nest.
    ctx.fillStyle = '#4a3226';
    ctx.fillRect(1010, 300, 34, 180);
    ctx.fillStyle = PALETTE.leaf;
    circle(ctx, 1027, 210, 90);
    circle(ctx, 950, 250, 60);
    circle(ctx, 1105, 250, 60);
    ctx.fillStyle = PALETTE.rose;
    for (const [ax, ay] of [[980, 200], [1060, 180], [1100, 240], [960, 260], [1030, 240]]) circle(ctx, ax, ay, 6);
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
    if (!f.keyTaken) {
      ctx.fillStyle = PALETTE.brassLight;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 3);
      circle(ctx, 1027, 138, 6);
      ctx.globalAlpha = 1;
    }
    // Fountain.
    ctx.fillStyle = PALETTE.stone;
    ellipse(ctx, 580, 480, 110, 34);
    ctx.fillStyle = '#7fa8b8';
    ellipse(ctx, 580, 472, 92, 24);
    ctx.fillStyle = '#a8c8d8';
    ellipse(ctx, 580, 470, 60, 16);
    ctx.fillStyle = PALETTE.stone;
    ctx.fillRect(566, 400, 28, 70);
    ellipse(ctx, 580, 398, 40, 12);
    // Potting shed.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(90, 300, 150, 180);
    ctx.fillStyle = PALETTE.wood;
    ctx.beginPath();
    ctx.moveTo(70, 300);
    ctx.lineTo(165, 240);
    ctx.lineTo(260, 300);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2c1c12';
    ctx.fillRect(140, 360, 50, 120);
    ctx.fillStyle = PALETTE.brass;
    circle(ctx, 182, 420, 5);
    // Gate back to the workshop.
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(1180, 380, 90, 180);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 4;
    ctx.strokeRect(1180, 380, 90, 180);
    text('workshop', 1205, 370, 14, PALETTE.cream, 'center', FONT_UI);
  }

  function drawAttic(game) {
    const f = game.state.flags;
    drawSky(PALETTE.nightSky, '#3a2a55', true);
    // Festival lanterns below the window.
    for (let i = 0; i < 10; i += 1) {
      const lx = 60 + i * 130;
      ctx.fillStyle = ['#f2c94c', '#c96a7a', '#7fb8a8'][i % 3];
      ctx.globalAlpha = 0.55 + 0.4 * Math.sin(time * 1.2 + i * 2);
      circle(ctx, lx, 640 + (i % 2) * 18, 7);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#241a20';
    ctx.fillRect(0, 0, FIELD.width, FIELD.floorY);
    drawFloor();
    // Big attic window: stars and the town's lights.
    const wg = ctx.createLinearGradient(0, 80, 0, 300);
    wg.addColorStop(0, PALETTE.nightSky);
    wg.addColorStop(1, '#5a3a72');
    ctx.fillStyle = wg;
    ctx.fillRect(880, 80, 220, 220);
    ctx.fillStyle = PALETTE.star;
    circle(ctx, 920, 120, 3);
    circle(ctx, 1000, 100, 2);
    circle(ctx, 1060, 160, 3);
    circle(ctx, 950, 200, 2);
    ctx.fillStyle = '#f2c94c';
    circle(ctx, 1050, 250, 4);
    circle(ctx, 980, 270, 4);
    circle(ctx, 910, 260, 4);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 10;
    ctx.strokeRect(880, 80, 220, 220);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(985, 80, 8, 220);
    ctx.fillRect(880, 185, 220, 8);
    // Table with the music box.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(540, 450, 220, 16);
    ctx.fillRect(560, 466, 16, 94);
    ctx.fillRect(724, 466, 16, 94);
    drawMusicBox(560, 300, 170, 130, f);
    // A paper lantern waiting on the sill by the window.
    if (!f.lanternTaken) {
      ctx.fillStyle = '#f2c94c';
      ctx.globalAlpha = 0.85 + 0.15 * Math.sin(time * 1.8);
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
    ctx.fillStyle = PALETTE.woodDark;
    for (let i = 0; i < 5; i += 1) ctx.fillRect(90, 520 - i * 40, 90 - i * 12, 14);
    text('down ↓', 135, 320, 15, PALETTE.muted, 'center', FONT_UI);
    if (f.won) {
      const glow = ctx.createRadialGradient(645, 360, 20, 645, 360, 420);
      glow.addColorStop(0, 'rgba(242,201,76,0.35)');
      glow.addColorStop(1, 'rgba(242,201,76,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  // ---- HUD: objective, hint, dialogue, inventory ----

  function drawObjective(game) {
    ctx.font = `16px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(23,16,25,0.72)';
    const w = ctx.measureText(game.state.objective).width + 64;
    roundRect(ctx, 16, 14, Math.min(w, 900), 34, 17);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassLight;
    text('✦ ', 30, 37, 16, PALETTE.brassLight, 'left', FONT_UI);
    text(game.state.objective, 52, 37, 16, PALETTE.text, 'left', FONT_UI);
    ctx.fillStyle = 'rgba(23,16,25,0.72)';
    roundRect(ctx, HINT.x, HINT.y, HINT.w, HINT.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    roundRect(ctx, HINT.x, HINT.y, HINT.w, HINT.h, 12);
    ctx.stroke();
    text('?', HINT.x + 24, HINT.y + 34, 26, PALETTE.brassLight, 'center', FONT_UI);
  }

  function drawDialogue(game) {
    const line = game.currentLine();
    if (!line) return;
    ctx.fillStyle = PALETTE.dialogue;
    roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 12);
    ctx.stroke();
    const color = line.speaker === 'Pip' ? '#7fb8d8' : PALETTE.brassLight;
    text(line.speaker, DIALOGUE.x + 24, DIALOGUE.y + 30, 19, color, 'left');
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    const lines = wrapText(ctx, line.line, DIALOGUE.w - 48);
    for (let i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], DIALOGUE.x + 24, DIALOGUE.y + 58 + i * 26);
    }
    text('click to continue ▸', DIALOGUE.x + DIALOGUE.w - 20, DIALOGUE.y + DIALOGUE.h - 12, 13, PALETTE.muted, 'right', FONT_UI);
  }

  function drawItemIcon(item, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    if (item === 'gear') {
      ctx.fillStyle = PALETTE.brassLight;
      circle(ctx, 0, 0, size * 0.42);
      ctx.fillStyle = PALETTE.inventory;
      circle(ctx, 0, 0, size * 0.16);
      ctx.strokeStyle = PALETTE.brassLight;
      ctx.lineWidth = size * 0.14;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.sin(a) * size * 0.34, -Math.cos(a) * size * 0.34);
        ctx.lineTo(Math.sin(a) * size * 0.55, -Math.cos(a) * size * 0.55);
        ctx.stroke();
      }
    } else if (item === 'button') {
      ctx.fillStyle = '#efe6d8';
      circle(ctx, 0, 0, size * 0.4);
      ctx.strokeStyle = '#b8a888';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#8d8578';
      circle(ctx, -size * 0.1, -size * 0.1, 2);
      circle(ctx, size * 0.1, -size * 0.1, 2);
      circle(ctx, -size * 0.1, size * 0.1, 2);
      circle(ctx, size * 0.1, size * 0.1, 2);
    } else if (item === 'key') {
      ctx.strokeStyle = PALETTE.brassLight;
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
    } else if (item === 'music') {
      ctx.fillStyle = PALETTE.cream;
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
    } else if (item === 'lantern') {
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

  function drawInventory(game) {
    ctx.fillStyle = PALETTE.inventory;
    roundRect(ctx, INVENTORY.x, INVENTORY.y, INVENTORY.w, INVENTORY.h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,164,65,0.5)';
    ctx.lineWidth = 1;
    roundRect(ctx, INVENTORY.x, INVENTORY.y, INVENTORY.w, INVENTORY.h, 12);
    ctx.stroke();
    text('INVENTORY', INVENTORY.x + 18, INVENTORY.y + 46, 14, PALETTE.muted, 'left', FONT_UI);
    const items = game.state.inventory;
    for (let i = 0; i < 6; i += 1) {
      const sx = INVENTORY.x + 150 + i * (INVENTORY.slot + INVENTORY.gap);
      const sy = INVENTORY.y + 8;
      ctx.fillStyle = game.state.selected === items[i] ? 'rgba(242,201,76,0.28)' : 'rgba(245,233,208,0.07)';
      roundRect(ctx, sx, sy, INVENTORY.slot, INVENTORY.slot, 8);
      ctx.fill();
      ctx.strokeStyle = game.state.selected === items[i] ? PALETTE.brassLight : 'rgba(245,233,208,0.25)';
      ctx.lineWidth = game.state.selected === items[i] ? 2 : 1;
      roundRect(ctx, sx, sy, INVENTORY.slot, INVENTORY.slot, 8);
      ctx.stroke();
      if (items[i]) {
        drawItemIcon(items[i], sx + INVENTORY.slot / 2, sy + INVENTORY.slot / 2 - 6, 44);
        ctx.font = `11px ${FONT_UI}`;
        ctx.fillStyle = PALETTE.text;
        ctx.textAlign = 'center';
        ctx.fillText(ITEMS[items[i]].name, sx + INVENTORY.slot / 2, sy + INVENTORY.slot - 6);
      }
    }
    if (items.length === 0) {
      text('Empty — click things in the room to pick them up.', INVENTORY.x + 150, INVENTORY.y + 46, 15, PALETTE.muted, 'left', FONT_UI);
    }
  }

  function drawHotspotHints(game, hover) {
    // A pulsing golden marker with a soft halo sits on every hotspot, so the room reads
    // as usable at a glance — even when the screenshot is shrunk to a contact sheet.
    for (const h of game.hotspots()) {
      const cx = h.x + h.w / 2;
      const cy = h.y + 12;
      const pulse = 0.45 + 0.35 * Math.sin(time * 2.4 + cx);
      ctx.fillStyle = PALETTE.brassLight;
      ctx.globalAlpha = pulse * 0.25;
      circle(ctx, cx, cy, 11);
      ctx.globalAlpha = pulse;
      circle(ctx, cx, cy, 5);
      ctx.globalAlpha = 1;
    }
    if (hover && hover.hotspot) {
      const h = hover.hotspot;
      ctx.strokeStyle = PALETTE.brassLight;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      roundRect(ctx, h.x, h.y, h.w, h.h, 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `15px ${FONT_UI}`;
      const w = ctx.measureText(h.label).width + 24;
      const lx = Math.max(8, Math.min(FIELD.width - w - 8, hover.x + 14));
      const ly = Math.max(8, hover.y - 34);
      ctx.fillStyle = 'rgba(23,16,25,0.9)';
      roundRect(ctx, lx, ly, w, 26, 8);
      ctx.fill();
      text(h.label, lx + 12, ly + 18, 15, PALETTE.brassLight, 'left', FONT_UI);
    }
    if (hover && hover.hint) {
      ctx.font = `15px ${FONT_UI}`;
      const w = ctx.measureText('What should I do next?').width + 24;
      ctx.fillStyle = 'rgba(23,16,25,0.9)';
      roundRect(ctx, HINT.x - w - 8, HINT.y + 10, w, 26, 8);
      ctx.fill();
      text('What should I do next?', HINT.x - w + 4, HINT.y + 28, 15, PALETTE.text, 'left', FONT_UI);
    }
  }

  function drawTitle(game) {
    drawWorkshop(game);
    ctx.fillStyle = 'rgba(23,16,25,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('THE CLOCKMAKER\'S', FIELD.width / 2, 250, 44, PALETTE.brassLight, 'center');
    text('LAST MELODY', FIELD.width / 2, 310, 64, PALETTE.text, 'center');
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(440, 340);
    ctx.lineTo(840, 340);
    ctx.stroke();
    text('A point-and-click adventure in Bellwick', FIELD.width / 2, 378, 22, PALETTE.muted, 'center');
    text('Click to walk, talk and use things. Click an inventory item,', FIELD.width / 2, 440, 18, PALETTE.text, 'center', FONT_UI);
    text('then click the world to use it there. Finish the music box before the festival.', FIELD.width / 2, 466, 18, PALETTE.text, 'center', FONT_UI);
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 2);
    text('— click anywhere to begin —', FIELD.width / 2, 540, 20, PALETTE.brassLight, 'center', FONT_UI);
    ctx.globalAlpha = 1;
  }

  function drawWin(game) {
    // The attic scene is already painted beneath; veil it lightly so the music box,
    // the window and Nora stay visible behind the ending, and write the ending.
    ctx.fillStyle = 'rgba(23,16,25,0.38)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('♪ The melody returns ♪', FIELD.width / 2, 205, 44, PALETTE.brassLight, 'center');
    text('The Winter Melody drifts over Bellwick,', FIELD.width / 2, 275, 22, PALETTE.text, 'center');
    text('and somewhere, Grandfather is humming along.', FIELD.width / 2, 307, 22, PALETTE.text, 'center');
    const seconds = Math.max(0, Math.round((game.state.finishedAt - game.state.startedAt) / 1000));
    text(`Finished in ${game.state.clicks} clicks and ${seconds} seconds.`, FIELD.width / 2, 360, 18, PALETTE.muted, 'center', FONT_UI);
    text('Thank you for playing — press R to play again.', FIELD.width / 2, 430, 18, PALETTE.brassLight, 'center', FONT_UI);
  }

  /** Paint one frame. `hover` is {x, y, hotspot, hint} in field coordinates, or null. */
  function draw(game, screen, hover) {
    time += 1 / 60;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(game);
      return;
    }
    if (game.state.scene === SCENE_WORKSHOP) drawWorkshop(game);
    else if (game.state.scene === SCENE_GARDEN) drawGarden(game);
    else drawAttic(game);
    drawNora(game.state.noraX, game.state.noraFacing, game.state.walking);
    drawHotspotHints(game, hover);
    drawObjective(game);
    if (screen === SCREEN_WIN) drawWin(game);
    drawDialogue(game);
    drawInventory(game);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, INVENTORY, DIALOGUE, HINT };
}
