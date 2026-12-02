// The screenshot scenes behind ?shot=title|planting|harvest|victory. Each one plays
// the real rules forward from a fresh garden with a fixed scripted gardener —
// sow, soak, feed, pick, sleep — so the frame is what a short game really looks
// like, and the same seed always gives the same frame.
import { CROP_LIST, SLOTS_PER_BED, TOOLS, YEAR_DAYS } from './config.js';
import { GARDEN } from './render.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './world.js';

/** The gardener's favourite crop for the season the garden is in. */
function favouriteNow(garden) {
  return garden.seasonNow().favourite;
}

function pickRipe(garden) {
  const g = garden.state;
  for (let i = 0; i < g.beds.length; i += 1) {
    if (garden.ripe(g.beds[i])) garden.pickPlot(i);
  }
}

function tendBeds(garden) {
  const g = garden.state;
  for (let i = 0; i < g.beds.length; i += 1) {
    if (g.beds[i].bug) garden.chaseBug(i);
  }
  const favourite = favouriteNow(garden);
  for (let i = 0; i < g.beds.length; i += 1) {
    if (g.beds[i].seed !== null) continue;
    // Sow the season's favourite when seeds allow, else whatever is on the shelf.
    let pick = favourite;
    if (g.seeds[pick] <= 0) {
      pick = CROP_LIST.find((c) => g.seeds[c.id] > 0)?.id ?? null;
    }
    if (pick === null) continue;
    g.chosen = pick;
    garden.sowPlot(i);
  }
  // Compost goes on the slowest crops, where one extra step is worth the most.
  for (let i = 0; i < g.beds.length; i += 1) {
    const plot = g.beds[i];
    if (plot.seed === null || plot.fed) continue;
    if ((plot.seed === 'pumpkin' || plot.seed === 'sunflower') && g.compost > 0) {
      garden.feedPlot(i);
    }
  }
  for (let i = 0; i < g.beds.length; i += 1) {
    if (g.beds[i].seed !== null) garden.soakPlot(i);
  }
}

function stockUp(garden) {
  const g = garden.state;
  const favourite = favouriteNow(garden);
  while (g.coins > 30 && g.seeds[favourite] < 6) {
    if (!garden.buySeed(favourite)) break;
  }
  while (g.coins > 40 && g.compost < 2) {
    if (!garden.buyCompost()) break;
  }
}

/** Play `days` mornings of gardening: pick, tend, stock up, sleep. */
function playMornings(garden, days) {
  for (let d = 0; d < days; d += 1) {
    if (garden.state.screen !== SCREEN_PLAY) break;
    pickRipe(garden);
    tendBeds(garden);
    stockUp(garden);
    const night = garden.sleep();
    if (night.over) break;
  }
}

/** A mixed garden for the title screen: every stage on show at once. */
function dressTitle(garden) {
  const g = garden.state;
  const plan = [
    ['radish', 1.0, 1], ['carrot', 0.5, 1], ['tomato', 0.75, 1],
    ['sunflower', 0.35, 0], ['pumpkin', 0.9, 1], ['radish', 0.6, 1],
    ['tomato', 0.25, 0], ['carrot', 0.0, 0], ['sunflower', 0.45, 1],
    ['radish', 1.0, 1], ['pumpkin', 0.2, 0], ['tomato', 1.0, 1],
    ['carrot', 0.8, 1], ['sunflower', 0.55, 1], ['pumpkin', 0.7, 0],
    ['tomato', 1.0, 1], ['radish', 0.5, 1], ['carrot', 0.15, 0],
    ['sunflower', 0.9, 1], ['pumpkin', 0.65, 1], ['radish', 0.7, 0],
    ['carrot', 0.85, 1], ['tomato', 0.7, 1], ['sunflower', 0.4, 1],
  ];
  plan.forEach(([seed, growth, wet], i) => {
    const plot = g.beds[i];
    plot.seed = seed;
    plot.growth = growth;
    plot.wet = wet;
    plot.thirst = 0;
    plot.bug = false;
    plot.fed = false;
  });
  g.beds[7].bug = true;
  g.beds[13].fed = true;
  g.coins = 86;
  g.earned = 54;
  g.picked = 9;
  g.basket = { radish: 4, carrot: 2, tomato: 2, pumpkin: 0, sunflower: 1 };
  g.tool = TOOLS.SOAK;
  g.chosen = 'tomato';
  const r = garden.slotRect(1, 2, GARDEN);
  g.pointer = { x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true, hover: 8 };
  g.message = 'A garden in full swing — every bed growing.';
}

function restPointer(garden, bed, slot) {
  const r = garden.slotRect(bed, slot, GARDEN);
  garden.state.pointer = {
    x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true, hover: bed * SLOTS_PER_BED + slot,
  };
}

/**
 * Set `garden` to the named scene and return the screen to draw over it.
 * Unknown names stage the title.
 */
export function stageScene(name, garden) {
  garden.restart();
  if (name === 'planting') {
    garden.begin();
    playMornings(garden, 4);
    pickRipe(garden);
    tendBeds(garden);
    stockUp(garden);
    garden.state.tool = TOOLS.SOAK;
    restPointer(garden, 0, 1);
    garden.state.message = 'Day 5 of Spring — watered beds, sprouts everywhere.';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'harvest') {
    garden.begin();
    playMornings(garden, 10);
    // One last push of quick radishes, watered two mornings running, so the shot
    // catches them ripe and glowing.
    pickRipe(garden);
    while (garden.state.seeds.radish < 6 && garden.state.coins > 12) garden.buySeed('radish');
    garden.state.chosen = 'radish';
    for (let i = 0; i < garden.state.beds.length; i += 1) {
      if (garden.state.beds[i].seed === null) garden.sowPlot(i);
    }
    for (let i = 0; i < garden.state.beds.length; i += 1) garden.soakPlot(i);
    garden.sleep();
    for (let i = 0; i < garden.state.beds.length; i += 1) garden.soakPlot(i);
    garden.sleep();
    garden.state.tool = TOOLS.PICK;
    // Point the basket at a ripe bed if there is one, else any planted bed.
    const ripe = garden.state.beds.findIndex((p) => garden.ripe(p));
    const target = ripe >= 0 ? ripe : garden.state.beds.findIndex((p) => p.seed !== null);
    if (target >= 0) restPointer(garden, Math.floor(target / 6), target % 6);
    garden.state.message = 'Summer harvest — ripe crops glow gold. Click to pick!';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'victory') {
    garden.begin();
    playMornings(garden, YEAR_DAYS);
    // The scripted gardener plays the real rules to the end; the screen it earned
    // is the screen the shot shows.
    return { screen: garden.state.screen };
  }
  dressTitle(garden);
  return { screen: SCREEN_TITLE };
}
