// Farmer chase AI and catch logic: tracks proximity gap, surges on turkey stumbles/hits,
// loses ground during speed bursts, and grabs the turkey if gap reaches zero.
import { FARMER, FIELD, TURKEY } from './config.js';

export function farmerScreenX(gap, turkeyX) {
  return turkeyX - FARMER.grabOffset - gap * FARMER.pxPerGap;
}

export function createFarmer() {
  return {
    x: 0,
    y: FIELD.groundY,
    gap: FARMER.startGap,
    runPhase: 0,
    lunge: 0,
    shoutTimer: 0,
    grabbing: false,
  };
}

export function resetFarmer(f, turkey) {
  f.gap = FARMER.startGap;
  f.x = farmerScreenX(f.gap, turkey.x);
  f.y = FIELD.groundY;
  f.runPhase = 0;
  f.lunge = 0;
  f.shoutTimer = 0;
  f.grabbing = false;
}

export function onFarmerHit(f) {
  f.gap = Math.max(0, f.gap - FARMER.hitDrop);
  f.lunge = 1;
  f.shoutTimer = 0.9;
}

export function onFarmerPickup(f) {
  f.gap = Math.min(FARMER.maxGap, f.gap + FARMER.pickupPush);
}

export function farmerGrab(f, turkey) {
  f.gap = 0;
  f.grabbing = true;
  f.lunge = 1;
  f.shoutTimer = 1.2;
  f.x = turkey.x - 16;
  turkey.sliding = false;
  turkey.height = TURKEY.height;
  turkey.y = FIELD.groundY - TURKEY.height;
  turkey.vy = 0;
  turkey.onGround = true;
}

export function updateFarmer(f, turkey, dt, level, harmless) {
  if (harmless) {
    f.runPhase += dt * 10.5;
    f.gap = FARMER.titleGap + Math.sin(f.runPhase * 0.16) * 5;
    f.x = farmerScreenX(f.gap, turkey.x);
    f.grabbing = false;
    return false;
  }

  f.lunge = Math.max(0, f.lunge - dt * 2.2);
  f.shoutTimer = Math.max(0, f.shoutTimer - dt);

  const creep = FARMER.baseCreep + (level - 1) * FARMER.levelCreep;
  if (turkey.stumble > 0) {
    f.gap -= (creep + FARMER.stumbleCreep) * dt;
  } else if (turkey.bursting) {
    f.gap += FARMER.burstPush * dt;
  } else {
    f.gap -= creep * dt;
  }

  f.gap = Math.max(0, Math.min(FARMER.maxGap, f.gap));
  f.runPhase += dt * (f.gap < FARMER.warnGap ? 16 : 12.5);

  const targetX = farmerScreenX(f.gap, turkey.x) + f.lunge * 18;
  f.x += (targetX - f.x) * Math.min(1, dt * 10);

  if (f.gap <= 0.1) {
    farmerGrab(f, turkey);
    return true;
  }
  return false;
}
