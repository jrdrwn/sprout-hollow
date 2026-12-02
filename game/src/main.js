// Boot and the one loop: input every frame, world in fixed 1/60 s steps, and
// the renderer paints what is there. Screens: title, play, paused, day summary,
// final summary. ?seed=N fixes the garden. ?shot=start|play|end stages that
// scene instead of running the loop, paints it twice and sets __shotReady.
import { BEST_KEY, COMPOST_BTN, CROPS, SELL_BTN, SHOP_BTN, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_COIN, EVENT_DAY, EVENT_DIG, EVENT_ERROR, EVENT_GOAL, EVENT_HARVEST, EVENT_OVER, EVENT_PEST, EVENT_PLANT, EVENT_WATER, EVENT_WEED } from './world.js';
import { ACTION_COMPOST, ACTION_CONFIRM, ACTION_FERT, ACTION_PAUSE, ACTION_REFILL, ACTION_SELL, ACTION_SHOP, ACTION_WATER, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
window.__game = { world, state: world.state };

const SHOP_ROWS = [
  ...CROPS.map((c) => ({ kind: 'seed', id: c.id, n: 5 })),
  { kind: 'can' }, { kind: 'bed' }, { kind: 'growth' }, { kind: 'scarecrow' }, { kind: 'fertiliser' },
];

function readBest() { try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; } }
function saveBest(v) { try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* private mode */ } }

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { open: false, sel: 0 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE, best = readBest(), accumulator = 0, last = performance.now();
  const shop = { open: false, sel: 0 };
  function announce(m) { status.textContent = m; }
  function soundFor(events) {
    if (events & EVENT_HARVEST) audio.harvest();
    else if (events & EVENT_COIN) audio.coin();
    else if (events & EVENT_GOAL) audio.goal();
    else if (events & EVENT_DIG) audio.dig();
    else if (events & EVENT_PLANT) audio.plant();
    else if (events & EVENT_WATER) audio.water();
    else if (events & EVENT_WEED) audio.weed();
    else if (events & EVENT_PEST) audio.pest();
    else if (events & EVENT_ERROR) audio.error();
  }
  function startGame() { world.reset(); accumulator = 0; shop.open = false; screen = SCREEN_PLAY; announce('Playing Sprout Hollow. Till a plot, plant a seed, water it.'); }
  function buySelected() {
    const row = SHOP_ROWS[shop.sel];
    const ev = row.kind === 'seed' ? world.buySeed(row.id, row.n) : world.buyUpgrade(row.kind);
    soundFor(ev);
    if (ev & EVENT_ERROR) announce(world.state.message);
  }
  function handleClick(x, y) {
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) { startGame(); return; }
    if (screen !== SCREEN_PLAY) { if (screen === SCREEN_SUMMARY) { if (world.state.final) { world.reset(); screen = SCREEN_TITLE; } else screen = SCREEN_PLAY; } return; }
    if (shop.open) {
      const row = Math.floor((y - 168) / 34);
      if (row >= 0 && row < SHOP_ROWS.length) { shop.sel = row; buySelected(); }
      return;
    }
    // Bottom seed slots
    if (y >= 658 && y <= 710 && x >= 130 && x < 130 + 6 * 118) { world.state.selectedSeed = Math.floor((x - 130) / 118); return; }
    if (x >= SHOP_BTN.x && x <= SHOP_BTN.x + SHOP_BTN.w && y >= SHOP_BTN.y && y <= SHOP_BTN.y + SHOP_BTN.h) { shop.open = true; return; }
    if (x >= SELL_BTN.x && x <= SELL_BTN.x + SELL_BTN.w && y >= SELL_BTN.y && y <= SELL_BTN.y + SELL_BTN.h) { soundFor(world.sellAll()); return; }
    if (x >= COMPOST_BTN.x && x <= COMPOST_BTN.x + COMPOST_BTN.w && y >= COMPOST_BTN.y && y <= COMPOST_BTN.y + COMPOST_BTN.h) { soundFor(world.makeCompost()); return; }
    const plot = world.plotAt(x, y);
    if (plot) {
      const g = world.state.gardener;
      g.x = Math.max(90, Math.min(840, x)); g.y = Math.min(660, y + 90); g.tx = g.x; g.ty = g.y;
      soundFor(world.actOn(plot));
      return;
    }
    // Clicking the well refills the can
    if (x >= 880 && x <= 990 && y >= 270 && y <= 430) { soundFor(world.refill()); return; }
    const g = world.state.gardener;
    g.tx = Math.max(90, Math.min(840, x)); g.ty = Math.max(280, Math.min(660, y));
  }
  const input = createInput(canvas, handleClick);

  function handleActions() {
    const actions = input.takeActions();
    const seedSel = input.takeSeed();
    if (seedSel >= 0) { world.state.selectedSeed = seedSel; world.state.message = `Selected ${CROPS[seedSel].name} seeds.`; }
    if (shop.open) {
      if (actions & ACTION_SHOP) { shop.open = false; return; }
      if (actions & ACTION_CONFIRM) { buySelected(); return; }
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) { startGame(); return; }
      if (screen === SCREEN_SUMMARY) { if (world.state.final) { world.reset(); screen = SCREEN_TITLE; } else screen = SCREEN_PLAY; return; }
      if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; return; }
      if (screen === SCREEN_PLAY) { audio.unlock(); soundFor(world.actOn(world.nearestPlot())); return; }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_SHOP) { shop.open = true; return; }
    if (actions & ACTION_WATER) soundFor(world.waterPlot(world.nearestPlot()));
    if (actions & ACTION_FERT) soundFor(world.fertilise(world.nearestPlot()));
    if (actions & ACTION_REFILL) soundFor(world.refill());
    if (actions & ACTION_SELL) soundFor(world.sellAll());
    if (actions & ACTION_COMPOST) soundFor(world.makeCompost());
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const m = input.move();
    const events = world.step(STEP, m.x, m.y, false);
    soundFor(events);
    if (events & EVENT_DAY) {
      if (world.state.final) { screen = SCREEN_OVER; if (world.state.score > best) { best = world.state.score; saveBest(best); } }
      else screen = SCREEN_SUMMARY;
      announce(`Day ${world.state.daySummary.day} done. ${world.state.daySummary.earned} coins earned.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) { step(); accumulator -= STEP; }
    } else accumulator = 0;
    renderer.draw(world.state, screen, best, shop);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED; });
  announce('Sprout Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot); else runGame();
