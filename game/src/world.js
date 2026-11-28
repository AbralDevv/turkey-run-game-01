// World simulation state: stage-aware farmyard/barn/kitchen spawning, solid
// climbable upper routes (butcher tables & hanging racks), 3 high-risk Golden
// Feathers, close-call combo detection, cracked wishbone shield recovery,
// farmer chase/search/corner AI, haystack hiding, S-Rank & Feast Mode unlock.
import {
  CLOSE_CALL, EFFECTS, FEATHER_REFILL, FIELD, GOAL_METERS, GOLDEN_FEATHER_MILESTONES,
  GOLDEN_FEATHER_TOTAL, KIND, LIVES, OBS_SPEC, PALETTE, PARTICLE_POOL, POOL_SIZE,
  POPUP_POOL, PX_PER_METER, SCORE, SHIELD_CRACK_DURATION, SPAWN, SPEED, TURKEY,
} from './config.js';
import { stageFor } from './stages.js';
import { canHide, hideInHaystack } from './hide.js';
import { emitFeatherBurst, screenShake, showCallout, showCloseCallPopup } from './effects.js';
import {
  createTurkey, resetTurkey, turkeyHitbox, turkeySpeedMult, updateTurkey,
  TURKEY_BURST, TURKEY_JUMP, TURKEY_LAND, TURKEY_REVEAL, TURKEY_SLIDE, TURKEY_STEP,
} from './turkey.js';
import {
  createFarmer, farmerGrab, onFarmerHit, onFarmerPickup, resetFarmer, startCorner,
  updateFarmer,
} from './farmer.js';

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
export const EVENT_HIDDEN = 4096;
export const EVENT_SPOTTED = 8192;
export const EVENT_CORNERED = 16384;
export const EVENT_GOLDEN_FEATHER = 32768;
export const EVENT_CLOSE_CALL = 65536;

export const OUTCOME_NONE = 0;
export const OUTCOME_CAUGHT = 1;
export const OUTCOME_ESCAPED = 2;

export function isPickup(kind) {
  return kind >= KIND.CORN && kind <= KIND.GOLDEN_FEATHER;
}

export function isPlatform(kind) {
  return kind === KIND.TABLE_PLATFORM || kind === KIND.RACK_PLATFORM;
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function boxGap(a, b) {
  const dx = Math.max(0, Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width)));
  const dy = Math.max(0, Math.max(a.y - (b.y + b.height), b.y - (a.y + a.height)));
  return Math.hypot(dx, dy);
}

export function computeEscapeRank(state) {
  if (
    state.goldenFeathers >= GOLDEN_FEATHER_TOTAL
    || state.score >= 12000
    || (state.lives === LIVES && state.closeCallCount >= 2)
  ) {
    return 'S';
  }
  if (state.score >= 8500 || state.goldenFeathers >= 2) return 'A';
  if (state.score >= 5500) return 'B';
  return 'C';
}

