// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, floorY: 560 };

export const NORA = {
  width: 46,
  height: 118,
  walkSpeed: 260,
  startX: 640,
};

export const PALETTE = {
  backdrop: '#171019',
  wall: '#4a3226',
  wallDark: '#3a271d',
  floor: '#6b4a2f',
  floorDark: '#54371f',
  wood: '#7a5230',
  woodDark: '#5d3d22',
  brass: '#d9a441',
  brassLight: '#f2c94c',
  copper: '#b06a3b',
  cream: '#f5e9d0',
  text: '#f5e9d0',
  muted: '#c9b18c',
  teal: '#2e7f7a',
  tealDark: '#1f5a56',
  rose: '#c96a7a',
  duskSky: '#2b2350',
  duskSkyLow: '#7a4a6e',
  nightSky: '#141233',
  star: '#ffe9a8',
  panel: '#241a20',
  panelEdge: '#d9a441',
  dialogue: '#241a20',
  inventory: '#1d141b',
  magpieBlack: '#1c1c26',
  magpieWhite: '#f2f0e8',
  magpieBlue: '#3b6ea5',
  leaf: '#3f6b3a',
  leafDark: '#2c4d2a',
  stone: '#8d8578',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Local-storage key for the best (fewest-clicks) finish. */
export const BEST_KEY = 'clockmakers-melody.best-clicks';
