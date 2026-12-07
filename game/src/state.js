// The game's rules and state, with no drawing and no browser in it: three scenes, the
// hotspots in each, the dialogue lines, the inventory and the puzzle chain that finishes
// Grandfather's music box. A click is resolved here; the renderer only paints the result.
//
// The story: Nora, apprentice clockmaker of Bellwick, must finish her late grandfather's
// music box before the Winter Festival. The box needs a brass gear and a winding key, and
// its song — the sheet music — before it will play again. Pip, a magpie who collects shiny
// things, has the key.

export const ITEM_GEAR = 'gear';
export const ITEM_BUTTON = 'button';
export const ITEM_KEY = 'key';
export const ITEM_MUSIC = 'music';
export const ITEM_LANTERN = 'lantern';

export const ITEMS = {
  [ITEM_GEAR]: { name: 'Brass gear', blurb: 'A small brass gear, still warm from the drawer.' },
  [ITEM_BUTTON]: { name: 'Shiny button', blurb: 'A mother-of-pearl button. It catches every light in the room.' },
  [ITEM_KEY]: { name: 'Winding key', blurb: 'A brass winding key, sized for the music box.' },
  [ITEM_MUSIC]: { name: 'Sheet music', blurb: '"The Winter Melody", in Grandfather\'s own hand.' },
  [ITEM_LANTERN]: { name: 'Paper lantern', blurb: 'A festival lantern, warm and waiting to be lit.' },
};

export const SCENE_WORKSHOP = 'workshop';
export const SCENE_GARDEN = 'garden';
export const SCENE_ATTIC = 'attic';

/**
 * A hotspot: a rectangle in the 1280x720 field, a label, and what happens when Nora
 * reaches it. `use` runs when the player clicks it with an inventory item selected.
 * `go` moves Nora to another scene instead of acting in this one.
 */
