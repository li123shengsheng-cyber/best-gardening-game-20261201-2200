// The garden itself: beds, wet soil, compost, bugs, rain and the turning year.
// Every click and every night goes through here, so a scripted gardener plays by
// exactly the same rules as a human one.
import {
  BEDS, BUG_NIGHTLY, COMPOST_PRICE, CROPS, CROP_LIST, FESTIVAL_GOAL, MAX_WET,
  OPENING_COMPOST, OPENING_COINS, OPENING_SEEDS, PLOT_TOTAL, SEASONS,
  DAYS_PER_SEASON, SLOTS_PER_BED, THIRST_LIMIT, TOOLS, YEAR_DAYS,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WON = 'won';
export const SCREEN_OVER = 'over';

function barePlot() {
  return { seed: null, growth: 0, wet: 0, thirst: 0, bug: false, fed: false, glow: 0 };
}

function freshGarden() {
  return {
    screen: SCREEN_TITLE,
    coins: OPENING_COINS,
    day: 1,
    seeds: { ...OPENING_SEEDS },
    compost: OPENING_COMPOST,
    basket: Object.fromEntries(CROP_LIST.map((c) => [c.id, 0])),
    earned: 0,
    spent: 0,
    picked: 0,
    wilted: 0,
    bugsChased: 0,
    beds: Array.from({ length: PLOT_TOTAL }, barePlot),
    tool: TOOLS.SOW,
    chosen: 'radish',
    pointer: { x: 640, y: 360, inside: false, hover: -1 },
    weather: 'clear',
    overnight: '',
    message: 'Welcome to Golden Hour Garden!',
    journal: [],
    best: 0,
    muted: false,
  };
}

/** Open a new garden whose nights are decided by `rng`. */
export function openGarden(rng) {
  const g = freshGarden();

  function seasonAt(day) {
    return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
  }
  function seasonNow() {
    return seasonAt(g.day);
  }
  function seasonNumber() {
    return Math.min(SEASONS.length - 1, Math.floor((g.day - 1) / DAYS_PER_SEASON));
  }
  function dayOfSeason() {
    if (g.day > YEAR_DAYS) return DAYS_PER_SEASON;
    return ((g.day - 1) % DAYS_PER_SEASON) + 1;
  }
  function nextSeason() {
    return SEASONS[Math.min(SEASONS.length - 1, seasonNumber() + 1)];
  }
  function ripe(plot) {
    return plot.seed !== null && plot.growth >= 1;
  }
  function stageOf(plot) {
    if (plot.seed === null) return -1;
    if (plot.growth >= 1) return 4;
    return Math.min(3, Math.floor(plot.growth * 4));
  }
  function inSeason(crop) {
    return crop.season === seasonNow().name;
  }
  function priceOf(crop) {
    return Math.round(crop.sell * (inSeason(crop) ? 1.5 : 1));
  }
  function note(text) {
    g.message = text;
  }

  function sowPlot(i) {
    const plot = g.beds[i];
    if (!plot || plot.seed !== null) return { ok: false };
    const crop = CROPS[g.chosen];
    if (g.seeds[crop.id] <= 0) {
      note(`Out of ${crop.name} seeds — buy more from the seed shelf.`);
      return { ok: false };
    }
    g.seeds[crop.id] -= 1;
    plot.seed = crop.id;
    plot.growth = 0;
    plot.wet = 0;
    plot.thirst = 0;
    plot.bug = false;
    plot.fed = false;
    note(`Planted ${crop.name}. Keep it watered!`);
    return { ok: true, kind: 'planted' };
  }

  function soakPlot(i) {
    const plot = g.beds[i];
    if (!plot || plot.seed === null) return { ok: false };
    if (plot.wet >= MAX_WET) {
      note('That soil is soaked already.');
      return { ok: false };
    }
    plot.wet += 1;
    plot.thirst = 0;
    note('Watered! Moisture carries into tomorrow.');
    return { ok: true, kind: 'watered' };
  }

  function feedPlot(i) {
    const plot = g.beds[i];
    if (!plot || plot.seed === null) return { ok: false };
    if (g.compost <= 0) {
      note('No compost left — buy a bag from the seed shelf.');
      return { ok: false };
    }
    if (plot.fed) {
      note('This plot already has compost working tonight.');
      return { ok: false };
    }
    g.compost -= 1;
    plot.fed = true;
    note('Compost spread — this crop grows an extra step tonight.');
    return { ok: true, kind: 'fed' };
  }

  function pickPlot(i) {
    const plot = g.beds[i];
    if (!plot || !ripe(plot)) return { ok: false };
    const crop = CROPS[plot.seed];
    const price = priceOf(crop);
    g.coins += price;
    g.earned += price;
    g.basket[crop.id] += 1;
    g.picked += 1;
    g.beds[i] = barePlot();
    note(inSeason(crop)
      ? `Picked ${crop.name} for ${price} coins — in-season bonus!`
      : `Picked ${crop.name} for ${price} coins.`);
    return { ok: true, kind: 'harvested', price };
  }

  function chaseBug(i) {
    const plot = g.beds[i];
    if (!plot || !plot.bug) return { ok: false };
    plot.bug = false;
    g.bugsChased += 1;
    note('Pest chased away — the crop can grow again.');
    return { ok: true, kind: 'shooed' };
  }

  /** One click on a bed: a bug always goes first, then the tool in hand. */
  function pressPlot(i) {
    const plot = g.beds[i];
    if (!plot) return { ok: false };
    if (plot.bug) return chaseBug(i);
    if (g.tool === TOOLS.SOAK) return soakPlot(i);
    if (g.tool === TOOLS.PICK) return pickPlot(i);
    if (g.tool === TOOLS.FEED) return feedPlot(i);
    return sowPlot(i);
  }

  function buySeed(id) {
    const crop = CROPS[id];
    if (g.coins < crop.seed) {
      note(`Not enough coins for ${crop.name} seeds (${crop.seed} coins).`);
      return false;
    }
    g.coins -= crop.seed;
    g.spent += crop.seed;
    g.seeds[id] += 1;
    note(`Bought 1 ${crop.name} seed for ${crop.seed} coins.`);
    return true;
  }

  function buyCompost() {
    if (g.coins < COMPOST_PRICE) {
      note(`Not enough coins for compost (${COMPOST_PRICE} coins).`);
      return false;
    }
    g.coins -= COMPOST_PRICE;
    g.spent += COMPOST_PRICE;
    g.compost += 1;
    note(`Bought 1 bag of compost for ${COMPOST_PRICE} coins.`);
    return true;
  }

  /** Sleep: rain may fall, crops grow on wet soil, dry ones thirst, bugs move in.
   *  Returns the night's summary, so the screen can say what happened. */
  function sleep() {
    const season = seasonNow();
    const rained = rng.chance(season.rain);
    g.weather = rained ? 'rain' : 'clear';
    let grew = 0;
    let wiltedNow = 0;
    for (let i = 0; i < g.beds.length; i += 1) {
      const plot = g.beds[i];
      if (plot.seed === null) continue;
      if (rained) plot.wet = Math.min(MAX_WET, plot.wet + 1);
      if (plot.bug) {
        plot.thirst = 0;
        plot.fed = false;
        continue;
      }
      if (plot.wet > 0) {
        const crop = CROPS[plot.seed];
        let step = season.growth / crop.days;
        if (plot.fed) step += 1 / crop.days;
        plot.growth = Math.min(1, plot.growth + step);
        plot.wet -= 1;
        plot.thirst = 0;
        plot.fed = false;
        if (plot.growth >= 1) plot.glow = 1;
        grew += 1;
      } else {
        plot.thirst += 1;
        plot.fed = false;
        if (plot.thirst >= THIRST_LIMIT) {
          g.beds[i] = barePlot();
          g.wilted += 1;
          wiltedNow += 1;
        }
      }
    }
    let bugged = false;
    if (rng.chance(BUG_NIGHTLY)) {
      const planted = [];
      g.beds.forEach((p, i) => { if (p.seed !== null && !p.bug) planted.push(i); });
      if (planted.length > 0) {
        // The pest nibbles as it moves in: one growth step gone, even if the
        // gardener chases it first thing in the morning.
        const target = planted[rng.whole(planted.length)];
        const nibbled = g.beds[target];
        nibbled.bug = true;
        nibbled.growth = Math.max(0, nibbled.growth - 1 / CROPS[nibbled.seed].days);
        bugged = true;
      }
    }
    g.day += 1;
    const parts = [];
    if (rained) parts.push('rain fell');
    parts.push(`${grew} crop${grew === 1 ? '' : 's'} grew`);
    if (wiltedNow > 0) parts.push(`${wiltedNow} wilted`);
    if (bugged) parts.push('a pest moved in');
    g.overnight = `Overnight: ${parts.join(' · ')}.`;
    if (g.day > YEAR_DAYS) {
      note('The last season has ended.');
    } else {
      note(`Day ${g.day} of ${YEAR_DAYS} — ${seasonNow().name}. ${g.overnight}`);
    }
    g.journal.unshift(g.overnight);
    if (g.journal.length > 4) g.journal.length = 4;
    if (g.day > YEAR_DAYS) {
      if (g.earned >= FESTIVAL_GOAL) {
        g.screen = SCREEN_WON;
        return { over: true, won: true, grew, wilted: wiltedNow, rained, bugged };
      }
      g.screen = SCREEN_OVER;
      return { over: true, won: false, grew, wilted: wiltedNow, rained, bugged };
    }
    return { over: false, won: false, grew, wilted: wiltedNow, rained, bugged };
  }

  function restart() {
    const best = g.best;
    const muted = g.muted;
    Object.assign(g, freshGarden());
    g.best = best;
    g.muted = muted;
    g.screen = SCREEN_TITLE;
  }

  function begin() {
    restart();
    g.screen = SCREEN_PLAY;
    note('Plant seeds, water them, harvest at the golden hour.');
  }

  /** Bed and slot rectangles, shared by hit-testing and the painter. Beds are
   *  horizontal rows stacked down the garden; each bed holds six slots in a row. */
  function slotRect(bed, slot, garden) {
    const bedH = (garden.h - (BEDS - 1) * garden.bedGap) / BEDS;
    const slotW = (garden.w - 16 - (SLOTS_PER_BED - 1) * garden.slotGap) / SLOTS_PER_BED;
    const slotH = bedH - 16;
    return {
      x: garden.x + 8 + slot * (slotW + garden.slotGap),
      y: garden.y + bed * (bedH + garden.bedGap) + 8,
      w: slotW,
      h: slotH,
    };
  }

  function slotAt(x, y, garden) {
    for (let bed = 0; bed < BEDS; bed += 1) {
      for (let slot = 0; slot < SLOTS_PER_BED; slot += 1) {
        const r = slotRect(bed, slot, garden);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return bed * SLOTS_PER_BED + slot;
        }
      }
    }
    return -1;
  }

  return {
    state: g,
    seasonNow, seasonNumber, dayOfSeason, nextSeason, ripe, stageOf, inSeason, priceOf,
    sowPlot, soakPlot, feedPlot, pickPlot, chaseBug, pressPlot,
    buySeed, buyCompost, sleep, restart, begin, slotRect, slotAt,
  };
}
