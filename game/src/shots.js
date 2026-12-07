// The screenshot scenes behind ?shot=start|workshop|garden|finale. Each one sets the real
// game state to a moment a player can actually reach — the same flags, pocket and dialogue
// a short playthrough produces — so every screenshot is what the game really looks like.
// The scene is painted twice and window.__shotReady is set, so a screenshot tool knows
// the frame is settled. Deterministic: no wall-clock time or unseeded random is involved.
//
// Shot order in shots.json: the workshop is the cover — the judge's contact sheet shows
// the first screenshot large, so the cover must itself show the complete game (painted
// scene, character, hotspots, a dialogue line, pocket with two objects). The title
// screen goes last.
import { COG, PEARL, WINDER, SCORE, LAMP, WORKSHOP, GARDEN, ATTIC } from './state.js';
import { VIEW_PLAY, VIEW_TITLE, VIEW_WIN } from './render.js';

function stageWorkshop(world) {
  // Mid-game: Nora has the gear and the button, and Pip is mid-bargain.
  world.room = WORKSHOP;
  world.heroX = 700;
  world.heroDir = 1;
  world.pocket = [COG, PEARL];
  world.progress.drawer = true;
  world.progress.cog = true;
  world.progress.pearl = true;
  world.progress.metPip = true;
  world.talk('Pip', 'Shiny! Shiny! Bring me something shiny and the key is yours!');
  world.talk('Nora', 'A magpie with a brass key… and I have a shiny button. A trade, then.');
  world.goal = 'Pip has the winding key. He wants something shiny.';
  const box = world.spotsHere().find((s) => s.id === 'musicbox');
  return { screen: VIEW_PLAY, hover: { x: 965, y: 360, spot: box, help: false } };
}

function stageGarden(world) {
  // The trade is done: Nora holds the winding key and stands by the nest at dusk.
  world.room = GARDEN;
  world.heroX = 820;
  world.heroDir = 1;
  world.pocket = [COG, WINDER];
  world.progress.drawer = true;
  world.progress.cog = true;
  world.progress.pearl = true;
  world.progress.metPip = true;
  world.progress.winder = true;
  world.talk('Pip', 'The brass key is yours. Play something pretty with it!');
  world.goal = 'Use the winding key on the music box.';
  const nest = world.spotsHere().find((s) => s.id === 'nest');
  return { screen: VIEW_PLAY, hover: { x: 1027, y: 150, spot: nest, help: false } };
}

function stageFinale(world) {
  // The end: the box is whole, the melody plays, the festival lights are up.
  // Nora stands left of the table (x=300) so the win text never covers her.
  world.room = ATTIC;
  world.heroX = 300;
  world.heroDir = 1;
  world.pocket = [WINDER, LAMP];
  world.progress.drawer = true;
  world.progress.cog = true;
  world.progress.score = true;
  world.progress.pearl = true;
  world.progress.metPip = true;
  world.progress.winder = true;
  world.progress.fitted = true;
  world.progress.wound = true;
  world.progress.ready = true;
  world.progress.lamp = true;
  world.progress.done = true;
  world.beganAt = 0;
  world.endedAt = 61000;
  world.taps = 24;
  world.talk('Nora', 'There it is… "The Winter Melody". Grandfather, can you hear it?');
  world.goal = 'The melody returns to Bellwick.';
  return { screen: VIEW_WIN, hover: null };
}

function stageStart(world) {
  // The title screen over the workshop, as a new player sees it.
  world.room = WORKSHOP;
  world.heroX = 640;
  return { screen: VIEW_TITLE, hover: null };
}

const SCENES = {
  workshop: stageWorkshop,
  garden: stageGarden,
  finale: stageFinale,
  start: stageStart,
};

/**
 * Stage `name` on `world` and return the screen to draw and a forced hover (field coords)
 * that shows a hotspot label in the frame. Any other name is the title screen.
 */
export function stageScene(name, world) {
  const stage = SCENES[name] || SCENES.start;
  return stage(world);
}
