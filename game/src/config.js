// Golden Hour Garden — tuning, crops and seasons, all in one place.
// An original game: every crop, name, colour and rule was invented for this garden.
export const CANVAS = { width: 1280, height: 720 };
export const FRAME = 1 / 60;
export const BEST_KEY = 'golden-hour-garden-best';
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  {
    id: 'spring', name: 'Spring', tag: 'SPR', favourite: 'radish', growth: 1,
    rain: 0.16, skyTop: '#a8d8f0', skyBottom: '#e6f5d8', ground: '#79b264',
    note: 'Soft rain, quick sprouts.',
  },
  {
    id: 'summer', name: 'Summer', tag: 'SUM', favourite: 'sunflower', growth: 1,
    rain: 0.06, skyTop: '#ffd98a', skyBottom: '#fff3cf', ground: '#6fb054',
    note: 'Hot sun — the soil dries fast.',
  },
  {
    id: 'autumn', name: 'Autumn', tag: 'AUT', favourite: 'pumpkin', growth: 1,
    rain: 0.12, skyTop: '#ffc98a', skyBottom: '#ffedc8', ground: '#b98a4a',
    note: 'Crisp air, pumpkins swell.',
  },
  {
    id: 'winter', name: 'Winter', tag: 'WIN', favourite: 'carrot', growth: 0.5,
    rain: 0.10, skyTop: '#cdd9e8', skyBottom: '#eef3f8', ground: '#93a7ba',
    note: 'Cold soil — everything grows slowly.',
  },
];
export const YEAR_DAYS = SEASONS.length * DAYS_PER_SEASON;
export const FESTIVAL_GOAL = 1200;
export const OPENING_COINS = 30;
export const OPENING_SEEDS = { radish: 6, carrot: 4, tomato: 3, sunflower: 3, pumpkin: 1 };
export const OPENING_COMPOST = 1;
export const BEDS = 4;
export const SLOTS_PER_BED = 6;
export const PLOT_TOTAL = BEDS * SLOTS_PER_BED;
export const THIRST_LIMIT = 3;
export const BUG_NIGHTLY = 0.22;
export const COMPOST_PRICE = 8;
export const MAX_WET = 2;

/** Crops keyed by id. days = watered days to ripen; favourite season sells at +50%. */
export const CROPS = {
  radish: {
    id: 'radish', name: 'Sunny Radish', days: 2, seed: 4, sell: 6, season: 'Spring',
    leaf: '#3f9e4d', fruit: '#e2455a', stem: '#57b368', hint: 'Fast and cheerful.',
  },
  carrot: {
    id: 'carrot', name: 'Moon Carrot', days: 3, seed: 6, sell: 10, season: 'Winter',
    leaf: '#2f8f3e', fruit: '#ff8c2e', stem: '#4da34d', hint: 'Sweet after frost.',
  },
  tomato: {
    id: 'tomato', name: 'Ruby Tomato', days: 4, seed: 10, sell: 16, season: 'Summer',
    leaf: '#2e7d32', fruit: '#d92626', stem: '#388e3c', hint: 'Slow vine, rich payoff.',
  },
  sunflower: {
    id: 'sunflower', name: 'Star Sunflower', days: 5, seed: 12, sell: 20, season: 'Summer',
    leaf: '#3d8b40', fruit: '#ffc81e', stem: '#4c9a3f', hint: 'Turns to follow the sun.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Golden Pumpkin', days: 6, seed: 15, sell: 28, season: 'Autumn',
    leaf: '#2e7d32', fruit: '#ff7f11', stem: '#3f9142', hint: 'The autumn showpiece.',
  },
};
export const CROP_ORDER = ['radish', 'carrot', 'tomato', 'sunflower', 'pumpkin'];
export const CROP_LIST = CROP_ORDER.map((id) => CROPS[id]);

/** The four things a gardener can hold: sow, soak, pick, or spread compost. */
export const TOOLS = { SOW: 'sow', SOAK: 'soak', PICK: 'pick', FEED: 'feed' };

/** Layout of the page in canvas pixels. */
export const GEOMETRY = {
  hud: 64,
  sideX: 12,
  sideW: 216,
  gardenX: 244,
  gardenY: 80,
  gardenW: 1024,
  gardenH: 576,
  bedGap: 12,
  slotGap: 10,
  footY: 664,
};