export function createWorld(random) {
  const turkey = createTurkey();
  const farmer = createFarmer();
  const entities = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    entities.push({
      active: false, kind: 0, x: 0, y: 0, w: 0, h: 0, extraSpeed: 0, spin: 0,
      passed: false, sizzled: false, phase: 0, minClearance: 999, trailLength: 0,
    });
  }
  const particles = [];
  for (let i = 0; i < PARTICLE_POOL; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, color: '#fff', kind: 0, rot: 0, spin: 0 });
  }
  const popups = [];
  for (let i = 0; i < POPUP_POOL; i += 1) {
    popups.push({ active: false, x: 0, y: 0, text: '', color: '#ffe552', timer: 0, max: 1.55, scale: 1 });
  }
  const tBox = { x: 0, y: 0, width: 0, height: 0 };
  const eBox = { x: 0, y: 0, width: 0, height: 0 };

  const state = {
    turkey,
    farmer,
    entities,
    particles,
    popups,
    score: 0,
    pickupScore: 0,
    cornCount: 0,
    goldenFeathers: 0,
    goldenSpawned: 0,
    closeCallCombo: 0,
    closeCallCount: 0,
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
    rank: 'B',
    feastModeUnlocked: false,
    timeBonus: 0,
    livesBonus: 0,
    shake: 0,
    flash: 0,
    flashKind: 0,
    gateX: 99999,
    callout: null,
    speedLinesTimer: 0,
    lastKitchenOvenM: -999,
    lastUpperRouteM: -999,
    stage: 'farmyard',
  };

  function reset() {
    resetTurkey(turkey);
    resetFarmer(farmer, turkey);
    for (let i = 0; i < entities.length; i += 1) entities[i].active = false;
    for (let i = 0; i < particles.length; i += 1) particles[i].active = false;
    for (let i = 0; i < popups.length; i += 1) popups[i].active = false;
    state.score = 0;
    state.pickupScore = 0;
    state.cornCount = 0;
    state.goldenFeathers = 0;
    state.goldenSpawned = 0;
    state.closeCallCombo = 0;
    state.closeCallCount = 0;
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
    state.rank = 'B';
    state.feastModeUnlocked = false;
    state.timeBonus = 0;
    state.livesBonus = 0;
    state.shake = 0;
    state.flash = 0;
    state.flashKind = 0;
    state.gateX = turkey.x + GOAL_METERS * PX_PER_METER;
    state.callout = null;
    state.speedLinesTimer = 0;
    state.lastKitchenOvenM = -999;
    state.lastUpperRouteM = -999;
    state.stage = 'farmyard';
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
        p.rot = random() * Math.PI * 2;
        p.spin = (random() - 0.5) * 8;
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
    e.minClearance = 999;
    e.trailLength = kind === KIND.KNIFE_THROWN ? 145 : 0;
    return e;
  }

  function pickObstacleKind() {
    const stage = stageFor(state.distance);
    const bias = stage.obstacleBias;
    const r = random();
    if (r < bias.oven) return stage.kitchen ? KIND.OVEN : KIND.FENCE_LOW;
    if (r < bias.oven + bias.knife) return random() < 0.55 ? KIND.KNIFE_THROWN : KIND.KNIFE_GROUND;
    if (r < bias.oven + bias.knife + bias.hay) return KIND.HAY;
    return random() < 0.72 ? KIND.FENCE_LOW : KIND.FENCE_HIGH;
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

  // Optional solid one-way upper route (Butcher Table -> Hanging Rack / Barn
  // Hayloft Catwalk) that never blocks the lower path while placing high-risk
  // Golden Feathers above lower hazards & blazing kitchen ovens.
  function spawnUpperRoute(baseX, withGoldenFeather) {
    const tableSpec = OBS_SPEC[KIND.TABLE_PLATFORM];
    const rackSpec = OBS_SPEC[KIND.RACK_PLATFORM];
    const tableY = FIELD.groundY - tableSpec.h - tableSpec.yOff;
    const rackY = FIELD.groundY - rackSpec.h - rackSpec.yOff;
    spawnEntity(KIND.TABLE_PLATFORM, baseX, tableY, 0);
    spawnEntity(KIND.RACK_PLATFORM, baseX + 255, rackY, 0);
    spawnEntity(KIND.CORN, baseX + 90, tableY - 56, 0);
    if (withGoldenFeather) {
      const gf = OBS_SPEC[KIND.GOLDEN_FEATHER];
      // Placed at rackY - 114 (y=146): effortlessly collected by running on the
      // upper Hanging Rack (turkey head reaches y=164), unreachable from ground jumps.
      spawnEntity(KIND.GOLDEN_FEATHER, baseX + 255 + rackSpec.w * 0.5 - gf.w * 0.5, rackY - 114, 0);
      state.goldenSpawned += 1;
    } else {
      spawnEntity(KIND.FEATHER, baseX + 355, rackY - 56, 0);
    }
    state.lastUpperRouteM = state.distance;
  }

  function needsGoldenMilestone() {
    return (
      state.goldenSpawned < GOLDEN_FEATHER_TOTAL
      && state.distance >= GOLDEN_FEATHER_MILESTONES[state.goldenSpawned]
    );
  }

  // Kitchen set piece: blazing 160x110 oven + spaced chopping-block knife +
  // optional upper butcher-table-to-hanging-rack climb for Golden Feathers.
  function spawnKitchenSet() {
    const tableX = FIELD.width + 60;
    const ovenX = tableX + 250;
    const ovenSpec = OBS_SPEC[KIND.OVEN];
    const tableSpec = OBS_SPEC[KIND.TABLE_PLATFORM];
    const rackSpec = OBS_SPEC[KIND.RACK_PLATFORM];
    const tableY = FIELD.groundY - tableSpec.h - tableSpec.yOff;
    const rackY = FIELD.groundY - rackSpec.h - rackSpec.yOff;

    spawnEntity(KIND.TABLE_PLATFORM, tableX, tableY, 0);
    spawnEntity(KIND.RACK_PLATFORM, ovenX + 8, rackY, 0);
    if (needsGoldenMilestone()) {
      const gf = OBS_SPEC[KIND.GOLDEN_FEATHER];
      spawnEntity(KIND.GOLDEN_FEATHER, ovenX + 8 + rackSpec.w * 0.5 - gf.w * 0.5, rackY - 114, 0);
      state.goldenSpawned += 1;
    } else {
      spawnEntity(KIND.CORN, ovenX + 112, rackY - 56, 0);
    }

    spawnEntity(KIND.OVEN, ovenX, FIELD.groundY - ovenSpec.h, 0);
    spawnEntity(KIND.KNIFE_GROUND, ovenX + 460, FIELD.groundY - OBS_SPEC[KIND.KNIFE_GROUND].h, 0);
    state.lastKitchenOvenM = state.distance;
    state.lastUpperRouteM = state.distance;
    const runway = Math.max(SPAWN.floorGapPx, state.speed * 0.9);
    state.spawnDist = (ovenX + 510 - tableX) + runway + random() * 140;
  }

  function spawnHaystack(x) {
    const spec = OBS_SPEC[KIND.HAY];
    return spawnEntity(KIND.HAY, x, FIELD.groundY - spec.h, 0);
  }

  function spawnWave() {
    const stage = stageFor(state.distance);
    if (stage.kitchen && state.distance - state.lastKitchenOvenM > SPAWN.kitchenOvenEveryM) {
      spawnKitchenSet();
      return;
    }

    const x = FIELD.width + 60;
    const goldenDue = needsGoldenMilestone();

    // Guaranteed Golden Feather upper route in Barn/Kitchen or optional upper route.
    if (
      stage.id !== 'farmyard'
      && (goldenDue || (state.distance - state.lastUpperRouteM > 95 && random() < (stage.kitchen ? SPAWN.upperRouteChanceKitchen : SPAWN.upperRouteChanceBarn)))
    ) {
      spawnUpperRoute(x, goldenDue);
      // Fair lower-route hazard underneath the hanging rack (optional upper skip).
      const groundKind = stage.kitchen ? KIND.KNIFE_GROUND : (random() < 0.5 ? KIND.FENCE_LOW : KIND.HAY);
      const gSpec = OBS_SPEC[groundKind];
      spawnEntity(groundKind, x + 310, FIELD.groundY - gSpec.h - (gSpec.yOff || 0), 0);
      const runway = Math.max(SPAWN.floorGapPx, state.speed * 0.85);
      state.spawnDist = 470 + runway + random() * 130;
      return;
    }

    const kind = pickObstacleKind();
    const spec = OBS_SPEC[kind];
    let y = FIELD.groundY - spec.h - (spec.yOff || 0);
    const extra = spec.extraSpeed || 0;
    if (kind === KIND.KNIFE_THROWN) y = FIELD.groundY - 56;
    spawnEntity(kind, x, y, extra);

    // Fairness invariant: second obstacle is ONLY a jump-over low fence or hay bale,
    // spaced well past landing distance AND accounted for in next wave's spawnDist!
    let tailOffset = spec.w;
    if (random() < 0.45 && kind !== KIND.KNIFE_THROWN) {
      const kind2 = random() < 0.5 ? KIND.FENCE_LOW : KIND.HAY;
      const spec2 = OBS_SPEC[kind2];
      const pairGap = Math.max(380, state.speed * 0.86) + random() * 110;
      const x2 = x + spec.w + pairGap;
      const y2 = FIELD.groundY - spec2.h - (spec2.yOff || 0);
      spawnEntity(kind2, x2, y2, 0);
      tailOffset = (x2 + spec2.w) - x;
    }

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

    const safeMin = Math.max(SPAWN.floorGapPx, state.speed * 0.88);
    const minGap = Math.max(safeMin, SPAWN.minGapPx - (state.level - 1) * SPAWN.levelGapDrop);
    const maxGap = Math.max(minGap + 120, SPAWN.maxGapPx - (state.level - 1) * (SPAWN.levelGapDrop + 8));
    state.spawnDist = tailOffset + minGap + random() * (maxGap - minGap) + (extra > 0 ? 180 : 0);
  }

  function recordCloseCall(hazard) {
    state.closeCallCombo += 1;
    state.closeCallCount += 1;
    state.score += SCORE.closeCall;
    const px = Math.max(180, Math.min(FIELD.width - 180, hazard.x + hazard.w * 0.5 + 36));
    const py = Math.max(165, Math.min(hazard.y - 26, turkey.y - 16));
    showCloseCallPopup(state, px, py, `CLOSE CALL +${SCORE.closeCall}!`, '#ffe84f');
    emitBurst(px, hazard.y, 10, PALETTE.wishbone, 2, 160);
  }

  function step(dt, ctrl, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.callout && state.callout.timer > 0) state.callout.timer = Math.max(0, state.callout.timer - dt);
    if (state.speedLinesTimer > 0) state.speedLinesTimer = Math.max(0, state.speedLinesTimer - dt);

    for (let i = 0; i < popups.length; i += 1) {
      const pop = popups[i];
      if (!pop.active) continue;
      pop.timer -= dt;
      pop.y -= 24 * dt;
      if (pop.timer <= 0) pop.active = false;
    }

    const wasHidden = turkey.hidden;
    const tFlags = updateTurkey(turkey, dt, ctrl, harmless, entities);
    const footY = turkey.platformY !== null ? turkey.platformY : FIELD.groundY;
    if (tFlags & TURKEY_JUMP) {
      events |= EVENT_JUMP;
      emitBurst(turkey.x + 22, footY - 4, 5, PALETTE.dirt, 0, 90);
    }
    if (tFlags & TURKEY_SLIDE) events |= EVENT_SLIDE;
    if (tFlags & TURKEY_BURST) {
      events |= EVENT_BURST;
      state.speedLinesTimer = 0.5;
    }
    if (tFlags & TURKEY_STEP) {
      events |= EVENT_STEP;
      emitParticle(turkey.x + 14, footY - 3, -90 - random() * 60, -25 - random() * 35, 0.28, 4, PALETTE.woodLight, 0);
    }
    if (tFlags & TURKEY_LAND) emitBurst(turkey.x + 28, footY - 3, 4, PALETTE.woodLight, 0, 70);
    if (tFlags & TURKEY_REVEAL && wasHidden && farmer.state === 'search') {
      events |= EVENT_SPOTTED;
      showCallout(state, 'SPOTTED!');
      screenShake(state, 0.2);
      farmer.state = 'chase';
      farmer.gap = Math.max(0, farmer.gap - 12);
    }
    if (!harmless && turkey.bursting && random() < 0.45) {
      emitParticle(turkey.x + 4, turkey.y + 18 + random() * 24, -180 - random() * 100, -30 + random() * 60, 0.35, 5, PALETTE.turkeyTail[2], 1);
    }
    if (!harmless && turkey.sliding && random() < 0.4) {
      emitParticle(turkey.x + 12, FIELD.groundY - 3, -120 - random() * 70, -20 - random() * 40, 0.26, 4, PALETTE.hay, 0);
    }

    if (!harmless && ctrl.hidePressed && !turkey.hidden && canHide(turkey, entities)) {
      hideInHaystack(turkey, farmer);
      events |= EVENT_HIDDEN;
      showCallout(state, 'HIDDEN!');
      emitFeatherBurst(state, turkey.x + 40, turkey.y + 30, 8);
    }

    const baseSpeed = Math.min(SPEED.max, SPEED.base + (state.level - 1) * SPEED.perLevel);
    state.speed = harmless ? SPEED.title : baseSpeed * turkeySpeedMult(turkey);
    state.scrollX += state.speed * dt;
    if (!harmless) {
      state.distance = Math.min(GOAL_METERS, state.scrollX / PX_PER_METER);
      state.level = Math.min(6, 1 + Math.floor(state.distance / 165));
      state.stage = stageFor(state.distance).id;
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
      if (e.x + e.w < -160) {
        e.active = false;
        continue;
      }
      if (harmless || turkey.hidden) continue;
      if (isPlatform(e.kind)) continue;

      const spec = OBS_SPEC[e.kind];
      eBox.x = e.x + (spec.padX || 0);
      eBox.y = e.y + (spec.padY || 0);
      eBox.width = e.w - (spec.padX || 0) * 2;
      eBox.height = e.h - (spec.padY || 0) * 2;

      if (!isPickup(e.kind)) {
        if (e.x < turkey.x + turkey.width + 30 && e.x + e.w > turkey.x - 30) {
          const gap = boxGap(tBox, eBox);
          if (gap < e.minClearance) e.minClearance = gap;
        }
        if (!e.passed && e.x + e.w < turkey.x) {
          e.passed = true;
          if (turkey.invuln <= 0 && e.minClearance <= CLOSE_CALL.marginPx && e.minClearance > 0) {
            recordCloseCall(e);
            events |= EVENT_CLOSE_CALL;
          } else {
            state.score += SCORE.dodge;
          }
        }
        if (e.kind === KIND.OVEN && !e.sizzled && e.x < turkey.x + 210 && e.x > turkey.x - 40) {
          e.sizzled = true;
          events |= EVENT_SIZZLE;
        }
      }

      if (!overlaps(tBox, eBox)) continue;

      // Preserved haystack trampoline bounce fairness.
      if (e.kind === KIND.HAY && turkey.vy > 0 && (tBox.y + tBox.height) - eBox.y < 30) {
        turkey.vy = -560;
        turkey.y = eBox.y - turkey.height;
        turkey.onGround = false;
        turkey.platformY = null;
        turkey.onUpperRoute = false;
        turkey.sliding = false;
        emitBurst(turkey.x + 30, turkey.y + turkey.height, 6, PALETTE.hay, 0, 120);
        events |= EVENT_JUMP;
        continue;
      }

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
        } else if (e.kind === KIND.GOLDEN_FEATHER) {
          state.goldenFeathers = Math.min(GOLDEN_FEATHER_TOTAL, state.goldenFeathers + 1);
          turkey.burst = TURKEY.burstMax;
          state.score += SCORE.goldenFeather;
          state.pickupScore += SCORE.goldenFeather;
          showCloseCallPopup(state, e.x + 24, e.y - 16, `GOLDEN FEATHER ${state.goldenFeathers}/${GOLDEN_FEATHER_TOTAL}!`, '#fff27a');
          emitBurst(e.x + 24, e.y + 24, 16, PALETTE.goldMid, 2, 210);
          events |= EVENT_GOLDEN_FEATHER;
        } else {
          const pts = turkey.shield ? SCORE.wishboneBonus : SCORE.wishbone;
          turkey.shield = true;
          turkey.shieldCrackedTimer = 0;
          state.score += pts;
          state.pickupScore += pts;
          emitBurst(e.x + 16, e.y + 16, 12, PALETTE.wishbone, 2, 170);
          events |= EVENT_WISHBONE;
        }
      } else if (turkey.shield) {
        e.active = false;
        turkey.shield = false;
        turkey.shieldCrackedTimer = SHIELD_CRACK_DURATION;
        turkey.invuln = TURKEY.shieldInvuln;
        state.flash = 0.24;
        state.flashKind = 1;
        showCloseCallPopup(state, turkey.x + 48, turkey.y - 18, 'SHIELD CRACKED!', '#ffe47a');
        emitBurst(turkey.x + 30, turkey.y + 26, 16, PALETTE.wishbone, 2, 210);
        events |= EVENT_SHIELD;
      } else if (turkey.invuln <= 0) {
        e.active = false;
        state.lives -= 1;
        state.closeCallCombo = 0;
        turkey.invuln = TURKEY.invuln;
        turkey.stumble = TURKEY.stumble;
        turkey.bursting = false;
        state.shake = EFFECTS.shakeHit;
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
      if (p.spin) p.rot = (p.rot || 0) + p.spin * dt;
    }

    if (state.outcome === OUTCOME_NONE) {
      if (!harmless && !turkey.hidden && !turkey.onUpperRoute && farmer.state === 'chase' && farmer.gap < 26) {
        let wallAhead = false;
        for (let i = 0; i < entities.length; i += 1) {
          const e = entities[i];
          if (!e.active || isPickup(e.kind) || isPlatform(e.kind)) continue;
          if (e.x > turkey.x + turkey.width && e.x < turkey.x + 260) {
            wallAhead = true;
            break;
          }
        }
        if (wallAhead) {
          startCorner(farmer);
          events |= EVENT_CORNERED;
          showCallout(state, 'CORNERED!');
          emitFeatherBurst(state, turkey.x + 40, turkey.y + 20, 10);
        }
      }
      if (updateFarmer(farmer, turkey, dt, state.level, harmless)) {
        turkey.caught = true;
        state.outcome = OUTCOME_CAUGHT;
        state.shake = EFFECTS.shakeCaught;
        emitBurst(turkey.x + 24, turkey.y + 24, 16, PALETTE.turkeyTail[1], 1, 220);
        events |= EVENT_CAUGHT;
      } else if (!harmless && state.distance >= GOAL_METERS) {
        state.distance = GOAL_METERS;
        state.outcome = OUTCOME_ESCAPED;
        state.timeBonus = Math.max(0, Math.round((SCORE.timePar - state.elapsed) * SCORE.timeRate));
        state.livesBonus = state.lives * SCORE.lifeBonus;
        state.score += SCORE.escapeBonus + state.livesBonus + state.timeBonus;
        state.rank = computeEscapeRank(state);
        state.feastModeUnlocked = state.rank === 'S' || state.goldenFeathers >= GOLDEN_FEATHER_TOTAL;
        if (state.feastModeUnlocked) state.score += SCORE.feastModeBonus;
        emitBurst(turkey.x + 32, turkey.y + 20, 24, PALETTE.wishbone, 2, 240);
        events |= EVENT_ESCAPED;
      }
    }

    return events;
  }

  reset();
  return { state, reset, step, spawnHaystack, spawnKitchenSet, spawnUpperRoute };
}
