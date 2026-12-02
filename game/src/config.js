// Sprout Hollow — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const DAY_LENGTH = 60; // seconds of play per in-game day
export const DAYS_PER_SEASON = 4;
export const TOTAL_DAYS = 16; // four seasons, then the final harvest festival

export const SEASONS = [
  { name: 'Spring', short: 'SPR', sky: '#aee3f5', sky2: '#e8f7d9', grass: '#7ec850', soil: '#8a5a33', leaf: '#5da83c', bonus: ['carrot', 'strawberry', 'sunflower'] },
  { name: 'Summer', short: 'SUM', sky: '#7ecbf2', sky2: '#fdf3c0', grass: '#6db83f', soil: '#7d4f2a', leaf: '#3f8f2f', bonus: ['tomato', 'corn', 'sunflower'] },
  { name: 'Autumn', short: 'AUT', sky: '#f2c98a', sky2: '#f7e3b0', grass: '#b08a3e', soil: '#6e4526', leaf: '#c07a2a', bonus: ['pumpkin', 'carrot', 'corn'] },
  { name: 'Winter', short: 'WIN', sky: '#c9d6e8', sky2: '#eef2f7', grass: '#cfe0d8', soil: '#5d4030', leaf: '#7a9a8a', bonus: [] },
];

export const CROPS = [
  { id: 'carrot', name: 'Carrot', grow: 14, seedPrice: 3, sell: 7, seasons: [0, 2], sprout: '#6fbf3f', fruit: '#e8722a', shape: 'root' },
  { id: 'tomato', name: 'Tomato', grow: 20, seedPrice: 5, sell: 12, seasons: [0, 1], sprout: '#4da33a', fruit: '#e23b2e', shape: 'round' },
  { id: 'pumpkin', name: 'Pumpkin', grow: 28, seedPrice: 8, sell: 20, seasons: [2], sprout: '#5da83c', fruit: '#ef8f1f', shape: 'big' },
  { id: 'strawberry', name: 'Strawberry', grow: 16, seedPrice: 6, sell: 14, seasons: [0, 1], sprout: '#57a83e', fruit: '#e8355a', shape: 'berry' },
  { id: 'corn', name: 'Corn', grow: 22, seedPrice: 7, sell: 15, seasons: [1, 2], sprout: '#6fbf3f', fruit: '#f2c230', shape: 'tall' },
  { id: 'sunflower', name: 'Sunflower', grow: 18, seedPrice: 5, sell: 12, seasons: [0, 1], sprout: '#5da83c', fruit: '#f2b705', shape: 'flower' },
];

export const GARDEN = { x: 70, y: 268, plotW: 168, plotH: 96, gapX: 14, gapY: 16, cols: 4, rows: 3 };
export const WELL = { x: 880, y: 300, w: 110, h: 120 };
export const STALL = { x: 1020, y: 300, w: 190, h: 130 };
export const SHOP_BTN = { x: 880, y: 452, w: 330, h: 46 };
export const SELL_BTN = { x: 880, y: 508, w: 330, h: 46 };
export const COMPOST_BTN = { x: 880, y: 564, w: 330, h: 46 };

export const SHOP = {
  can: { name: 'Bigger watering can (+50 water)', cost: 60 },
  bed: { name: 'Unlock the third bed (4 more plots)', cost: 80 },
  growth: { name: 'Rich soil: crops grow 25% faster', cost: 100 },
  scarecrow: { name: 'Scarecrow (keeps pests away)', cost: 50 },
  fertiliser: { name: 'Fertiliser x3', cost: 20 },
};

export const PALETTE = {
  text: '#2c2417', panel: '#fff8e6', panelEdge: '#6b4a1f', hud: '#fff3cf',
  coin: '#f2b705', water: '#3aa7e8', weed: '#3f7a2a', pest: '#7a4a2a',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'sprout-hollow.best';
