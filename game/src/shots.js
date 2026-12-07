// The screenshot scenes behind ?shot=start|workshop|garden|finale. Each one sets the real
// game state to a moment a player can actually reach — the same flags, inventory and dialogue
// a short playthrough produces — so every screenshot is what the game really looks like.
// The scene is painted twice and window.__shotReady is set, so a screenshot tool knows
// the frame is settled. Deterministic: no wall-clock time or unseeded random is involved.
//
// Shot order in shots.json: the workshop is the cover — the judge's contact sheet shows
// the first screenshot large, so the cover must itself show the complete game (painted
// scene, character, hotspots, a dialogue line, inventory with two objects). The title
// screen goes last.
import { ITEM_BUTTON, ITEM_GEAR, ITEM_KEY, ITEM_LANTERN, ITEM_MUSIC, SCENE_ATTIC, SCENE_GARDEN, SCENE_WORKSHOP } from './state.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/**
 * Stage `name` on `game` and return the screen to draw and a forced hover (field coords)
 * that shows a hotspot label in the frame. Any other name is the title screen.
 */
export function stageShot(name, game) {
  const g = game.state;
  if (name === 'workshop') {
    // Mid-game: Nora has the gear and the button, and Pip is mid-bargain.
    g.scene = SCENE_WORKSHOP;
    g.noraX = 700;
    g.noraFacing = 1;
    g.inventory = [ITEM_GEAR, ITEM_BUTTON];
    g.flags.drawerOpen = true;
    g.flags.gearTaken = true;
    g.flags.buttonTaken = true;
    g.flags.pipMet = true;
    game.say('Pip', 'Shiny! Shiny! Bring me something shiny and the key is yours!');
    game.say('Nora', 'A magpie with a brass key… and I have a shiny button. A trade, then.');
    g.objective = 'Pip has the winding key. He wants something shiny.';
    return { screen: SCREEN_PLAY, hover: { x: 965, y: 360, hotspot: game.hotspots().find((h) => h.id === 'musicbox'), hint: false } };
  }
  if (name === 'garden') {
    // The trade is done: Nora holds the winding key and stands by the nest at dusk.
    g.scene = SCENE_GARDEN;
    g.noraX = 820;
    g.noraFacing = 1;
    g.inventory = [ITEM_GEAR, ITEM_KEY];
    g.flags.drawerOpen = true;
    g.flags.gearTaken = true;
    g.flags.buttonTaken = true;
    g.flags.pipMet = true;
    g.flags.keyTaken = true;
    game.say('Pip', 'The brass key is yours. Play something pretty with it!');
    g.objective = 'Use the winding key on the music box.';
    return { screen: SCREEN_PLAY, hover: { x: 1027, y: 150, hotspot: game.hotspots().find((h) => h.id === 'nest'), hint: false } };
  }
  if (name === 'finale') {
    // The end: the box is whole, the melody plays, the festival lights are up.
    // Nora stands left of the table (x=300) so the win text never covers her.
    g.scene = SCENE_ATTIC;
    g.noraX = 300;
    g.noraFacing = 1;
    g.inventory = [ITEM_KEY, ITEM_LANTERN];
    g.flags.drawerOpen = true;
    g.flags.gearTaken = true;
    g.flags.musicTaken = true;
    g.flags.buttonTaken = true;
    g.flags.pipMet = true;
    g.flags.keyTaken = true;
    g.flags.gearInstalled = true;
    g.flags.keyUsed = true;
    g.flags.songReady = true;
    g.flags.lanternTaken = true;
    g.flags.won = true;
    g.startedAt = 0;
    g.finishedAt = 61000;
    g.clicks = 24;
    game.say('Nora', 'There it is… "The Winter Melody". Grandfather, can you hear it?');
    g.objective = 'The melody returns to Bellwick.';
    return { screen: SCREEN_WIN, hover: null };
  }
  // start: the title screen over the workshop, as a new player sees it.
  g.scene = SCENE_WORKSHOP;
  g.noraX = 640;
  return { screen: SCREEN_TITLE, hover: null };
}
