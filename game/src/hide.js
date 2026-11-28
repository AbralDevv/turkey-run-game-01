// Hiding mechanic: dive into a haystack (press Down/S near one) so the farmer
// loses the turkey and starts searching. One job: haystack hiding only.
// Turkey shape: {x,y,width,height,onGround,hidden,hideTimer,caught}.
// Farmer shape: {state,searchTimer,gap}.
import { FIELD, HIDE, KIND } from './config.js';

export function nearestHaystack(turkey, entities) {
  if (!turkey || !Array.isArray(entities)) return null;
  const cx = turkey.x + turkey.width / 2;
  const cy = turkey.y + turkey.height / 2;
  let best = null;
  let bestDist = HIDE.radius;
  for (let i = 0; i < entities.length; i += 1) {
    const e = entities[i];
    if (!e || !e.active || e.kind !== KIND.HAY) continue;
    const ex = e.x + e.w / 2;
    const ey = e.y + e.h / 2;
    const dx = ex - cx;
    const dy = ey - cy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < bestDist) {
      bestDist = d;
      best = e;
    }
  }
  return best;
}

export function canHide(turkey, entities) {
  if (!turkey || !turkey.onGround || turkey.hidden || turkey.caught) return false;
  return nearestHaystack(turkey, entities) !== null;
}

export function hideInHaystack(turkey, farmer) {
  if (!turkey) return false;
  turkey.hidden = true;
  turkey.hideTimer = HIDE.duration;
  turkey.sliding = false;
  if (farmer) {
    farmer.state = 'search';
    farmer.searchTimer = HIDE.farmerSearchTime;
  }
  return true;
}

export function breakHide(turkey) {
  if (!turkey) return;
  turkey.hidden = false;
  turkey.hideTimer = 0;
}

export function hideTimer(turkey, dt) {
  if (!turkey || !turkey.hidden) return false;
  turkey.hideTimer = Math.max(0, (turkey.hideTimer || 0) - dt);
  if (turkey.hideTimer <= 0) {
    breakHide(turkey);
    return true;
  }
  return false;
}

export function turkeyHidden(turkey) {
  return Boolean(turkey && turkey.hidden);
}

// Ground-level helper: the haystack the turkey is hiding in, for the renderer
// (draw only eyes + tail tip while hidden).
export function hidingHaystack(turkey, entities) {
  if (!turkeyHidden(turkey)) return null;
  return nearestHaystack(turkey, entities);
}

export function hidePromptY() {
  return FIELD.groundY - 150;
}
