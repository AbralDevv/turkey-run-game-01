// Deterministic screenshot staging (?shot=start|play|chase|end&seed=1) and
// real-rules lookahead autopilot (supports both lower ground route and optional
// upper Butcher Table / Hanging Rack routes for Golden Feathers):
//   1-start: living autumn Farmyard chase + brick outdoor smokehouse + gleaming
//            flying carving knife trail + BEST 14,820 · S-RANK · 3 STAGES strip
//   2-play:  sunbeam-lit BARN interior + HIDDEN in haystack + searching farmer "?"
//            + upper timber table/loft rack route + Golden Feather + 256x144 HUD
//   3-chase: warm KITCHEN + CORNERED + 2/3 hearts + cracked glowing Wishbone Shield
//            + CLOSE CALL +250! above blade + climbable table/rack & Golden Feather
//            + blazing Bezier-flame HOT OVEN! + window light shafts & pot steam
//   4-end:   ESCAPED through Forest Gate + 112x112 Golden S-Rank Medal +
//            FEAST MODE UNLOCKED + Golden Feathers 3/3 + confetti
import {
  FIELD, GOAL_METERS, GOLDEN_FEATHER_TOTAL, HOUSE_RECORD, KIND, OBS_SPEC,
  PALETTE, PX_PER_METER, STEP,
} from './config.js';
import { EVENT_OVER, isPickup, isPlatform, OUTCOME_ESCAPED, OUTCOME_NONE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SIM_SECONDS = 5;
const PLAY_SIM_SECONDS = 12;
const CHASE_SIM_SECONDS = 20;
const END_SIM_LIMIT = 180;

const IDLE_INPUT = { jumpPressed: false, jumpHeld: false, slideHeld: false, burstHeld: false, hidePressed: false };

function needsSlide(entity) {
  return entity.kind === KIND.FENCE_HIGH || (entity.kind === KIND.KNIFE_THROWN && entity.y + entity.h <= FIELD.groundY - 40);
}

// Lookahead autopilot exported so multi-seed playtest scripts can validate both
// ground fairness and high-risk upper-route Golden Feather climbs.
export function autopilot(state, lookaheadSec, burstGapLimit, ctrl, preferUpperRoute) {
  const t = state.turkey;
  ctrl.jumpPressed = false;
  ctrl.jumpHeld = !t.onGround && t.vy < 0;
  ctrl.slideHeld = false;
  ctrl.burstHeld = false;
  ctrl.hidePressed = false;

  let jumpThreat = null;
  let jumpTta = Infinity;
  let slideThreat = null;
  let slideTta = Infinity;
  let climbTarget = null;
  let climbTta = Infinity;

  const turkeyBottom = t.y + t.height;

  for (let i = 0; i < state.entities.length; i += 1) {
    const e = state.entities[i];
    if (!e.active || isPickup(e.kind)) continue;
    const relSpeed = Math.max(120, state.speed + e.extraSpeed);
    const frontGap = e.x - (t.x + t.width - 10);
    const rearGap = e.x + e.w - (t.x + 8);
    if (rearGap < 0) continue;
    const tta = frontGap / relSpeed;

    if (isPlatform(e.kind)) {
      if (preferUpperRoute && e.y < turkeyBottom - 20 && tta > -0.14 && tta < climbTta) {
        climbTta = tta;
        climbTarget = e;
      }
      continue;
    }

    // Hazards safely below the turkey while on an upper route do not require evading.
    if (t.onUpperRoute && e.y > turkeyBottom + 8) continue;

    if (needsSlide(e)) {
      if (tta < slideTta) {
        slideTta = tta;
        slideThreat = e;
      }
    } else if (tta < jumpTta) {
      jumpTta = tta;
      jumpThreat = e;
    }
  }

  const nextThreat = jumpTta <= slideTta ? jumpThreat : slideThreat;
  const nextTta = Math.min(jumpTta, slideTta);
  const triggerWindow = nextThreat && nextThreat.kind === KIND.OVEN
    ? Math.max(lookaheadSec, 0.25)
    : nextThreat && nextThreat.kind === KIND.KNIFE_THROWN
      ? Math.min(lookaheadSec, 0.2)
      : lookaheadSec;

  if (nextThreat && nextTta <= triggerWindow) {
    if (nextThreat === slideThreat) {
      if (t.onGround && !t.onUpperRoute) ctrl.slideHeld = true;
    } else if (nextTta > -0.02) {
      if (t.onGround) ctrl.jumpPressed = true;
      ctrl.jumpHeld = true;
    }
    if (nextThreat.kind === KIND.OVEN && nextTta < 0.55 && t.burst > 20) {
      ctrl.burstHeld = true;
    }
  } else if (preferUpperRoute && climbTarget && climbTta <= 0.34) {
    // Leap smoothly onto Butcher Tables (from ground) and Hanging Racks (from table).
    const stepUp = turkeyBottom - climbTarget.y;
    if (t.onGround && stepUp > 20 && stepUp <= 155) {
      ctrl.jumpPressed = true;
      ctrl.jumpHeld = true;
    }
  }

  if (burstGapLimit > 0 && state.farmer.gap < burstGapLimit && t.burst > 12) {
    ctrl.burstHeld = true;
  }
  return ctrl;
}

function wipeEntities(state) {
  for (let i = 0; i < state.entities.length; i += 1) state.entities[i].active = false;
}

function wipeParticles(state) {
  for (let i = 0; i < state.particles.length; i += 1) state.particles[i].active = false;
}

function wipePopups(state) {
  if (!Array.isArray(state.popups)) return;
  for (let i = 0; i < state.popups.length; i += 1) state.popups[i].active = false;
}

function spawnStaged(state, kind, x, y, spin, extra) {
  for (let i = 0; i < state.entities.length; i += 1) {
    const e = state.entities[i];
    if (e.active) continue;
    const spec = OBS_SPEC[kind];
    e.active = true;
    e.kind = kind;
    e.x = x;
    e.y = y;
    e.w = spec.w;
    e.h = spec.h;
    e.extraSpeed = spec.extraSpeed || 0;
    e.spin = spin == null ? 0 : spin;
    e.passed = false;
    e.sizzled = false;
    e.phase = 0.7;
    e.minClearance = 999;
    e.trailLength = extra && extra.trailLength ? extra.trailLength : 0;
    return e;
  }
  return null;
}

function seedPopup(state, x, y, text, color, scale) {
  if (!Array.isArray(state.popups)) return;
  for (let i = 0; i < state.popups.length; i += 1) {
    const pop = state.popups[i];
    if (pop.active) continue;
    pop.active = true;
    pop.x = x;
    pop.y = y;
    pop.text = text;
    pop.color = color || '#ffe84f';
    pop.timer = 1.25;
    pop.max = 1.55;
    pop.scale = scale || 1;
    return;
  }
}

function seedRadialBurst(state, cx, cy, featherCount, starCount, radiusScale) {
  const colors = PALETTE.turkeyTail || ['#b93422', '#df6b26', '#f0b23a', '#fae2b4'];
  let idx = 0;
  for (let f = 0; f < featherCount && idx < state.particles.length; f += 1) {
    while (idx < state.particles.length && state.particles[idx].active) idx += 1;
    if (idx >= state.particles.length) break;
    const p = state.particles[idx];
    const frac = f / Math.max(1, featherCount);
    const angle = -Math.PI * 0.96 + frac * Math.PI * 1.42 + Math.sin(f * 3.7) * 0.14;
    const ring = (34 + ((f * 29) % 72)) * (radiusScale || 1);
    p.active = true;
    p.x = cx + Math.cos(angle) * ring * 1.18;
    p.y = cy + Math.sin(angle) * ring * 0.88 - 10;
    p.vx = Math.cos(angle) * 120;
    p.vy = Math.sin(angle) * 120;
    p.life = 0.82;
    p.maxLife = 0.9;
    p.size = 7.5 + (f % 4) * 1.6;
    p.color = colors[f % colors.length];
    p.kind = 1;
    p.rot = angle + 0.9 + (f % 3) * 0.35;
    p.spin = 0;
    idx += 1;
  }

  for (let s = 0; s < starCount && idx < state.particles.length; s += 1) {
    while (idx < state.particles.length && state.particles[idx].active) idx += 1;
    if (idx >= state.particles.length) break;
    const p = state.particles[idx];
    const angle = -Math.PI * 0.88 + (s / Math.max(1, starCount)) * Math.PI * 1.25;
    const dist = (58 + ((s * 43) % 95)) * (radiusScale || 1);
    p.active = true;
    p.x = cx + Math.cos(angle) * dist * 1.35;
    p.y = cy + Math.sin(angle) * dist * 0.82 - 22;
    p.vx = 0;
    p.vy = 0;
    p.life = 0.9;
    p.maxLife = 0.9;
    p.size = 6.5 + (s % 3) * 2.2;
    p.color = s % 2 === 0 ? '#ffe66d' : '#fff7cc';
    p.kind = 2;
    p.rot = s * 0.45;
    p.spin = 0;
    idx += 1;
  }
}

function seedFootDust(state, x, y, count) {
  let placed = 0;
  for (let i = 0; i < state.particles.length && placed < count; i += 1) {
    const p = state.particles[i];
    if (p.active) continue;
    p.active = true;
    p.x = x - placed * 14 - (placed % 2) * 8;
    p.y = y - 6 - (placed % 3) * 10;
    p.vx = -60;
    p.vy = -20;
    p.life = 0.55;
    p.maxLife = 0.7;
    p.size = 7 + (placed % 3) * 3;
    p.color = 'rgba(130, 88, 52, 0.75)';
    p.kind = 3;
    placed += 1;
  }
}

export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  const recordBest = {
    dist: HOUSE_RECORD.dist,
    score: HOUSE_RECORD.score,
    rank: HOUSE_RECORD.rank,
    feastMode: true,
  };

  // Shot 1 — CONTEXTUAL COVER: golden autumn farmyard chase beneath compact top banner,
  // dynamic painterly farmer, fleeing turkey, gleaming flying carving knife with sweeping
  // sparkle trail from the red-brick outdoor smokehouse roaster, and BEST 14,820 · S-RANK strip.
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    for (let i = 0; i < START_SIM_SECONDS / STEP; i += 1) world.step(STEP, IDLE_INPUT, true);
    wipeEntities(state);
    wipeParticles(state);
    wipePopups(state);

    spawnStaged(state, KIND.CORN, 534, FIELD.groundY - 96, 0);
    spawnStaged(state, KIND.HAY, 608, FIELD.groundY - OBS_SPEC[KIND.HAY].h, 0);
    spawnStaged(state, KIND.KNIFE_THROWN, 742, FIELD.groundY - 166, -0.18, { trailLength: 215 });
    spawnStaged(state, KIND.FENCE_LOW, 838, FIELD.groundY - OBS_SPEC[KIND.FENCE_LOW].h, 0);
    spawnStaged(state, KIND.OVEN, 984, FIELD.groundY - OBS_SPEC[KIND.OVEN].h, 0);

    state.turkey.x = 388;
    state.turkey.y = FIELD.groundY - 96;
    state.turkey.onGround = true;
    state.turkey.platformY = null;
    state.turkey.onUpperRoute = false;

    state.farmer.gap = 16;
    state.farmer.state = 'chase';
    state.farmer.lunge = 0.72;
    state.farmer.grabbing = false;
    state.farmer.shoutTimer = 0;
    state.farmer.x = 202;
    state.farmer.runPhase = 1.1;

    seedFootDust(state, state.farmer.x - 20, FIELD.groundY - 4, 5);
    seedRadialBurst(state, state.turkey.x + 16, state.turkey.y + 40, 7, 0, 0.68);
    return { screen: SCREEN_TITLE, best: recordBest };
  }

  const ctrl = { jumpPressed: false, jumpHeld: false, slideHeld: false, burstHeld: false, hidePressed: false };
  const simSeconds = name === 'play' ? PLAY_SIM_SECONDS : name === 'chase' ? CHASE_SIM_SECONDS : END_SIM_LIMIT;
  const horizon = 0.22;
  const burstThreshold = name === 'play' ? 52 : 0;

  for (let i = 0; i < simSeconds / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, horizon, burstThreshold, ctrl, true), false);
    if (events & EVENT_OVER) break;
  }

  // Shot 2 — BARN STAGE + HIDDEN + UPPER LOFT ROUTE: warm sunbeam-lit timber barn,
  // turkey peeking from haystack, searching farmer lifting hat with "?", HIDDEN!
  // callout, climbable table -> hayloft rack crowned with Golden Feather, thrown knife.
  if (name === 'play') {
    state.distance = 485;
    state.scrollX = 485 * PX_PER_METER;
    state.level = 3;
    state.stage = 'barn';
    state.outcome = OUTCOME_NONE;
    state.score = 4620;
    state.lives = 3;
    state.goldenFeathers = 1;
    wipeEntities(state);
    wipeParticles(state);
    wipePopups(state);

    const tableSpec = OBS_SPEC[KIND.TABLE_PLATFORM];
    const rackSpec = OBS_SPEC[KIND.RACK_PLATFORM];
    const gfSpec = OBS_SPEC[KIND.GOLDEN_FEATHER];
    const tableY = FIELD.groundY - tableSpec.h - tableSpec.yOff;
    const rackY = FIELD.groundY - rackSpec.h - rackSpec.yOff;

    const hay = spawnStaged(state, KIND.HAY, 466, FIELD.groundY - OBS_SPEC[KIND.HAY].h, 0);
    spawnStaged(state, KIND.TABLE_PLATFORM, 682, tableY, 0);
    spawnStaged(state, KIND.CORN, 768, tableY - 54, 0);
    spawnStaged(state, KIND.RACK_PLATFORM, 926, rackY, 0);
    spawnStaged(state, KIND.GOLDEN_FEATHER, 926 + rackSpec.w * 0.5 - gfSpec.w * 0.5, rackY - gfSpec.h - 14, 0);
    spawnStaged(state, KIND.FENCE_LOW, 902, FIELD.groundY - OBS_SPEC[KIND.FENCE_LOW].h, 0);
    spawnStaged(state, KIND.KNIFE_THROWN, 1054, FIELD.groundY - 106, -0.22, { trailLength: 155 });

    state.turkey.hidden = true;
    state.turkey.hideTimer = 2.4;
    state.turkey.shield = true;
    state.turkey.shieldCrackedTimer = 0;
    state.turkey.x = hay ? hay.x + 4 : 470;
    state.turkey.y = FIELD.groundY - 96;
    state.turkey.onGround = true;
    state.turkey.platformY = null;
    state.turkey.onUpperRoute = false;

    state.farmer.state = 'search';
    state.farmer.searchTimer = 2.1;
    state.farmer.grabbing = false;
    state.farmer.shoutTimer = 0;
    state.farmer.lunge = 0;
    state.farmer.gap = 14;
    state.farmer.x = 344;

    state.callout = { text: 'HIDDEN!', timer: 1.4, max: 1.4, x: 562, y: 196 };
    state.speedLinesTimer = 0;
    return { screen: SCREEN_PLAY, best: recordBest };
  }

  // Shot 3 — KITCHEN + CLOSE CALL + CRACKED SHIELD + UPPER ROUTE + BLAZING OVEN:
  // 2/3 hearts + sparkling cracked Wishbone Shield in HUD & around leaping turkey,
  // huge golden CLOSE CALL +250! right above the chopping-block carving knife blade,
  // climbable Butcher Table (steaming pot) -> Hanging Rack + Golden Feather 3/3 above
  // the 3-color Bezier-flame cast-iron HOT OVEN!, window light shafts, and lunging farmer!
  if (name === 'chase') {
    state.distance = 855;
    state.scrollX = 855 * PX_PER_METER;
    state.level = 5;
    state.stage = 'kitchen';
    state.outcome = OUTCOME_NONE;
    state.score = 11480;
    state.lives = 2;
    state.goldenFeathers = 2;
    state.closeCallCombo = 3;
    state.closeCallCount = 3;
    wipeEntities(state);
    wipeParticles(state);
    wipePopups(state);

    const tableSpec = OBS_SPEC[KIND.TABLE_PLATFORM];
    const rackSpec = OBS_SPEC[KIND.RACK_PLATFORM];
    const gfSpec = OBS_SPEC[KIND.GOLDEN_FEATHER];
    const tableY = FIELD.groundY - tableSpec.h - tableSpec.yOff;
    const rackY = FIELD.groundY - rackSpec.h - rackSpec.yOff;

    // Leaping turkey vaulting narrowly over the carving knife toward the upper Butcher Table!
    state.turkey.x = 374;
    state.turkey.y = FIELD.groundY - 96 - 24;
    state.turkey.onGround = false;
    state.turkey.platformY = null;
    state.turkey.onUpperRoute = false;
    state.turkey.vy = -170;
    state.turkey.hidden = false;
    state.turkey.shield = false;
    state.turkey.shieldCrackedTimer = 2.1;
    state.turkey.burst = 86;
    state.turkey.invuln = 0;

    // Ground carving knife just cleared -> CLOSE CALL +250! directly above its blade!
    spawnStaged(state, KIND.KNIFE_GROUND, 514, FIELD.groundY - OBS_SPEC[KIND.KNIFE_GROUND].h, 0);
    // Climbable upper route: Butcher Table (with steaming stockpot) -> Hanging Rack + Golden Feather!
    spawnStaged(state, KIND.TABLE_PLATFORM, 608, tableY, 0);
    spawnStaged(state, KIND.RACK_PLATFORM, 818, rackY, 0);
    spawnStaged(state, KIND.GOLDEN_FEATHER, 818 + rackSpec.w * 0.5 - gfSpec.w * 0.5, rackY - gfSpec.h - 14, 0);
    // Blazing Bezier-flame HOT OVEN directly underneath the Hanging Rack!
    spawnStaged(state, KIND.OVEN, 858, FIELD.groundY - OBS_SPEC[KIND.OVEN].h, 0);
    // Overhead thrown carving knife with gleam trail + far-right chopping-block knife
    spawnStaged(state, KIND.KNIFE_THROWN, 1096, FIELD.groundY - 156, -0.28, { trailLength: 150 });
    spawnStaged(state, KIND.KNIFE_GROUND, 1152, FIELD.groundY - OBS_SPEC[KIND.KNIFE_GROUND].h, 0);

    state.farmer.state = 'corner';
    state.farmer.cornerTimer = 1.6;
    state.farmer.lunge = 1;
    state.farmer.grabbing = false;
    state.farmer.shoutTimer = 0;
    state.farmer.gap = 14;
    state.farmer.x = 218;
    state.farmer.runPhase = 1.25;

    // Prominent golden comic CLOSE CALL +250! pop-up hovering cleanly above the carving knife blade!
    seedPopup(state, 588, 282, 'CLOSE CALL +250!', '#ffe84f', 0.96);
    state.callout = { text: 'CORNERED!', timer: 1.4, max: 1.4, x: 545, y: 178 };
    state.speedLinesTimer = 0.44;
    seedFootDust(state, state.farmer.x - 24, FIELD.groundY - 4, 5);
    seedRadialBurst(state, state.turkey.x + 48, state.turkey.y + 34, 16, 6, 1.1);

    return { screen: SCREEN_PLAY, best: recordBest };
  }

  // Shot 4 — ESCAPED VICTORY: soaring turkey clearing Forest Gate + 112x112 Golden
  // S-Rank Medal + FEAST MODE UNLOCKED + Golden Feathers 3/3 + confetti.
  state.distance = GOAL_METERS;
  state.scrollX = GOAL_METERS * PX_PER_METER;
  state.level = 6;
  state.stage = 'farmyard';
  state.outcome = OUTCOME_ESCAPED;
  state.rank = 'S';
  state.feastModeUnlocked = true;
  state.goldenFeathers = GOLDEN_FEATHER_TOTAL;
  state.closeCallCount = 4;
  wipeEntities(state);
  wipeParticles(state);
  wipePopups(state);

  spawnStaged(state, KIND.CORN, 825, FIELD.groundY - 134, 0);
  state.gateX = 502;
  state.turkey.x = 562;
  state.turkey.y = FIELD.groundY - 96 - 68;
  state.turkey.onGround = false;
  state.turkey.platformY = null;
  state.turkey.onUpperRoute = false;
  state.turkey.vy = -190;
  state.turkey.shield = false;
  state.turkey.shieldCrackedTimer = 0;
  state.turkey.hidden = false;
  state.turkey.caught = false;

  state.farmer.state = 'chase';
  state.farmer.gap = 80;
  state.farmer.x = 188;
  state.farmer.grabbing = false;
  state.farmer.shoutTimer = 0;
  state.farmer.lunge = 0;

  state.score = HOUSE_RECORD.score;
  state.cornCount = 14;
  state.livesBonus = 900;
  state.timeBonus = 480;
  state.lives = 3;
  state.callout = null;
  state.speedLinesTimer = 0;
  seedRadialBurst(state, state.turkey.x + 48, state.turkey.y + 42, 18, 12, 1.18);
  for (let i = 0; i < state.particles.length; i += 1) {
    const p = state.particles[i];
    if (!p.active) continue;
    if (p.x > state.gateX - 42 && p.x < state.gateX + 210 && p.y > 192 && p.y < 256) {
      p.y = 266 + (i % 4) * 14;
    }
  }

  return { screen: SCREEN_OVER, best: recordBest };
}