export function createGame() {
  const state = {
    scene: SCENE_WORKSHOP,
    noraX: 640,
    noraTarget: null,
    noraFacing: 1,
    walking: false,
    inventory: [],
    selected: null,
    flags: {
      drawerOpen: false,
      gearTaken: false,
      musicTaken: false,
      buttonTaken: false,
      pipMet: false,
      keyTaken: false,
      gearInstalled: false,
      keyUsed: false,
      songReady: false,
      lanternTaken: false,
      won: false,
    },
    dialogue: [],
    dialogueIndex: 0,
    objective: 'Finish Grandfather\'s music box before the Winter Festival.',
    clicks: 0,
    startedAt: 0,
    finishedAt: 0,
    pendingAction: null,
    hoverLabel: '',
  };

  function say(speaker, line) {
    state.dialogue.push({ speaker, line });
  }

  function sayMany(speaker, lines) {
    for (const line of lines) say(speaker, line);
  }

  function has(item) {
    return state.inventory.includes(item);
  }

  function give(item) {
    if (!has(item)) state.inventory.push(item);
  }

  function take(item) {
    const at = state.inventory.indexOf(item);
    if (at !== -1) state.inventory.splice(at, 1);
    if (state.selected === item) state.selected = null;
  }

  function dialogueOpen() {
    return state.dialogueIndex < state.dialogue.length;
  }

  function currentLine() {
    return dialogueOpen() ? state.dialogue[state.dialogueIndex] : null;
  }

  function advanceDialogue() {
    if (dialogueOpen()) state.dialogueIndex += 1;
    if (!dialogueOpen()) {
      state.dialogue = [];
      state.dialogueIndex = 0;
    }
  }

  function setObjective(text) {
    state.objective = text;
  }

  // ---- hotspot actions: what each click means ----

  function actMusicBox() {
    const f = state.flags;
    if (!f.gearInstalled) {
      sayMany('Nora', [
        'Grandfather\'s music box. Silent for a year now.',
        'A brass gear is missing from its works — and there is no winding key.',
      ]);
      setObjective('Find a brass gear for the music box.');
    } else if (!f.keyUsed) {
      say('Nora', 'The gear is in. Now it needs its winding key before it will turn.');
      setObjective('Find the winding key for the music box.');
    } else if (!f.songReady) {
      say('Nora', 'It is wound, but the melody is gone. It needs its song — the sheet music.');
      setObjective('Find the sheet music for the melody.');
    } else {
      say('Nora', 'The box is ready. Upstairs, by the attic window — that is where Grandfather always played it.');
      setObjective('Take the music box up to the attic and play it.');
    }
  }

  function actDrawer() {
    const f = state.flags;
    if (!f.drawerOpen) {
      f.drawerOpen = true;
      say('Nora', 'Grandfather\'s workbench drawer. Tools, springs… and yes — a brass gear, and the sheet music underneath it.');
      return;
    }
    if (!f.gearTaken) {
      f.gearTaken = true;
      give(ITEM_GEAR);
      say('Nora', 'A brass gear. It fits the music box exactly — I can feel it.');
      setObjective('Put the brass gear into the music box.');
      return;
    }
    if (!f.musicTaken) {
      f.musicTaken = true;
      give(ITEM_MUSIC);
      say('Nora', '"The Winter Melody", in Grandfather\'s own hand. I thought this was lost.');
      setObjective('The music box still needs its winding key.');
      return;
    }
    say('Nora', 'Only dust and old springs left in the drawer now.');
  }

  function actCoat() {
    if (!state.flags.buttonTaken) {
      state.flags.buttonTaken = true;
      give(ITEM_BUTTON);
      say('Nora', 'A mother-of-pearl button from Grandfather\'s old coat. Shiny. Pip will love this.');
      setObjective('Pip the magpie loves shiny things. Perhaps a trade?');
    } else {
      say('Nora', 'Grandfather\'s coat. It still smells faintly of oil and winter apples.');
    }
  }

  function actClocks() {
    sayMany('Nora', [
      'A wall of clocks — cuckoos, regulators, one that chimes the hour in three voices.',
      'Grandfather built or mended every one. "A clock is a promise," he used to say.',
    ]);
  }

  function actPip() {
    const f = state.flags;
    if (!f.pipMet) {
      f.pipMet = true;
      sayMany('Pip', [
        'Shiny! Shiny! Pretty little clockmaker, what have you got for Pip?',
        'I have a key. A small brass key. But Pip does not trade for nothing!',
      ]);
      setObjective('Pip has the winding key. He wants something shiny.');
    } else if (!f.keyTaken) {
      say('Pip', 'Something shiny, and the key is yours! Pip keeps his promises. Mostly.');
    } else {
      say('Pip', 'The key is yours now! Play the song, little clockmaker — Pip will listen from the roof!');
    }
  }

  function actWindow() {
    say('Nora', 'Dusk over Bellwick. The festival lanterns are going up in the square — I should hurry.');
  }

  function actStairs() {
    state.scene = SCENE_ATTIC;
    state.noraX = 300;
    state.noraTarget = null;
    state.walking = false;
    if (!state.flags.songReady) {
      say('Nora', 'The attic. Grandfather always played the music box here, by the window, so the whole town could hear it.');
    }
  }

  function actNest() {
    if (!state.flags.keyTaken) {
      say('Nora', 'Pip\'s nest, high in the old apple tree. Something brass glints among the twigs… that must be the key.');
      setObjective('The winding key is in Pip\'s nest. He only trades for something shiny.');
    } else {
      say('Nora', 'Twigs, a blue ribbon, and one very proud magpie\'s collection.');
    }
  }

  function actFountain() {
    say('Nora', 'The garden fountain. Grandfather once lost a whole set of clock hands in there. He never did find them.');
  }

  function actShed() {
    say('Nora', 'The potting shed. Rakes, seed packets, and a bicycle with no wheels. Nothing I need.');
  }

  function actAtticBox() {
    const f = state.flags;
    if (!f.songReady) {
      say('Nora', 'Not yet. The box must be whole first — gear, key, and its song.');
      return;
    }
    f.won = true;
    state.finishedAt = Date.now();
    sayMany('Nora', [
      'There it is… "The Winter Melody".',
      'Grandfather, can you hear it? The whole town can.',
    ]);
    setObjective('The melody returns to Bellwick.');
  }

  function actAtticWindow() {
    say('Nora', 'Below, the festival lanterns are lit. Soon they will hear the music box — if I can finish it.');
  }

  function actLantern() {
    if (!state.flags.lanternTaken) {
      state.flags.lanternTaken = true;
      give(ITEM_LANTERN);
      say('Nora', 'A paper lantern Grandfather left on the sill. For the festival — for tonight, when the music plays.');
    } else {
      say('Nora', 'The windowsill is empty now, but the town below glows with lanterns.');
    }
  }

  // ---- using an inventory item on a hotspot ----

  function useItemOn(item, hotspotId) {
    const f = state.flags;
    if (hotspotId === 'musicbox' && item === ITEM_GEAR && !f.gearInstalled) {
      f.gearInstalled = true;
      take(ITEM_GEAR);
      sayMany('Nora', [
        'The gear slides home with a soft click. The works turn freely again.',
        'Now the box needs its winding key.',
      ]);
      setObjective('Find the winding key for the music box.');
      return true;
    }
    if (hotspotId === 'musicbox' && item === ITEM_KEY && f.gearInstalled && !f.keyUsed) {
      f.keyUsed = true;
      sayMany('Nora', [
        'The key turns… the spring catches… the lid lifts on its own! I slip the key back into my pocket.',
        'But no melody comes. The box has forgotten its song.',
      ]);
      setObjective('The music box needs its sheet music.');
      return true;
    }
    if (hotspotId === 'musicbox' && item === ITEM_MUSIC && f.keyUsed && !f.songReady) {
      f.songReady = true;
      take(ITEM_MUSIC);
      sayMany('Nora', [
        'I set "The Winter Melody" on the stand. The pins find the notes one by one.',
        'It is ready. Upstairs — by the attic window, where Grandfather always played it.',
      ]);
      setObjective('Take the music box up to the attic and play it.');
      return true;
    }
    if ((hotspotId === 'pip' || hotspotId === 'nest') && item === ITEM_BUTTON && !f.keyTaken) {
      f.keyTaken = true;
      take(ITEM_BUTTON);
      give(ITEM_KEY);
      sayMany('Pip', [
        'SHINY! Oh, Pip loves it! A deal is a deal, little clockmaker!',
        'The brass key is yours. Play something pretty with it!',
      ]);
      setObjective('Use the winding key on the music box.');
      return true;
    }
    if (hotspotId === 'atticbox' && item === ITEM_MUSIC && f.keyUsed && !f.songReady) {
      return useItemOn(item, 'musicbox');
    }
    if (hotspotId === 'atticbox' && (item === ITEM_GEAR || item === ITEM_KEY)) {
      return useItemOn(item, 'musicbox');
    }
    const wrong = {
      [ITEM_GEAR]: 'That gear belongs in the music box, nowhere else.',
      [ITEM_BUTTON]: 'That is for Pip — magpies cannot resist shiny things.',
      [ITEM_KEY]: 'The key only fits the music box.',
      [ITEM_MUSIC]: 'The sheet music belongs with the music box.',
      [ITEM_LANTERN]: 'The lantern is for the festival night, not for this.',
    };
    say('Nora', wrong[item] ?? 'That does not work here.');
    return true;
  }

  // ---- hotspots per scene ----

  const HOTSPOTS = {
    [SCENE_WORKSHOP]: [
      { id: 'musicbox', label: 'Music box', x: 880, y: 300, w: 170, h: 150, walkX: 900, act: actMusicBox, use: useItemOn },
      { id: 'drawer', label: 'Workbench drawer', x: 120, y: 380, w: 220, h: 110, walkX: 230, act: actDrawer },
      { id: 'coat', label: 'Grandfather\'s coat', x: 60, y: 180, w: 90, h: 200, walkX: 130, act: actCoat },
      { id: 'clocks', label: 'Wall of clocks', x: 420, y: 90, w: 280, h: 150, walkX: 560, act: actClocks },
      { id: 'pip', label: 'Pip the magpie', x: 1080, y: 150, w: 130, h: 160, walkX: 1060, act: actPip, use: useItemOn },
      { id: 'window', label: 'Window', x: 700, y: 100, w: 130, h: 170, walkX: 760, act: actWindow },
      { id: 'stairs', label: 'Stairs to the attic', x: 1180, y: 330, w: 90, h: 230, walkX: 1180, act: actStairs },
      { id: 'garden', label: 'Garden door', x: 330, y: 300, w: 90, h: 260, walkX: 375, act: () => { state.scene = SCENE_GARDEN; state.noraX = 180; state.noraTarget = null; state.walking = false; } },
    ],
    [SCENE_GARDEN]: [
      { id: 'nest', label: 'Magpie\'s nest', x: 950, y: 60, w: 190, h: 140, walkX: 1000, act: actNest, use: useItemOn },
      { id: 'fountain', label: 'Fountain', x: 480, y: 380, w: 200, h: 130, walkX: 580, act: actFountain },
      { id: 'shed', label: 'Potting shed', x: 90, y: 260, w: 150, h: 200, walkX: 170, act: actShed },
      { id: 'gate', label: 'Back to the workshop', x: 1180, y: 380, w: 90, h: 180, walkX: 1180, act: () => { state.scene = SCENE_WORKSHOP; state.noraX = 1060; state.noraTarget = null; state.walking = false; } },
    ],
    [SCENE_ATTIC]: [
      { id: 'atticbox', label: 'Music box', x: 560, y: 300, w: 170, h: 150, walkX: 620, act: actAtticBox, use: useItemOn },
      { id: 'atticwindow', label: 'Attic window', x: 880, y: 80, w: 220, h: 220, walkX: 950, act: actAtticWindow },
      { id: 'lantern', label: 'Paper lantern', x: 1120, y: 300, w: 90, h: 110, walkX: 1130, act: actLantern },
      { id: 'stairsdown', label: 'Stairs down', x: 90, y: 330, w: 90, h: 230, walkX: 130, act: () => { state.scene = SCENE_WORKSHOP; state.noraX = 1150; state.noraTarget = null; state.walking = false; } },
    ],
  };

  function hotspots() {
    return HOTSPOTS[state.scene];
  }

  function hotspotAt(x, y) {
    for (const h of hotspots()) {
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  // ---- clicking ----

  function clickAt(x, y) {
    state.clicks += 1;
    if (dialogueOpen()) {
      advanceDialogue();
      return { kind: 'dialogue' };
    }
    if (state.flags.won) return { kind: 'won' };
    const hotspot = hotspotAt(x, y);
    if (hotspot) {
      const item = state.selected;
      state.pendingAction = { hotspot, item };
      state.noraTarget = hotspot.walkX;
      state.walking = true;
      return { kind: 'walk', to: hotspot.walkX };
    }
    // Clicking empty floor: just walk there.
    state.pendingAction = null;
    state.noraTarget = Math.max(40, Math.min(1240, x));
    state.walking = true;
    return { kind: 'walk', to: state.noraTarget };
  }

  function arrive() {
    const pending = state.pendingAction;
    state.pendingAction = null;
    if (!pending) return;
    const { hotspot, item } = pending;
    if (item && hotspot.use) hotspot.use(item, hotspot.id);
    else hotspot.act();
  }

  function update(dt) {
    if (!state.walking || state.noraTarget === null) return;
    const dx = state.noraTarget - state.noraX;
    const step = 260 * dt;
    if (Math.abs(dx) <= step) {
      state.noraX = state.noraTarget;
      state.noraTarget = null;
      state.walking = false;
      arrive();
    } else {
      state.noraX += Math.sign(dx) * step;
      state.noraFacing = Math.sign(dx);
    }
  }

  function start() {
    state.startedAt = Date.now();
    sayMany('Nora', [
      'The Winter Festival begins tonight — and Grandfather\'s music box is still silent.',
      'Gear, key, and song. I can finish it. I have to.',
    ]);
  }

  function reset() {
    const fresh = createGame().state;
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
  }

  return {
    state, say, sayMany, has, give, take, dialogueOpen, currentLine, advanceDialogue,
    hotspots, hotspotAt, clickAt, update, start, reset,
  };
}
