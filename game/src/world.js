// Sprout Hollow rules: no drawing, no browser. Plots, crops, seasons, weather,
// weeds, pests, fertiliser, compost, goals, shop, score and level live here.
// step() advances one fixed step and returns what happened as bit flags.
import { CROPS, DAY_LENGTH, DAYS_PER_SEASON, GARDEN, SEASONS, SHOP, TOTAL_DAYS } from './config.js';
import { pick } from './random.js';

export const EVENT_DIG = 1, EVENT_PLANT = 2, EVENT_WATER = 4, EVENT_HARVEST = 8,
  EVENT_COIN = 16, EVENT_WEED = 32, EVENT_PEST = 64, EVENT_GOAL = 128,
  EVENT_DAY = 256, EVENT_OVER = 512, EVENT_ERROR = 1024, EVENT_RAIN = 2048;

export function cropById(id) { return CROPS.find((c) => c.id === id); }
export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW, h: GARDEN.plotH,
  };
}
export function seasonOf(day) { return Math.floor((day - 1) / DAYS_PER_SEASON) % 4; }

export function createWorld(random) {
  const plots = [];
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      plots.push({ col, row, bed: row, tilled: false, crop: null, growth: 0, stage: 0, moisture: 0, weed: false, pest: false, fertilised: false, readyAge: 0, spoiled: false });
    }
  }
  const state = {
    plots, coins: 40, day: 1, time: 0, weather: 'sun', season: 0,
    water: 100, canMax: 100, bedsUnlocked: 2, growthBoost: 1, scarecrow: false,
    seeds: { carrot: 4, tomato: 2, pumpkin: 1, strawberry: 2, corn: 2, sunflower: 2 },
    harvest: { carrot: 0, tomato: 0, pumpkin: 0, strawberry: 0, corn: 0, sunflower: 0 },
    fertiliser: 1, compost: 0, score: 0, xp: 0, level: 1, earnedToday: 0, harvestedToday: 0,
    goal: { crop: 'carrot', need: 4, have: 0, reward: 25 },
    gardener: { x: 430, y: 640, tx: 430, ty: 640, facing: 1 },
    selectedSeed: 0, tool: 'can', message: 'Till a plot, then plant a seed!',
    daySummary: null, final: false, weedTimer: 6, pestTimer: 9, rainDrops: [],
  };

  function seasonMult(crop) {
    const s = state.season;
    if (s === 3) return 0.5; // winter: everything sulks
    return crop.seasons.includes(s) ? 1.35 : 0.75;
  }
  function newGoal() {
    const crop = pick(random, CROPS);
    const need = 3 + Math.min(4, state.level);
    state.goal = { crop: crop.id, need, have: 0, reward: 15 + need * 6 };
  }
  function newWeather() {
    const r = random();
    state.weather = r < 0.55 ? 'sun' : r < 0.8 ? 'cloud' : 'rain';
    if (state.weather === 'rain') {
      state.water = state.canMax;
      for (const p of plots) if (p.tilled) p.moisture = 1;
    }
  }
  function reset() {
    for (const p of plots) { p.tilled = false; p.crop = null; p.growth = 0; p.stage = 0; p.moisture = 0; p.weed = false; p.pest = false; p.fertilised = false; p.readyAge = 0; p.spoiled = false; }
    Object.assign(state, {
      coins: 40, day: 1, time: 0, weather: 'sun', season: 0, water: 100, canMax: 100,
      bedsUnlocked: 2, growthBoost: 1, scarecrow: false, fertiliser: 1, compost: 0,
      score: 0, xp: 0, level: 1, earnedToday: 0, harvestedToday: 0, final: false, daySummary: null,
    });
    state.seeds = { carrot: 4, tomato: 2, pumpkin: 1, strawberry: 2, corn: 2, sunflower: 2 };
    state.harvest = { carrot: 0, tomato: 0, pumpkin: 0, strawberry: 0, corn: 0, sunflower: 0 };
    state.gardener.x = 430; state.gardener.y = 640; state.gardener.tx = 430; state.gardener.ty = 640;
    state.selectedSeed = 0; state.tool = 'can';
    newGoal(); newWeather();
  }
  function nearestPlot() {
    let best = null, bd = Infinity;
    for (const p of plots) {
      if (p.bed >= state.bedsUnlocked) continue;
      const r = plotRect(p.col, p.row), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      const d = (cx - state.gardener.x) ** 2 + (cy - state.gardener.y) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  function plotAt(x, y) {
    for (const p of plots) {
      if (p.bed >= state.bedsUnlocked) continue;
      const r = plotRect(p.col, p.row);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return p;
    }
    return null;
  }
  function addXp(n) {
    state.xp += n; state.score += n;
    const lvl = 1 + Math.floor(state.xp / 120);
    if (lvl > state.level) { state.level = lvl; state.message = `Level ${lvl}! The garden loves you.`; }
  }
  // Context action on a plot: till -> plant -> water -> harvest, weed/pest first.
  function actOn(plot) {
    if (!plot) return EVENT_ERROR;
    const g = state.gardener;
    g.tx = plotRect(plot.col, plot.row).x + GARDEN.plotW / 2; g.ty = plotRect(plot.col, plot.row).y + GARDEN.plotH + 14;
    if (plot.weed) { plot.weed = false; addXp(3); state.message = 'Weed pulled! Growth speeds back up.'; return EVENT_WEED; }
    if (plot.pest) { plot.pest = false; addXp(3); state.message = 'Pest shooed away!'; return EVENT_PEST; }
    if (plot.spoiled) { plot.crop = null; plot.spoiled = false; plot.growth = 0; plot.stage = 0; state.compost += 1; state.message = 'Spoiled crop composted (+1 compost).'; return EVENT_DIG; }
    if (!plot.tilled) { plot.tilled = true; plot.moisture = 0.4; addXp(2); state.message = 'Soil tilled. Plant a seed (keys 1-6)!'; return EVENT_DIG; }
    if (!plot.crop) {
      const crop = CROPS[state.selectedSeed];
      if ((state.seeds[crop.id] || 0) <= 0) { state.message = `No ${crop.name} seeds left — buy more at the shop!`; return EVENT_ERROR; }
      state.seeds[crop.id] -= 1; plot.crop = crop.id; plot.growth = 0; plot.stage = 0; plot.readyAge = 0;
      addXp(4); state.message = `${crop.name} planted! Water it (it loves ${SEASONS[state.season].name}).`;
      return EVENT_PLANT;
    }
    if (plot.stage >= 4) {
      const crop = cropById(plot.crop);
      state.harvest[crop.id] += 1; state.harvestedToday += 1; addXp(8);
      if (state.goal.crop === crop.id) {
        state.goal.have += 1;
        if (state.goal.have >= state.goal.need) {
          state.coins += state.goal.reward; state.earnedToday += state.goal.reward; addXp(20);
          state.message = `Goal complete! +${state.goal.reward} coins for ${state.goal.need} ${crop.name}s.`;
          plot.crop = null; plot.growth = 0; plot.stage = 0; plot.readyAge = 0;
          return EVENT_HARVEST | EVENT_GOAL;
        }
      }
      state.message = `${crop.name} harvested! Sell it at the market stall.`;
      plot.crop = null; plot.growth = 0; plot.stage = 0; plot.readyAge = 0;
      return EVENT_HARVEST;
    }
    return waterPlot(plot);
  }
  function waterPlot(plot) {
    if (state.water < 10) { state.message = 'Can is empty! Refill at the well (walk to it / press R).'; return EVENT_ERROR; }
    state.water = Math.max(0, state.water - 10);
    plot.moisture = 1;
    if (plot.crop) { plot.growth = Math.min(1, plot.growth + 0.04); }
    addXp(1); state.message = 'Watered! Rain does this for free.';
    return EVENT_WATER;
  }
  function refill() {
    state.water = state.canMax; state.message = 'Can refilled at the well.';
    return EVENT_WATER;
  }
  function fertilise(plot) {
    if (!plot || !plot.crop || plot.fertilised) return EVENT_ERROR;
    if (state.fertiliser <= 0) { state.message = 'No fertiliser — make it from compost or buy it.'; return EVENT_ERROR; }
    state.fertiliser -= 1; plot.fertilised = true; plot.growth = Math.min(1, plot.growth + 0.15);
    state.message = 'Fertiliser! This crop will sprint.';
    return EVENT_PLANT;
  }
  function sellAll() {
    let total = 0, count = 0;
    for (const c of CROPS) { const n = state.harvest[c.id]; if (n > 0) { total += n * c.sell; count += n; state.harvest[c.id] = 0; } }
    if (count === 0) { state.message = 'Nothing to sell — harvest something first!'; return EVENT_ERROR; }
    state.coins += total; state.earnedToday += total; addXp(count * 5);
    state.message = `Sold ${count} crops for ${total} coins!`;
    return EVENT_COIN;
  }
  function buySeed(id, n) {
    const crop = cropById(id);
    const cost = crop.seedPrice * n;
    if (state.coins < cost) { state.message = `Need ${cost} coins for ${n} ${crop.name} seeds.`; return EVENT_ERROR; }
    state.coins -= cost; state.seeds[id] = (state.seeds[id] || 0) + n;
    state.message = `Bought ${n} ${crop.name} seeds.`;
    return EVENT_COIN;
  }
  function buyUpgrade(key) {
    const item = SHOP[key];
    if (!item) return EVENT_ERROR;
    if (state.coins < item.cost) { state.message = `Need ${item.cost} coins.`; return EVENT_ERROR; }
    if (key === 'bed' && state.bedsUnlocked >= 3) return EVENT_ERROR;
    if (key === 'scarecrow' && state.scarecrow) return EVENT_ERROR;
    state.coins -= item.cost;
    if (key === 'can') state.canMax += 50;
    if (key === 'bed') state.bedsUnlocked = 3;
    if (key === 'growth') state.growthBoost *= 1.25;
    if (key === 'scarecrow') state.scarecrow = true;
    if (key === 'fertiliser') state.fertiliser += 3;
    state.message = `Bought: ${item.name}!`;
    return EVENT_COIN;
  }
  function makeCompost() {
    if (state.compost < 2) { state.message = 'Need 2 compost to make fertiliser (compost spoiled crops).'; return EVENT_ERROR; }
    state.compost -= 2; state.fertiliser += 1;
    state.message = 'Compost turned into fertiliser!';
    return EVENT_PLANT;
  }
  function endDay() {
    const earned = state.earnedToday, harvested = state.harvestedToday;
    state.daySummary = { day: state.day, season: SEASONS[state.season].name, earned, harvested, coins: state.coins, score: state.score };
    state.earnedToday = 0; state.harvestedToday = 0; state.time = 0;
    if (state.day >= TOTAL_DAYS) { state.final = true; return EVENT_DAY | EVENT_OVER; }
    state.day += 1;
    state.season = seasonOf(state.day);
    newGoal(); newWeather();
    return EVENT_DAY;
  }
  function step(dt, moveX, moveY, harmless) {
    let events = 0;
    if (harmless) return events;
    // Gardener: keys move directly; a click sets tx/ty and the gardener walks there.
    const g = state.gardener;
    if (moveX || moveY) {
      g.x = Math.max(90, Math.min(840, g.x + moveX * 260 * dt));
      g.y = Math.max(280, Math.min(660, g.y + moveY * 260 * dt));
      g.tx = g.x; g.ty = g.y; if (moveX) g.facing = moveX > 0 ? 1 : -1;
    } else {
      const dx = g.tx - g.x, dy = g.ty - g.y, dist = Math.hypot(dx, dy);
      if (dist > 2) { const sp = Math.min(dist, 260 * dt); g.x += (dx / dist) * sp; g.y += (dy / dist) * sp; g.facing = dx >= 0 ? 1 : -1; }
    }
    state.time += dt;
    // Growth
    for (const p of plots) {
      if (!p.crop || p.bed >= state.bedsUnlocked) continue;
      const crop = cropById(p.crop);
      p.moisture = Math.max(0, p.moisture - dt * 0.03);
      let rate = (1 / crop.grow) * seasonMult(crop) * state.growthBoost;
      rate *= p.moisture > 0.15 ? 1 : 0.35;
      if (p.weed) rate *= 0.5;
      if (p.pest) rate *= 0.6;
      if (p.fertilised) rate *= 1.6;
      if (state.weather === 'rain') rate *= 1.2;
      p.growth = Math.min(1, p.growth + rate * dt);
      p.stage = Math.min(4, Math.floor(p.growth * 5));
      if (p.stage >= 4) { p.readyAge += dt; if (p.readyAge > 25) p.spoiled = true; }
    }
    // Weeds and pests
    state.weedTimer -= dt;
    if (state.weedTimer <= 0) {
      state.weedTimer = 7 + random() * 6;
      const candidates = plots.filter((p) => p.crop && !p.weed && p.bed < state.bedsUnlocked);
      if (candidates.length) { pick(random, candidates).weed = true; events |= EVENT_WEED; }
    }
    state.pestTimer -= dt;
    if (state.pestTimer <= 0) {
      state.pestTimer = 10 + random() * 8;
      if (!(state.scarecrow && random() < 0.8)) {
        const candidates = plots.filter((p) => p.crop && p.stage >= 2 && !p.pest && p.bed < state.bedsUnlocked);
        if (candidates.length) { pick(random, candidates).pest = true; events |= EVENT_PEST; }
      }
    }
    if (state.weather === 'rain' && random() < 0.3) state.water = state.canMax;
    if (state.time >= DAY_LENGTH) events |= endDay();
    return events;
  }
  // Deterministic staged scenes for screenshots: real state, set directly.
  function stageScene(name) {
    reset();
    if (name === 'start') {
      plots[0].tilled = true; plots[1].tilled = true; plots[4].tilled = true;
      plots[0].crop = 'carrot'; plots[0].growth = 0.08; plots[0].stage = 0; plots[0].moisture = 0.8;
      state.gardener.x = 300; state.gardener.y = 620; state.gardener.tx = 300; state.gardener.ty = 620;
      state.message = 'Welcome to Sprout Hollow!';
      return;
    }
    if (name === 'play') {
      const plan = [
        ['carrot', 0.12, 0], ['tomato', 0.35, 1], ['pumpkin', 0.55, 2], ['strawberry', 0.82, 3],
        ['corn', 1, 4], ['sunflower', 0.68, 3], ['carrot', 1, 4], ['tomato', 0.22, 1],
      ];
      plots.forEach((p, i) => { if (i < 8) { p.tilled = true; p.moisture = i % 2 ? 0.9 : 0.4; const [id, gr, st] = plan[i]; p.crop = id; p.growth = gr; p.stage = st; } });
      plots[2].weed = true; plots[5].pest = true; plots[3].fertilised = true;
      state.coins = 127; state.water = 62; state.day = 3; state.season = 0; state.time = 28;
      state.weather = 'sun'; state.score = 342; state.xp = 250; state.level = 3;
      state.seeds = { carrot: 5, tomato: 3, pumpkin: 2, strawberry: 4, corn: 3, sunflower: 2 };
      state.harvest = { carrot: 3, tomato: 2, pumpkin: 0, strawberry: 1, corn: 0, sunflower: 2 };
      state.goal = { crop: 'carrot', need: 5, have: 3, reward: 45 };
      state.gardener.x = 560; state.gardener.y = 560; state.gardener.tx = 560; state.gardener.ty = 560;
      state.message = 'Water the thirsty tomatoes!';
      return;
    }
    // end: season summary after a full season
    state.day = 4; state.season = 0; state.time = 59; state.coins = 486; state.score = 1240; state.xp = 480; state.level = 5;
    plots.forEach((p, i) => { if (i < 8) { p.tilled = true; p.crop = planEnd(i); p.growth = 1; p.stage = 4; p.moisture = 0.6; } });
    state.harvest = { carrot: 6, tomato: 4, pumpkin: 2, strawberry: 5, corn: 3, sunflower: 4 };
    state.daySummary = { day: 4, season: 'Spring', earned: 214, harvested: 18, coins: 486, score: 1240 };
    function planEnd(i) { return ['carrot', 'tomato', 'pumpkin', 'strawberry', 'corn', 'sunflower', 'carrot', 'tomato'][i]; }
  }
  reset();
  return { state, reset, step, actOn, waterPlot, refill, fertilise, sellAll, buySeed, buyUpgrade, makeCompost, endDay, nearestPlot, plotAt, stageScene, newGoal };
}
