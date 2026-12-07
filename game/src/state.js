// The game's rules and state, with no drawing and no browser in it: three rooms, the
// spots in each, the dialogue lines, the pocket and the puzzle chain that finishes
// Grandfather's music box. A tap is resolved here; the painter only shows the result.
//
// The story: Nora, apprentice clockmaker of Bellwick, must finish her late grandfather's
// music box before the Winter Festival. The box needs a brass cog and a winding key, and
// its song — the sheet music — before it will play again. Pip, a magpie who collects
// shiny things, has the key.

export const COG = 'cog';
export const PEARL = 'pearl';
export const WINDER = 'winder';
export const SCORE = 'score';
export const LAMP = 'lamp';

export const CATALOG = {
  [COG]: { label: 'Brass gear', note: 'A small brass gear, still warm from the drawer.' },
  [PEARL]: { label: 'Shiny button', note: 'A mother-of-pearl button. It catches every light in the room.' },
  [WINDER]: { label: 'Winding key', note: 'A brass winding key, sized for the music box.' },
  [SCORE]: { label: 'Sheet music', note: '"The Winter Melody", in Grandfather\'s own hand.' },
  [LAMP]: { label: 'Paper lantern', note: 'A festival lantern, warm and waiting to be lit.' },
};

export const WORKSHOP = 'workshop';
export const GARDEN = 'garden';
export const ATTIC = 'attic';

const OPENING_GOAL = 'Finish Grandfather\'s music box before the Winter Festival.';
const WALK_SPEED = 260;
const WALK_MIN = 40;
const WALK_MAX = 1240;

/**
 * A spot: a rectangle in the 1280x720 field (as [x, y, w, h]), a label, the x Nora
 * walks to before acting, and — for doors and stairs — the room it leads to and the x
 * she appears at there. `to` is absent for spots that act where they stand.
 */
const SPOT_TABLE = {
  [WORKSHOP]: [
    { id: 'musicbox', label: 'Music box', rect: [880, 300, 170, 150], walk: 900 },
    { id: 'drawer', label: 'Workbench drawer', rect: [120, 380, 220, 110], walk: 230 },
    { id: 'coat', label: 'Grandfather\'s coat', rect: [60, 180, 90, 200], walk: 130 },
    { id: 'clocks', label: 'Wall of clocks', rect: [420, 90, 280, 150], walk: 560 },
    { id: 'pip', label: 'Pip the magpie', rect: [1080, 150, 130, 160], walk: 1060 },
    { id: 'window', label: 'Window', rect: [700, 100, 130, 170], walk: 760 },
    { id: 'stairs', label: 'Stairs to the attic', rect: [1180, 330, 90, 230], walk: 1180, to: ATTIC, atX: 300 },
    { id: 'garden', label: 'Garden door', rect: [330, 300, 90, 260], walk: 375, to: GARDEN, atX: 180 },
  ],
  [GARDEN]: [
    { id: 'nest', label: 'Magpie\'s nest', rect: [950, 60, 190, 140], walk: 1000 },
    { id: 'fountain', label: 'Fountain', rect: [480, 380, 200, 130], walk: 580 },
    { id: 'shed', label: 'Potting shed', rect: [90, 260, 150, 200], walk: 170 },
    { id: 'gate', label: 'Back to the workshop', rect: [1180, 380, 90, 180], walk: 1180, to: WORKSHOP, atX: 1060 },
  ],
  [ATTIC]: [
    { id: 'atticbox', label: 'Music box', rect: [560, 300, 170, 150], walk: 620 },
    { id: 'atticwindow', label: 'Attic window', rect: [880, 80, 220, 220], walk: 950 },
    { id: 'lantern', label: 'Paper lantern', rect: [1120, 300, 90, 110], walk: 1130 },
    { id: 'stairsdown', label: 'Stairs down', rect: [90, 330, 90, 230], walk: 130, to: WORKSHOP, atX: 1150 },
  ],
};

// ---- what each spot says or does when Nora reaches it ----

