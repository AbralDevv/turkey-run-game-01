// Deterministic screenshot scenes (?shot=start|play|chase|end) driven by a real-rules
// lookahead autopilot from a seeded world. Each scene returns { screen, best }.
import { FIELD, KIND, STEP } from './config.js';
import { EVENT_OVER, isPickup, OUTCOME_NONE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const CHASE_SECONDS = 35;
const END_LIMIT_SECONDS = 180;

const IDLE_CTRL = { jumpPressed: false, jumpHeld: false, slideHeld: false, burstHeld: false };

function isHighObstacle(e) {
  return e.kind === KIND.FENCE_HIGH || (e.kind === KIND.KNIFE_THROWN && e.y + e.h <= FIELD.groundY - 40);
}

function autopilot(state, horizon, panicBurstThreshold, out) {
  const t = state.turkey;
  out.jumpPressed = false;
  out.jumpHeld = false;
  out.slideHeld = false;
  out.burstHeld = false;

  let nearest = null;
  let nearestTta = Infinity;
  for (let i = 0; i < state.entities.length; i += 1) {
    const e = state.entities[i];
    if (!e.active || isPickup(e.kind)) continue;
    const relSpeed = Math.max(120, state.speed + e.extraSpeed);
    const dist = e.x - (t.x + t.width - 10);
    const endDist = e.x + e.w - (t.x + 8);
    if (endDist < 0) continue;
    const tta = dist / relSpeed;
    if (tta < nearestTta) {
      nearestTta = tta;
      nearest = e;
    }
  }

  if (nearest && nearestTta <= horizon) {
    if (isHighObstacle(nearest)) {
      out.slideHeld = true;
    } else if (nearestTta > -0.02) {
      if (t.onGround) out.jumpPressed = true;
      out.jumpHeld = true;
    }
  } else if (!t.onGround && t.vy < 0) {
    out.jumpHeld = true;
  }

  if (panicBurstThreshold > 0 && state.farmer.gap < panicBurstThreshold && t.burst > 12) {
    out.burstHeld = true;
  }
  return out;
}

export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, IDLE_CTRL, true);
    return { screen: SCREEN_TITLE, best: { dist: 0, score: 0 } };
  }

  const ctrl = { jumpPressed: false, jumpHeld: false, slideHeld: false, burstHeld: false };
  const limit = name === 'play' ? PLAY_SECONDS : name === 'chase' ? CHASE_SECONDS : END_LIMIT_SECONDS;
  const horizon = name === 'play' ? 0.32 : name === 'chase' ? 0.095 : 0.07;
  const burstAt = name === 'play' ? 52 : 0;

  for (let i = 0; i < limit / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, horizon, burstAt, ctrl), false);
    if (events & EVENT_OVER) break;
  }

  const over = world.state.outcome !== OUTCOME_NONE;
  const best = { dist: Math.floor(world.state.distance), score: world.state.score };
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best };
}
