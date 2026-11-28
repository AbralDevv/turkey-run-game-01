// Player turkey state and physics: auto-run, jump (coyote + buffer + variable
// height), slide (low hitbox + fast-fall), speed burst, shield, hit/stumble
// recovery, and HIDING in a haystack (hidden: frozen, only eyes + tail tip
// show; moving or jumping breaks the hide).
import { FIELD, TURKEY } from './config.js';

export const TURKEY_JUMP = 1;
export const TURKEY_SLIDE = 2;
export const TURKEY_BURST = 4;
export const TURKEY_STEP = 8;
export const TURKEY_LAND = 16;
export const TURKEY_HIDE = 32;
export const TURKEY_REVEAL = 64;

export function createTurkey() {
  const t = {
    x: TURKEY.x,
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    onGround: true,
    sliding: false,
    slideTimer: 0,
    coyote: 0,
    jumpBuf: 0,
    bursting: false,
    burst: TURKEY.burstStart,
    invuln: 0,
    stumble: 0,
    shield: false,
    runPhase: 0,
    wingFlap: 0,
    stepTimer: TURKEY.stepInterval,
    caught: false,
    hidden: false,
    hideTimer: 0,
  };
  return t;
}

export function resetTurkey(t) {
  t.x = TURKEY.x;
  t.y = FIELD.groundY - TURKEY.height;
  t.vy = 0;
  t.width = TURKEY.width;
  t.height = TURKEY.height;
  t.onGround = true;
  t.sliding = false;
  t.slideTimer = 0;
  t.coyote = 0;
  t.jumpBuf = 0;
  t.bursting = false;
  t.burst = TURKEY.burstStart;
  t.invuln = 0;
  t.stumble = 0;
  t.shield = false;
  t.runPhase = 0;
  t.wingFlap = 0;
  t.stepTimer = TURKEY.stepInterval;
  t.caught = false;
  t.hidden = false;
  t.hideTimer = 0;
}

export function turkeySpeedMult(t) {
  if (t.hidden) return 0;
  if (t.stumble > 0) return TURKEY.stumbleMult;
  if (t.bursting) return TURKEY.burstMult;
  return 1;
}

export function turkeyHitbox(t, out) {
  // Narrow hitbox (62px of the 92px sprite): the beak/tail feathers are not
  // solid, and a wide box made jumps clip haystacks on the way down.
  out.x = t.x + 15;
  out.y = t.y + 5;
  out.width = t.width - 30;
  out.height = t.height - 6;
  return out;
}

export function hideTurkey(t) {
  if (!t || t.hidden || !t.onGround || t.caught) return false;
  t.hidden = true;
  t.hideTimer = 2.6;
  t.sliding = false;
  t.bursting = false;
  return true;
}

export function revealTurkey(t) {
  if (!t || !t.hidden) return false;
  t.hidden = false;
  t.hideTimer = 0;
  return true;
}

export function turkeyHidden(t) {
  return Boolean(t && t.hidden);
}

export function updateTurkey(t, dt, ctrl, harmless) {
  let flags = 0;
  if (harmless) {
    t.runPhase += dt * 11;
    t.wingFlap += dt * 8;
    t.y = FIELD.groundY - TURKEY.height - Math.abs(Math.sin(t.runPhase * 0.5)) * 4;
    return 0;
  }

  // Hidden: frozen in the haystack. Any jump / burst / slide input breaks cover.
  if (t.hidden) {
    if (ctrl.jumpPressed || ctrl.burstHeld || ctrl.slideHeld) {
      revealTurkey(t);
      flags |= TURKEY_REVEAL;
    } else {
      t.hideTimer = Math.max(0, t.hideTimer - dt);
      if (t.hideTimer <= 0) revealTurkey(t);
      return flags;
    }
  }

  if (t.invuln > 0) t.invuln = Math.max(0, t.invuln - dt);
  if (t.stumble > 0) t.stumble = Math.max(0, t.stumble - dt);

  if (t.onGround) t.coyote = TURKEY.coyote;
  else t.coyote = Math.max(0, t.coyote - dt);

  if (ctrl.jumpPressed) t.jumpBuf = TURKEY.jumpBuf;
  else t.jumpBuf = Math.max(0, t.jumpBuf - dt);

  if (t.jumpBuf > 0 && t.coyote > 0) {
    t.vy = TURKEY.jumpVel;
    t.onGround = false;
    t.coyote = 0;
    t.jumpBuf = 0;
    t.sliding = false;
    t.slideTimer = 0;
    t.height = TURKEY.height;
    t.y = FIELD.groundY - t.height;
    flags |= TURKEY_JUMP;
  }

  if (!t.onGround) {
    if (ctrl.slideHeld) {
      t.vy += TURKEY.fastFall * dt;
      t.slideTimer = TURKEY.minSlide;
    } else if (t.vy < -260 && !ctrl.jumpHeld) {
      t.vy += TURKEY.gravity * 0.8 * dt;
    }
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    const landH = ctrl.slideHeld || t.slideTimer > 0 ? TURKEY.slideHeight : TURKEY.height;
    if (t.y + landH >= FIELD.groundY) {
      t.y = FIELD.groundY - landH;
      t.height = landH;
      t.vy = 0;
      t.onGround = true;
      flags |= TURKEY_LAND;
      if (ctrl.slideHeld || t.slideTimer > 0) {
        if (!t.sliding) flags |= TURKEY_SLIDE;
        t.sliding = true;
      }
    }
  } else {
    if (ctrl.slideHeld) {
      if (!t.sliding) flags |= TURKEY_SLIDE;
      t.sliding = true;
      t.slideTimer = Math.max(t.slideTimer, TURKEY.minSlide);
    } else if (t.slideTimer > 0) {
      t.slideTimer = Math.max(0, t.slideTimer - dt);
      if (t.slideTimer === 0) t.sliding = false;
    } else {
      t.sliding = false;
    }
    t.height = t.sliding ? TURKEY.slideHeight : TURKEY.height;
    t.y = FIELD.groundY - t.height;
  }

  const canBurst = t.stumble <= 0 && (t.bursting ? t.burst > 0 : t.burst >= TURKEY.burstMin);
  if (ctrl.burstHeld && canBurst) {
    if (!t.bursting) flags |= TURKEY_BURST;
    t.bursting = true;
    t.burst = Math.max(0, t.burst - TURKEY.burstDrain * dt);
    if (t.burst === 0) t.bursting = false;
  } else {
    t.bursting = false;
    t.burst = Math.min(TURKEY.burstMax, t.burst + TURKEY.burstRegen * dt);
  }

  const targetX = TURKEY.x + (t.bursting ? TURKEY.burstOffset : 0) - (t.stumble > 0 ? 18 : 0);
  t.x += (targetX - t.x) * Math.min(1, dt * 8);

  const stride = t.bursting ? 20 : t.stumble > 0 ? 9 : 14;
  t.runPhase += dt * stride;
  t.wingFlap += dt * (t.onGround ? (t.bursting ? 18 : 8) : 24);

  if (t.onGround && !t.sliding) {
    t.stepTimer -= dt * (t.bursting ? 1.45 : 1);
    if (t.stepTimer <= 0) {
      t.stepTimer += TURKEY.stepInterval;
      flags |= TURKEY_STEP;
    }
  }
  return flags;
}
