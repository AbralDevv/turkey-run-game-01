// Deterministic screenshot staging (?shot=start|play|chase|end&seed=1):
// runs the live seeded world with a real-rules lookahead autopilot, then stages
// each showcase moment cleanly for 1280x720 and 256x144 contact-sheet clarity:
//   1-start: living farmyard chase beneath compact title banner + oven & knife
//   2-play:  farmyard HIDDEN in haystack, searching farmer "?", thrown knife
//   3-chase: warm KITCHEN + CORNERED between lunging farmer, knives, counter & HOT OVEN
//   4-end:   ESCAPED victory leaping through unobstructed Forest Gate + confetti
import { FIELD, GOAL_METERS, KIND, OBS_SPEC, PALETTE, PX_PER_METER, STEP } from './config.js';
import { EVENT_OVER, OUTCOME_ESCAPED, OUTCOME_NONE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SIM_SECONDS = 5;
const PLAY_SIM_SECONDS = 12;
const CHASE_SIM_SECONDS = 20;
const END_SIM_LIMIT = 180;

const IDLE_INPUT = { jumpPressed: false, jumpHeld: false, slideHeld: false, burstHeld: false, hidePressed: false };

function needsSlide(entity) {
  return entity.kind === KIND.FENCE_HIGH || (entity.kind === KIND.KNIFE_THROWN && entity.y + entity.h <= FIELD.groundY - 40);
}

function autopilot(state, lookaheadSec, burstGapLimit, ctrl) {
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

  for (let i = 0; i < state.entities.length; i += 1) {
    const e = state.entities[i];
    if (!e.active || e.kind >= KIND.CORN) continue;
    const relSpeed = Math.max(120, state.speed + e.extraSpeed);
    const frontGap = e.x - (t.x + t.width - 10);
    const rearGap = e.x + e.w - (t.x + 8);
    if (rearGap < 0) continue;
    const tta = frontGap / relSpeed;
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

  if (nextThreat && nextTta <= lookaheadSec) {
    if (nextThreat === slideThreat) {
      if (t.onGround) ctrl.slideHeld = true;
    } else if (nextTta > -0.02) {
      if (t.onGround) ctrl.jumpPressed = true;
      ctrl.jumpHeld = true;
    }
    if (nextThreat.kind === KIND.OVEN && nextTta < 0.6 && t.burst > 20) {
      ctrl.burstHeld = true;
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

function spawnStaged(state, kind, x, y, spin) {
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
    return e;
  }
  return null;
}

// Organic deterministic radial burst of feathers (plus optional golden stars & dust)
// — never aligned in grid columns, always byte-identical across runs.
function seedRadialBurst(state, cx, cy, featherCount, starCount, radiusScale) {
  const colors = PALETTE.turkeyTail || ['#b93524', '#de6a28', '#edb03b', '#f8dfb0'];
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

  // Shot 1 — TITLE ALIVE: live dusk farmyard action under a compact top banner.
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    for (let i = 0; i < START_SIM_SECONDS / STEP; i += 1) world.step(STEP, IDLE_INPUT, true);
    wipeEntities(state);
    wipeParticles(state);
    spawnStaged(state, KIND.CORN, 530, FIELD.groundY - 96, 0);
    spawnStaged(state, KIND.HAY, 608, FIELD.groundY - OBS_SPEC[KIND.HAY].h, 0);
    spawnStaged(state, KIND.KNIFE_THROWN, 742, FIELD.groundY - 148, -0.24);
    spawnStaged(state, KIND.FENCE_LOW, 825, FIELD.groundY - OBS_SPEC[KIND.FENCE_LOW].h, 0);
    spawnStaged(state, KIND.OVEN, 990, FIELD.groundY - OBS_SPEC[KIND.OVEN].h, 0);
    state.farmer.gap = 16;
    state.farmer.state = 'chase';
    state.farmer.lunge = 0.65;
    state.farmer.grabbing = false;
    state.farmer.shoutTimer = 0;
    state.farmer.x = state.turkey.x - 178;
    seedFootDust(state, state.farmer.x - 16, FIELD.groundY - 4, 4);
    seedRadialBurst(state, state.turkey.x + 18, state.turkey.y + 42, 6, 0, 0.65);
    return { screen: SCREEN_TITLE, best: { dist: 0, score: 0 } };
  }

  const ctrl = { jumpPressed: false, jumpHeld: false, slideHeld: false, burstHeld: false, hidePressed: false };
  const simSeconds = name === 'play' ? PLAY_SIM_SECONDS : name === 'chase' ? CHASE_SIM_SECONDS : END_SIM_LIMIT;
  const horizon = 0.25;
  const burstThreshold = name === 'play' ? 52 : 0;

  for (let i = 0; i < simSeconds / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, horizon, burstThreshold, ctrl), false);
    if (events & EVENT_OVER) break;
  }

  // Shot 2 — FARMYARD + HIDDEN: turkey peeking from haystack, searching farmer "?",
  // bold HIDDEN! callout, gleaming thrown carving knife slicing on the right.
  if (name === 'play') {
    state.distance = 250;
    state.scrollX = 250 * PX_PER_METER;
    state.level = 2;
    state.stage = 'farmyard';
    state.outcome = OUTCOME_NONE;
    state.lives = 3;
    wipeEntities(state);
    wipeParticles(state);

    const hay = spawnStaged(state, KIND.HAY, 470, FIELD.groundY - OBS_SPEC[KIND.HAY].h, 0);
    spawnStaged(state, KIND.CORN, 705, FIELD.groundY - 128, 0);
    spawnStaged(state, KIND.FENCE_LOW, 855, FIELD.groundY - OBS_SPEC[KIND.FENCE_LOW].h, 0);
    spawnStaged(state, KIND.KNIFE_THROWN, 1020, FIELD.groundY - 178, -0.28);

    state.turkey.hidden = true;
    state.turkey.hideTimer = 2.6;
    state.turkey.x = hay ? hay.x + 4 : 474;
    state.turkey.y = FIELD.groundY - 96;
    state.turkey.onGround = true;

    state.farmer.state = 'search';
    state.farmer.searchTimer = 2.2;
    state.farmer.grabbing = false;
    state.farmer.shoutTimer = 0;
    state.farmer.lunge = 0;
    state.farmer.gap = 11;
    state.farmer.x = state.turkey.x - 102;

    state.callout = { text: 'HIDDEN!', timer: 1.4, max: 1.4 };
    state.speedLinesTimer = 0;
    const best = { dist: Math.floor(state.distance), score: state.score };
    return { screen: SCREEN_PLAY, best };
  }

  // Shot 3 — KITCHEN + CORNERED: warm timber-and-tile kitchen, lunging farmer
  // left with raised pitchfork & red HUD alarm, panicked wide-eyed turkey bursting
  // feathers, chopping-block knife + heavy butcher counter barricade + BLAZING
  // HOT OVEN center-right + slicing thrown carving knife overhead!
  if (name === 'chase') {
    state.distance = 850;
    state.scrollX = 850 * PX_PER_METER;
    state.level = 5;
    state.stage = 'kitchen';
    state.outcome = OUTCOME_NONE;
    state.lives = 3;
    wipeEntities(state);
    wipeParticles(state);

    // Clear left-to-right storytelling composition:
    // Farmer (x=250) -> Turkey (x=428) -> Chopping-block Knife (x=578) ->
    // Kitchen Butcher Counter (x=682) -> BLAZING HOT OVEN (x=838..998) ->
    // Overhead Thrown Carving Knife (x=1035, y=282) + 2nd Knife (x=1145).
    state.turkey.x = 428;
    state.turkey.y = FIELD.groundY - 96;
    state.turkey.onGround = true;
    state.turkey.vy = 0;
    state.turkey.hidden = false;
    state.turkey.shield = false;

    spawnStaged(state, KIND.KNIFE_GROUND, 578, FIELD.groundY - OBS_SPEC[KIND.KNIFE_GROUND].h, 0);
    spawnStaged(state, KIND.FENCE_LOW, 682, FIELD.groundY - OBS_SPEC[KIND.FENCE_LOW].h, 0);
    spawnStaged(state, KIND.OVEN, 838, FIELD.groundY - OBS_SPEC[KIND.OVEN].h, 0);
    spawnStaged(state, KIND.KNIFE_THROWN, 1035, FIELD.groundY - 196, -0.32);
    spawnStaged(state, KIND.KNIFE_GROUND, 1148, FIELD.groundY - OBS_SPEC[KIND.KNIFE_GROUND].h, 0);

    state.farmer.state = 'corner';
    state.farmer.cornerTimer = 1.6;
    state.farmer.lunge = 1;
    state.farmer.grabbing = false;
    state.farmer.shoutTimer = 0;
    // gap=15 (< dangerGap=18) triggers the bright RED HUD alarm bar!
    state.farmer.gap = 15;
    state.farmer.x = 246;

    state.callout = { text: 'CORNERED!', timer: 1.4, max: 1.4 };
    state.speedLinesTimer = 0.42;
    seedFootDust(state, state.farmer.x - 22, FIELD.groundY - 4, 5);
    seedRadialBurst(state, state.turkey.x + 48, state.turkey.y + 34, 18, 4, 1.15);

    const best = { dist: Math.floor(state.distance), score: state.score };
    return { screen: SCREEN_PLAY, best };
  }

  // Shot 4 — ESCAPED: leaping turkey soaring cleanly through the tall unobstructed
  // Forest Gate arch into golden dusk woodland with festive confetti & clean banner.
  state.distance = GOAL_METERS;
  state.scrollX = GOAL_METERS * PX_PER_METER;
  state.level = 6;
  state.stage = 'farmyard';
  state.outcome = OUTCOME_ESCAPED;
  wipeEntities(state);
  wipeParticles(state);

  spawnStaged(state, KIND.CORN, 865, FIELD.groundY - 134, 0);
  state.gateX = 502;
  // Turkey leaps joyfully right through the gate opening, completely below the
  // FOREST GATE lintel sign (y=202..244) so every letter reads crystal-clear!
  state.turkey.x = 562;
  state.turkey.y = FIELD.groundY - 96 - 68;
  state.turkey.onGround = false;
  state.turkey.vy = -190;
  state.turkey.shield = false;
  state.turkey.hidden = false;
  state.turkey.caught = false;

  state.farmer.state = 'chase';
  state.farmer.gap = 80;
  state.farmer.x = 188;
  state.farmer.grabbing = false;
  state.farmer.shoutTimer = 0;
  state.farmer.lunge = 0;

  state.score = 12480;
  state.cornCount = 12;
  state.livesBonus = 900;
  state.timeBonus = 480;
  state.lives = 3;
  state.callout = null;
  state.speedLinesTimer = 0;
  seedRadialBurst(state, state.turkey.x + 48, state.turkey.y + 42, 18, 12, 1.18);
  // Keep every festive particle cleanly out of the FOREST GATE signboard rectangle!
  for (let i = 0; i < state.particles.length; i += 1) {
    const p = state.particles[i];
    if (!p.active) continue;
    if (p.x > state.gateX - 42 && p.x < state.gateX + 210 && p.y > 192 && p.y < 256) {
      p.y = 266 + (i % 4) * 14;
    }
  }

  return { screen: SCREEN_OVER, best: { dist: 1000, score: 12480 } };
}
