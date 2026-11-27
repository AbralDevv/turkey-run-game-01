// World rules and simulation state: parallax scroll, level scaling, fair obstacle/pickup
// spawning, collisions, particles, farmer chase, and forest gate escape at 1000m.
import {
  FEATHER_REFILL, FIELD, GOAL_METERS, KIND, LIVES, OBS_SPEC, PALETTE,
  PARTICLE_POOL, POOL_SIZE, PX_PER_METER, SCORE, SPAWN, SPEED, TURKEY,
} from './config.js';
import {
  createTurkey, resetTurkey, turkeyHitbox, turkeySpeedMult, updateTurkey,
  TURKEY_BURST, TURKEY_JUMP, TURKEY_LAND, TURKEY_SLIDE, TURKEY_STEP,
} from './turkey.js';
import { createFarmer, farmerGrab, onFarmerHit, onFarmerPickup, resetFarmer, updateFarmer } from './farmer.js';

export const EVENT_JUMP = 1;
export const EVENT_SLIDE = 2;
export const EVENT_BURST = 4;
export const EVENT_STEP = 8;
export const EVENT_CORN = 16;
export const EVENT_FEATHER = 32;
export const EVENT_WISHBONE = 64;
export const EVENT_HIT = 128;
export const EVENT_SHIELD = 256;
export const EVENT_SIZZLE = 512;
export const EVENT_CAUGHT = 1024;
export const EVENT_ESCAPED = 2048;
export const EVENT_OVER = EVENT_CAUGHT | EVENT_ESCAPED;

export const OUTCOME_NONE = 0;
export const OUTCOME_CAUGHT = 1;
export const OUTCOME_ESCAPED = 2;