function visitMusicBox(w) {
  const p = w.progress;
  if (!p.fitted) {
    w.talkAll('Nora', [
      'Grandfather\'s music box. Silent for a year now.',
      'A brass gear is missing from its works — and there is no winding key.',
    ]);
    w.setGoal('Find a brass gear for the music box.');
  } else if (!p.wound) {
    w.talk('Nora', 'The gear is in. Now it needs its winding key before it will turn.');
    w.setGoal('Find the winding key for the music box.');
  } else if (!p.ready) {
    w.talk('Nora', 'It is wound, but the melody is gone. It needs its song — the sheet music.');
    w.setGoal('Find the sheet music for the melody.');
  } else {
    w.talk('Nora', 'The box is ready. Upstairs, by the attic window — that is where Grandfather always played it.');
    w.setGoal('Take the music box up to the attic and play it.');
  }
}

function visitDrawer(w) {
  const p = w.progress;
  if (!p.drawer) {
    p.drawer = true;
    w.talk('Nora', 'Grandfather\'s workbench drawer. Tools, springs… and yes — a brass gear, and the sheet music underneath it.');
    return;
  }
  if (!p.cog) {
    p.cog = true;
    w.giveItem(COG);
    w.talk('Nora', 'A brass gear. It fits the music box exactly — I can feel it.');
    w.setGoal('Put the brass gear into the music box.');
    return;
  }
  if (!p.score) {
    p.score = true;
    w.giveItem(SCORE);
    w.talk('Nora', '"The Winter Melody", in Grandfather\'s own hand. I thought this was lost.');
    w.setGoal('The music box still needs its winding key.');
    return;
  }
  w.talk('Nora', 'Only dust and old springs left in the drawer now.');
}

function visitCoat(w) {
  if (!w.progress.pearl) {
    w.progress.pearl = true;
    w.giveItem(PEARL);
    w.talk('Nora', 'A mother-of-pearl button from Grandfather\'s old coat. Shiny. Pip will love this.');
    w.setGoal('Pip the magpie loves shiny things. Perhaps a trade?');
  } else {
    w.talk('Nora', 'Grandfather\'s coat. It still smells faintly of oil and winter apples.');
  }
}

function visitClocks(w) {
  w.talkAll('Nora', [
    'A wall of clocks — cuckoos, regulators, one that chimes the hour in three voices.',
    'Grandfather built or mended every one. "A clock is a promise," he used to say.',
  ]);
}

function visitPip(w) {
  const p = w.progress;
  if (!p.metPip) {
    p.metPip = true;
    w.talkAll('Pip', [
      'Shiny! Shiny! Pretty little clockmaker, what have you got for Pip?',
      'I have a key. A small brass key. But Pip does not trade for nothing!',
    ]);
    w.setGoal('Pip has the winding key. He wants something shiny.');
  } else if (!p.winder) {
    w.talk('Pip', 'Something shiny, and the key is yours! Pip keeps his promises. Mostly.');
  } else {
    w.talk('Pip', 'The key is yours now! Play the song, little clockmaker — Pip will listen from the roof!');
  }
}

function visitWindow(w) {
  w.talk('Nora', 'Dusk over Bellwick. The festival lanterns are going up in the square — I should hurry.');
}

function visitNest(w) {
  if (!w.progress.winder) {
    w.talk('Nora', 'Pip\'s nest, high in the old apple tree. Something brass glints among the twigs… that must be the key.');
    w.setGoal('The winding key is in Pip\'s nest. He only trades for something shiny.');
  } else {
    w.talk('Nora', 'Twigs, a blue ribbon, and one very proud magpie\'s collection.');
  }
}

function visitFountain(w) {
  w.talk('Nora', 'The garden fountain. Grandfather once lost a whole set of clock hands in there. He never did find them.');
}

function visitShed(w) {
  w.talk('Nora', 'The potting shed. Rakes, seed packets, and a bicycle with no wheels. Nothing I need.');
}

