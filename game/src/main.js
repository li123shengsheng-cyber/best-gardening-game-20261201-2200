// Boot and the one loop: events are drained every frame, the garden advances in
// fixed 1/60 s steps, and the painter draws what is there. Screens: title, play,
// paused, won and over.
//
// ?seed=N fixes the night pattern. ?shot=title|planting|harvest|victory (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROP_LIST, FRAME, TOOLS } from './config.js';
import { makeRng } from './random.js';
import { makeSound } from './audio.js';
import {
  openGarden, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON,
} from './world.js';
import { attachControls } from './input.js';
import { GARDEN, makePainter } from './render.js';
import { stageScene } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = openGarden(makeRng(seed));
const painter = makePainter(canvas);
const sound = makeSound();

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function storeBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageScene(name, garden);
  garden.state.screen = scene.screen;
  let painted = 0;
  let frame = 0;
  function paint() {
    painter.draw(garden.state, garden, frame);
    frame += 1;
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const controls = attachControls(canvas);
  let frame = 0;
  garden.state.best = loadBest();

  function screen() {
    return garden.state.screen;
  }

  function setScreen(value) {
    garden.state.screen = value;
  }

  function say(message) {
    status.textContent = message;
  }

  function startGame() {
    sound.wake();
    sound.startTune();
    garden.begin();
    garden.state.best = loadBest();
    setScreen(SCREEN_PLAY);
    say('Playing. Plant seeds, water them, harvest when ripe.');
  }

  function endNight(night) {
    if (night.wilted > 0) sound.wilted();
    sound.slept();
    if (!night.over) return;
    if (night.won) {
      setScreen(SCREEN_WON);
      sound.fanfare();
      if (garden.state.earned > garden.state.best) {
        garden.state.best = garden.state.earned;
        storeBest(garden.state.best);
      }
      say(`Harvest Festival! You earned ${garden.state.earned} coins.`);
    } else {
      setScreen(SCREEN_OVER);
      say(`The seasons have turned. You earned ${garden.state.earned} coins.`);
    }
  }

  function playResult(result) {
    if (!result.ok) return;
    if (result.kind === 'planted') sound.planted();
    else if (result.kind === 'watered') sound.watered();
    else if (result.kind === 'harvested') sound.harvested();
    else if (result.kind === 'shooed') sound.shooed();
    else if (result.kind === 'fed') sound.fed();
  }

  function inside(rect, x, y) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function onTap(x, y) {
    if (screen() === SCREEN_TITLE || screen() === SCREEN_WON || screen() === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen() === SCREEN_PAUSED) {
      setScreen(SCREEN_PLAY);
      say('Playing.');
      return;
    }
    const spots = painter.regions();
    for (const row of spots.seeds) {
      if (inside(row.buy, x, y)) {
        if (garden.buySeed(row.crop)) sound.bought();
        return;
      }
      if (inside(row.body, x, y)) {
        garden.state.chosen = row.crop;
        garden.state.tool = TOOLS.SOW;
        garden.state.message = `${CROP_LIST.find((c) => c.id === row.crop).name} selected — click an empty bed.`;
        return;
      }
    }
    for (const tool of spots.tools) {
      if (inside(tool.rect, x, y)) {
        garden.state.tool = tool.id;
        return;
      }
    }
    if (inside(spots.compostBuy, x, y)) {
      if (garden.buyCompost()) sound.bought();
      return;
    }
    if (inside(spots.endDay, x, y)) {
      endNight(garden.sleep());
      return;
    }
    if (inside(spots.mute, x, y)) {
      sound.setQuiet(!sound.quiet);
      garden.state.muted = sound.quiet;
      return;
    }
    const slot = garden.slotAt(x, y, GARDEN);
    if (slot >= 0) playResult(garden.pressPlot(slot));
  }

  function onKey(key) {
    if (key === 'mute') {
      sound.setQuiet(!sound.quiet);
      garden.state.muted = sound.quiet;
      return;
    }
    if (key === 'soak') garden.state.tool = TOOLS.SOAK;
    else if (key === 'pick') garden.state.tool = TOOLS.PICK;
    else if (key === 'sow') garden.state.tool = TOOLS.SOW;
    else if (key === 'feed') garden.state.tool = TOOLS.FEED;
    else if (key.startsWith('seed')) {
      const n = Number(key.slice(4));
      if (n >= 1 && n <= CROP_LIST.length) {
        garden.state.chosen = CROP_LIST[n - 1].id;
        garden.state.tool = TOOLS.SOW;
      }
      return;
    } else if (key === 'pause') {
      if (screen() === SCREEN_PLAY) {
        setScreen(SCREEN_PAUSED);
        say('Paused.');
      } else if (screen() === SCREEN_PAUSED) {
        setScreen(SCREEN_PLAY);
        say('Playing.');
      }
      return;
    } else if (key === 'confirm') {
      if (screen() === SCREEN_TITLE || screen() === SCREEN_WON || screen() === SCREEN_OVER) {
        startGame();
      } else if (screen() === SCREEN_PAUSED) {
        setScreen(SCREEN_PLAY);
      } else if (screen() === SCREEN_PLAY) {
        endNight(garden.sleep());
      }
      return;
    } else if (key === 'sleep' && screen() === SCREEN_PLAY) {
      endNight(garden.sleep());
    }
  }

  function tick() {
    // The garden is turn-based at heart: the loop only fades the ripe glow.
    for (const plot of garden.state.beds) {
      if (plot.glow > 0) plot.glow = Math.max(0, plot.glow - FRAME * 0.5);
    }
  }

  function loop() {
    requestAnimationFrame(loop);
    const pointer = controls.pointer();
    garden.state.pointer.x = pointer.x;
    garden.state.pointer.y = pointer.y;
    garden.state.pointer.inside = pointer.inside;
    garden.state.pointer.hover = garden.slotAt(pointer.x, pointer.y, GARDEN);
    for (const event of controls.drain()) {
      if (event.type === 'tap') onTap(event.x, event.y);
      else if (event.type === 'key') onKey(event.key);
    }
    tick();
    painter.draw(garden.state, garden, frame);
    frame += 1;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen() === SCREEN_PLAY) {
      setScreen(SCREEN_PAUSED);
      say('Paused.');
    }
  });

  say('Golden Hour Garden. Press Space or click to start.');
  requestAnimationFrame(loop);
}

if (shot) runShot(shot);
else runGame();
