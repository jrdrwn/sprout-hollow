// Drawing only: world state + screen in, pixels out. 1280x720 playfield scaled
// to fit the window. All crop art is drawn in code — distinct shapes per crop
// and per growth stage, so a bed reads at a glance.
import { COMPOST_BTN, CROPS, DAYS_PER_SEASON, FIELD, FONT, GARDEN, PALETTE, SEASONS, SELL_BTN, SHOP_BTN, STALL, WELL } from './config.js';
import { cropById, plotRect, seasonOf } from './world.js';

export const SCREEN_TITLE = 'title', SCREEN_PLAY = 'play', SCREEN_PAUSED = 'paused',
  SCREEN_OVER = 'over', SCREEN_SUMMARY = 'summary';

const WEATHER_LABEL = { sun: '☀ Sunny', cloud: '☁ Cloudy', rain: '🌧 Rainy — free water!' };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }
  const fonts = new Map();
  function text(v, x, y, size, color, align, weight) {
    const key = size + (weight || '');
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    ctx.font = fonts.get(key); ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(v), x, y);
  }
  function rr(x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  }
  function circle(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
  function ellipse(x, y, rx, ry, fill) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }

  function drawSky(state) {
    const s = SEASONS[state.season];
    const grad = ctx.createLinearGradient(0, 0, 0, 300);
    grad.addColorStop(0, s.sky); grad.addColorStop(1, s.sky2);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, FIELD.width, 300);
    // Sun (hidden when it rains)
    if (state.weather !== 'rain') { circle(1150, 62, 34, '#ffd94d'); circle(1150, 62, 26, '#ffe98a'); }
    // Clouds drift
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 430 + state.time * 6) % 1400) - 60;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ellipse(cx, 60 + i * 26, 52, 18, 'rgba(255,255,255,0.85)');
      ellipse(cx + 34, 66 + i * 26, 38, 15, 'rgba(255,255,255,0.85)');
    }
    if (state.weather === 'rain') {
      ctx.strokeStyle = 'rgba(90,140,200,0.7)'; ctx.lineWidth = 2;
      for (let i = 0; i < 40; i += 1) {
        const rx = (i * 97 + state.time * 240) % 1280, ry = (i * 53 + state.time * 420) % 260;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 16); ctx.stroke();
      }
    }
    // Hills + trees
    ctx.fillStyle = s.grass; ctx.fillRect(0, 240, FIELD.width, 480);
    ctx.fillStyle = '#5da83c';
    for (let i = 0; i < 9; i += 1) { const tx = 30 + i * 145; circle(tx, 248, 26, '#4c8f33'); ctx.fillStyle = '#6b4a1f'; ctx.fillRect(tx - 4, 248, 8, 18); ctx.fillStyle = '#4c8f33'; }
    // Fence along the back of the garden
    ctx.fillStyle = '#a9804e';
    for (let x = 60; x < 860; x += 42) ctx.fillRect(x, 236, 8, 30);
    ctx.fillRect(56, 244, 800, 6); ctx.fillRect(56, 258, 800, 6);
  }

  function drawCrop(plot, r) {
    const cx = r.x + r.w / 2, base = r.y + r.h - 14;
    const crop = cropById(plot.crop);
    if (plot.stage === 0) { // seeds: little dots
      ctx.fillStyle = '#f7e9c8';
      for (let i = 0; i < 3; i += 1) circle(cx - 16 + i * 16, base - 4, 3.5, '#f7e9c8');
      return;
    }
    const h = [0, 16, 30, 46, 58][plot.stage];
    // stem + leaves
    ctx.strokeStyle = crop.sprout; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - h); ctx.stroke();
    ctx.fillStyle = crop.sprout;
    ellipse(cx - 12, base - h * 0.6, 12, 6, crop.sprout);
    ellipse(cx + 12, base - h * 0.75, 12, 6, crop.sprout);
    if (plot.stage === 1) { circle(cx, base - h - 4, 6, crop.sprout); return; }
    if (plot.stage === 2) { circle(cx, base - h - 5, 9, crop.sprout); return; }
    // mature fruit, distinct per crop
    if (crop.shape === 'root') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.moveTo(cx - 10, base - 26); ctx.lineTo(cx + 10, base - 26); ctx.lineTo(cx, base - 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3f8f2f'; ellipse(cx, base - 30, 12, 5, '#3f8f2f');
    } else if (crop.shape === 'big') {
      ellipse(cx, base - 16, 26, 18, crop.fruit);
      ctx.strokeStyle = '#c96a10'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, base - 32); ctx.lineTo(cx, base - 2); ctx.stroke();
    } else if (crop.shape === 'tall') {
      ctx.fillStyle = crop.fruit; rr(cx - 9, base - 52, 18, 40, 8, crop.fruit);
      ctx.strokeStyle = '#d9a400'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo(cx - 9, base - 44 + i * 12); ctx.lineTo(cx + 9, base - 44 + i * 12); ctx.stroke(); }
    } else if (crop.shape === 'flower') {
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ellipse(cx + Math.cos(a) * 16, base - h - 6 + Math.sin(a) * 16, 9, 5, '#ffd94d');
      }
      circle(cx, base - h - 6, 10, '#8a5a1f');
    } else if (crop.shape === 'berry') {
      circle(cx - 12, base - 18, 8, crop.fruit); circle(cx + 12, base - 22, 8, crop.fruit); circle(cx, base - 12, 9, crop.fruit);
    } else { // round tomato
      circle(cx - 11, base - 16, 10, crop.fruit); circle(cx + 11, base - 20, 10, crop.fruit); circle(cx, base - 10, 11, crop.fruit);
    }
    if (plot.stage === 4) { // ready sparkle
      ctx.fillStyle = '#fff'; text('✦', cx + 26, base - h - 14, 18, '#fff', 'center');
    }
  }

  function drawGarden(state) {
    for (let row = 0; row < GARDEN.rows; row += 1) {
      const locked = row >= state.bedsUnlocked;
      for (let col = 0; col < GARDEN.cols; col += 1) {
        const p = state.plots[row * GARDEN.cols + col];
        const r = plotRect(col, row);
        rr(r.x, r.y, r.w, r.h, 10, locked ? '#b9a98c' : (p.tilled ? '#7a4a26' : '#9c7a4d'), '#5d3a1a');
        if (locked) { text('🔒 Buy bed 3', r.x + r.w / 2, r.y + r.h / 2 + 6, 16, '#5d4a2a', 'center'); continue; }
        if (p.tilled) {
          // furrows + moisture sheen
          ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
          for (let i = 1; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + i * r.h / 4); ctx.lineTo(r.x + r.w - 8, r.y + i * r.h / 4); ctx.stroke(); }
          if (p.moisture > 0.5) { ctx.fillStyle = 'rgba(58,167,232,0.18)'; ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8); }
          if (p.crop) drawCrop(p, r);
          if (p.spoiled) { text('💀 spoiled', r.x + r.w / 2, r.y + 22, 15, '#fff', 'center', 'bold'); }
          else if (p.stage >= 4) { text('READY!', r.x + r.w / 2, r.y + 22, 15, '#ffe98a', 'center', 'bold'); }
          if (p.weed) { text('🌿 weed!', r.x + 14, r.y + 22, 14, '#d8f7c0', 'left', 'bold'); }
          if (p.pest) { text('🐛 pest!', r.x + r.w - 14, r.y + 22, 14, '#ffd0a0', 'right', 'bold'); }
          if (p.fertilised) { text('✦', r.x + r.w - 12, r.y + r.h - 8, 14, '#ffe98a', 'right'); }
        } else {
          text('grass — press Space to till', r.x + r.w / 2, r.y + r.h / 2 + 5, 13, '#e8dcc0', 'center');
        }
      }
    }
    // Scarecrow
    if (state.scarecrow) {
      const sx = 845, sy = 300;
      ctx.strokeStyle = '#6b4a1f'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 70); ctx.moveTo(sx - 22, sy + 18); ctx.lineTo(sx + 22, sy + 18); ctx.stroke();
      circle(sx, sy - 8, 12, '#f2c230'); ctx.fillStyle = '#c96a2a';
      ctx.beginPath(); ctx.moveTo(sx - 22, sy + 18); ctx.lineTo(sx + 22, sy + 18); ctx.lineTo(sx, sy + 48); ctx.closePath(); ctx.fill();
    }
  }

  function drawGardener(state) {
    const g = state.gardener, x = g.x, y = g.y;
    // shadow
    ellipse(x, y + 26, 22, 7, 'rgba(0,0,0,0.25)');
    // legs, body (green apron), head with straw hat
    ctx.fillStyle = '#3a5a8a'; ctx.fillRect(x - 11, y + 6, 8, 20); ctx.fillRect(x + 3, y + 6, 8, 20);
    ctx.fillStyle = '#4da33a'; rr(x - 15, y - 16, 30, 26, 8, '#4da33a');
    ctx.fillStyle = '#f7c98a'; circle(x, y - 26, 12, '#f7c98a');
    ctx.fillStyle = '#f2c230'; ellipse(x, y - 32, 20, 6, '#f2c230'); rr(x - 8, y - 42, 16, 10, 4, '#f2c230');
    // watering can in hand (blue, tilted, with drops when watering)
    const cx = x + 20 * g.facing;
    ctx.fillStyle = '#3aa7e8'; rr(cx - 10, y - 14, 22, 16, 4, '#3aa7e8');
    ctx.strokeStyle = '#2a7ab8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx + 10 * g.facing, y - 8); ctx.lineTo(cx + 22 * g.facing, y + 2); ctx.stroke();
    circle(cx + 23 * g.facing, y + 4, 3, '#7ecbf2');
    ctx.fillStyle = '#fff'; text('💧', cx + 23 * g.facing, y + 22, 12, '#fff', 'center');
  }

  function drawWellStall(state) {
    // Well
    rr(WELL.x, WELL.y, WELL.w, WELL.h, 10, '#b9a98c', '#6b4a1f');
    ctx.fillStyle = '#5d7a8a'; ellipse(WELL.x + WELL.w / 2, WELL.y + 34, 34, 12, '#3a6a8a');
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(WELL.x + 8, WELL.y - 26, 8, 30); ctx.fillRect(WELL.x + WELL.w - 16, WELL.y - 26, 8, 30);
    ctx.fillStyle = '#a34a2a'; ctx.beginPath(); ctx.moveTo(WELL.x - 4, WELL.y - 26); ctx.lineTo(WELL.x + WELL.w / 2, WELL.y - 48); ctx.lineTo(WELL.x + WELL.w + 4, WELL.y - 26); ctx.closePath(); ctx.fill();
    text('⛲ Well', WELL.x + WELL.w / 2, WELL.y + WELL.h - 12, 15, '#2c2417', 'center', 'bold');
    text('refill: press R', WELL.x + WELL.w / 2, WELL.y + WELL.h + 16, 12, '#fff', 'center');
    // Market stall
    rr(STALL.x, STALL.y, STALL.w, STALL.h, 10, '#fff3cf', '#6b4a1f');
    ctx.fillStyle = '#e23b2e'; ctx.beginPath(); ctx.moveTo(STALL.x - 6, STALL.y); ctx.lineTo(STALL.x + STALL.w / 2, STALL.y - 26); ctx.lineTo(STALL.x + STALL.w + 6, STALL.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i += 1) ctx.fillRect(STALL.x + 6 + i * 38, STALL.y - 2, 18, 8);
    text('🛖 Market Stall', STALL.x + STALL.w / 2, STALL.y + 30, 17, '#2c2417', 'center', 'bold');
    text('sell your harvest here', STALL.x + STALL.w / 2, STALL.y + 52, 13, '#6b4a1f', 'center');
    text('🥕🍅🎃🍓🌽🌻', STALL.x + STALL.w / 2, STALL.y + 82, 20, '#2c2417', 'center');
    text('press M to sell all', STALL.x + STALL.w / 2, STALL.y + 108, 13, '#2c2417', 'center');
    // Buttons
    rr(SHOP_BTN.x, SHOP_BTN.y, SHOP_BTN.w, SHOP_BTN.h, 10, '#4da33a', '#2f6a1f');
    text('🛒 Shop — seeds, tools & upgrades  (B)', SHOP_BTN.x + SHOP_BTN.w / 2, SHOP_BTN.y + 30, 17, '#fff', 'center', 'bold');
    rr(SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h, 10, '#f2b705', '#8a6a00');
    text('💰 Sell all harvest  (M)', SELL_BTN.x + SELL_BTN.w / 2, SELL_BTN.y + 30, 17, '#2c2417', 'center', 'bold');
    rr(COMPOST_BTN.x, COMPOST_BTN.y, COMPOST_BTN.w, COMPOST_BTN.h, 10, '#8a6a3a', '#5d4030');
    text(`♻ Compost → fertiliser  (C)  · compost: ${state.compost}`, COMPOST_BTN.x + COMPOST_BTN.w / 2, COMPOST_BTN.y + 30, 16, '#fff', 'center', 'bold');
    text(`Fertiliser: ${state.fertiliser}  ·  Scarecrow: ${state.scarecrow ? 'yes ✓' : 'no'}  ·  Can: ${state.canMax}`, 880, 630, 14, '#fff', 'left');
  }

  function drawHud(state) {
    // Top bar
    rr(0, 0, FIELD.width, 64, 0, PALETTE.hud, '#6b4a1f');
    text(`🪙 ${state.coins} coins`, 16, 26, 24, '#2c2417', 'left', 'bold');
    text(`⭐ Score ${state.score}   Lv ${state.level}`, 16, 50, 15, '#6b4a1f', 'left');
    // Day + season calendar strip
    const s = SEASONS[state.season];
    text(`Day ${state.day}/16 · ${s.name}`, 330, 26, 22, '#2c2417', 'left', 'bold');
    for (let i = 0; i < 4; i += 1) {
      const bx = 330 + i * 62, by = 34;
      rr(bx, by, 56, 20, 6, i === state.season ? SEASONS[i].grass : '#e8dcc0', '#6b4a1f');
      text(SEASONS[i].short, bx + 28, by + 15, 12, i === state.season ? '#fff' : '#6b4a1f', 'center', 'bold');
    }
    // day dots within season
    const dayInSeason = (state.day - 1) % DAYS_PER_SEASON;
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) circle(596 + d * 16, 44, 6, d <= dayInSeason ? '#4da33a' : '#d8cbb0');
    text(WEATHER_LABEL[state.weather], 700, 26, 17, '#2c2417', 'left');
    const dayPct = Math.round((state.time / 60) * 100);
    text(`Day progress ${dayPct}%`, 700, 48, 13, '#6b4a1f', 'left');
    // Water meter
    text('💧 Water', 1010, 26, 17, '#2c2417', 'left', 'bold');
    rr(1010, 32, 180, 16, 8, '#d8e8f0', '#2a7ab8');
    rr(1010, 32, 180 * (state.water / state.canMax), 16, 8, '#3aa7e8');
    text(`${Math.round(state.water)}/${state.canMax}`, 1195, 46, 14, '#2c2417', 'left');
    // Goal
    const goal = state.goal, gc = cropById(goal.crop);
    text(`🎯 Goal: harvest ${goal.need} ${gc.name} — ${goal.have}/${goal.need}  (+${goal.reward}🪙)`, 16, 88, 17, '#fff', 'left', 'bold');
    // Message line
    text(state.message, 16, 112, 15, '#fff', 'left');
    // Bottom inventory bar
    rr(0, 648, FIELD.width, 72, 0, 'rgba(44,36,23,0.88)');
    text('Seeds (1-6):', 16, 678, 15, '#ffe98a', 'left', 'bold');
    CROPS.forEach((c, i) => {
      const bx = 130 + i * 118;
      rr(bx, 658, 108, 52, 8, i === state.selectedSeed ? '#ffe98a' : '#fff8e6', '#6b4a1f');
      text(`${i + 1} ${c.name} ×${state.seeds[c.id] || 0}`, bx + 54, 678, 14, '#2c2417', 'center', 'bold');
      text(`sell ${c.sell}🪙 · ${c.grow}s`, bx + 54, 698, 12, '#6b4a1f', 'center');
    });
    let hx = 860;
    text('Harvest:', hx, 678, 15, '#ffe98a', 'left', 'bold');
    text(CROPS.map((c) => `${c.name.slice(0, 3)}:${state.harvest[c.id] || 0}`).join('  '), hx + 90, 678, 13, '#fff', 'left');
    text('Click a plot to till / plant / water / harvest it', hx + 90, 700, 13, '#d8cbb0', 'left');
    text('Move ←→↑↓/WASD · Space: till/plant/water/harvest · Q water · F fertilise · R refill · B shop · M sell · P pause', 16, 716, 12, '#d8cbb0', 'left');
  }

  function drawShop(state, shopSel) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    rr(340, 90, 600, 500, 14, PALETTE.panel, PALETTE.panelEdge);
    text('🛒 Garden Shop', 640, 140, 32, '#2c2417', 'center', 'bold');
    text(`Coins: ${state.coins}`, 640, 168, 20, '#6b4a1f', 'center');
    const rows = [];
    CROPS.forEach((c) => rows.push({ label: `${c.name} seeds ×5 — ${c.seedPrice * 5} coins`, key: `seed:${c.id}` }));
    rows.push({ label: `Bigger can (+50) — ${60} coins`, key: 'can' });
    rows.push({ label: `Unlock bed 3 — ${80} coins`, key: 'bed' });
    rows.push({ label: `Rich soil +25% growth — ${100} coins`, key: 'growth' });
    rows.push({ label: `Scarecrow — ${50} coins`, key: 'scarecrow' });
    rows.push({ label: `Fertiliser ×3 — ${20} coins`, key: 'fertiliser' });
    rows.forEach((row, i) => {
      const y = 190 + i * 34;
      if (i === shopSel) rr(370, y - 22, 540, 30, 8, '#ffe98a');
      text(row.label, 380, y, 17, '#2c2417', 'left', i === shopSel ? 'bold' : '');
    });
    text('↑↓ choose · Enter buy · B/Esc close', 640, 560, 16, '#6b4a1f', 'center');
  }

  function drawPanel(title, lines, prompt) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const h = 150 + lines.length * 32;
    rr((FIELD.width - 620) / 2, (FIELD.height - h) / 2, 620, h, 16, PALETTE.panel, PALETTE.panelEdge);
    const y0 = (FIELD.height - h) / 2;
    text(title, FIELD.width / 2, y0 + 64, 40, '#2c2417', 'center', 'bold');
    lines.forEach((l, i) => text(l, FIELD.width / 2, y0 + 112 + i * 32, 19, '#6b4a1f', 'center'));
    text(prompt, FIELD.width / 2, y0 + h - 28, 20, '#4da33a', 'center', 'bold');
  }

  function drawSummary(state) {
    const d = state.daySummary || { day: state.day, season: SEASONS[state.season].name, earned: 0, harvested: 0, coins: state.coins, score: state.score };
    const last = state.final;
    drawPanel(last ? '🌻 Harvest Festival — Final Summary!' : `🌙 Day ${d.day} done — ${d.season} Summary`, [
      `Coins earned today: ${d.earned}   ·   Crops harvested: ${d.harvested}`,
      `Coins now: ${d.coins}   ·   Score: ${d.score}   ·   Level ${state.level}`,
      last ? 'Four seasons of gardening — thank you for playing Sprout Hollow!' : `Tomorrow: Day ${state.day + 1} — ${SEASONS[seasonOf(state.day + 1)].name} is coming.`,
      last ? '' : `Next goal: harvest ${state.goal.need} ${cropById(state.goal.crop).name} (+${state.goal.reward} coins)`,
    ], last ? 'Press Space to play again' : 'Press Space for the next day');
  }

  function draw(state, screen, best, shop) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2c2417'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state); drawGarden(state); drawWellStall(state); drawGardener(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('🌱 Sprout Hollow', [
        'Till the soil, plant 6 crops, water, harvest and sell.',
        'Seasons change the garden — plant what each season loves.',
        'Weeds, pests and spoiled crops are part of the job.',
        `Best score: ${best}`,
      ], 'Press Space or click to start gardening');
      return;
    }
    drawHud(state);
    if (shop.open) drawShop(state, shop.sel);
    else if (screen === SCREEN_PAUSED) drawPanel('Paused', ['The crops will wait for you.'], 'Press P to resume');
    else if (screen === SCREEN_SUMMARY || screen === SCREEN_OVER) drawSummary(state);
    resize._done = true;
  }
  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
