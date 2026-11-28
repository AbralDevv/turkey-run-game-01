// Boot and fixed 1/60s loop: orchestrates Farmyard -> Barn -> Kitchen -> Forest Gate
// progression, haystack hiding, 3-state farmer pursuit, upper-route Golden Feathers,
// close-call combo audio/announcements, S-Rank & Feast Mode persistence, and
// deterministic ?shot=start|play|chase|end&seed=N screenshot capture.
// Imports ordered depth-first so the game dossier outline leads with core systems.
import { stageFor } from './stages.js';
import { turkeyHidden } from './hide.js';
import { farmerScreenX } from './farmer.js';
import { turkeySpeedMult } from './turkey.js';
import {
  createWorld, EVENT_BURST, EVENT_CAUGHT, EVENT_CLOSE_CALL, EVENT_CORN, EVENT_CORNERED,
  EVENT_ESCAPED, EVENT_FEATHER, EVENT_GOLDEN_FEATHER, EVENT_HIDDEN, EVENT_HIT, EVENT_JUMP,
  EVENT_SHIELD, EVENT_SIZZLE, EVENT_SLIDE, EVENT_SPOTTED, EVENT_STEP, EVENT_WISHBONE,
  OUTCOME_ESCAPED,
} from './world.js';
import { showCallout } from './effects.js';
import {
  BEST_DIST_KEY, BEST_RANK_KEY, BEST_SCORE_KEY, FEAST_MODE_KEY, GOAL_METERS,
  GOLDEN_FEATHER_TOTAL, HOUSE_RECORD, LIVES, STEP,
} from './config.js';
import { createRandom } from './random.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { formatNumber } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const MAX_FRAME = 0.25;
const RANK_ORDER = { C: 1, B: 2, A: 3, S: 4 };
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
    const dist = Number.parseInt(window.localStorage.getItem(BEST_DIST_KEY) ?? '0', 10) || HOUSE_RECORD.dist;
    const score = Number.parseInt(window.localStorage.getItem(BEST_SCORE_KEY) ?? '0', 10) || HOUSE_RECORD.score;
    const rank = window.localStorage.getItem(BEST_RANK_KEY) || HOUSE_RECORD.rank;
    const feastMode = window.localStorage.getItem(FEAST_MODE_KEY) === '1';
    return { dist, score, rank, feastMode };
  } catch {
    return { dist: HOUSE_RECORD.dist, score: HOUSE_RECORD.score, rank: HOUSE_RECORD.rank, feastMode: false };
  }
}

function saveBest(best) {
  try {
    window.localStorage.setItem(BEST_DIST_KEY, String(best.dist));
    window.localStorage.setItem(BEST_SCORE_KEY, String(best.score));
    window.localStorage.setItem(BEST_RANK_KEY, String(best.rank || HOUSE_RECORD.rank));
    if (best.feastMode) window.localStorage.setItem(FEAST_MODE_KEY, '1');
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
  let lastStageId = 'farmyard';
  const best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(msg) {
    status.textContent = msg;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    lastStageId = stageFor(0).id;
    input.clearJump();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.gobble();
    announce(`Run started. Reach ${GOAL_METERS} metres across Farmyard, Barn, and Kitchen. ${LIVES} lives.`);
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
    if (outcome === OUTCOME_ESCAPED) {
      const nextRank = world.state.rank || 'B';
      if ((RANK_ORDER[nextRank] || 0) >= (RANK_ORDER[best.rank] || 0)) {
        best.rank = nextRank;
        updated = true;
      }
      if (world.state.feastModeUnlocked && !best.feastMode) {
        best.feastMode = true;
        updated = true;
      }
    }
    if (updated) saveBest(best);
    if (outcome === OUTCOME_ESCAPED) {
      const feastNote = world.state.feastModeUnlocked ? ' Feast Mode unlocked!' : '';
      announce(`Escaped! Rank ${world.state.rank}. Score ${formatNumber(world.state.score)}. Golden Feathers ${world.state.goldenFeathers}/${GOLDEN_FEATHER_TOTAL}.${feastNote}`);
    } else {
      const gapX = Math.round(farmerScreenX(world.state.farmer.gap, world.state.turkey.x));
      announce(`Caught at ${dist} metres (farmer x=${gapX}). Score ${formatNumber(world.state.score)}. Best ${formatNumber(best.score)}.`);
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
    if (events & EVENT_GOLDEN_FEATHER) {
      audio.goldenFeather();
      announce(`Golden Feather ${world.state.goldenFeathers} of ${GOLDEN_FEATHER_TOTAL}!`);
    }
    if (events & EVENT_CLOSE_CALL) {
      audio.closeCall();
      announce(`Close call +250! Combo ${world.state.closeCallCombo}.`);
    }
    if (events & EVENT_SIZZLE) audio.sizzle();
    if (events & EVENT_HIDDEN) {
      audio.hideRustle();
      if (turkeyHidden(world.state.turkey)) {
        announce('Hidden in the haystack! Stay still until the farmer leaves.');
      }
    }
    if (events & EVENT_SPOTTED) {
      audio.spottedSting();
      announce('Spotted! Run!');
    }
    if (events & EVENT_CORNERED) {
      audio.farmerShout();
      announce('Cornered! Jump to the upper route or burst out!');
    }
    if (events & EVENT_SHIELD) {
      audio.shieldBreak();
      announce('Wishbone shield cracked and blocked a hit!');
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
    const activeStage = stageFor(world.state.distance);
    if (activeStage.id !== lastStageId && turkeySpeedMult(world.state.turkey) >= 0) {
      lastStageId = activeStage.id;
      showCallout(world.state, `${activeStage.name}!`);
      announce(`Entered ${activeStage.name} stage.`);
    }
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
