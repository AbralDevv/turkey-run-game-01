// Deterministic screenshot scenes (?shot=start|play|chase|end) driven by a real-rules
// lookahead autopilot from a seeded world, then staged precisely per the blueprint
// so each shot tells one story at 256x144: 1 title alive, 2 hidden in haystack,
// 3 cornered in the kitchen, 4 escaped through the Forest Gate. Each scene
// returns { screen, best }.
import { FIELD, GOAL_METERS, KIND, OBS_SPEC, STEP } from './config.js';
import { EVENT_OVER, OUTCOME_ESCAPED, OUTCOME_NONE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 12;
const CHASE_SECONDS = 20;
const END_LIMIT_SECONDS = 180;

const IDLE_CTRL = { jumpPressed: false, jumpHeld: false, slideHeld: false, burstHeld: false, hidePressed: false };

function isHighObstacle(e) {
  return e.kind === KIND.FENCE_HIGH || (e.kind === KIND.KNIFE_THROWN && e.y + e.h <= FIELD.groundY - 40);
}

function autopilot(state, horizon, panicBurstThreshold, out) {
  const t = state.turkey;
  out.jumpPressed = false;
  // Hold jump while rising: releasing it triggers the variable-height cut
  // (extra gravity), which turns a 197px jump into a 114px hop that lands
  // on the haystack. A human holding Space gets the full jump; so must the bot.
  out.jumpHeld = !t.onGround && t.vy < 0;
  out.slideHeld = false;
  out.burstHeld = false;
  out.hidePressed = false;

  // Two nearest threats, tracked separately: the next thing to JUMP over
  // and the next thing to SLIDE under. A single "nearest" picks the wrong
  // move when a thrown knife arrives during a slide, or vice versa.
  let jumpTarget = null;
  let jumpTta = Infinity;
  let slideTarget = null;
  let slideTta = Infinity;
  for (let i = 0; i < state.entities.length; i += 1) {
    const e = state.entities[i];
    if (!e.active || e.kind >= KIND.CORN) continue;
    const relSpeed = Math.max(120, state.speed + e.extraSpeed);
    const dist = e.x - (t.x + t.width - 10);
    const endDist = e.x + e.w - (t.x + 8);
    if (endDist < 0) continue;
    const tta = dist / relSpeed;
    if (isHighObstacle(e)) {
      if (tta < slideTta) {
        slideTta = tta;
        slideTarget = e;
      }
    } else if (tta < jumpTta) {
      jumpTta = tta;
      jumpTarget = e;
    }
  }
  const nearest = jumpTta <= slideTta ? jumpTarget : slideTarget;
  const nearestTta = Math.min(jumpTta, slideTta);

  if (nearest && nearestTta <= horizon) {
    // Slide only on the ground: holding slide mid-air is a fast-fall dive
    // that slams the turkey onto the next haystack.
    if (nearest === slideTarget) {
      if (t.onGround) out.slideHeld = true;
    } else if (nearestTta > -0.02) {
      if (t.onGround) out.jumpPressed = true;
      out.jumpHeld = true;
    }
    // Wide ovens need burst speed to clear, so burst while approaching one.
    if (nearest.kind === KIND.OVEN && nearestTta < 0.6 && t.burst > 20) out.burstHeld = true;
  }

  if (panicBurstThreshold > 0 && state.farmer.gap < panicBurstThreshold && t.burst > 12) {
    out.burstHeld = true;
  }
  return out;
}

function clearEntities(state) {
  for (let i = 0; i < state.entities.length; i += 1) state.entities[i].active = false;
}

function placeEntity(state, kind, x, y) {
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
    e.spin = 0;
    e.passed = false;
    e.sizzled = false;
    e.phase = 0.7;
    return e;
  }
  return null;
}

