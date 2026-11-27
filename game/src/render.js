// Canvas 2D renderer: afternoon-to-dusk sky, parallax farm, forest gate, turkey, farmer,
// obstacles, pickups, particles, and title/pause/caught/escaped overlay panels.
import { FARMER, FIELD, FONT, GOAL_METERS, KIND, PALETTE, PX_PER_METER, SKY_STOPS } from './config.js';
import { OUTCOME_ESCAPED } from './world.js';
import { drawHud, roundRect } from './hud.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function mixRGB(a, b, t) {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

function skyColor(key, p) {
  if (p < 0.5) return mixRGB(SKY_STOPS.day[key], SKY_STOPS.sunset[key], p * 2);
  return mixRGB(SKY_STOPS.sunset[key], SKY_STOPS.dusk[key], (p - 0.5) * 2);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function drawSkyAndParallax(state) {
    const p = Math.min(1, state.distance / GOAL_METERS);
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, skyColor('top', p));
    g.addColorStop(0.55, skyColor('mid', p));
    g.addColorStop(1, skyColor('low', p));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    // Twilight stars
    if (p > 0.4) {
      const a = Math.min(0.85, (p - 0.4) * 1.4);
      ctx.fillStyle = `rgba(255,248,220,${a.toFixed(2)})`;
      for (let i = 0; i < 28; i += 1) {
        const sx = ((i * 197 + 43) % FIELD.width);
        const sy = 24 + ((i * 89) % 210);
        const r = (i % 3 === 0 ? 2 : 1.3) * (0.7 + 0.3 * Math.sin(state.elapsed * 3 + i));
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sinking sun
    const sunX = 960 - p * 120;
    const sunY = 148 + p * 235;
    const halo = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 130);
    halo.addColorStop(0, skyColor('sun', p));
    halo.addColorStop(1, 'rgba(255,140,70,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skyColor('sun', p);
    ctx.beginPath();
    ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
    ctx.fill();

    // Clouds
    const cOff = (state.scrollX * 0.05) % 1600;
    ctx.fillStyle = `rgba(255, 224, 194, ${(0.42 - p * 0.14).toFixed(2)})`;
    for (let i = 0; i < 6; i += 1) {
      const cx = ((i * 280 - cOff) % 1600 + 1600) % 1600 - 160;
      const cy = 96 + (i % 3) * 52;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 38, cy - 8, 44, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 34, cy + 2, 38, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far hills & pine treeline
    const hOff = (state.scrollX * 0.14) % 640;
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = -640; x <= FIELD.width + 640; x += 320) {
      const hx = x - hOff;
      ctx.quadraticCurveTo(hx + 160, 415, hx + 320, 470);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();

    // Mid-far barns & autumn trees
    const bOff = (state.scrollX * 0.28) % 900;
    for (let i = -1; i <= 2; i += 1) {
      const bx = i * 900 - bOff + 180;
      // Silo
      ctx.fillStyle = '#c9bca8';
      ctx.fillRect(bx + 114, 412, 34, 128);
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.beginPath();
      ctx.arc(bx + 131, 412, 17, Math.PI, 0);
      ctx.fill();
      // Barn
      ctx.fillStyle = PALETTE.barnRed;
      ctx.fillRect(bx, 454, 118, 86);
      ctx.beginPath();
      ctx.moveTo(bx - 10, 454);
      ctx.lineTo(bx + 18, 418);
      ctx.lineTo(bx + 59, 402);
      ctx.lineTo(bx + 100, 418);
      ctx.lineTo(bx + 128, 454);
      ctx.closePath();
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.fill();
      ctx.strokeStyle = PALETTE.barnTrim;
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + 36, 488, 46, 52);
      ctx.beginPath();
      ctx.moveTo(bx + 36, 488);
      ctx.lineTo(bx + 82, 540);
      ctx.moveTo(bx + 82, 488);
      ctx.lineTo(bx + 36, 540);
      ctx.stroke();

      // Autumn trees
      for (let t = 0; t < 3; t += 1) {
        const tx = bx + 280 + t * 195;
        ctx.fillStyle = PALETTE.woodDark;
        ctx.fillRect(tx - 7, 470, 14, 72);
        ctx.fillStyle = t % 2 === 0 ? '#c45b28' : '#d98c2b';
        ctx.beginPath();
        ctx.arc(tx, 456, 36, 0, Math.PI * 2);
        ctx.arc(tx - 24, 470, 24, 0, Math.PI * 2);
        ctx.arc(tx + 24, 468, 25, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Near hills strip
    ctx.fillStyle = PALETTE.hillNear;
    ctx.fillRect(0, 534, FIELD.width, FIELD.groundY - 534);

    // Mid-near background farm fence
    const fOff = (state.scrollX * 0.56) % 90;
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(0, 550, FIELD.width, 6);
    ctx.fillRect(0, 570, FIELD.width, 6);
    for (let x = -fOff; x < FIELD.width + 90; x += 90) {
      ctx.fillRect(x, 540, 10, 50);
    }
  }

  function drawGroundAndGate(state) {
    // Grass & dirt road
    ctx.fillStyle = PALETTE.grassTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 18);
    ctx.fillStyle = PALETTE.grassEdge;
    ctx.fillRect(0, FIELD.groundY + 14, FIELD.width, 6);
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(0, FIELD.groundY + 20, FIELD.width, FIELD.height - FIELD.groundY - 20);
    ctx.fillStyle = PALETTE.dirtDark;
    ctx.fillRect(0, FIELD.groundY + 52, FIELD.width, 8);
    ctx.fillRect(0, FIELD.groundY + 94, FIELD.width, 10);

    // Scrolling tufts & pebbles
    const gOff = state.scrollX % 80;
    ctx.fillStyle = '#849c3f';
    for (let x = -gOff; x < FIELD.width + 80; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 4);
      ctx.lineTo(x + 6, FIELD.groundY - 7);
      ctx.lineTo(x + 12, FIELD.groundY + 4);
      ctx.fill();
    }
    const pOff = state.scrollX % 140;
    ctx.fillStyle = '#795134';
    for (let x = -pOff; x < FIELD.width + 140; x += 140) {
      ctx.fillRect(x + 20, FIELD.groundY + 34, 18, 5);
      ctx.fillRect(x + 84, FIELD.groundY + 72, 24, 6);
    }

    // 100m milestone signposts
    const firstM = Math.max(100, Math.floor((state.distance - 20) / 100) * 100);
    for (let m = firstM; m < GOAL_METERS; m += 100) {
      const sx = state.turkey.x + (m - state.distance) * PX_PER_METER;
      if (sx < -60 || sx > FIELD.width + 60) continue;
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(sx - 3, FIELD.groundY - 46, 6, 48);
      ctx.fillStyle = '#e7d5b5';
      ctx.fillRect(sx - 24, FIELD.groundY - 56, 48, 22);
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - 24, FIELD.groundY - 56, 48, 22);
      ctx.fillStyle = '#382214';
      ctx.font = `800 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${m}m`, sx, FIELD.groundY - 45);
    }

    // Forest Gate at 1000m
    const gx = state.gateX;
    if (gx < FIELD.width + 240) {
      // Pine woods beyond gate
      for (let i = 0; i < 8; i += 1) {
        const px = gx + 35 + i * 54;
        ctx.fillStyle = i % 2 === 0 ? '#1b3f2b' : '#245236';
        ctx.beginPath();
        ctx.moveTo(px, 310 + (i % 3) * 28);
        ctx.lineTo(px - 44, FIELD.groundY);
        ctx.lineTo(px + 44, FIELD.groundY);
        ctx.closePath();
        ctx.fill();
      }
      // Timber archway
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(gx - 18, 360, 26, FIELD.groundY - 360);
      ctx.fillRect(gx + 108, 360, 26, FIELD.groundY - 360);
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(gx - 30, 344, 176, 36);
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(gx - 30, 344, 176, 36);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `900 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FOREST GATE', gx + 58, 362);
      // Warm lanterns
      ctx.fillStyle = PALETTE.wishbone;
      ctx.beginPath();
      ctx.arc(gx - 5, 396, 8, 0, Math.PI * 2);
      ctx.arc(gx + 121, 396, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawEntity(e, elapsed) {
    const x = e.x;
    const y = e.y;
    if (e.kind === KIND.FENCE_LOW) {
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(x + 4, y, 10, e.h);
      ctx.fillRect(x + e.w - 14, y, 10, e.h);
      ctx.fillStyle = PALETTE.woodLight;
      ctx.fillRect(x, y + 10, e.w, 10);
      ctx.fillRect(x, y + 30, e.w, 10);
    } else if (e.kind === KIND.FENCE_HIGH) {
      // Posts reaching down to ground so it clearly frames the slide tunnel
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(x + 4, y, 10, FIELD.groundY - y);
      ctx.fillRect(x + e.w - 14, y, 10, FIELD.groundY - y);
      ctx.fillStyle = '#b9362c';
      ctx.fillRect(x, y + 6, e.w, e.h - 10);
      ctx.fillStyle = '#f2e6d0';
      ctx.fillRect(x + 4, y + 20, e.w - 8, 12);
      ctx.fillRect(x + 4, y + 48, e.w - 8, 12);
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `900 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SLIDE', x + e.w / 2, y + e.h - 12);
    } else if (e.kind === KIND.HAY) {
      const cx = x + e.w / 2;
      const cy = y + e.h / 2 + 2;
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.ellipse(cx, cy, e.w / 2, e.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayShade;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, e.h * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.hayLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, e.h * 0.18, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.kind === KIND.OVEN) {
      // Glow halo
      const glow = ctx.createRadialGradient(x + e.w / 2, y + 18, 8, x + e.w / 2, y + 28, 72);
      glow.addColorStop(0, 'rgba(255,130,35,0.55)');
      glow.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x + e.w / 2, y + 24, 72, 0, Math.PI * 2);
      ctx.fill();
      // Cast-iron oven body
      ctx.fillStyle = PALETTE.ovenBrick;
      ctx.fillRect(x, y + 44, e.w, e.h - 44);
      ctx.fillStyle = PALETTE.ovenIron;
      roundRect(ctx, x + 4, y + 12, e.w - 8, 42, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenGlow;
      roundRect(ctx, x + 14, y + 22, e.w - 28, 22, 5);
      ctx.fill();
      // Flickering flames
      for (let f = 0; f < 3; f += 1) {
        const fx = x + 18 + f * 19;
        const fh = 16 + Math.sin(elapsed * 18 + f * 2 + e.phase) * 6;
        ctx.fillStyle = '#ff4b1f';
        ctx.beginPath();
        ctx.moveTo(fx - 9, y + 14);
        ctx.lineTo(fx, y + 14 - fh);
        ctx.lineTo(fx + 9, y + 14);
        ctx.fill();
        ctx.fillStyle = PALETTE.flameGold;
        ctx.beginPath();
        ctx.moveTo(fx - 4, y + 14);
        ctx.lineTo(fx, y + 16 - fh * 0.65);
        ctx.lineTo(fx + 4, y + 14);
        ctx.fill();
      }
    } else if (e.kind === KIND.KNIFE_GROUND) {
      ctx.fillStyle = PALETTE.steel;
      ctx.beginPath();
      ctx.moveTo(x + 5, y + e.h);
      ctx.lineTo(x + 21, y + e.h);
      ctx.lineTo(x + 20, y + 14);
      ctx.lineTo(x + 12, y);
      ctx.lineTo(x + 6, y + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(x + 7, y + e.h - 16, 12, 16);
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + 15, y + 14, 3, 22);
    } else if (e.kind === KIND.KNIFE_THROWN) {
      ctx.save();
      ctx.translate(x + e.w / 2, y + e.h / 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 1.3);
      ctx.stroke();
      ctx.rotate(e.spin);
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(6, -4, 18, 8);
      ctx.fillStyle = PALETTE.steel;
      ctx.beginPath();
      ctx.moveTo(6, -6);
      ctx.lineTo(-26, -1);
      ctx.lineTo(6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      const bob = Math.sin(e.phase) * 5;
      const cx = x + e.w / 2;
      const cy = y + e.h / 2 + bob;
      if (e.kind === KIND.CORN) {
        ctx.fillStyle = PALETTE.husk;
        ctx.beginPath();
        ctx.ellipse(cx - 7, cy + 6, 6, 14, -0.35, 0, Math.PI * 2);
        ctx.ellipse(cx + 7, cy + 6, 6, 14, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.corn;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 1, 9, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(cx - 3, cy - 9, 3, 12);
      } else if (e.kind === KIND.FEATHER) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.45);
        ctx.fillStyle = PALETTE.turkeyTail[1];
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.turkeyTail[3];
        ctx.beginPath();
        ctx.ellipse(8, 0, 6, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff5dc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(13, 0);
        ctx.stroke();
        ctx.restore();
      } else {
        // Golden wishbone
        ctx.fillStyle = 'rgba(255,224,102,0.3)';
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.wishbone;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 13);
        ctx.lineTo(cx, cy - 3);
        ctx.lineTo(cx - 10, cy + 12);
        ctx.moveTo(cx, cy - 3);
        ctx.lineTo(cx + 10, cy + 12);
        ctx.stroke();
      }
    }
  }

  function drawTurkey(t, elapsed) {
    // Ground shadow
    const air = Math.max(0, FIELD.groundY - (t.y + t.height));
    const sScale = Math.max(0.35, 1 - air / 240);
    ctx.fillStyle = 'rgba(20,12,16,0.34)';
    ctx.beginPath();
    ctx.ellipse(t.x + t.width * 0.5, FIELD.groundY + 4, 28 * sScale, 7 * sScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!t.caught && t.invuln > 0 && Math.floor(t.invuln * 14) % 2 === 0) return;

    ctx.save();
    const cx = t.x + t.width * 0.5;
    const baseY = t.y + t.height;
    ctx.translate(cx, baseY);

    // Wishbone shield aura
    if (t.shield) {
      ctx.strokeStyle = PALETTE.wishbone;
      ctx.fillStyle = 'rgba(255, 224, 102, 0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -t.height * 0.55, 42, t.sliding ? 26 : 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Legs
    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const legA = Math.sin(t.runPhase) * (t.onGround ? 13 : 6);
    if (!t.sliding) {
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(-4 + legA, -2);
      ctx.moveTo(6, -14);
      ctx.lineTo(6 - legA, -2);
      ctx.stroke();
    }

    const crouchY = t.sliding ? 12 : 0;
    ctx.translate(0, crouchY);

    // Fanned tail feathers
    const fan = t.bursting ? 1.15 : 1;
    for (let i = 0; i < 6; i += 1) {
      const ang = -Math.PI * 0.92 + i * 0.24;
      ctx.save();
      ctx.translate(-14, -26);
      ctx.rotate(ang + Math.sin(t.runPhase * 0.5 + i) * 0.05);
      ctx.fillStyle = PALETTE.turkeyTail[i % 3];
      ctx.beginPath();
      ctx.ellipse(0, -18 * fan, 7, 19 * fan, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.turkeyTail[3];
      ctx.beginPath();
      ctx.arc(0, -32 * fan, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Plump body & flapping wing
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -24, t.sliding ? 28 : 23, t.sliding ? 14 : 18, t.sliding ? 0.1 : -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(-2, -25);
    ctx.rotate(Math.sin(t.wingFlap) * (t.onGround ? 0.25 : 0.7) - 0.1);
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Neck, head, eye, beak, red wattle
    const hx = t.sliding ? 26 : 19;
    const hy = t.sliding ? -26 : -45;
    ctx.strokeStyle = PALETTE.turkeyHead;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(12, -30);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(hx, hy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(hx + 8, hy - 3);
    ctx.lineTo(hx + 20, hy + 1);
    ctx.lineTo(hx + 8, hy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(hx + 8, hy + 10 + Math.sin(elapsed * 16) * 1.5, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(hx + 3, hy - 3, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(hx + 4.5, hy - 3, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(f, elapsed) {
    const x = f.x;
    const y = f.y;
    if (x < -120) return;

    ctx.fillStyle = 'rgba(20,12,16,0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y);
    const bob = Math.abs(Math.sin(f.runPhase)) * 5;
    const stride = Math.sin(f.runPhase) * 16;

    // Legs & boots
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, -34 - bob);
    ctx.lineTo(-5 + stride, -7);
    ctx.moveTo(6, -34 - bob);
    ctx.lineTo(6 - stride, -7);
    ctx.stroke();
    ctx.fillStyle = '#2e1b12';
    ctx.fillRect(-12 + stride, -9, 17, 9);
    ctx.fillRect(-1 - stride, -9, 17, 9);

    ctx.translate(0, -bob);
    // Torso: flannel + denim overalls
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -18, -76, 36, 44, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-15, -58, 30, 28);
    ctx.fillRect(-12, -74, 6, 18);
    ctx.fillRect(6, -74, 6, 18);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(-11, -60, 4, 4);
    ctx.fillRect(7, -60, 4, 4);

    // Head, angry brow, mustache, straw hat
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(3, -89, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c3317';
    ctx.beginPath();
    ctx.ellipse(9, -83, 9, 4, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1414';
    ctx.fillRect(6, -93, 4, 4);
    ctx.strokeStyle = '#4a2914';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(3, -97);
    ctx.lineTo(13, -94);
    ctx.stroke();
    // Hat
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(2, -100, 26, 6, -0.06, 0, Math.PI * 2);
    ctx.fill();
    roundRect(ctx, -11, -116, 26, 16, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerBand;
    ctx.fillRect(-11, -104, 26, 4);

    // Pitchfork (or grabbing arms on catch)
    const jab = (f.gap < FARMER.warnGap ? 10 : 0) + f.lunge * 14 + Math.sin(f.runPhase) * 6;
    if (f.grabbing) {
      ctx.strokeStyle = PALETTE.farmerShirt;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(10, -64);
      ctx.lineTo(36, -42);
      ctx.moveTo(10, -56);
      ctx.lineTo(38, -28);
      ctx.stroke();
    } else {
      ctx.strokeStyle = PALETTE.woodLight;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-16 + jab, -48);
      ctx.lineTo(44 + jab, -64);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.steel;
      ctx.lineWidth = 3;
      const px = 44 + jab;
      const py = -64;
      ctx.beginPath();
      ctx.moveTo(px, py - 10);
      ctx.lineTo(px, py + 10);
      ctx.moveTo(px, py - 10);
      ctx.lineTo(px + 18, py - 13);
      ctx.moveTo(px, py);
      ctx.lineTo(px + 20, py - 3);
      ctx.moveTo(px, py + 10);
      ctx.lineTo(px + 18, py + 7);
      ctx.stroke();
    }

    if (f.shoutTimer > 0) {
      ctx.fillStyle = '#fff5d6';
      ctx.font = `900 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(f.grabbing ? 'GOTCHA!' : 'HEY!', 26, -128 - Math.sin(elapsed * 20) * 3);
    }
    ctx.restore();
  }

  function drawParticles(list) {
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.kind === 1) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 10);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawCard(x, y, w, h, title, titleColor, lines, prompt) {
    roundRect(ctx, x, y, w, h, 18);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.stroke();
    const cx = x + w / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = titleColor;
    ctx.font = `900 46px ${FONT}`;
    ctx.fillText(title, cx, y + 52);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      ctx.fillStyle = line.color || PALETTE.text;
      ctx.font = line.font || `600 20px ${FONT}`;
      ctx.fillText(line.text, cx, y + 104 + i * 33);
    }
    roundRect(ctx, cx - 200, y + h - 62, 400, 42, 21);
    ctx.fillStyle = PALETTE.accent;
    ctx.fill();
    ctx.fillStyle = '#24150e';
    ctx.font = `900 20px ${FONT}`;
    ctx.fillText(prompt, cx, y + h - 41);
  }

  function draw(state, screen, best, muted) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const sx = state.shake > 0 ? Math.sin(state.elapsed * 95) * state.shake * 14 : 0;
    const sy = state.shake > 0 ? Math.cos(state.elapsed * 120) * state.shake * 10 : 0;
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x + sx * view.scale, view.y + sy * view.scale);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, FIELD.width, FIELD.height);
    ctx.clip();

    drawSkyAndParallax(state);
    drawGroundAndGate(state);
    for (let i = 0; i < state.entities.length; i += 1) {
      if (state.entities[i].active) drawEntity(state.entities[i], state.elapsed);
    }
    drawFarmer(state.farmer, state.elapsed);
    drawTurkey(state.turkey, state.elapsed);
    drawParticles(state.particles);

    if (state.flash > 0) {
      ctx.fillStyle = state.flashKind === 1
        ? `rgba(255,224,102,${(state.flash * 0.9).toFixed(2)})`
        : `rgba(220,38,38,${(state.flash * 0.85).toFixed(2)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    if (screen === SCREEN_TITLE) {
      drawCard(260, 44, 760, 354, 'TURKEY RUN', PALETTE.accent, [
        { text: 'THE GREAT ESCAPE', color: '#ffd9a0', font: `800 22px ${FONT}` },
        { text: 'Flee the farm at dusk! Reach the Forest Gate 1000m away — or become dinner.', color: PALETTE.text, font: `600 18px ${FONT}` },
        { text: 'Jump: Space / ↑ / W / Click   ·   Slide: ↓ / S   ·   Burst: Shift', color: PALETTE.muted, font: `600 17px ${FONT}` },
        { text: 'Corn +100   ·   Feather +Burst   ·   Golden Wishbone = Shield   ·   P Pause · M Mute', color: '#e6c999', font: `600 16px ${FONT}` },
        { text: `Best Distance: ${best.dist}m   ·   Best Score: ${best.score}`, color: PALETTE.wishbone, font: `800 20px ${FONT}` },
      ], 'Press Space or click to run');
    } else {
      drawHud(ctx, state, muted);
      if (screen === SCREEN_PAUSED) {
        drawCard(340, 180, 600, 260, 'PAUSED', PALETTE.accent, [
          { text: 'The farmer is catching his breath.', color: PALETTE.text },
          { text: 'Jump: Space/↑/W  ·  Slide: ↓/S  ·  Burst: Shift  ·  Mute: M', color: PALETTE.muted, font: `600 16px ${FONT}` },
        ], 'Press P or Space to resume');
      } else if (screen === SCREEN_OVER) {
        if (state.outcome === OUTCOME_ESCAPED) {
          drawCard(290, 128, 700, 344, 'ESCAPED!', PALETTE.safe, [
            { text: 'You crossed the Forest Gate into the wild woods!', color: PALETTE.wishbone, font: `700 20px ${FONT}` },
            { text: `Distance: 1000m   ·   Corn: ${state.cornCount}   ·   Escape Bonus: +1000`, color: PALETTE.text, font: `600 18px ${FONT}` },
            { text: `Lives Bonus: +${state.livesBonus}   ·   Time Bonus: +${state.timeBonus} (${state.elapsed.toFixed(1)}s)`, color: PALETTE.muted, font: `600 18px ${FONT}` },
            { text: `Final Score: ${state.score}   ·   Best Score: ${best.score}`, color: PALETTE.accent, font: `800 24px ${FONT}` },
          ], 'Press Space or click to run again');
        } else {
          drawCard(300, 140, 680, 312, 'CAUGHT!', PALETTE.danger, [
            { text: 'The farmer grabbed you — Thanksgiving dinner awaits!', color: '#ffd0c7', font: `700 20px ${FONT}` },
            { text: `Distance Reached: ${Math.floor(state.distance)} / ${GOAL_METERS} m`, color: PALETTE.text, font: `700 22px ${FONT}` },
            { text: `Score: ${state.score}   ·   Best: ${best.dist}m (${best.score} pts)`, color: PALETTE.accent, font: `700 20px ${FONT}` },
          ], 'Press Space or click to try again');
        }
      }
    }

    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
