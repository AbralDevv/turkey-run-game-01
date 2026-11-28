// Keyboard and pointer/touch input: jump (Space/Up/W/click), slide (Down/S/swipe-down),
// hide (Down/S pressed near a haystack — hidePressed edge, world.js decides),
// burst (Shift/right-click/swipe-right), pause (P/Esc), mute (M), confirm (Space/Enter/click).

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const BURST_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyE']);
const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let jumpKey = false;
  let slideKey = false;
  let burstKey = false;
  let pointerJump = false;
  let pointerSlide = false;
  let pointerBurst = false;
  let jumpQueued = false;
  let hideQueued = false;
  let actions = 0;

  let activePointer = null;
  let startX = 0;
  let startY = 0;

  function releaseAll() {
    jumpKey = false;
    slideKey = false;
    burstKey = false;
    pointerJump = false;
    pointerSlide = false;
    pointerBurst = false;
    activePointer = null;
  }

  window.addEventListener('keydown', (e) => {
    let used = false;
    if (JUMP_KEYS.has(e.code)) {
      jumpKey = true;
      if (!e.repeat) jumpQueued = true;
      used = true;
    }
    if (SLIDE_KEYS.has(e.code)) {
      slideKey = true;
      if (!e.repeat) hideQueued = true;
      used = true;
    }
    if (BURST_KEYS.has(e.code)) {
      burstKey = true;
      used = true;
    }
    if (CONFIRM_KEYS.has(e.code)) {
      if (!e.repeat) actions |= ACTION_CONFIRM;
      used = true;
    }
    if (PAUSE_KEYS.has(e.code)) {
      if (!e.repeat) actions |= ACTION_PAUSE;
      used = true;
    }
    if (e.code === 'KeyM') {
      if (!e.repeat) actions |= ACTION_MUTE;
      used = true;
    }
    if (used) e.preventDefault();
  });

  window.addEventListener('keyup', (e) => {
    if (JUMP_KEYS.has(e.code)) jumpKey = false;
    if (SLIDE_KEYS.has(e.code)) slideKey = false;
    if (BURST_KEYS.has(e.code)) burstKey = false;
  });

  window.addEventListener('blur', releaseAll);

  target.addEventListener('contextmenu', (e) => e.preventDefault());

  target.addEventListener('pointerdown', (e) => {
    actions |= ACTION_CONFIRM;
    activePointer = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    if (e.button === 2) {
      pointerBurst = true;
      return;
    }
    const rect = target.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ry = (e.clientY - rect.top) / Math.max(1, rect.height);
    if (ry > 0.78 && rx < 0.22) {
      pointerSlide = true;
    } else if (ry > 0.78 && rx > 0.78) {
      pointerBurst = true;
    } else {
      pointerJump = true;
      jumpQueued = true;
    }
  });

  target.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointer) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (dy > 28) {
      pointerSlide = true;
      pointerJump = false;
    } else if (dx > 42) {
      pointerBurst = true;
    }
  });

  function onPointerEnd(e) {
    if (e.pointerId !== activePointer) return;
    activePointer = null;
    pointerJump = false;
    pointerSlide = false;
    pointerBurst = false;
  }

  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);

  const out = { jumpPressed: false, jumpHeld: false, slideHeld: false, burstHeld: false, hidePressed: false };

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeControls() {
      out.jumpPressed = jumpQueued;
      jumpQueued = false;
      out.jumpHeld = jumpKey || pointerJump;
      out.slideHeld = slideKey || pointerSlide;
      out.burstHeld = burstKey || pointerBurst;
      out.hidePressed = hideQueued;
      hideQueued = false;
      return out;
    },
    clearJump() {
      jumpQueued = false;
    },
  };
}