function visitAtticBox(w) {
  const p = w.progress;
  if (!p.ready) {
    w.talk('Nora', 'Not yet. The box must be whole first — gear, key, and its song.');
    return;
  }
  p.done = true;
  w.endedAt = Date.now();
  w.talkAll('Nora', [
    'There it is… "The Winter Melody".',
    'Grandfather, can you hear it? The whole town can.',
  ]);
  w.setGoal('The melody returns to Bellwick.');
}

function visitAtticWindow(w) {
  w.talk('Nora', 'Below, the festival lanterns are lit. Soon they will hear the music box — if I can finish it.');
}

function visitLantern(w) {
  if (!w.progress.lamp) {
    w.progress.lamp = true;
    w.giveItem(LAMP);
    w.talk('Nora', 'A paper lantern Grandfather left on the sill. For the festival — for tonight, when the music plays.');
  } else {
    w.talk('Nora', 'The windowsill is empty now, but the town below glows with lanterns.');
  }
}

const VISITS = {
  musicbox: visitMusicBox,
  drawer: visitDrawer,
  coat: visitCoat,
  clocks: visitClocks,
  pip: visitPip,
  window: visitWindow,
  nest: visitNest,
  fountain: visitFountain,
  shed: visitShed,
  atticbox: visitAtticBox,
  atticwindow: visitAtticWindow,
  lantern: visitLantern,
};

// ---- using a pocket item on a spot: one rule per working combination ----

const USE_RULES = [
  {
    item: COG,
    spots: ['musicbox'],
    ready: (p) => !p.fitted,
    run(w) {
      w.progress.fitted = true;
      w.dropItem(COG);
      w.talkAll('Nora', [
        'The gear slides home with a soft click. The works turn freely again.',
        'Now the box needs its winding key.',
      ]);
      w.setGoal('Find the winding key for the music box.');
    },
  },
  {
    item: WINDER,
    spots: ['musicbox'],
    ready: (p) => p.fitted && !p.wound,
    run(w) {
      w.progress.wound = true;
      w.talkAll('Nora', [
        'The key turns… the spring catches… the lid lifts on its own! I slip the key back into my pocket.',
        'But no melody comes. The box has forgotten its song.',
      ]);
      w.setGoal('The music box needs its sheet music.');
    },
  },
  {
    item: SCORE,
    spots: ['musicbox'],
    ready: (p) => p.wound && !p.ready,
    run(w) {
      w.progress.ready = true;
      w.dropItem(SCORE);
      w.talkAll('Nora', [
        'I set "The Winter Melody" on the stand. The pins find the notes one by one.',
        'It is ready. Upstairs — by the attic window, where Grandfather always played it.',
      ]);
      w.setGoal('Take the music box up to the attic and play it.');
    },
  },
  {
    item: PEARL,
    spots: ['pip', 'nest'],
    ready: (p) => !p.winder,
    run(w) {
      w.progress.winder = true;
      w.dropItem(PEARL);
      w.giveItem(WINDER);
      w.talkAll('Pip', [
        'SHINY! Oh, Pip loves it! A deal is a deal, little clockmaker!',
        'The brass key is yours. Play something pretty with it!',
      ]);
      w.setGoal('Use the winding key on the music box.');
    },
  },
];

const WRONG_USE = {
  [COG]: 'That gear belongs in the music box, nowhere else.',
  [PEARL]: 'That is for Pip — magpies cannot resist shiny things.',
  [WINDER]: 'The key only fits the music box.',
  [SCORE]: 'The sheet music belongs with the music box.',
  [LAMP]: 'The lantern is for the festival night, not for this.',
};

export class World {
  constructor() {
    this.setup();
  }

  setup() {
    this.room = WORKSHOP;
    this.heroX = 640;
    this.heroGoal = null;
    this.heroDir = 1;
    this.moving = false;
    this.pocket = [];
    this.chosen = null;
    this.progress = {
      drawer: false,
      cog: false,
      score: false,
      pearl: false,
      metPip: false,
      winder: false,
      fitted: false,
      wound: false,
      ready: false,
      lamp: false,
      done: false,
    };
    this.lines = [];
    this.lineAt = 0;
    this.goal = OPENING_GOAL;
    this.taps = 0;
    this.beganAt = 0;
    this.endedAt = 0;
    this.queued = null;
  }

