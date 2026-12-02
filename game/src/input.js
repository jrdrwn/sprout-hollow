// Keyboard + pointer input. Held keys steer the gardener; one-shot presses are
// queued as bit flags and taken once by the loop.
export const ACTION_CONFIRM = 1, ACTION_PAUSE = 2, ACTION_WATER = 4, ACTION_FERT = 8,
  ACTION_REFILL = 16, ACTION_SELL = 32, ACTION_SHOP = 64, ACTION_COMPOST = 128;

const LEFT = new Set(['ArrowLeft', 'KeyA']), RIGHT = new Set(['ArrowRight', 'KeyD']),
  UP = new Set(['ArrowUp', 'KeyW']), DOWN = new Set(['ArrowDown', 'KeyS']),
  CONFIRM = new Set(['Space', 'Enter']), PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas, onClick) {
  let left = false, right = false, up = false, down = false, actions = 0, seedSel = -1;
  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (event.code === 'KeyQ') { if (!event.repeat) actions |= ACTION_WATER; }
    else if (event.code === 'KeyF') { if (!event.repeat) actions |= ACTION_FERT; }
    else if (event.code === 'KeyR') { if (!event.repeat) actions |= ACTION_REFILL; }
    else if (event.code === 'KeyM') { if (!event.repeat) actions |= ACTION_SELL; }
    else if (event.code === 'KeyC') { if (!event.repeat) actions |= ACTION_COMPOST; }
    else if (event.code === 'KeyB' && !event.repeat) actions |= ACTION_SHOP;
    else if (/^Digit[1-6]$/.test(event.code)) seedSel = Number(event.code.slice(5)) - 1;
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  window.addEventListener('blur', () => { left = right = up = down = false; });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2, oy = (rect.height - 720 * scale) / 2;
    onClick((event.clientX - rect.left - ox) / scale, (event.clientY - rect.top - oy) / scale);
  });
  return {
    move() { return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) }; },
    takeActions() { const t = actions; actions = 0; return t; },
    takeSeed() { const t = seedSel; seedSel = -1; return t; },
    confirm() { actions |= ACTION_CONFIRM; },
  };
}
