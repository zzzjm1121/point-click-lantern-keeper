// Every tuning number, colour and line of text in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the size of the screen it is played on.

export const FIELD = { width: 1280, height: 720, floorY: 590 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const MAREN = {
  width: 56,
  height: 110,
  speed: 380,
  startX: 300,
};

export const PALETTE = {
  seaDeep: '#16283e',
  wall: '#4a3226',
  wallDark: '#3a271d',
  floor: '#5d4128',
  floorDark: '#4a331f',
  wood: '#6b4a2f',
  woodDark: '#4a2f1d',
  woodLight: '#8a6238',
  brass: '#d9a441',
  brassDark: '#a67c2e',
  paper: '#e8dcc0',
  ink: '#3a2a1a',
  lanternGlow: '#ffc46b',
  flame: '#ffdf8a',
  text: '#f4ead6',
  muted: '#c9b892',
  dialogueBg: 'rgba(24, 16, 10, 0.88)',
  dialogueBorder: '#8a6238',
  inventoryBg: 'rgba(30, 20, 12, 0.92)',
  slotBg: '#241812',
  slotBorder: '#6b4a2f',
  hotspotGlow: 'rgba(255, 196, 107, 0.55)',
  title: '#ffd98a',
  danger: '#e5534b',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (fewest clicks to light the lamp) is kept between visits (this browser only). */
export const BEST_KEY = 'lantern-keeper.best-clicks';

/** The tide chart's secret, and the line that gives it away. */
export const TIDE_BELLS = 3;

export const TEXT = {
  title: "The Lantern Keeper's Last Night",
  subtitle: 'A point-and-click tale of one lamp, one cat, and the sea',
  clickToBegin: 'Click to begin',
  intro:
    'Maren: "Forty years I kept this light. Tonight is my last night — and the lamp has gone out."',
  hintStart: 'Hint: click things to walk to them. The lamp is out — find oil, a wick, and a light.',
  winTitle: 'The Light Is Lit',
  winLine:
    'Maren: "There she burns. The sea will find its way home tonight — and so will I."',
  winSub: 'Click to play again',
};

// Hotspot ids, in the order the story wants them noticed.
export const HOTSPOT_LANTERN = 'lantern';
export const HOTSPOT_CHART = 'chart';
export const HOTSPOT_CHEST = 'chest';
export const HOTSPOT_DOOR = 'door';
export const HOTSPOT_CAT = 'cat';
export const HOTSPOT_OILCAN = 'oilcan';
export const HOTSPOT_MATCHES = 'matches';
export const HOTSPOT_WINDOW = 'window';
export const HOTSPOT_FLINT = 'flint';

// Inventory item ids.
export const ITEM_KEY = 'brass-key';
export const ITEM_LETTER = 'letter';
export const ITEM_OILCAN = 'oil-can';
export const ITEM_MATCHES = 'matches';
export const ITEM_WICK = 'wick';
export const ITEM_FISH = 'fish';
export const ITEM_FLINT = 'flint';