  talk(who, text) {
    this.lines.push({ who, text });
  }

  talkAll(who, texts) {
    for (const text of texts) this.talk(who, text);
  }

  setGoal(text) {
    this.goal = text;
  }

  hasItem(item) {
    return this.pocket.includes(item);
  }

  giveItem(item) {
    if (!this.hasItem(item)) this.pocket.push(item);
  }

  dropItem(item) {
    const at = this.pocket.indexOf(item);
    if (at !== -1) this.pocket.splice(at, 1);
    if (this.chosen === item) this.chosen = null;
  }

  lineOpen() {
    return this.lineAt < this.lines.length;
  }

  lineNow() {
    return this.lineOpen() ? this.lines[this.lineAt] : null;
  }

  nextLine() {
    if (this.lineOpen()) this.lineAt += 1;
    if (!this.lineOpen()) {
      this.lines = [];
      this.lineAt = 0;
    }
  }

  spotsHere() {
    return SPOT_TABLE[this.room];
  }

  spotAt(x, y) {
    for (const spot of this.spotsHere()) {
      const r = spot.rect;
      if (x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]) return spot;
    }
    return null;
  }

  moveTo(room, x) {
    this.room = room;
    this.heroX = x;
    this.heroGoal = null;
    this.moving = false;
  }

  onVisit(spot) {
    if (spot.to) {
      this.moveTo(spot.to, spot.atX);
      if (spot.id === 'stairs' && !this.progress.ready) {
        this.talk('Nora', 'The attic. Grandfather always played the music box here, by the window, so the whole town could hear it.');
      }
      return;
    }
    const visit = VISITS[spot.id];
    if (visit) visit(this);
  }

  onUse(item, spotId) {
    const target = spotId === 'atticbox' ? 'musicbox' : spotId;
    for (const rule of USE_RULES) {
      if (rule.item === item && rule.spots.includes(target) && rule.ready(this.progress)) {
        rule.run(this);
        return true;
      }
    }
    this.talk('Nora', WRONG_USE[item] ?? 'That does not work here.');
    return true;
  }

  tap(x, y) {
    this.taps += 1;
    if (this.lineOpen()) {
      this.nextLine();
      return { kind: 'talk' };
    }
    if (this.progress.done) return { kind: 'done' };
    const spot = this.spotAt(x, y);
    if (spot) {
      this.queued = { spot, item: this.chosen };
      this.heroGoal = spot.walk;
      this.moving = true;
      return { kind: 'walk', to: spot.walk };
    }
    // Tapping empty floor: just walk there.
    this.queued = null;
    this.heroGoal = Math.max(WALK_MIN, Math.min(WALK_MAX, x));
    this.moving = true;
    return { kind: 'walk', to: this.heroGoal };
  }

  arrive() {
    const pending = this.queued;
    this.queued = null;
    if (!pending) return;
    if (pending.item) this.onUse(pending.item, pending.spot.id);
    else this.onVisit(pending.spot);
  }

  tick(dt) {
    if (!this.moving || this.heroGoal === null) return;
    const gap = this.heroGoal - this.heroX;
    const step = WALK_SPEED * dt;
    if (Math.abs(gap) <= step) {
      this.heroX = this.heroGoal;
      this.heroGoal = null;
      this.moving = false;
      this.arrive();
    } else {
      this.heroX += Math.sign(gap) * step;
      this.heroDir = Math.sign(gap);
    }
  }

  begin() {
    this.beganAt = Date.now();
    this.talkAll('Nora', [
      'The Winter Festival begins tonight — and Grandfather\'s music box is still silent.',
      'Gear, key, and song. I can finish it. I have to.',
    ]);
  }

  restart() {
    this.setup();
  }
}

export function createWorld() {
  return new World();
}