function activateParticles(state, x, y, count) {
  let placed = 0;
  for (let i = 0; i < state.particles.length && placed < count; i += 1) {
    const p = state.particles[i];
    if (p.active) continue;
    p.active = true;
    p.x = x + (placed % 5) * 14 - 28;
    p.y = y - placed * 6;
    p.vx = -60 + placed * 30;
    p.vy = -140 - placed * 12;
    p.life = 0.9;
    p.maxLife = 0.9;
    p.size = 6 + (placed % 3);
    p.color = ['#b93524', '#de6a28', '#edb03b', '#f8dfb0'][placed % 4];
    p.kind = 1;
    placed += 1;
  }
}

export function stageShot(name, world) {
  world.reset();
  const state = world.state;

  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    // Shot 1 — TITLE ALIVE: autopilot turkey runs, farmer one step behind with
    // pitchfork raised, hay + fence + a thrown knife + the big oven in frame.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, IDLE_CTRL, true);
    clearEntities(state);
    placeEntity(state, KIND.HAY, 640, FIELD.groundY - OBS_SPEC[KIND.HAY].h);
    placeEntity(state, KIND.FENCE_LOW, 830, FIELD.groundY - OBS_SPEC[KIND.FENCE_LOW].h);
    placeEntity(state, KIND.KNIFE_THROWN, 760, FIELD.groundY - 140);
    placeEntity(state, KIND.OVEN, 980, FIELD.groundY - OBS_SPEC[KIND.OVEN].h);
    placeEntity(state, KIND.CORN, 560, FIELD.groundY - 90);
    state.farmer.gap = 14;
    state.farmer.state = 'chase';
    state.farmer.lunge = 0.6;
    state.farmer.grabbing = false;
    state.farmer.shoutTimer = 0;
    return { screen: SCREEN_TITLE, best: { dist: 0, score: 0 } };
  }

  const ctrl = { jumpPressed: false, jumpHeld: false, slideHeld: false, burstHeld: false, hidePressed: false };
  const limit = name === 'play' ? PLAY_SECONDS : name === 'chase' ? CHASE_SECONDS : END_LIMIT_SECONDS;
  // 0.25s lookahead: the jump's high window is ~253px, so jumping at 0.4s
  // (158px out) lands ON the obstacle; the timing window opens ~40-120px
  // before impact. 0.25s sits inside it.
  const horizon = name === 'play' ? 0.25 : name === 'chase' ? 0.25 : 0.25;
  const burstAt = name === 'play' ? 52 : 0;

  for (let i = 0; i < limit / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, horizon, burstAt, ctrl), false);
    if (events & EVENT_OVER) break;
  }

  if (name === 'play') {
    // Shot 2 — FARMYARD + HIDDEN: turkey inside the big haystack (eyes + tail
    // only), farmer 2m away with a big "?" searching, HIDDEN! callout, fence +
    // pumpkin-coloured hay + a falling knife on the right.
    state.distance = 250;
    state.scrollX = 250 * 26;
    state.level = 2;
    state.stage = 'farmyard';
    state.outcome = OUTCOME_NONE;
    state.lives = 3;
    clearEntities(state);
    const hay = placeEntity(state, KIND.HAY, state.turkey.x + 90, FIELD.groundY - OBS_SPEC[KIND.HAY].h);
    placeEntity(state, KIND.FENCE_LOW, 880, FIELD.groundY - OBS_SPEC[KIND.FENCE_LOW].h);
    placeEntity(state, KIND.KNIFE_THROWN, 1000, FIELD.groundY - 190);
    placeEntity(state, KIND.CORN, 700, FIELD.groundY - 130);
    state.turkey.hidden = true;
    state.turkey.hideTimer = 2.6;
    state.turkey.x = hay ? hay.x + 10 : state.turkey.x;
    state.farmer.state = 'search';
    state.farmer.searchTimer = 2.2;
    state.farmer.grabbing = false;
    state.farmer.shoutTimer = 0;
    state.farmer.gap = 10;
    state.farmer.x = state.turkey.x - 30 - 10 * 3.15;
    state.callout = { text: 'HIDDEN!', timer: 1.4, max: 1.4 };
    const best = { dist: Math.floor(state.distance), score: state.score };
    return { screen: SCREEN_PLAY, best };
  }

  if (name === 'chase') {
    // Shot 3 — KITCHEN + CORNERED: warm kitchen, big glowing oven right,
    // carving knives on the table, fence ahead (dead end), farmer lunging
    // from behind, CORNERED! callout, feather burst, red farmer gap bar.
    state.distance = 850;
    state.scrollX = 850 * 26;
    state.level = 5;
    state.stage = 'kitchen';
    state.outcome = OUTCOME_NONE;
    state.lives = 3;
    clearEntities(state);
    // Layout left -> right: farmer lunging, turkey visible in the clear,
    // carving knife, fence (dead end), big oven. The farmer's pitchfork must
    // NOT cover the turkey: gap 30 keeps his fork short of the turkey.
    state.turkey.x = 620;
    // On the ground, not mid-jump: a jumping turkey lands right behind the
    // CORNERED! callout text and disappears under it.
    state.turkey.y = FIELD.groundY - 96;
    state.turkey.onGround = true;
    state.turkey.vy = 0;
    placeEntity(state, KIND.OVEN, 960, FIELD.groundY - OBS_SPEC[KIND.OVEN].h);
    placeEntity(state, KIND.KNIFE_GROUND, 760, FIELD.groundY - OBS_SPEC[KIND.KNIFE_GROUND].h);
    placeEntity(state, KIND.KNIFE_GROUND, 1220, FIELD.groundY - OBS_SPEC[KIND.KNIFE_GROUND].h);
    placeEntity(state, KIND.FENCE_LOW, 860, FIELD.groundY - OBS_SPEC[KIND.FENCE_LOW].h);
    state.farmer.state = 'corner';
    state.farmer.cornerTimer = 1.6;
    state.farmer.lunge = 1;
    state.farmer.grabbing = false;
    state.farmer.shoutTimer = 0;
    state.farmer.gap = 30;
    state.farmer.x = state.turkey.x - 30 - 30 * 3.15;
    state.callout = { text: 'CORNERED!', timer: 1.4, max: 1.4 };
    activateParticles(state, state.turkey.x + 40, state.turkey.y + 20, 12);
    const best = { dist: Math.floor(state.distance), score: state.score };
    return { screen: SCREEN_PLAY, best };
  }

  // Shot 4 — ESCAPED: Forest Gate, turkey jumping through it, feather
  // confetti, ESCAPED! banner with score + best + restart. No callout here:
  // the banner already says ESCAPED! — a second one would cover the gate.
  // The farmer is left far behind (gap 80), no grabbing, no shield aura.
  state.distance = GOAL_METERS;
  state.scrollX = GOAL_METERS * 26;
  state.level = 6;
  state.stage = 'farmyard';
  state.outcome = OUTCOME_ESCAPED;
  clearEntities(state);
  placeEntity(state, KIND.CORN, 820, FIELD.groundY - 130);
  state.turkey.x = 470;
  state.gateX = 510;
  state.turkey.y = FIELD.groundY - 96 - 130;
  state.turkey.onGround = false;
  state.turkey.vy = -200;
  state.turkey.shield = false;
  state.turkey.hidden = false;
  state.turkey.caught = false;
  state.farmer.state = 'chase';
  state.farmer.gap = 80;
  state.farmer.x = state.turkey.x - 30 - 80 * 3.15;
  state.farmer.grabbing = false;
  state.farmer.shoutTimer = 0;
  state.farmer.lunge = 0;
  state.score = 12480;
  state.cornCount = 12;
  state.livesBonus = 900;
  state.timeBonus = 480;
  state.lives = 3;
  state.callout = null;
  activateParticles(state, state.turkey.x + 40, state.turkey.y + 20, 16);
  return { screen: SCREEN_OVER, best: { dist: 1000, score: 12480 } };
}