export function isPickup(kind) {
  return kind >= KIND.CORN;
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = createTurkey();
  const farmer = createFarmer();
  const entities = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    entities.push({ active: false, kind: 0, x: 0, y: 0, w: 0, h: 0, extraSpeed: 0, spin: 0, passed: false, sizzled: false, phase: 0 });
  }
  const particles = [];
  for (let i = 0; i < PARTICLE_POOL; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, color: '#fff', kind: 0 });
  }
  const tBox = { x: 0, y: 0, width: 0, height: 0 };
  const eBox = { x: 0, y: 0, width: 0, height: 0 };

  const state = {
    turkey,
    farmer,
    entities,
    particles,
    score: 0,
    pickupScore: 0,
    cornCount: 0,
    lives: LIVES,
    level: 1,
    distance: 0,
    lastMeter: 0,
    scrollX: 0,
    speed: SPEED.base,
    elapsed: 0,
    spawnDist: 420,
    lastWishbone: -10,
    outcome: OUTCOME_NONE,
    timeBonus: 0,
    livesBonus: 0,
    shake: 0,
    flash: 0,
    flashKind: 0,
    gateX: 99999,
  };

  function reset() {
    resetTurkey(turkey);
    resetFarmer(farmer, turkey);
    for (let i = 0; i < entities.length; i += 1) entities[i].active = false;
    for (let i = 0; i < particles.length; i += 1) particles[i].active = false;
    state.score = 0;
    state.pickupScore = 0;
    state.cornCount = 0;
    state.lives = LIVES;
    state.level = 1;
    state.distance = 0;
    state.lastMeter = 0;
    state.scrollX = 0;
    state.speed = SPEED.base;
    state.elapsed = 0;
    state.spawnDist = 380;
    state.lastWishbone = -10;
    state.outcome = OUTCOME_NONE;
    state.timeBonus = 0;
    state.livesBonus = 0;
    state.shake = 0;
    state.flash = 0;
    state.flashKind = 0;
    state.gateX = turkey.x + GOAL_METERS * PX_PER_METER;
  }

  function freeEntity() {
    for (let i = 0; i < entities.length; i += 1) if (!entities[i].active) return entities[i];
    return null;
  }

  function emitParticle(x, y, vx, vy, life, size, color, kind) {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.life = life;
        p.maxLife = life;
        p.size = size;
        p.color = color;
        p.kind = kind;
        return;
      }
    }
  }

  function emitBurst(x, y, count, color, kind, spread) {
    for (let i = 0; i < count; i += 1) {
      const ang = random() * Math.PI * 2;
      const spd = spread * (0.4 + random() * 0.8);
      emitParticle(x, y, Math.cos(ang) * spd - 60, Math.sin(ang) * spd - 90, 0.45 + random() * 0.4, 4 + random() * 5, color, kind);
    }
  }

  function spawnEntity(kind, x, y, extraSpeed) {
    const e = freeEntity();
    if (!e) return null;
    const spec = OBS_SPEC[kind];
    e.active = true;
    e.kind = kind;
    e.x = x;
    e.y = y;
    e.w = spec.w;
    e.h = spec.h;
    e.extraSpeed = extraSpeed || 0;
    e.spin = 0;
    e.passed = false;
    e.sizzled = false;
    e.phase = random() * Math.PI * 2;
    return e;
  }

  function pickObstacleKind() {
    const r = random();
    const lv = state.level;
    const thrownP = Math.min(0.24, 0.1 + (lv - 1) * 0.03);
    const highP = thrownP + 0.18;
    const ovenP = highP + 0.17;
    const hayP = ovenP + 0.17;
    const knifeP = hayP + 0.14;
    if (r < thrownP) return KIND.KNIFE_THROWN;
    if (r < highP) return KIND.FENCE_HIGH;
    if (r < ovenP) return KIND.OVEN;
    if (r < hayP) return KIND.HAY;
    if (r < knifeP) return KIND.KNIFE_GROUND;
    return KIND.FENCE_LOW;
  }

  function pickPickupKind() {
    const r = random();
    if (!turkey.shield && state.elapsed - state.lastWishbone > 11 && r < 0.14) {
      state.lastWishbone = state.elapsed;
      return KIND.WISHBONE;
    }
    const featherCut = turkey.burst < 60 ? 0.54 : 0.38;
    if (r < featherCut) return KIND.FEATHER;
    return KIND.CORN;
  }

  function spawnWave() {
    const kind = pickObstacleKind();
    const spec = OBS_SPEC[kind];
    const x = FIELD.width + 60;
    let y = FIELD.groundY - spec.h - (spec.yOff || 0);
    let extra = spec.extraSpeed || 0;
    if (kind === KIND.KNIFE_THROWN) {
      const high = random() < 0.62;
      y = FIELD.groundY - (high ? 66 : 34);
    }
    spawnEntity(kind, x, y, extra);

    if (random() < SPAWN.pickupChance) {
      const pKind = pickPickupKind();
      const pSpec = OBS_SPEC[pKind];
      let px = x + spec.w * 0.5 - pSpec.w * 0.5;
      let py = FIELD.groundY - 46;
      if (kind === KIND.FENCE_HIGH) {
        py = FIELD.groundY - pSpec.h - 4;
      } else if (kind === KIND.KNIFE_THROWN) {
        px = x + 150;
        py = FIELD.groundY - (random() < 0.5 ? 52 : 118);
      } else {
        py = FIELD.groundY - spec.h - 74;
      }
      spawnEntity(pKind, px, py, 0);
    }

    const safeMin = Math.max(SPAWN.floorGapPx, state.speed * 0.78);
    const minGap = Math.max(safeMin, SPAWN.minGapPx - (state.level - 1) * SPAWN.levelGapDrop);
    const maxGap = Math.max(minGap + 120, SPAWN.maxGapPx - (state.level - 1) * (SPAWN.levelGapDrop + 8));
    state.spawnDist = minGap + random() * (maxGap - minGap) + (extra > 0 ? 150 : 0);
  }

  function step(dt, ctrl, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);

    const tFlags = updateTurkey(turkey, dt, ctrl, harmless);
    if (tFlags & TURKEY_JUMP) {
      events |= EVENT_JUMP;
      emitBurst(turkey.x + 22, FIELD.groundY - 4, 5, PALETTE.dirt, 0, 90);
    }
    if (tFlags & TURKEY_SLIDE) events |= EVENT_SLIDE;
    if (tFlags & TURKEY_BURST) events |= EVENT_BURST;
    if (tFlags & TURKEY_STEP) {
      events |= EVENT_STEP;
      emitParticle(turkey.x + 14, FIELD.groundY - 3, -90 - random() * 60, -25 - random() * 35, 0.28, 4, PALETTE.woodLight, 0);
    }
    if (tFlags & TURKEY_LAND) emitBurst(turkey.x + 28, FIELD.groundY - 3, 4, PALETTE.woodLight, 0, 70);
    if (!harmless && turkey.bursting && random() < 0.45) {
      emitParticle(turkey.x + 4, turkey.y + 18 + random() * 24, -180 - random() * 100, -30 + random() * 60, 0.35, 5, PALETTE.turkeyTail[2], 1);
    }
    if (!harmless && turkey.sliding && random() < 0.4) {
      emitParticle(turkey.x + 12, FIELD.groundY - 3, -120 - random() * 70, -20 - random() * 40, 0.26, 4, PALETTE.hay, 0);
    }

    const baseSpeed = Math.min(SPEED.max, SPEED.base + (state.level - 1) * SPEED.perLevel);
    state.speed = harmless ? SPEED.title : baseSpeed * turkeySpeedMult(turkey);
    state.scrollX += state.speed * dt;
    if (!harmless) {
      state.distance = Math.min(GOAL_METERS, state.scrollX / PX_PER_METER);
      state.level = Math.min(6, 1 + Math.floor(state.distance / 165));
      const m = Math.floor(state.distance);
      if (m > state.lastMeter) {
        state.score += m - state.lastMeter;
        state.lastMeter = m;
      }
      state.gateX = turkey.x + (GOAL_METERS - state.distance) * PX_PER_METER;
    }

    if (!harmless && state.distance < GOAL_METERS - SPAWN.gateQuietMeters) {
      state.spawnDist -= state.speed * dt;
      if (state.spawnDist <= 0) spawnWave();
    }

    turkeyHitbox(turkey, tBox);
    for (let i = 0; i < entities.length; i += 1) {
      const e = entities[i];
      if (!e.active) continue;
      e.x -= (state.speed + e.extraSpeed) * dt;
      e.phase += dt * 5;
      if (e.kind === KIND.KNIFE_THROWN) e.spin -= dt * 13;
      if (e.kind === KIND.OVEN && random() < 0.35) {
        emitParticle(e.x + 16 + random() * (e.w - 32), e.y + 8, -state.speed * 0.25 + (random() - 0.5) * 40, -60 - random() * 70, 0.4, 3.5, PALETTE.flameGold, 0);
      }
      if (e.x + e.w < -120) {
        e.active = false;
        continue;
      }
      if (harmless) continue;

      if (!isPickup(e.kind)) {
        if (!e.passed && e.x + e.w < turkey.x) {
          e.passed = true;
          state.score += SCORE.dodge;
        }
        if (e.kind === KIND.OVEN && !e.sizzled && e.x < turkey.x + 210 && e.x > turkey.x - 40) {
          e.sizzled = true;
          events |= EVENT_SIZZLE;
        }
      }

      const spec = OBS_SPEC[e.kind];
      eBox.x = e.x + (spec.padX || 0);
      eBox.y = e.y + (spec.padY || 0);
      eBox.width = e.w - (spec.padX || 0) * 2;
      eBox.height = e.h - (spec.padY || 0) * 2;
      if (!overlaps(tBox, eBox)) continue;

      if (isPickup(e.kind)) {
        e.active = false;
        onFarmerPickup(farmer);
        if (e.kind === KIND.CORN) {
          state.score += SCORE.corn;
          state.pickupScore += SCORE.corn;
          state.cornCount += 1;
          emitBurst(e.x + 15, e.y + 15, 8, PALETTE.corn, 2, 130);
          events |= EVENT_CORN;
        } else if (e.kind === KIND.FEATHER) {
          turkey.burst = Math.min(TURKEY.burstMax, turkey.burst + FEATHER_REFILL);
          state.score += SCORE.feather;
          state.pickupScore += SCORE.feather;
          emitBurst(e.x + 15, e.y + 15, 8, PALETTE.turkeyTail[1], 1, 140);
          events |= EVENT_FEATHER;
        } else {
          const pts = turkey.shield ? SCORE.wishboneBonus : SCORE.wishbone;
          turkey.shield = true;
          state.score += pts;
          state.pickupScore += pts;
          emitBurst(e.x + 16, e.y + 16, 12, PALETTE.wishbone, 2, 170);
          events |= EVENT_WISHBONE;
        }
      } else if (turkey.shield) {
        e.active = false;
        turkey.shield = false;
        turkey.invuln = TURKEY.shieldInvuln;
        state.flash = 0.24;
        state.flashKind = 1;
        emitBurst(turkey.x + 30, turkey.y + 26, 14, PALETTE.wishbone, 2, 200);
        events |= EVENT_SHIELD;
      } else if (turkey.invuln <= 0) {
        e.active = false;
        state.lives -= 1;
        turkey.invuln = TURKEY.invuln;
        turkey.stumble = TURKEY.stumble;
        turkey.bursting = false;
        state.shake = 0.34;
        state.flash = 0.28;
        state.flashKind = 0;
        onFarmerHit(farmer);
        emitBurst(turkey.x + 26, turkey.y + 24, 14, PALETTE.turkeyTail[0], 1, 210);
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          farmerGrab(farmer, turkey);
          turkey.caught = true;
          state.outcome = OUTCOME_CAUGHT;
          events |= EVENT_CAUGHT;
        }
      }
    }

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 1 ? 260 : 420) * dt;
    }

    if (state.outcome === OUTCOME_NONE) {
      if (updateFarmer(farmer, turkey, dt, state.level, harmless)) {
        turkey.caught = true;
        state.outcome = OUTCOME_CAUGHT;
        state.shake = 0.36;
        emitBurst(turkey.x + 24, turkey.y + 24, 16, PALETTE.turkeyTail[1], 1, 220);
        events |= EVENT_CAUGHT;
      } else if (!harmless && state.distance >= GOAL_METERS) {
        state.distance = GOAL_METERS;
        state.outcome = OUTCOME_ESCAPED;
        state.timeBonus = Math.max(0, Math.round((SCORE.timePar - state.elapsed) * SCORE.timeRate));
        state.livesBonus = state.lives * SCORE.lifeBonus;
        state.score += SCORE.escapeBonus + state.livesBonus + state.timeBonus;
        emitBurst(turkey.x + 32, turkey.y + 20, 22, PALETTE.wishbone, 2, 240);
        events |= EVENT_ESCAPED;
      }
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
