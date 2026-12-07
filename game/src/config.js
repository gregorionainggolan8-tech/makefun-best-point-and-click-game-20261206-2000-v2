// Every tuning number and colour for The Clockmaker's Last Melody, in one place.
//
// The playfield is a fixed 1280 by 720 logical area. The painter scales it to fit the
// window, so nothing below depends on the size of the screen the game runs on.

export const STAGE_W = 1280;
export const STAGE_H = 720;
export const FLOOR_Y = 560;

export const HERO_SCALE = 1.35;

export const INK = '#171019';
export const WALL = '#4a3226';
export const WALL_DARK = '#3a271d';
export const FLOOR = '#6b4a2f';
export const FLOOR_DARK = '#54371f';
export const WOOD = '#7a5230';
export const WOOD_DARK = '#5d3d22';
export const BRASS = '#d9a441';
export const BRASS_LIGHT = '#f2c94c';
export const COPPER = '#b06a3b';
export const CREAM = '#f5e9d0';
export const TEXT = '#f5e9d0';
export const FADED = '#c9b18c';
export const TEAL = '#2e7f7a';
export const TEAL_DARK = '#1f5a56';
export const ROSE = '#c96a7a';
export const DUSK_TOP = '#2b2350';
export const DUSK_LOW = '#7a4a6e';
export const NIGHT_TOP = '#141233';
export const STAR = '#ffe9a8';
export const PANEL = '#241a20';
export const PANEL_EDGE = '#d9a441';
export const TALK_BG = '#241a20';
export const POCKET_BG = '#1d141b';
export const MAGPIE = '#1c1c26';
export const MAGPIE_PALE = '#f2f0e8';
export const MAGPIE_BLUE = '#3b6ea5';
export const LEAF = '#3f6b3a';
export const LEAF_DARK = '#2c4d2a';
export const STONE = '#8d8578';

export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Local-storage key for the best (fewest-taps) finish. */
export const BEST_TAPS_KEY = 'clockmakers-melody.best-clicks';
