// Stage definitions and progress: farmyard (0-400m) -> barn (400-700m) -> kitchen
// (700-1000m). One job: know which stage the turkey is in, how far through it,
// and how dangerous the kitchen is. Used by world.js (spawning), render.js
// (palette/background) and hud.js (stage pill).
import { GOAL_METERS } from './config.js';

export const STAGES = [
  {
    id: 'farmyard',
    name: 'FARMYARD',
    from: 0,
    to: 400,
    sky: 'day',
    kitchen: false,
    // No ovens in the farmyard: at level-1 speed an oven is unjumpable.
    // Ovens live in the kitchen, where the turkey is fast enough to clear one.
    obstacleBias: { oven: 0, knife: 0.20, fence: 0.45, hay: 0.35 },
  },
  {
    id: 'barn',
    name: 'BARN',
    from: 400,
    to: 700,
    sky: 'sunset',
    kitchen: false,
    obstacleBias: { oven: 0.05, knife: 0.28, fence: 0.35, hay: 0.32 },
  },
  {
    id: 'kitchen',
    name: 'KITCHEN',
    from: 700,
    to: 1000,
    sky: 'dusk',
    kitchen: true,
    obstacleBias: { oven: 0.30, knife: 0.35, fence: 0.20, hay: 0.15 },
  },
];

function clampDistance(distance) {
  const max = Math.min(1000, GOAL_METERS);
  if (distance === undefined || distance === null || Number.isNaN(distance)) return 0;
  return Math.max(0, Math.min(max, distance));
}

export function stageIndex(distance) {
  const d = clampDistance(distance);
  if (d < 400) return 0;
  if (d < 700) return 1;
  return 2;
}

export function stageFor(distance) {
  return STAGES[stageIndex(distance)];
}

export function stageProgress(distance) {
  const d = clampDistance(distance);
  const stage = STAGES[stageIndex(d)];
  const span = stage.to - stage.from;
  if (span <= 0) return 0;
  return Math.max(0, Math.min(1, (d - stage.from) / span));
}

export function kitchenDanger(distance) {
  const d = clampDistance(distance);
  if (!isKitchen(d)) return 0;
  return 0.4 + 0.6 * stageProgress(d);
}

export function isKitchen(distance) {
  return stageIndex(distance) === 2;
}
