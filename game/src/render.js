// Everything the eye sees: sky, beds, plants at every growth stage, the seed
// shelf, the season calendar, the watering can in hand, and the title / victory
// screens. All art is drawn from shapes on the canvas — no image files.
import {
  BEDS, COMPOST_PRICE, CROPS, CROP_LIST, FESTIVAL_GOAL, GEOMETRY, SEASONS,
  DAYS_PER_SEASON, SLOTS_PER_BED, TOOLS, YEAR_DAYS,
} from './config.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_TITLE, SCREEN_WON,
} from './world.js';

export const GARDEN = {
  x: GEOMETRY.gardenX,
  y: GEOMETRY.gardenY,
  w: GEOMETRY.gardenW,
  h: GEOMETRY.gardenH,
  bedGap: GEOMETRY.bedGap,
  slotGap: GEOMETRY.slotGap,
};

const CLOUDS = [
  { x: 320, y: 44, s: 1.1 },
  { x: 640, y: 28, s: 0.7 },
  { x: 960, y: 50, s: 0.9 },
  { x: 1160, y: 32, s: 0.6 },
];

/** A thin wrapper around the canvas context so every drawing helper reads alike. */
class Painter {
  constructor(canvas) {
    this.c = canvas.getContext('2d');
  }

  box(x, y, w, h, r) {
    const c = this.c;
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  fillBox(x, y, w, h, r, colour) {
    this.c.fillStyle = colour;
    this.box(x, y, w, h, r);
    this.c.fill();
  }

  say(str, x, y, size, colour, weight = '600', align = 'left') {
    const c = this.c;
    c.fillStyle = colour;
    c.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(str, x, y);
  }

  disc(x, y, r, colour) {
    const c = this.c;
    c.fillStyle = colour;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }

  petal(x, y, len, tilt, colour) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(0, -len / 2, len * 0.3, len / 2, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  star(x, y, size, colour) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(0, -size);
    c.quadraticCurveTo(0, 0, size, 0);
    c.quadraticCurveTo(0, 0, 0, size);
    c.quadraticCurveTo(0, 0, -size, 0);
    c.quadraticCurveTo(0, 0, 0, -size);
    c.fill();
    c.restore();
  }
}

/** One plant, drawn from its crop and growth stage. groundY is the soil line. */
function paintPlant(p, crop, stage, cx, groundY, size) {
  const c = p.c;
  const s = size / 44;
  c.save();
  c.lineCap = 'round';
  if (stage === 0) {
    // Just sown: three seed dots and a first green pinprick.
    p.disc(cx - 7 * s, groundY - 3 * s, 2.2 * s, '#6b4a2f');
    p.disc(cx, groundY - 3 * s, 2.2 * s, '#6b4a2f');
    p.disc(cx + 7 * s, groundY - 3 * s, 2.2 * s, '#6b4a2f');
    c.strokeStyle = crop.stem;
    c.lineWidth = 2 * s;
    c.beginPath();
    c.moveTo(cx, groundY - 2 * s);
    c.lineTo(cx, groundY - 9 * s);
    c.stroke();
    p.petal(cx, groundY - 9 * s, 7 * s, -0.7, crop.leaf);
    p.petal(cx, groundY - 9 * s, 7 * s, 0.7, crop.leaf);
  } else if (stage === 1) {
    c.strokeStyle = crop.stem;
    c.lineWidth = 2.5 * s;
    c.beginPath();
    c.moveTo(cx, groundY);
    c.lineTo(cx, groundY - 18 * s);
    c.stroke();
    p.petal(cx, groundY - 10 * s, 12 * s, -0.8, crop.leaf);
    p.petal(cx, groundY - 12 * s, 12 * s, 0.8, crop.leaf);
    p.petal(cx, groundY - 18 * s, 10 * s, -0.2, crop.leaf);
  } else {
    const tall = crop.id === 'sunflower' ? 1.35 : crop.id === 'pumpkin' ? 0.8 : 1.0;
    const top = groundY - 34 * s * tall;
    c.strokeStyle = crop.stem;
    c.lineWidth = 3 * s;
    c.beginPath();
    c.moveTo(cx, groundY);
    if (crop.id === 'tomato') c.quadraticCurveTo(cx - 8 * s, groundY - 18 * s, cx + 4 * s, top);
    else c.lineTo(cx, top);
    c.stroke();
    p.petal(cx, groundY - 12 * s, 14 * s, -0.9, crop.leaf);
    p.petal(cx, groundY - 20 * s, 14 * s, 0.9, crop.leaf);
    if (stage >= 2) p.petal(cx, top + 8 * s, 12 * s, -0.3, crop.leaf);
    if (crop.id === 'sunflower') {
      const headR = stage >= 4 ? 13 * s : stage === 3 ? 10 * s : 6 * s;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        c.fillStyle = crop.fruit;
        c.beginPath();
        c.ellipse(cx + Math.cos(a) * headR, top - 6 * s + Math.sin(a) * headR, 5 * s, 3 * s, a, 0, Math.PI * 2);
        c.fill();
      }
      p.disc(cx, top - 6 * s, headR * 0.62, '#6b4423');
    } else if (crop.id === 'pumpkin') {
      const r = stage >= 4 ? 20 * s : stage === 3 ? 15 * s : 9 * s;
      c.fillStyle = crop.fruit;
      c.beginPath();
      c.ellipse(cx, groundY - r * 0.55, r, r * 0.72, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#d96a00';
      c.lineWidth = 1.5 * s;
      for (const dx of [-0.45, 0, 0.45]) {
        c.beginPath();
        c.ellipse(cx + dx * r * 0.8, groundY - r * 0.55, r * 0.22, r * 0.7, 0, 0, Math.PI * 2);
        c.stroke();
      }
    } else if (crop.id === 'radish') {
      const r = stage >= 4 ? 11 * s : stage === 3 ? 8 * s : 5 * s;
      p.disc(cx, groundY - r * 0.5, r, crop.fruit);
      p.disc(cx - r * 0.3, groundY - r * 0.8, r * 0.25, '#ffffff');
    } else if (crop.id === 'carrot') {
      const r = stage >= 4 ? 12 * s : stage === 3 ? 9 * s : 5 * s;
      c.fillStyle = crop.fruit;
      c.beginPath();
      c.moveTo(cx - r * 0.55, groundY - r * 1.1);
      c.lineTo(cx + r * 0.55, groundY - r * 1.1);
      c.lineTo(cx, groundY - r * 0.1);
      c.closePath();
      c.fill();
    } else {
      // Tomato: red fruit hanging on the vine.
      const count = stage >= 4 ? 4 : stage === 3 ? 3 : 1;
      const spots = [[-10, -14], [8, -20], [-2, -28], [12, -8]];
      for (let i = 0; i < count; i += 1) {
        const [dx, dy] = spots[i];
        p.disc(cx + dx * s, groundY + dy * s, (stage >= 4 ? 6.5 : 4.5) * s, crop.fruit);
      }
    }
    if (stage >= 4) {
      p.star(cx - 16 * s, top - 2 * s, 5 * s, '#ffe066');
      p.star(cx + 17 * s, top + 8 * s, 4 * s, '#fff3b0');
    }
  }
  c.restore();
}

function paintBug(p, x, y, s) {
  const c = p.c;
  c.save();
  c.translate(x, y);
  c.fillStyle = '#5b3a8c';
  c.beginPath();
  c.ellipse(0, 0, 9 * s, 6.5 * s, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#7d5fc0';
  c.beginPath();
  c.arc(8 * s, -1 * s, 4.5 * s, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#5b3a8c';
  c.lineWidth = 1.4 * s;
  for (const dy of [-4, 0, 4]) {
    c.beginPath();
    c.moveTo(-4 * s, dy * s);
    c.lineTo(-11 * s, (dy - 3) * s);
    c.stroke();
    c.beginPath();
    c.moveTo(-4 * s, dy * s);
    c.lineTo(-11 * s, (dy + 3) * s);
    c.stroke();
  }
  p.disc(9.5 * s, -2.5 * s, 1.4 * s, '#ffffff');
  c.restore();
}

function paintCan(p, x, y, s, tilt) {
  const c = p.c;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.strokeStyle = '#5a7d8c';
  c.lineWidth = 5 * s;
  c.beginPath();
  c.moveTo(-14 * s, -6 * s);
  c.lineTo(-30 * s, -16 * s);
  c.stroke();
  p.disc(-31 * s, -17 * s, 4 * s, '#7fa8b8');
  p.fillBox(-16 * s, -14 * s, 30 * s, 24 * s, 6 * s, '#4e9a51');
  p.fillBox(-16 * s, -14 * s, 30 * s, 8 * s, 6 * s, '#3d7f40');
  c.strokeStyle = '#3d7f40';
  c.lineWidth = 4 * s;
  c.beginPath();
  c.moveTo(12 * s, -12 * s);
  c.quadraticCurveTo(24 * s, -8 * s, 14 * s, 4 * s);
  c.stroke();
  c.restore();
}

function paintDrops(p, x, y, s, frame) {
  const c = p.c;
  c.fillStyle = 'rgba(90, 170, 230, 0.85)';
  for (let i = 0; i < 5; i += 1) {
    const dx = -34 * s + i * 7 * s;
    const dy = ((frame * 0.9 + i * 13) % 26) * s;
    c.beginPath();
    c.ellipse(x + dx, y + dy, 2.2 * s, 3.4 * s, 0, 0, Math.PI * 2);
    c.fill();
  }
}

export function makePainter(canvas) {
  const p = new Painter(canvas);
  const c = p.c;

  function sky(state, garden) {
    const season = garden.seasonNow();
    const grad = c.createLinearGradient(0, 0, 0, 720);
    grad.addColorStop(0, season.skyTop);
    grad.addColorStop(0.62, season.skyBottom);
    grad.addColorStop(0.62, season.ground);
    grad.addColorStop(1, season.ground);
    c.fillStyle = grad;
    c.fillRect(0, 0, 1280, 720);
    // The golden-hour sun sits low and warm.
    p.disc(1120, 52, 30, '#fff3b0');
    c.fillStyle = 'rgba(255, 243, 176, 0.35)';
    c.beginPath();
    c.arc(1120, 52, 44, 0, Math.PI * 2);
    c.fill();
    // Clouds drift a little with the day, so every day looks slightly different.
    c.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const cloud of CLOUDS) {
      const cx = ((cloud.x + state.day * 17) % 1300) - 40;
      c.beginPath();
      c.ellipse(cx, cloud.y, 34 * cloud.s, 12 * cloud.s, 0, 0, Math.PI * 2);
      c.ellipse(cx + 22 * cloud.s, cloud.y + 3, 24 * cloud.s, 10 * cloud.s, 0, 0, Math.PI * 2);
      c.ellipse(cx - 24 * cloud.s, cloud.y + 4, 20 * cloud.s, 9 * cloud.s, 0, 0, Math.PI * 2);
      c.fill();
    }
    // Rolling hills behind the garden.
    c.fillStyle = season.ground;
    c.beginPath();
    c.ellipse(240, 742, 420, 110, 0, Math.PI, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(1080, 748, 460, 120, 0, Math.PI, Math.PI * 2);
    c.fill();
    // Rain streaks on a rainy morning.
    if (state.weather === 'rain') {
      c.strokeStyle = 'rgba(120, 160, 210, 0.5)';
      c.lineWidth = 2;
      for (let i = 0; i < 40; i += 1) {
        const rx = (i * 67 + state.day * 31) % 1280;
        const ry = (i * 53) % 660 + 70;
        c.beginPath();
        c.moveTo(rx, ry);
        c.lineTo(rx - 6, ry + 16);
        c.stroke();
      }
    }
  }

  function hud(state, garden) {
    p.fillBox(0, 0, 1280, GEOMETRY.hud, 0, 'rgba(255, 251, 240, 0.94)');
    c.fillStyle = '#e8d9b8';
    c.fillRect(0, GEOMETRY.hud - 3, 1280, 3);

    p.say('Golden Hour Garden', 18, 24, 24, '#4a6b2f', '800');
    p.say('plant · water · harvest', 18, 47, 12, '#8a7a5a');

    // Coins.
    p.disc(330, 31, 15, '#f5b301');
    c.strokeStyle = '#c78d00';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(330, 31, 15, 0, Math.PI * 2);
    c.stroke();
    p.say('¢', 330, 32, 15, '#8a5f00', '800', 'center');
    p.say(`${state.coins}`, 352, 31, 22, '#5a4a22', '800');
    p.say('coins', 352, 50, 11, '#8a7a5a');

    // Season calendar: four chips, the current one gold, past ones checked.
    const chipW = 92;
    const chipX = 470;
    p.say('SEASON', chipX, 14, 10, '#8a7a5a', '800');
    SEASONS.forEach((season, i) => {
      const x = chipX + i * (chipW + 6);
      const current = i === garden.seasonNumber();
      const past = i < garden.seasonNumber();
      p.fillBox(x, 20, chipW, 30, 8, current ? '#f5b301' : past ? '#cfe3b8' : '#eef0e4');
      c.strokeStyle = current ? '#c78d00' : '#c9cfc0';
      c.lineWidth = current ? 2 : 1;
      p.box(x, 20, chipW, 30, 8);
      c.stroke();
      p.say(`${past ? '✓ ' : ''}${season.name}`, x + chipW / 2, 36, 13, current ? '#5a3d00' : '#5a6b4a', '700', 'center');
    });
    p.say(`Day ${Math.min(state.day, YEAR_DAYS)} / ${YEAR_DAYS}  ·  Day ${garden.dayOfSeason()} of ${DAYS_PER_SEASON} ${garden.seasonNow().name}`, chipX, 58, 12, '#6b5a3a');
    const coming = garden.nextSeason();
    const bonusCrop = CROPS[coming.favourite];
    p.say(
      garden.seasonNumber() >= SEASONS.length - 1
        ? 'Last season — make it count!'
        : `Next: ${coming.name} — ${bonusCrop.name} sells +50%`,
      chipX + 400, 58, 11, '#b06a00', '700',
    );

    // Goal progress.
    const goalX = 1010;
    p.say(`Goal: ${FESTIVAL_GOAL} coins earned by end of Winter`, goalX, 14, 11, '#8a7a5a', '700');
    p.fillBox(goalX, 22, 190, 14, 7, '#e3dcc8');
    const ratio = Math.min(1, state.earned / FESTIVAL_GOAL);
    p.fillBox(goalX, 22, Math.max(14, 190 * ratio), 14, 7, ratio >= 1 ? '#4e9a51' : '#f5b301');
    p.say(`${state.earned} / ${FESTIVAL_GOAL} earned`, goalX + 95, 29, 11, '#5a3d00', '800', 'center');
    p.say(state.muted ? 'M: sound off' : 'M: sound on', goalX, 52, 11, '#8a7a5a');
    p.say('P pause', goalX + 110, 52, 11, '#8a7a5a');
  }

  function shelfRow(i) {
    return { x: GEOMETRY.sideX, y: 82 + i * 64, w: GEOMETRY.sideW, h: 58 };
  }

  function seedShelf(state, garden) {
    p.say('SEED SHELF — click to pick, + to buy', GEOMETRY.sideX, 74, 11, '#5a4a22', '800');
    CROP_LIST.forEach((crop, i) => {
      const r = shelfRow(i);
      const selected = state.chosen === crop.id && state.tool === TOOLS.SOW;
      p.fillBox(r.x, r.y, r.w, r.h, 10, selected ? '#fff3c4' : 'rgba(255, 251, 240, 0.95)');
      c.strokeStyle = selected ? '#f5b301' : '#ddd3b8';
      c.lineWidth = selected ? 2.5 : 1;
      p.box(r.x, r.y, r.w, r.h, 10);
      c.stroke();
      // Packet swatch.
      p.fillBox(r.x + 8, r.y + 8, 34, 42, 6, crop.fruit);
      c.fillStyle = crop.leaf;
      c.beginPath();
      c.ellipse(r.x + 25, r.y + 12, 8, 4, 0, 0, Math.PI * 2);
      c.fill();
      p.say(crop.name, r.x + 50, r.y + 16, 13, '#4a3d22', '700');
      const bonus = garden.inSeason(crop);
      p.say(`${crop.days}d · ${crop.seed}¢ · sells ${garden.priceOf(crop)}¢${bonus ? ' ★' : ''}`, r.x + 50, r.y + 33, 11, bonus ? '#b06a00' : '#7a6a4a');
      p.say(`×${state.seeds[crop.id]}`, r.x + 50, r.y + 49, 12, '#4a6b2f', '800');
      // Buy button, top right; the key number sits below it.
      p.fillBox(r.x + r.w - 52, r.y + 6, 44, 22, 6, state.coins >= crop.seed ? '#4e9a51' : '#b9b09a');
      p.say('+ Buy', r.x + r.w - 30, r.y + 17, 11, '#ffffff', '800', 'center');
      p.say(`${i + 1}`, r.x + r.w - 12, r.y + 49, 11, '#8a7a5a', '800', 'center');
    });

    // Tools.
    const toolsY = 412;
    p.say('TOOLS', GEOMETRY.sideX, toolsY - 6, 11, '#5a4a22', '800');
    const tools = [
      { id: TOOLS.SOW, label: 'Plant', key: 'T / 1-5' },
      { id: TOOLS.SOAK, label: 'Water', key: 'W' },
      { id: TOOLS.PICK, label: 'Harvest', key: 'H' },
      { id: TOOLS.FEED, label: 'Compost', key: 'C' },
    ];
    tools.forEach((tool, i) => {
      const x = GEOMETRY.sideX + i * 55;
      const active = state.tool === tool.id;
      p.fillBox(x, toolsY, 50, 44, 9, active ? '#4e9a51' : 'rgba(255, 251, 240, 0.95)');
      c.strokeStyle = active ? '#2f6b32' : '#ddd3b8';
      c.lineWidth = active ? 2.5 : 1;
      p.box(x, toolsY, 50, 44, 9);
      c.stroke();
      p.say(tool.label, x + 25, toolsY + 17, 11, active ? '#ffffff' : '#4a3d22', '800', 'center');
      p.say(tool.key, x + 25, toolsY + 34, 9, active ? '#d9f0d9' : '#8a7a5a', '600', 'center');
    });

    // Compost bag.
    const bagY = 466;
    p.fillBox(GEOMETRY.sideX, bagY, GEOMETRY.sideW, 30, 8, 'rgba(255, 251, 240, 0.95)');
    c.strokeStyle = '#ddd3b8';
    c.lineWidth = 1;
    p.box(GEOMETRY.sideX, bagY, GEOMETRY.sideW, 30, 8);
    c.stroke();
    p.disc(GEOMETRY.sideX + 20, bagY + 15, 8, '#8a6a44');
    p.petal(GEOMETRY.sideX + 20, bagY + 9, 8, -0.4, '#4e9a51');
    p.say(`Compost ×${state.compost} · +1 step`, GEOMETRY.sideX + 36, bagY + 15, 11, '#5a4a22');
    p.fillBox(GEOMETRY.sideX + GEOMETRY.sideW - 52, bagY + 4, 44, 22, 6, state.coins >= COMPOST_PRICE ? '#8a6a44' : '#b9b09a');
    p.say('+ Buy', GEOMETRY.sideX + GEOMETRY.sideW - 30, bagY + 15, 11, '#ffffff', '800', 'center');

    // Harvest basket.
    const basketY = 512;
    p.say('HARVEST BASKET', GEOMETRY.sideX, basketY - 2, 11, '#5a4a22', '800');
    p.fillBox(GEOMETRY.sideX, basketY + 6, GEOMETRY.sideW, 108, 10, 'rgba(255, 251, 240, 0.95)');
    c.strokeStyle = '#ddd3b8';
    c.lineWidth = 1;
    p.box(GEOMETRY.sideX, basketY + 6, GEOMETRY.sideW, 108, 10);
    c.stroke();
    CROP_LIST.forEach((crop, i) => {
      const y = basketY + 24 + i * 16;
      p.disc(GEOMETRY.sideX + 16, y, 5, crop.fruit);
      p.say(crop.name, GEOMETRY.sideX + 28, y, 11, '#5a4a22');
      p.say(`× ${state.basket[crop.id]}`, GEOMETRY.sideX + GEOMETRY.sideW - 14, y, 11, '#4a6b2f', '800', 'right');
    });
    p.say(`Earned: ${state.earned}¢  ·  Picked: ${state.picked}`, GEOMETRY.sideX + 10, basketY + 100, 11, '#7a6a4a');
  }

  function gardenBeds(state, garden, frame) {
    for (let bed = 0; bed < BEDS; bed += 1) {
      const first = garden.slotRect(bed, 0, GARDEN);
      const last = garden.slotRect(bed, SLOTS_PER_BED - 1, GARDEN);
      const bedX = first.x - 8;
      const bedY = first.y - 8;
      const bedW = last.x + last.w - first.x + 16;
      const bedH = first.h + 16;
      p.fillBox(bedX, bedY, bedW, bedH, 12, '#8a6a44');
      p.fillBox(bedX + 3, bedY + 3, bedW - 6, bedH - 6, 10, '#a8845c');
      for (let slot = 0; slot < SLOTS_PER_BED; slot += 1) {
        const index = bed * SLOTS_PER_BED + slot;
        const plot = state.beds[index];
        const r = garden.slotRect(bed, slot, GARDEN);
        const wet = plot.wet > 0;
        p.fillBox(r.x, r.y, r.w, r.h, 8, wet ? '#6e4f30' : '#b98a5a');
        c.strokeStyle = wet ? '#54381e' : '#9c7346';
        c.lineWidth = 1.5;
        p.box(r.x, r.y, r.w, r.h, 8);
        c.stroke();
        if (!wet && plot.seed === null) {
          c.strokeStyle = 'rgba(120, 84, 48, 0.5)';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(r.x + 14, r.y + r.h * 0.4);
          c.lineTo(r.x + 34, r.y + r.h * 0.55);
          c.moveTo(r.x + r.w - 20, r.y + r.h * 0.6);
          c.lineTo(r.x + r.w - 40, r.y + r.h * 0.45);
          c.stroke();
        }
        if (wet) {
          p.disc(r.x + r.w - 16, r.y + 12, 3, 'rgba(90, 170, 230, 0.9)');
          p.say(`WET x${plot.wet}`, r.x + 8, r.y + 12, 11, '#cfe6ff', '700');
        }
        if (plot.fed) {
          // A little compost bag, one row below the WET tag: clear of every plant,
          // even a tall sunflower's head. The sidebar row says what it means.
          const bx = r.x + 8;
          const by = r.y + 22;
          c.fillStyle = '#8a6a44';
          c.beginPath();
          c.moveTo(bx, by);
          c.lineTo(bx + 12, by);
          c.lineTo(bx + 10, by + 11);
          c.lineTo(bx + 2, by + 11);
          c.closePath();
          c.fill();
          p.petal(bx + 6, by - 1, 7, -0.4, '#4e9a51');
          p.petal(bx + 6, by - 1, 7, 0.4, '#57b368');
        }
        if (plot.seed !== null) {
          const crop = CROPS[plot.seed];
          const stage = garden.stageOf(plot);
          paintPlant(p, crop, stage, r.x + r.w / 2, r.y + r.h - 12, Math.min(r.w, r.h) * 0.62);
          if (garden.ripe(plot)) {
            c.strokeStyle = '#ffd700';
            c.lineWidth = 3;
            p.box(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3, 8);
            c.stroke();
            p.fillBox(r.x + r.w / 2 - 34, r.y + 6, 68, 17, 8, '#7a4d00');
            p.say('READY!', r.x + r.w / 2, r.y + 15, 11, '#ffe066', '800', 'center');
          } else {
            const dots = 4;
            for (let d = 0; d < dots; d += 1) {
              p.disc(r.x + 12 + d * 12, r.y + r.h - 8, 3.5, plot.growth >= (d + 1) / dots ? '#4e9a51' : '#d9c9a8');
            }
          }
        } else {
          p.say('empty', r.x + r.w / 2, r.y + r.h / 2, 12, 'rgba(90, 60, 30, 0.55)', '600', 'center');
        }
        if (plot.bug) {
          p.fillBox(r.x + r.w - 30, r.y + r.h - 26, 24, 20, 6, 'rgba(91, 58, 140, 0.92)');
          p.say('!', r.x + r.w - 18, r.y + r.h - 15, 14, '#ffffff', '800', 'center');
          paintBug(p, r.x + r.w / 2, r.y + r.h / 2 - 6, 1);
        }
        // Hovered slot gets a soft golden outline so the mouse always knows its bed.
        if (state.pointer.hover === index && state.screen === 'play') {
          c.strokeStyle = 'rgba(255, 215, 0, 0.85)';
          c.lineWidth = 2.5;
          p.box(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 7);
          c.stroke();
        }
      }
    }
    void frame;
  }

  function footer(state) {
    p.fillBox(0, GEOMETRY.footY, 1280, 720 - GEOMETRY.footY, 0, 'rgba(255, 251, 240, 0.94)');
    c.fillStyle = '#e8d9b8';
    c.fillRect(0, GEOMETRY.footY, 1280, 3);
    p.say(state.message, 18, GEOMETRY.footY + 22, 15, '#4a3d22');
    // End Day button.
    const bx = 1280 - 190;
    const by = GEOMETRY.footY + 8;
    p.fillBox(bx, by, 172, 32, 9, '#f5b301');
    c.strokeStyle = '#c78d00';
    c.lineWidth = 2;
    p.box(bx, by, 172, 32, 9);
    c.stroke();
    p.say('End Day  →  (Space)', bx + 86, by + 17, 14, '#5a3d00', '800', 'center');
    p.say('Click a plot to plant · water · harvest · compost   |   1-5 seeds · W water · H harvest · C compost · E end day', 18, GEOMETRY.footY + 44, 11, '#8a7a5a');
  }

  function cursorTool(state, frame) {
    if (!state.pointer.inside || state.screen !== 'play') return;
    const { x, y } = state.pointer;
    if (state.tool === TOOLS.SOAK) {
      paintCan(p, x, y, 1.15, -0.35);
      paintDrops(p, x - 6, y + 8, 1, frame);
    } else if (state.tool === TOOLS.PICK) {
      c.fillStyle = '#b07a3e';
      c.beginPath();
      c.ellipse(x, y + 4, 18, 12, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#8a5f2c';
      c.lineWidth = 2.5;
      c.stroke();
      c.beginPath();
      c.arc(x, y - 2, 11, Math.PI, 0);
      c.stroke();
      p.disc(x - 6, y - 2, 5, '#e2455a');
      p.disc(x + 5, y - 4, 5, '#ff8c2e');
    } else if (state.tool === TOOLS.FEED) {
      c.fillStyle = '#8a6a44';
      c.beginPath();
      c.moveTo(x - 12, y - 12);
      c.lineTo(x + 12, y - 12);
      c.lineTo(x + 9, y + 12);
      c.lineTo(x - 9, y + 12);
      c.closePath();
      c.fill();
      p.petal(x, y - 12, 12, -0.4, '#4e9a51');
      p.petal(x, y - 12, 12, 0.4, '#57b368');
    } else {
      const crop = CROPS[state.chosen];
      p.fillBox(x - 12, y - 16, 24, 30, 5, crop.fruit);
      p.petal(x, y - 14, 6, 0, crop.leaf);
      p.say(crop.name.split(' ')[1] ?? crop.name, x, y + 24, 10, '#4a3d22', '700', 'center');
    }
  }

  function sheet(title, lines, accent) {
    c.fillStyle = 'rgba(40, 48, 30, 0.45)';
    c.fillRect(0, 0, 1280, 720);
    const w = 640;
    const h = 120 + lines.length * 30;
    const x = (1280 - w) / 2;
    const y = (720 - h) / 2;
    p.fillBox(x, y, w, h, 18, '#fffdf4');
    c.strokeStyle = accent;
    c.lineWidth = 3;
    p.box(x, y, w, h, 18);
    c.stroke();
    p.say(title, 640, y + 52, 40, '#4a6b2f', '800', 'center');
    lines.forEach((line, i) => {
      p.say(line.text, 640, y + 104 + i * 30, line.size ?? 16, line.colour ?? '#5a4a22', line.weight ?? '600', 'center');
    });
  }

  function titleScreen(state) {
    sheet('Golden Hour Garden', [
      { text: 'A little garden, four seasons, one golden hour a day.', size: 17 },
      { text: 'Plant seeds, keep the soil moist, shoo the pests,', size: 15, colour: '#7a6a4a' },
      { text: 'and harvest when the crops turn gold. Earn 1200 coins by the', size: 15, colour: '#7a6a4a' },
      { text: 'end of Winter to win the Harvest Festival!', size: 15, colour: '#7a6a4a' },
      { text: 'Click or press Space to start', size: 17, colour: '#b06a00', weight: '800' },
      { text: state.best > 0 ? `Best harvest so far: ${state.best} coins` : 'Mouse + keyboard · 1-5 seeds · W water · H harvest · C compost · Space end day', size: 13, colour: '#8a7a5a' },
    ], '#f5b301');
  }

  function pausedScreen() {
    sheet('Paused', [
      { text: 'The garden waits for you.', size: 16 },
      { text: 'Press P or click to keep gardening', size: 15, colour: '#7a6a4a' },
    ], '#8a7a5a');
  }

  function wonScreen(state) {
    sheet('Harvest Festival!', [
      { text: `You earned ${state.earned} coins — the village feasts tonight!`, size: 18, colour: '#b06a00', weight: '800' },
      { text: `${state.picked} crops picked · ${state.bugsChased} pests chased · ${state.wilted} wilted`, size: 15, colour: '#7a6a4a' },
      { text: 'Press Space to plant a new garden', size: 16 },
    ], '#4e9a51');
  }

  function overScreen(state) {
    sheet('The Seasons Have Turned', [
      { text: `You earned ${state.earned} coins — ${FESTIVAL_GOAL - state.earned} short of the festival goal.`, size: 17, colour: '#8a5a2a', weight: '800' },
      { text: `${state.picked} crops picked · ${state.bugsChased} pests chased · ${state.wilted} wilted`, size: 15, colour: '#7a6a4a' },
      { text: 'Tip: plant in-season crops — they sell for 50% more!', size: 15, colour: '#b06a00' },
      { text: 'Press Space to try again', size: 16 },
    ], '#8a7a5a');
  }

  function draw(state, garden, frame) {
    sky(state, garden);
    hud(state, garden);
    seedShelf(state, garden);
    gardenBeds(state, garden, frame);
    footer(state);
    cursorTool(state, frame);
    if (state.screen === SCREEN_TITLE) titleScreen(state);
    else if (state.screen === SCREEN_PAUSED) pausedScreen();
    else if (state.screen === SCREEN_WON) wonScreen(state);
    else if (state.screen === SCREEN_OVER) overScreen(state);
  }

  /** Hit regions the input layer needs, in canvas pixels. */
  function regions() {
    const seeds = CROP_LIST.map((crop, i) => {
      const r = shelfRow(i);
      return {
        crop: crop.id,
        body: r,
        buy: { x: r.x + r.w - 52, y: r.y + 6, w: 44, h: 22 },
      };
    });
    const toolsY = 412;
    const toolDefs = [
      { id: TOOLS.SOW, rect: { x: GEOMETRY.sideX, y: toolsY, w: 50, h: 44 } },
      { id: TOOLS.SOAK, rect: { x: GEOMETRY.sideX + 55, y: toolsY, w: 50, h: 44 } },
      { id: TOOLS.PICK, rect: { x: GEOMETRY.sideX + 110, y: toolsY, w: 50, h: 44 } },
      { id: TOOLS.FEED, rect: { x: GEOMETRY.sideX + 165, y: toolsY, w: 50, h: 44 } },
    ];
    return {
      seeds,
      tools: toolDefs,
      compostBuy: { x: GEOMETRY.sideX + GEOMETRY.sideW - 52, y: 470, w: 44, h: 22 },
      endDay: { x: 1280 - 190, y: GEOMETRY.footY + 8, w: 172, h: 32 },
      mute: { x: 1010, y: 38, w: 120, h: 20 },
    };
  }

  return { draw, regions };
}
