// Boot and fixed 1/60s loop: manages title/play/paused/over screens, audio cues,
// localStorage best records, and ?shot=start|play|chase|end&seed=N screenshot staging.
import { BEST_DIST_KEY, BEST_SCORE_KEY, GOAL_METERS, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_BURST, EVENT_CAUGHT, EVENT_CORN, EVENT_CORNERED, EVENT_ESCAPED,
  EVENT_FEATHER, EVENT_HIDDEN, EVENT_HIT, EVENT_JUMP, EVENT_OVER, EVENT_SHIELD,
  EVENT_SIZZLE, EVENT_SLIDE, EVENT_SPOTTED, EVENT_STEP, EVENT_WISHBONE,
  OUTCOME_ESCAPED,
} from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const IDLE_CTRL = { jumpPressed: false, jumpHeld: false, slideHeld: false, burstHeld: false, hidePressed: false };

function pickDefaultSeed() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] || 1;
  }
  return 1;
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : pickDefaultSeed();

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    const dist = Number.parseInt(window.localStorage.getItem(BEST_DIST_KEY) ?? '0', 10) || 0;
    const score = Number.parseInt(window.localStorage.getItem(BEST_SCORE_KEY) ?? '0', 10) || 0;
    return { dist, score };
  } catch {
    return { dist: 0, score: 0 };
  }
}

function saveBest(best) {
  try {
    window.localStorage.setItem(BEST_DIST_KEY, String(best.dist));
    window.localStorage.setItem(BEST_SCORE_KEY, String(best.score));
  } catch {
    // Storage unavailable in private contexts; records remain for this session.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  const best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(msg) {
    status.textContent = msg;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    input.clearJump();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.gobble();
    announce(`Run started. Reach ${GOAL_METERS} metres. ${LIVES} lives.`);
  }

  function endGame(outcome) {
    screen = SCREEN_OVER;
    const dist = Math.floor(world.state.distance);
    let updated = false;
    if (dist > best.dist) {
      best.dist = dist;
      updated = true;
    }
    if (world.state.score > best.score) {
      best.score = world.state.score;
      updated = true;
    }
    if (updated) saveBest(best);
    if (outcome === OUTCOME_ESCAPED) {
      announce(`Escaped! Forest Gate reached. Score ${world.state.score}.`);
    } else {
      announce(`Caught at ${dist} metres. Score ${world.state.score}. Best ${best.dist} metres.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const m = audio.toggleMute();
      announce(m ? 'Sound muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        return;
      }
      if (screen === SCREEN_PAUSED) {
        input.clearJump();
        screen = SCREEN_PLAY;
        announce('Resumed.');
        return;
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        input.clearJump();
        screen = SCREEN_PLAY;
        announce('Resumed.');
      }
    }
  }

  function playEvents(events) {
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_SLIDE) audio.slide();
    if (events & EVENT_BURST) audio.burst();
    if (events & EVENT_STEP) audio.footstep();
    if (events & EVENT_CORN) audio.pickup('corn');
    if (events & EVENT_FEATHER) audio.pickup('feather');
    if (events & EVENT_WISHBONE) audio.pickup('wishbone');
    if (events & EVENT_SIZZLE) audio.sizzle();
    if (events & EVENT_HIDDEN) {
      audio.hideRustle();
      announce('Hidden in the haystack! Stay still until the farmer leaves.');
    }
    if (events & EVENT_SPOTTED) {
      audio.spottedSting();
      announce('Spotted! Run!');
    }
    if (events & EVENT_CORNERED) {
      audio.farmerShout();
      announce('Cornered! Jump or burst out!');
    }
    if (events & EVENT_SHIELD) {
      audio.shieldBreak();
      announce('Wishbone shield blocked a hit.');
    }
    if (events & EVENT_ESCAPED) {
      audio.winFanfare();
      endGame(OUTCOME_ESCAPED);
      return;
    }
    if (events & EVENT_CAUGHT) {
      audio.caught();
      endGame(world.state.outcome);
      return;
    }
    if (events & EVENT_HIT) {
      audio.farmerShout();
      announce(world.state.lives === 1 ? 'Hit! 1 life left.' : `Hit! ${world.state.lives} lives left.`);
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, IDLE_CTRL, true);
      return;
    }
    const events = world.step(STEP, input.takeControls(), false);
    if (events) playEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, audio.isMuted());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('TURKEY RUN: The Great Escape. Press Space or click to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
