// Farmer chase AI: 3 visible states — chase / search / corner. Tracks proximity gap, surges on turkey stumbles/hits, loses ground during speed bursts, searches when the turkey hides, corners it against a wall, and grabs it if gap reaches zero.
import { FARMER, FIELD, TURKEY } from './config.js';

export function farmerScreenX(gap, turkeyX) {
  return turkeyX - FARMER.grabOffset - gap * FARMER.pxPerGap;
}

export function createFarmer() {
  return {
    x: 0,
    y: FIELD.groundY,
    gap: FARMER.startGap,
    state: 'chase',
    searchTimer: 0,
    cornerTimer: 0,
    runPhase: 0,
    lunge: 0,
    shoutTimer: 0,
    grabbing: false
  };
}

export function resetFarmer(f, turkey) {
  f.x = farmerScreenX(FARMER.startGap, turkey.x);
  f.y = FIELD.groundY;
  f.gap = FARMER.startGap;
  f.state = 'chase';
  f.searchTimer = 0;
  f.cornerTimer = 0;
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

export function startSearch(f) {
  f.state = 'search';
  f.searchTimer = 2.2;
  f.lunge = 0;
}

export function startCorner(f) {
  f.state = 'corner';
  f.cornerTimer = 1.2;
  f.lunge = 1;
  f.shoutTimer = 0.9;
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
  turkey.hidden = false;
}

function approach(current, target, rate) {
  return current + (target - current) * Math.min(1, rate);
}

export function updateFarmer(f, turkey, dt, level, harmless) {
  if (harmless) {
    f.runPhase += dt * 10.5;
    f.gap = FARMER.titleGap + Math.sin(f.runPhase * 0.16) * 5;
    f.x = farmerScreenX(f.gap, turkey.x);
    f.grabbing = false;
    f.state = 'chase';
    return false;
  }

  f.lunge = Math.max(0, f.lunge - dt * 4);
  f.shoutTimer = Math.max(0, f.shoutTimer - dt);

  if (f.state === 'search') {
    f.searchTimer -= dt;
    f.gap += 6 * dt;
    f.runPhase += dt * 4;
    if (f.searchTimer <= 0) {
      f.state = 'chase';
    }
    f.x = approach(f.x, farmerScreenX(f.gap, turkey.x), dt * 10);
    return false;
  }

  if (f.state === 'corner') {
    f.cornerTimer -= dt;
    f.gap -= 9 * dt;
    f.lunge = Math.max(f.lunge, 0.8);
    if (turkey.bursting || !turkey.onGround) {
      f.state = 'chase';
      f.cornerTimer = 0;
      f.gap += 10;
    }
    if (f.cornerTimer <= 0) {
      f.state = 'chase';
    }
    const targetX = farmerScreenX(f.gap, turkey.x) + f.lunge * 18;
    f.x = approach(f.x, targetX, dt * 10);
    if (f.gap <= 0.1) {
      farmerGrab(f, turkey);
      return true;
    }
    return false;
  }

  const creep = FARMER.baseCreep + (level - 1) * FARMER.levelCreep;
  if (turkey.stumble > 0) {
    f.gap -= (creep + FARMER.stumbleCreep) * dt;
  } else if (turkey.bursting) {
    f.gap += FARMER.burstPush * dt;
  } else if (turkey.hidden) {
    f.gap += 2 * dt;
  } else {
    f.gap -= creep * dt;
  }
  f.gap = Math.max(0, Math.min(FARMER.maxGap, f.gap));
  f.runPhase += dt * (f.gap < FARMER.warnGap ? 16 : 12.5);
  const targetX = farmerScreenX(f.gap, turkey.x) + f.lunge * 18;
  f.x = approach(f.x, targetX, dt * 10);
  if (f.gap <= 0.1) {
    farmerGrab(f, turkey);
    return true;
  }
  return false;
}
