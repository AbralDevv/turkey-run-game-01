// Canvas 2D Thanksgiving renderer: dusk farmyard parallax, warm timber-and-tile
// kitchen interior, blazing cast-iron HOT OVEN, curved steel carving knives,
// kitchen butcher barricades, grand Forest Gate, expressive 3-state farmer, and
// wide-eyed fleeing turkey. Every major hazard is tuned to read at 256x144.
import { FARMER, FIELD, FONT, GOAL_METERS, KIND, PALETTE, PX_PER_METER, SKY_STOPS } from './config.js';
import { isKitchen } from './stages.js';
import { OUTCOME_ESCAPED } from './world.js';
import { drawCompactHudStrip, drawHud, roundRect } from './hud.js';
import { drawBanner, drawCallout, drawParticles, drawSpeedLines } from './effects.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerpColor(a, b, t) {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

function skyColor(slot, progress) {
  if (progress < 0.5) return lerpColor(SKY_STOPS.day[slot], SKY_STOPS.sunset[slot], progress * 2);
  return lerpColor(SKY_STOPS.sunset[slot], SKY_STOPS.dusk[slot], (progress - 0.5) * 2);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) * 0.5;
    view.y = (canvas.height - FIELD.height * view.scale) * 0.5;
  }

  function inKitchenScene(state) {
    return isKitchen(state.distance) && state.outcome !== OUTCOME_ESCAPED;
  }

  // Smooth single-silhouette cloud (zero inner overlap rings, zero arc notches).
  function fillSoftCloud(cx, cy, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = `rgba(255, 228, 200, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(-54, 14);
    ctx.bezierCurveTo(-72, 14, -74, -8, -48, -10);
    ctx.bezierCurveTo(-40, -28, -10, -32, 6, -18);
    ctx.bezierCurveTo(22, -32, 54, -24, 56, -4);
    ctx.bezierCurveTo(76, -2, 74, 14, 52, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function fillAutumnTree(tx, groundRef, variant) {
    // Trunk + main forks
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(tx - 7, groundRef - 118, 14, 72);
    const baseFill = variant % 2 === 0 ? '#c45424' : '#d98a28';
    const hiFill = variant % 2 === 0 ? '#de7334' : '#eca83c';
    const lobes = [
      [0, -134, 34, baseFill],
      [-23, -120, 24, baseFill],
      [23, -121, 25, baseFill],
      [-6, -142, 20, hiFill],
      [14, -129, 16, hiFill],
    ];
    for (let i = 0; i < lobes.length; i += 1) {
      ctx.fillStyle = lobes[i][3];
      ctx.beginPath();
      ctx.arc(tx + lobes[i][0], groundRef + lobes[i][1], lobes[i][2], 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawKitchenBackdrop(state) {
    // Warm amber-terracotta farmhouse kitchen wall
    const wall = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    wall.addColorStop(0, '#4f1e10');
    wall.addColorStop(0.42, '#8b3a19');
    wall.addColorStop(0.75, '#be5c23');
    wall.addColorStop(1, '#dc7f30');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    // Timber wall beams framing the room
    const beamX = [308, 868];
    for (let i = 0; i < beamX.length; i += 1) {
      ctx.fillStyle = '#4a2312';
      ctx.fillRect(beamX[i], 0, 22, FIELD.groundY);
      ctx.fillStyle = '#6b361c';
      ctx.fillRect(beamX[i] + 4, 0, 6, FIELD.groundY);
    }

    // Glazed cream-and-terracotta kitchen backsplash tiles along lower wall
    const splashTop = 334;
    ctx.fillStyle = '#c8834b';
    ctx.fillRect(0, splashTop, FIELD.width, FIELD.groundY - splashTop);
    for (let row = 0; row < 4; row += 1) {
      const ty = splashTop + row * 34;
      const stagger = (row % 2) * 34;
      for (let x = -34; x < FIELD.width + 68; x += 68) {
        ctx.fillStyle = (Math.floor((x + stagger) / 68) + row) % 2 === 0 ? '#d89b62' : '#c9864c';
        ctx.fillRect(x + stagger + 2, ty + 2, 64, 30);
      }
    }
    // Dark oak wainscot ledge separating wall and backsplash
    ctx.fillStyle = '#3f1e0e';
    ctx.fillRect(0, splashTop - 8, FIELD.width, 12);
    ctx.fillStyle = '#733e20';
    ctx.fillRect(0, splashTop - 8, FIELD.width, 4);

    // Left spice & preserve shelf — positioned cleanly BELOW the left HUD (y > 126)
    const shelfY = 204;
    ctx.fillStyle = '#432210';
    ctx.fillRect(34, shelfY, 252, 14);
    ctx.fillStyle = '#6f3e20';
    ctx.fillRect(34, shelfY, 252, 5);
    // Shelf brackets
    ctx.fillStyle = '#2d160b';
    ctx.fillRect(58, shelfY + 14, 10, 22);
    ctx.fillRect(250, shelfY + 14, 10, 22);
    const jarColors = ['#d16628', '#7ba842', '#e4b23c', '#9e3b2e', '#b86c36'];
    for (let j = 0; j < jarColors.length; j += 1) {
      const jx = 50 + j * 46;
      const jh = j % 2 === 0 ? 48 : 40;
      const jy = shelfY - jh;
      ctx.fillStyle = jarColors[j];
      roundRect(ctx, jx, jy, 34, jh, 6);
      ctx.fill();
      ctx.strokeStyle = '#2c150c';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Cream jar label + lid
      ctx.fillStyle = '#f5e8cf';
      ctx.fillRect(jx + 5, jy + jh * 0.42, 24, 12);
      ctx.fillStyle = '#e8d8ba';
      ctx.fillRect(jx - 2, jy - 7, 38, 9);
    }

    // Center-upper iron pot & kitchen utensil rack (cleanly BELOW center HUD y=98,
    // cleanly ABOVE the CORNERED! callout at y=224)
    const rackX = 352;
    const rackW = 478;
    const rackY = 104;
    ctx.strokeStyle = '#241510';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(rackX + 36, 0);
    ctx.lineTo(rackX + 36, rackY);
    ctx.moveTo(rackX + rackW - 36, 0);
    ctx.lineTo(rackX + rackW - 36, rackY);
    ctx.stroke();
    ctx.fillStyle = '#2b2429';
    roundRect(ctx, rackX, rackY - 5, rackW, 11, 4);
    ctx.fill();
    ctx.strokeStyle = '#5a4e52';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Hanging copper skillets, saucepot, and hanging meat cleaver on the rack
    const pShift = (state.scrollX * 0.04) % 16;
    const hangers = [
      { dx: 54, kind: 'pan', r: 20 },
      { dx: 138, kind: 'pot', r: 21 },
      { dx: 224, kind: 'cleaver', r: 18 },
      { dx: 310, kind: 'pan', r: 21 },
      { dx: 400, kind: 'pot', r: 19 },
    ];
    for (let i = 0; i < hangers.length; i += 1) {
      const hx = rackX + hangers[i].dx - pShift * 0.25;
      ctx.strokeStyle = '#1f1614';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hx, rackY + 5);
      ctx.lineTo(hx, rackY + 18);
      ctx.stroke();

      if (hangers[i].kind === 'cleaver') {
        // Hanging steel cleaver silhouette reinforcing the kitchen theme
        ctx.fillStyle = '#5c2f18';
        ctx.fillRect(hx - 4, rackY + 14, 8, 15);
        ctx.fillStyle = '#cdd9e6';
        ctx.fillRect(hx - 13, rackY + 29, 26, 26);
        ctx.strokeStyle = '#1b161c';
        ctx.lineWidth = 2;
        ctx.strokeRect(hx - 13, rackY + 29, 26, 26);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(hx + 6, rackY + 32, 4, 20);
      } else if (hangers[i].kind === 'pan') {
        const pr = hangers[i].r;
        ctx.fillStyle = '#a84a20';
        ctx.beginPath();
        ctx.arc(hx, rackY + 36, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#2d140a';
        ctx.stroke();
        ctx.fillStyle = '#e58e44';
        ctx.beginPath();
        ctx.arc(hx - 5, rackY + 31, pr * 0.44, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const pr = hangers[i].r;
        ctx.fillStyle = '#b95826';
        roundRect(ctx, hx - pr, rackY + 20, pr * 2, 28, 6);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#2d140a';
        ctx.stroke();
        ctx.fillStyle = '#ebb064';
        ctx.fillRect(hx - pr + 5, rackY + 24, 7, 19);
      }
    }

    // Large framed kitchen dusk window on right wall — positioned cleanly BELOW right HUD
    const wx = 918;
    const wy = 136;
    const ww = 310;
    const wh = 162;
    const winSky = ctx.createLinearGradient(0, wy, 0, wy + wh);
    winSky.addColorStop(0, '#1f1636');
    winSky.addColorStop(0.65, '#4b2448');
    winSky.addColorStop(1, '#9c4338');
    ctx.fillStyle = winSky;
    ctx.fillRect(wx, wy, ww, wh);
    // Glowing harvest moon outside the window
    const moonGlow = ctx.createRadialGradient(wx + 210, wy + 68, 10, wx + 210, wy + 68, 72);
    moonGlow.addColorStop(0, 'rgba(255, 212, 118, 0.85)');
    moonGlow.addColorStop(1, 'rgba(255, 160, 70, 0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = '#ffd97d';
    ctx.beginPath();
    ctx.arc(wx + 210, wy + 68, 30, 0, Math.PI * 2);
    ctx.fill();
    // Distant pine silhouettes outside window
    ctx.fillStyle = '#1b1429';
    for (let p = 0; p < 5; p += 1) {
      const px = wx + 32 + p * 66;
      ctx.beginPath();
      ctx.moveTo(px, wy + wh - 42 - (p % 2) * 18);
      ctx.lineTo(px - 28, wy + wh);
      ctx.lineTo(px + 28, wy + wh);
      ctx.closePath();
      ctx.fill();
    }
    // Window wooden frame & mullions
    ctx.strokeStyle = '#4e2412';
    ctx.lineWidth = 10;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.fillStyle = '#4e2412';
    ctx.fillRect(wx + ww * 0.5 - 5, wy, 10, wh);
    ctx.fillRect(wx, wy + wh * 0.52 - 5, ww, 10);
    ctx.fillStyle = '#6f381c';
    ctx.fillRect(wx - 10, wy + wh + 2, ww + 20, 12);

    // Ambient fiery glow wash on the right kitchen wall from the blazing oven
    const ambientGlow = ctx.createRadialGradient(950, 385, 25, 950, 385, 420);
    ambientGlow.addColorStop(0, 'rgba(255, 130, 30, 0.42)');
    ambientGlow.addColorStop(0.55, 'rgba(255, 86, 18, 0.16)');
    ambientGlow.addColorStop(1, 'rgba(255, 70, 12, 0)');
    ctx.fillStyle = ambientGlow;
    ctx.fillRect(480, 0, 800, FIELD.groundY);
  }

  function drawSkyAndParallax(state) {
    if (inKitchenScene(state)) {
      drawKitchenBackdrop(state);
      return;
    }

    const p = Math.min(1, state.distance / GOAL_METERS);
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, skyColor('top', p));
    sky.addColorStop(0.55, skyColor('mid', p));
    sky.addColorStop(1, skyColor('low', p));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    if (p > 0.38) {
      const alpha = Math.min(0.88, (p - 0.38) * 1.45);
      ctx.fillStyle = `rgba(255, 248, 224, ${alpha.toFixed(2)})`;
      for (let i = 0; i < 30; i += 1) {
        const sx = (i * 197 + 43) % FIELD.width;
        const sy = 26 + ((i * 89) % 210);
        const sr = (i % 3 === 0 ? 2.1 : 1.35) * (0.72 + 0.28 * Math.sin(state.elapsed * 3 + i));
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Setting autumn sun
    const sunX = 950 - p * 115;
    const sunY = 122 + p * 192;
    const halo = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 145);
    halo.addColorStop(0, skyColor('sun', p));
    halo.addColorStop(1, 'rgba(255, 140, 70, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 145, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skyColor('sun', p);
    ctx.beginPath();
    ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
    ctx.fill();

    // Smooth parallax clouds
    const cOff = (state.scrollX * 0.05) % 1600;
    const cloudAlpha = Math.max(0.2, 0.42 - p * 0.14);
    for (let i = 0; i < 6; i += 1) {
      const cx = (((i * 280 - cOff) % 1600) + 1600) % 1600 - 160;
      const cy = 74 + (i % 3) * 44;
      fillSoftCloud(cx, cy, cloudAlpha);
    }

    // Distant rolling hills
    const hOff = (state.scrollX * 0.14) % 640;
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = -640; x <= FIELD.width + 640; x += 320) {
      const hx = x - hOff;
      ctx.quadraticCurveTo(hx + 160, 326, hx + 320, 378);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();

    // Red barns, silos, and smooth autumn trees
    const bOff = (state.scrollX * 0.28) % 900;
    for (let i = -1; i <= 2; i += 1) {
      const bx = i * 900 - bOff + 180;
      // Silo
      ctx.fillStyle = '#c9bca8';
      ctx.fillRect(bx + 114, 292, 34, 128);
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.beginPath();
      ctx.arc(bx + 131, 292, 17, Math.PI, 0);
      ctx.fill();
      // Barn wall & gambrel roof
      ctx.fillStyle = PALETTE.barnRed;
      ctx.fillRect(bx, 334, 118, 86);
      ctx.beginPath();
      ctx.moveTo(bx - 10, 334);
      ctx.lineTo(bx + 18, 298);
      ctx.lineTo(bx + 59, 282);
      ctx.lineTo(bx + 100, 298);
      ctx.lineTo(bx + 128, 334);
      ctx.closePath();
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.fill();
      // Cross-braced barn door
      ctx.strokeStyle = PALETTE.barnTrim;
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + 36, 368, 46, 52);
      ctx.beginPath();
      ctx.moveTo(bx + 36, 368);
      ctx.lineTo(bx + 82, 420);
      ctx.moveTo(bx + 82, 368);
      ctx.lineTo(bx + 36, 420);
      ctx.stroke();

      for (let t = 0; t < 3; t += 1) {
        fillAutumnTree(bx + 280 + t * 195, FIELD.groundY, t + i);
      }
    }

    // Midground meadow ridge + wooden pasture rail fence
    ctx.fillStyle = PALETTE.hillNear;
    ctx.fillRect(0, 414, FIELD.width, FIELD.groundY - 414);

    const fOff = (state.scrollX * 0.56) % 90;
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(0, 430, FIELD.width, 6);
    ctx.fillRect(0, 450, FIELD.width, 6);
    for (let x = -fOff; x < FIELD.width + 90; x += 90) {
      ctx.fillRect(x, 420, 10, 50);
    }
  }

  function drawSmallPumpkin(px, py, scale) {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#3f6e27';
    ctx.fillRect(-3, -16, 6, 8);
    ctx.fillStyle = '#cf5a18';
    ctx.beginPath();
    ctx.ellipse(-9, 0, 10, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(9, 0, 10, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ec7a22';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8a346';
    ctx.beginPath();
    ctx.ellipse(-3, -3, 3.5, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGroundAndGate(state) {
    if (inKitchenScene(state)) {
      // Vintage checkered kitchen floor tiles with subtle depth gradient & grout
      const tileOff = (state.scrollX * 0.9) % 128;
      const rows = 4;
      const tileH = 64;
      for (let ty = 0; ty < rows; ty += 1) {
        const y0 = FIELD.groundY + ty * tileH;
        for (let tx = -2; tx < 22; tx += 1) {
          const x0 = tx * 64 - tileOff;
          const even = (tx + ty) % 2 === 0;
          ctx.fillStyle = even ? PALETTE.kitchenTile : PALETTE.kitchenTileDark;
          ctx.fillRect(x0, y0, 64, tileH);
          // Subtle tile sheen + grout bevel
          ctx.fillStyle = even ? 'rgba(255, 250, 232, 0.25)' : 'rgba(92, 62, 32, 0.14)';
          ctx.fillRect(x0 + 2, y0 + 2, 60, 6);
          ctx.strokeStyle = 'rgba(110, 74, 42, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x0, y0, 64, tileH);
        }
      }
      // Dark baseboard trim + wall shadow strip at ground line
      ctx.fillStyle = '#4a2513';
      ctx.fillRect(0, FIELD.groundY - 3, FIELD.width, 8);
      const floorShade = ctx.createLinearGradient(0, FIELD.groundY + 5, 0, FIELD.height);
      floorShade.addColorStop(0, 'rgba(65, 32, 16, 0.34)');
      floorShade.addColorStop(0.2, 'rgba(65, 32, 16, 0)');
      floorShade.addColorStop(1, 'rgba(32, 16, 8, 0.38)');
      ctx.fillStyle = floorShade;
      ctx.fillRect(0, FIELD.groundY + 5, FIELD.width, FIELD.height - FIELD.groundY - 5);

      // Subtle golden firelight reflection on tiles under every active oven
      for (let i = 0; i < state.entities.length; i += 1) {
        const e = state.entities[i];
        if (!e.active || e.kind !== KIND.OVEN) continue;
        const ox = e.x + e.w * 0.5;
        const pool = ctx.createRadialGradient(ox, FIELD.groundY + 26, 12, ox, FIELD.groundY + 42, 195);
        pool.addColorStop(0, 'rgba(255, 146, 36, 0.62)');
        pool.addColorStop(0.55, 'rgba(255, 92, 20, 0.26)');
        pool.addColorStop(1, 'rgba(255, 70, 12, 0)');
        ctx.fillStyle = pool;
        ctx.beginPath();
        ctx.ellipse(ox, FIELD.groundY + 42, 195, 76, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // Lush autumn countryside ground band (rich detail across the full 250px height)
    const dirtGrad = ctx.createLinearGradient(0, FIELD.groundY + 18, 0, FIELD.height);
    dirtGrad.addColorStop(0, '#6a442a');
    dirtGrad.addColorStop(0.42, '#5a3822');
    dirtGrad.addColorStop(1, '#3d2415');
    ctx.fillStyle = dirtGrad;
    ctx.fillRect(0, FIELD.groundY + 18, FIELD.width, FIELD.height - FIELD.groundY - 18);

    // Sunlit farm trail strip + worn wagon ruts
    ctx.fillStyle = 'rgba(154, 106, 62, 0.32)';
    ctx.fillRect(0, FIELD.groundY + 26, FIELD.width, 62);
    ctx.fillStyle = PALETTE.dirtDark;
    ctx.fillRect(0, FIELD.groundY + 52, FIELD.width, 7);
    ctx.fillRect(0, FIELD.groundY + 90, FIELD.width, 9);

    // Top grass verge with scalloped blades
    ctx.fillStyle = PALETTE.grassTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 18);
    ctx.fillStyle = PALETTE.grassEdge;
    ctx.fillRect(0, FIELD.groundY + 14, FIELD.width, 7);

    const gOff = state.scrollX % 64;
    ctx.fillStyle = '#89a342';
    for (let x = -gOff; x < FIELD.width + 64; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 4);
      ctx.lineTo(x + 5, FIELD.groundY - 8);
      ctx.lineTo(x + 11, FIELD.groundY + 4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 28, FIELD.groundY + 6);
      ctx.lineTo(x + 32, FIELD.groundY - 5);
      ctx.lineTo(x + 37, FIELD.groundY + 6);
      ctx.fill();
    }

    // Foreground meadow verge at the bottom of the frame (fills empty dirt band!)
    const bankY = FIELD.groundY + 124;
    ctx.fillStyle = '#475622';
    ctx.fillRect(0, bankY, FIELD.width, FIELD.height - bankY);
    ctx.fillStyle = '#5c6f2c';
    ctx.fillRect(0, bankY, FIELD.width, 16);

    // Scattered trail pebbles, fallen autumn leaves, hay wisps, wildflowers, and pumpkins
    const dOff = state.scrollX % 220;
    const leafColors = ['#d95626', '#eb9c2d', '#b83223', '#f4c74e'];
    for (let x = -dOff; x < FIELD.width + 220; x += 220) {
      // Dirt pebbles on the trail
      ctx.fillStyle = '#7e5536';
      ctx.fillRect(x + 24, FIELD.groundY + 35, 22, 5);
      ctx.fillRect(x + 114, FIELD.groundY + 71, 28, 6);
      ctx.fillStyle = '#4a2d1b';
      ctx.fillRect(x + 166, FIELD.groundY + 42, 14, 4);

      // Golden straw wisps on dirt & meadow verge
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 58, FIELD.groundY + 106);
      ctx.lineTo(x + 84, FIELD.groundY + 112);
      ctx.moveTo(x + 64, FIELD.groundY + 114);
      ctx.lineTo(x + 92, FIELD.groundY + 108);
      ctx.moveTo(x + 150, bankY + 28);
      ctx.lineTo(x + 178, bankY + 22);
      ctx.stroke();

      // Fallen autumn leaves across the foreground meadow
      for (let lf = 0; lf < 4; lf += 1) {
        const lx = x + 22 + lf * 52;
        const ly = bankY + 24 + ((lf * 37) % 72);
        ctx.fillStyle = leafColors[lf % leafColors.length];
        ctx.beginPath();
        ctx.ellipse(lx, ly, 9, 4.5, (lf - 1.5) * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }

      // Grass tufts & tiny autumn marigold dots in foreground bank
      ctx.fillStyle = '#758c36';
      for (let gt = 0; gt < 3; gt += 1) {
        const tx = x + 40 + gt * 74;
        const ty = bankY + 10 + (gt % 2) * 38;
        ctx.beginPath();
        ctx.moveTo(tx - 8, ty + 10);
        ctx.lineTo(tx - 3, ty - 6);
        ctx.lineTo(tx + 1, ty + 10);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(tx + 1, ty + 10);
        ctx.lineTo(tx + 6, ty - 8);
        ctx.lineTo(tx + 11, ty + 10);
        ctx.fill();
      }

      // Small decorative harvest pumpkin tucked in foreground meadow grass
      drawSmallPumpkin(x + 188, bankY + 56, 0.85);
    }

    // Distance mileposts every 100m
    const firstM = Math.max(100, Math.floor((state.distance - 20) / 100) * 100);
    for (let m = firstM; m < GOAL_METERS; m += 100) {
      const sx = state.turkey.x + (m - state.distance) * PX_PER_METER;
      if (sx < -60 || sx > FIELD.width + 60) continue;
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(sx - 3, FIELD.groundY - 48, 6, 50);
      ctx.fillStyle = '#e7d5b5';
      ctx.fillRect(sx - 24, FIELD.groundY - 58, 48, 22);
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - 24, FIELD.groundY - 58, 48, 22);
      ctx.fillStyle = '#382214';
      ctx.font = `800 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${m}m`, sx, FIELD.groundY - 47);
    }

    // Grand Forest Gate archway + evergreen & golden autumn woodland at 1000m
    const gx = state.gateX;
    if (gx < FIELD.width + 260) {
      // Layered forest canopy behind and right of the gate
      for (let i = 0; i < 10; i += 1) {
        const px = gx + 18 + i * 58;
        const peakY = 196 + (i % 3) * 28;
        ctx.fillStyle = i % 3 === 0 ? '#1b3f2b' : i % 3 === 1 ? '#27573a' : '#2d4a26';
        ctx.beginPath();
        ctx.moveTo(px, peakY);
        ctx.lineTo(px - 48, FIELD.groundY);
        ctx.lineTo(px + 48, FIELD.groundY);
        ctx.closePath();
        ctx.fill();
        // Warm sunset rim along pine edge
        ctx.fillStyle = 'rgba(244, 174, 76, 0.14)';
        ctx.beginPath();
        ctx.moveTo(px, peakY);
        ctx.lineTo(px - 10, FIELD.groundY);
        ctx.lineTo(px + 20, FIELD.groundY);
        ctx.closePath();
        ctx.fill();
      }

      // Tall timber gate posts (high arch so FOREST GATE lintel sits well ABOVE
      // the leaping turkey — zero occlusion on Shot 4!)
      const lintelY = 202;
      const postW = 28;
      const gateSpan = 166;
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(gx - 20, lintelY + 20, postW, FIELD.groundY - (lintelY + 20));
      ctx.fillRect(gx + gateSpan - 12, lintelY + 20, postW, FIELD.groundY - (lintelY + 20));
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(gx - 15, lintelY + 20, 8, FIELD.groundY - (lintelY + 20));
      ctx.fillRect(gx + gateSpan - 7, lintelY + 20, 8, FIELD.groundY - (lintelY + 20));

      // Gabled archway roof cap
      ctx.fillStyle = '#4e2b16';
      ctx.beginPath();
      ctx.moveTo(gx - 42, lintelY + 6);
      ctx.lineTo(gx + gateSpan * 0.5 + 2, lintelY - 22);
      ctx.lineTo(gx + gateSpan + 46, lintelY + 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Wide crisp FOREST GATE lintel signboard
      ctx.fillStyle = '#6f3e1e';
      roundRect(ctx, gx - 34, lintelY + 2, gateSpan + 72, 42, 7);
      ctx.fill();
      ctx.strokeStyle = PALETTE.wishbone;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#fff9e6';
      ctx.font = `900 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FOREST GATE', gx + gateSpan * 0.5 + 2, lintelY + 24);

      // Glowing golden harvest lanterns hanging on both gate posts
      const lanterns = [gx - 6, gx + gateSpan + 2];
      for (let l = 0; l < lanterns.length; l += 1) {
        const lx = lanterns[l];
        const ly = lintelY + 66;
        const lGlow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 36);
        lGlow.addColorStop(0, 'rgba(255, 228, 118, 0.78)');
        lGlow.addColorStop(1, 'rgba(255, 190, 70, 0)');
        ctx.fillStyle = lGlow;
        ctx.beginPath();
        ctx.arc(lx, ly, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.wishbone;
        ctx.beginPath();
        ctx.arc(lx, ly, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5a3214';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  // Blazing cast-iron kitchen oven: solid jumpable hitbox stays strictly 160x110
  // (OBS_SPEC[KIND.OVEN]), while visual heat halo, roaring flame window, smoking
  // stovepipe + embers, and crimson-gold HOT OVEN! badge make it unmistakable at 256x144.
  function drawKitchenOven(e, elapsed) {
    const x = e.x;
    const y = e.y;
    const w = e.w;
    const h = e.h;
    const cx = x + w * 0.5;
    const cy = y + h * 0.48;

    ctx.save();

    // 1. Massive radiant orange-gold heat halo washing the wall & surrounding air
    const outerHalo = ctx.createRadialGradient(cx, cy, 18, cx, cy, 225);
    outerHalo.addColorStop(0, 'rgba(255, 180, 48, 0.80)');
    outerHalo.addColorStop(0.42, 'rgba(255, 108, 22, 0.44)');
    outerHalo.addColorStop(0.75, 'rgba(255, 68, 12, 0.16)');
    outerHalo.addColorStop(1, 'rgba(255, 60, 10, 0)');
    ctx.fillStyle = outerHalo;
    ctx.beginPath();
    ctx.arc(cx, cy, 225, 0, Math.PI * 2);
    ctx.fill();

    // 2. Decorative stovepipe + billowing smoke puffs + glowing rising sparks
    const pipeX = x + w - 30;
    ctx.fillStyle = '#332d33';
    ctx.fillRect(pipeX, y - 64, 24, 70);
    ctx.fillStyle = '#524952';
    ctx.fillRect(pipeX + 4, y - 64, 6, 66);
    ctx.fillStyle = '#1f1b20';
    ctx.fillRect(pipeX - 5, y - 70, 34, 10);
    ctx.strokeStyle = '#ff9a3c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pipeX - 5, y - 70, 34, 10);

    // Curling translucent smoke puffs rising from stovepipe
    for (let s = 0; s < 4; s += 1) {
      const t = ((elapsed * 0.9 + s * 0.25 + e.phase * 0.1) % 1);
      const sx = pipeX + 14 + Math.sin(t * 5 + s) * 14 + t * 18;
      const sy = y - 68 - t * 62;
      const sr = 10 + t * 14;
      ctx.fillStyle = `rgba(48, 34, 34, ${(0.38 * (1 - t)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rising bright glowing embers/sparks above oven
    for (let k = 0; k < 7; k += 1) {
      const t = ((elapsed * 1.35 + k * 0.143 + e.phase * 0.2) % 1);
      const ex = x + 22 + ((k * 37) % (w - 40)) + Math.sin(t * 7 + k) * 10;
      const ey = y - 8 - t * 92;
      ctx.fillStyle = k % 2 === 0 ? '#fff280' : '#ff8c24';
      ctx.globalAlpha = Math.max(0.15, 1 - t);
      ctx.beginPath();
      ctx.arc(ex, ey, 3.2 + (k % 2) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Glowing red-hot stovetop heating coils along the top surface (y=e.y)
    for (let b = 0; b < 3; b += 1) {
      const bx = x + 32 + b * 44;
      ctx.fillStyle = '#ff541a';
      roundRect(ctx, bx - 14, y + 1, 28, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(bx - 9, y + 2, 18, 3);
    }

    // 4. Red-brick hearth base + heavy dark cast-iron stove body (exact 160x110 box)
    ctx.fillStyle = '#8b3222';
    ctx.fillRect(x, y + h - 22, w, 22);
    ctx.strokeStyle = '#3d150e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y + h - 22, w, 22);

    ctx.fillStyle = '#25242d';
    roundRect(ctx, x + 2, y + 6, w - 4, h - 24, 10);
    ctx.fill();
    // Warm orange firelit metallic outline so the silhouette pops against dark/warm walls
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ff9a38';
    ctx.stroke();

    // 5. Large recessed firebox window with glowing gradient & roaring multi-layered flames
    const winX = x + 13;
    const winY = y + 24;
    const winW = w - 26;
    const winH = 58;
    ctx.fillStyle = '#1c0905';
    roundRect(ctx, winX - 3, winY - 3, winW + 6, winH + 6, 7);
    ctx.fill();

    const fireBg = ctx.createLinearGradient(0, winY, 0, winY + winH);
    fireBg.addColorStop(0, '#ff4d12');
    fireBg.addColorStop(0.55, '#ff8c1a');
    fireBg.addColorStop(1, '#fff176');
    ctx.fillStyle = fireBg;
    roundRect(ctx, winX, winY, winW, winH, 5);
    ctx.fill();

    // 5 roaring curved flame tongues filling the firebox window
    for (let f = 0; f < 5; f += 1) {
      const fx = winX + 16 + f * 25.5;
      const sway = Math.sin(elapsed * 16 + f * 1.9 + e.phase) * 4;
      const fh = 34 + Math.sin(elapsed * 20 + f * 2.3 + e.phase) * 9;
      const baseY = winY + winH;

      // Outer crimson-orange tongue
      ctx.fillStyle = '#ff3614';
      ctx.beginPath();
      ctx.moveTo(fx - 14, baseY);
      ctx.quadraticCurveTo(fx - 10, baseY - fh * 0.55, fx + sway, baseY - fh);
      ctx.quadraticCurveTo(fx + 10, baseY - fh * 0.55, fx + 14, baseY);
      ctx.closePath();
      ctx.fill();

      // Inner blazing gold tongue
      ctx.fillStyle = '#ffe44d';
      ctx.beginPath();
      ctx.moveTo(fx - 8, baseY);
      ctx.quadraticCurveTo(fx - 5, baseY - fh * 0.45, fx + sway * 0.65, baseY - fh * 0.72);
      ctx.quadraticCurveTo(fx + 5, baseY - fh * 0.45, fx + 8, baseY);
      ctx.closePath();
      ctx.fill();

      // White-hot flame core
      ctx.fillStyle = '#fffce0';
      ctx.beginPath();
      ctx.moveTo(fx - 4, baseY);
      ctx.lineTo(fx + sway * 0.3, baseY - fh * 0.36);
      ctx.lineTo(fx + 4, baseY);
      ctx.closePath();
      ctx.fill();
    }

    // Iron oven rack bars across firebox glass (reads instantly as an oven window!)
    ctx.strokeStyle = 'rgba(32, 16, 12, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(winX + 2, winY + winH * 0.42);
    ctx.lineTo(winX + winW - 2, winY + winH * 0.42);
    ctx.moveTo(winX + 2, winY + winH * 0.74);
    ctx.lineTo(winX + winW - 2, winY + winH * 0.74);
    ctx.stroke();

    // Thick metallic oven door handle + 4 glowing brass temperature knobs
    ctx.fillStyle = '#e5edf5';
    roundRect(ctx, x + 22, y + h - 25, w - 44, 7, 3);
    ctx.fill();
    ctx.strokeStyle = '#1b1b24';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    for (let k = 0; k < 4; k += 1) {
      ctx.fillStyle = '#ffd84d';
      ctx.beginPath();
      ctx.arc(x + 28 + k * 34, y + 15, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1d161b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 6. Bold high-contrast crimson-and-gold floating warning pill: "HOT OVEN!"
    const pillW = 148;
    const pillH = 32;
    const pillX = cx - pillW * 0.5;
    const pillY = y - 44;
    // Little pointer triangle beneath pill pointing down at the oven
    ctx.fillStyle = '#c81c16';
    ctx.beginPath();
    ctx.moveTo(cx - 9, pillY + pillH - 2);
    ctx.lineTo(cx, pillY + pillH + 10);
    ctx.lineTo(cx + 9, pillY + pillH - 2);
    ctx.closePath();
    ctx.fill();

    roundRect(ctx, pillX, pillY, pillW, pillH, 16);
    ctx.fillStyle = '#c81c16';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffe052';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 18px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#260808';
    ctx.strokeText('HOT OVEN!', cx, pillY + pillH * 0.5 + 1);
    ctx.fillStyle = '#fff9d6';
    ctx.fillText('HOT OVEN!', cx, pillY + pillH * 0.5 + 1);

    ctx.restore();
  }

  // Shared chef's carving knife silhouette: broad curved gleaming steel blade,
  // dark charcoal outline for sky/wall contrast, steel bolster, walnut handle
  // with 3 brass rivets, and sharp specular glint.
  function drawCarvingKnifeShape(ctx, scale) {
    ctx.save();
    ctx.scale(scale, scale);

    // Broad curved steel carving blade pointing LEFT (-x)
    const bladeGrad = ctx.createLinearGradient(-56, -14, 16, 16);
    bladeGrad.addColorStop(0, '#ffffff');
    bladeGrad.addColorStop(0.35, '#dce7f2');
    bladeGrad.addColorStop(0.75, '#96a9be');
    bladeGrad.addColorStop(1, '#687b90');
    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.moveTo(14, -9);
    ctx.lineTo(-42, -9);
    ctx.quadraticCurveTo(-56, -8, -62, -2);
    ctx.quadraticCurveTo(-48, 12, -16, 13);
    ctx.lineTo(14, 12);
    ctx.closePath();
    ctx.fill();

    // Bright razor-edge highlight along curved lower cutting edge
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-57, 0);
    ctx.quadraticCurveTo(-42, 10, -14, 10.5);
    ctx.lineTo(12, 10);
    ctx.stroke();

    // Crisp dark metallic spine & full blade outline
    ctx.strokeStyle = '#15131d';
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(14, -9);
    ctx.lineTo(-42, -9);
    ctx.quadraticCurveTo(-56, -8, -62, -2);
    ctx.quadraticCurveTo(-48, 12, -16, 13);
    ctx.lineTo(14, 12);
    ctx.closePath();
    ctx.stroke();

    // Steel bolster / finger guard
    ctx.fillStyle = '#627386';
    roundRect(ctx, 11, -11, 9, 25, 3);
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#15131d';
    ctx.stroke();

    // Contoured dark-walnut wooden handle with highlight bevel & 3 brass rivets
    ctx.fillStyle = '#5a2d15';
    roundRect(ctx, 19, -9, 38, 19, 6);
    ctx.fill();
    ctx.fillStyle = '#824623';
    ctx.fillRect(22, -6, 31, 6);
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#15131d';
    roundRect(ctx, 19, -9, 38, 19, 6);
    ctx.stroke();

    for (let r = 0; r < 3; r += 1) {
      ctx.fillStyle = '#f8cf52';
      ctx.beginPath();
      ctx.arc(28 + r * 10, 0.5, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bright star glint near the blade tip
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-40, -14);
    ctx.lineTo(-38, -6);
    ctx.lineTo(-30, -4);
    ctx.lineTo(-38, -2);
    ctx.lineTo(-40, 6);
    ctx.lineTo(-42, -2);
    ctx.lineTo(-50, -4);
    ctx.lineTo(-42, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawKitchenCounter(x, y, w, h) {
    // Substantial kitchen butcher-block counter stacked with a copper stockpot
    // (solid hitbox stays exact 72x78; visual depth clearly reads as a kitchen dead-end).
    const bx = x - 12;
    const bw = w + 24;
    ctx.save();
    // Copper roasting stockpot resting on the butcher-block tabletop
    ctx.fillStyle = '#b95524';
    roundRect(ctx, bx + 20, y - 22, bw - 40, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#e58e44';
    ctx.fillRect(bx + 26, y - 18, 10, 18);
    ctx.strokeStyle = '#29130a';
    ctx.lineWidth = 2.4;
    roundRect(ctx, bx + 20, y - 22, bw - 40, 26, 5);
    ctx.stroke();
    // Lid handle
    ctx.fillStyle = '#f4c74e';
    roundRect(ctx, bx + bw * 0.5 - 10, y - 28, 20, 6, 3);
    ctx.fill();
    ctx.stroke();

    // Heavy timber counter legs
    ctx.fillStyle = '#4e2a14';
    ctx.fillRect(bx + 6, y + 18, 14, h - 18);
    ctx.fillRect(bx + bw - 20, y + 18, 14, h - 18);
    // Lower storage shelf + stacked metal roasting tray
    ctx.fillStyle = '#6c3c1e';
    ctx.fillRect(bx + 8, y + h - 24, bw - 16, 10);
    ctx.fillStyle = '#9aaaba';
    roundRect(ctx, bx + 18, y + h - 36, bw - 36, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#252630';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Heavy oak butcher-block tabletop
    ctx.fillStyle = '#b97c40';
    roundRect(ctx, bx, y + 2, bw, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#dba05e';
    ctx.fillRect(bx + 3, y + 4, bw - 6, 7);
    ctx.strokeStyle = '#2a1509';
    ctx.lineWidth = 2.8;
    roundRect(ctx, bx, y + 2, bw, 20, 4);
    ctx.stroke();
    // Side drawer panel with brass pull
    ctx.fillStyle = '#7e4824';
    ctx.fillRect(bx + 14, y + 22, bw - 28, 22);
    ctx.strokeStyle = '#2a1509';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 14, y + 22, bw - 28, 22);
    ctx.fillStyle = '#f2c34b';
    ctx.beginPath();
    ctx.arc(bx + bw * 0.5, y + 33, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEntity(e, elapsed, inKitchen) {
    const x = e.x;
    const y = e.y;
    if (e.kind === KIND.FENCE_LOW) {
      if (inKitchen) {
        drawKitchenCounter(x, y, e.w, e.h);
        return;
      }
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(x + 4, y, 13, e.h);
      ctx.fillRect(x + e.w - 17, y, 13, e.h);
      ctx.fillStyle = PALETTE.woodLight;
      ctx.fillRect(x, y + 14, e.w, 13);
      ctx.fillRect(x, y + 42, e.w, 13);
      ctx.strokeStyle = '#331c0d';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y + 14, e.w, 13);
      ctx.strokeRect(x, y + 42, e.w, 13);
    } else if (e.kind === KIND.FENCE_HIGH) {
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(x + 4, y, 13, FIELD.groundY - y);
      ctx.fillRect(x + e.w - 17, y, 13, FIELD.groundY - y);
      ctx.fillStyle = inKitchen ? '#8c331e' : '#b9362c';
      ctx.fillRect(x, y + 6, e.w, e.h - 10);
      ctx.strokeStyle = '#2d1410';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y + 6, e.w, e.h - 10);
      ctx.fillStyle = '#f2e6d0';
      ctx.fillRect(x + 4, y + 28, e.w - 8, 14);
      ctx.fillRect(x + 4, y + 66, e.w - 8, 14);
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `900 14px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SLIDE', x + e.w * 0.5, y + e.h - 14);
    } else if (e.kind === KIND.HAY) {
      const cx = x + e.w * 0.5;
      const cy = y + e.h * 0.5 + 2;
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.ellipse(cx, cy, e.w * 0.5, e.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6f4610';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.strokeStyle = PALETTE.hayShade;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, e.h * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.hayLight;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, e.h * 0.18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.hayShade;
      ctx.lineWidth = 2.2;
      for (let s = 0; s < 5; s += 1) {
        const sx = cx - 34 + s * 17;
        ctx.beginPath();
        ctx.moveTo(sx, cy - 26);
        ctx.lineTo(sx + 6, cy - 39);
        ctx.stroke();
      }
    } else if (e.kind === KIND.OVEN) {
      drawKitchenOven(e, elapsed);
    } else if (e.kind === KIND.KNIFE_GROUND) {
      // Iconic carving knife plunged diagonally into a chunky oak chopping block.
      const cx = x + e.w * 0.5;
      const baseY = y + e.h;
      ctx.save();
      // Ground shadow
      ctx.fillStyle = 'rgba(20, 10, 8, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 3, 36, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Chunky oak butcher block resting on ground
      ctx.fillStyle = '#754421';
      roundRect(ctx, cx - 34, baseY - 22, 68, 22, 5);
      ctx.fill();
      ctx.fillStyle = '#d39c58';
      roundRect(ctx, cx - 34, baseY - 26, 68, 12, 4);
      ctx.fill();
      ctx.strokeStyle = '#241208';
      ctx.lineWidth = 2.4;
      roundRect(ctx, cx - 34, baseY - 26, 68, 26, 5);
      ctx.stroke();

      // Carving knife plunged diagonally tip-down (~58 deg) into the block
      ctx.translate(cx + 8, baseY - 58);
      ctx.rotate(-1.08);
      drawCarvingKnifeShape(ctx, 1.04);
      ctx.restore();
    } else if (e.kind === KIND.KNIFE_THROWN) {
      // Spinning/slicing carving knife in flight with bold steel motion arcs
      const cx = x + e.w * 0.5;
      const cy = y + e.h * 0.5;
      ctx.save();
      ctx.translate(cx, cy);

      // High-contrast double slicing motion arcs
      ctx.strokeStyle = 'rgba(20, 14, 24, 0.35)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 48, -0.8, 1.85);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 48, -0.75, 1.8);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 228, 140, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 2.35, 4.15);
      ctx.stroke();

      ctx.rotate(e.spin);
      drawCarvingKnifeShape(ctx, 1.06);
      ctx.restore();
    } else {
      const bob = Math.sin(e.phase) * 5;
      const cx = x + e.w * 0.5;
      const cy = y + e.h * 0.5 + bob;
      if (e.kind === KIND.CORN) {
        ctx.fillStyle = PALETTE.husk;
        ctx.beginPath();
        ctx.ellipse(cx - 9, cy + 8, 7, 17, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + 9, cy + 8, 7, 17, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.corn;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 1, 11, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#80520f';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(cx - 3, cy - 11, 3.5, 14);
      } else if (e.kind === KIND.FEATHER) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.45);
        ctx.fillStyle = PALETTE.turkeyTail[1];
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.turkeyTail[3];
        ctx.beginPath();
        ctx.ellipse(10, 0, 7, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff5dc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-19, 0);
        ctx.lineTo(16, 0);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(255, 224, 102, 0.34)';
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.wishbone;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 16);
        ctx.lineTo(cx, cy - 4);
        ctx.lineTo(cx - 12, cy + 14);
        ctx.moveTo(cx, cy - 4);
        ctx.lineTo(cx + 12, cy + 14);
        ctx.stroke();
      }
    }
  }

  function drawTurkey(t, elapsed, farmerState) {
    const air = Math.max(0, FIELD.groundY - (t.y + t.height));
    const shadowScale = Math.max(0.35, 1 - air / 240);
    ctx.fillStyle = 'rgba(20, 12, 16, 0.36)';
    ctx.beginPath();
    ctx.ellipse(t.x + t.width * 0.5, FIELD.groundY + 4, 44 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!t.caught && t.invuln > 0 && Math.floor(t.invuln * 14) % 2 === 0) return;

    // Hidden inside a haystack: tail fan tips + wide peeking eyes show over the hay.
    if (t.hidden) {
      ctx.save();
      ctx.translate(t.x + t.width * 0.5, FIELD.groundY - 52);
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = PALETTE.turkeyTail[i % 3];
        ctx.beginPath();
        ctx.ellipse(-14 + i * 14, -20, 7.5, 17, (i - 1) * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b180c';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-10, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1b1116';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(10, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#111111';
      ctx.beginPath();
      ctx.arc(-12, 0, 3.3, 0, Math.PI * 2);
      ctx.arc(8, 0, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.save();
    const cx = t.x + t.width * 0.5;
    const baseY = t.y + t.height;
    ctx.translate(cx, baseY);
    ctx.scale(1.55, 1.6);

    if (t.shield) {
      ctx.strokeStyle = PALETTE.wishbone;
      ctx.fillStyle = 'rgba(255, 224, 102, 0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -t.height * 0.55, 42, t.sliding ? 26 : 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    const legSwing = Math.sin(t.runPhase) * (t.onGround ? 13 : 6);
    if (!t.sliding) {
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(-4 + legSwing, -2);
      ctx.moveTo(6, -14);
      ctx.lineTo(6 - legSwing, -2);
      ctx.stroke();
    }

    const crouchY = t.sliding ? 12 : 0;
    ctx.translate(0, crouchY);

    // Rich layered Thanksgiving tail fan
    const fan = t.bursting ? 1.18 : farmerState === 'corner' ? 1.14 : 1;
    for (let i = 0; i < 6; i += 1) {
      const ang = -Math.PI * 0.92 + i * 0.24;
      ctx.save();
      ctx.translate(-14, -26);
      ctx.rotate(ang + Math.sin(t.runPhase * 0.5 + i) * 0.05);
      ctx.fillStyle = PALETTE.turkeyTail[i % 3];
      ctx.beginPath();
      ctx.ellipse(0, -18 * fan, 7, 19 * fan, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3c170b';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = PALETTE.turkeyTail[3];
      ctx.beginPath();
      ctx.arc(0, -32 * fan, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Body + flapping wing
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -24, t.sliding ? 28 : 23, t.sliding ? 14 : 18, t.sliding ? 0.1 : -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3c1d0d';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.save();
    ctx.translate(-2, -25);
    ctx.rotate(Math.sin(t.wingFlap) * (t.onGround ? 0.26 : 0.72) - 0.1);
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Neck, head, beak, bouncing wattle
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
    ctx.arc(hx, hy, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#304052';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(hx + 8, hy - 3);
    ctx.lineTo(hx + 21, hy + 1);
    ctx.lineTo(hx + 8, hy + 5.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(hx + 8, hy + 10 + Math.sin(elapsed * 16) * 1.5, 4.2, 7.2, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Comic expression: huge panicked eyes + sweat drops when cornered!
    const cornered = farmerState === 'corner';
    const eyeR = cornered ? 6.8 : 4.4;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(hx + 3, hy - 3, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1620';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.arc(hx + (cornered ? 3.8 : 4.6), hy - 3, cornered ? 2.4 : eyeR * 0.5, 0, Math.PI * 2);
    ctx.fill();

    if (cornered) {
      // Comic blue panic sweat droplets popping off the turkey's head
      ctx.fillStyle = '#7cd7ff';
      ctx.strokeStyle = '#1b3554';
      ctx.lineWidth = 1.2;
      const drops = [[-9, -12, -0.5], [-1, -18, 0.15]];
      for (let d = 0; d < drops.length; d += 1) {
        ctx.save();
        ctx.translate(hx + drops[d][0], hy + drops[d][1]);
        ctx.rotate(drops[d][2]);
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.quadraticCurveTo(4, 1, 0, 4);
        ctx.quadraticCurveTo(-4, 1, 0, -5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawFarmer(f, elapsed) {
    const x = f.x;
    const y = f.y;
    if (x < -160) return;
    const s = FARMER.scale || 1.5;
    const isCorner = f.state === 'corner';
    const isSearch = f.state === 'search';

    ctx.fillStyle = 'rgba(20, 12, 16, 0.36)';
    ctx.beginPath();
    ctx.ellipse(x + (isCorner ? 12 : 0), y + 4, 46, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Subtle dramatic forward lunge tilt when cornering the turkey
    const lean = isCorner ? 0.13 : isSearch ? -0.04 : 0.03;
    const bob = isSearch ? 0 : Math.abs(Math.sin(f.runPhase)) * 5;
    const stride = isSearch ? 6 : isCorner ? 18 : Math.sin(f.runPhase) * 16;

    // Legs & heavy work boots
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 10.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, -34 - bob);
    ctx.lineTo(-5 + stride, -7);
    ctx.moveTo(6, -34 - bob);
    ctx.lineTo(6 - stride, -7);
    ctx.stroke();
    ctx.fillStyle = '#26160e';
    ctx.fillRect(-13 + stride, -9, 18, 9);
    ctx.fillRect(-2 - stride, -9, 18, 9);

    ctx.translate(0, -bob);
    ctx.rotate(lean);

    // Flannel shirt + denim overalls + brass buttons
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -18, -76, 36, 44, 8);
    ctx.fill();
    ctx.strokeStyle = '#381510';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-15, -58, 30, 28);
    ctx.fillRect(-12, -74, 6, 18);
    ctx.fillRect(6, -74, 6, 18);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(-11, -60, 4.5, 4.5);
    ctx.fillRect(7, -60, 4.5, 4.5);

    // Head, mustache, fierce furrowed brow, and straw hat
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(3, -89, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a321e';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#5c3317';
    ctx.beginPath();
    ctx.ellipse(9, -83, 9.5, 4.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1414';
    ctx.fillRect(6, -93, 4.2, 4.2);

    // Angry slanted brow when chasing/cornering, puzzled raised brow when searching
    ctx.strokeStyle = '#3b1e0c';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    if (isSearch) {
      ctx.moveTo(3, -97);
      ctx.lineTo(13, -99);
    } else {
      ctx.moveTo(2, -98);
      ctx.lineTo(14, -93);
    }
    ctx.stroke();

    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(2, -100, 27, 6.5, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6f4e18';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    roundRect(ctx, -11, -116, 26, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerBand;
    ctx.fillRect(-11, -104, 26, 4.5);

    // Raised pitchfork (extra forward thrust in corner lunge!)
    const jab = (f.gap < FARMER.warnGap ? 10 : 0) + f.lunge * (isCorner ? 19 : 14) + Math.sin(f.runPhase) * 5;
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
      ctx.strokeStyle = '#2d1a0d';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(-16 + jab, -48);
      ctx.lineTo(44 + jab, -64);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.woodLight;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(-16 + jab, -48);
      ctx.lineTo(44 + jab, -64);
      ctx.stroke();

      const px = 44 + jab;
      const py = -64;
      ctx.strokeStyle = '#1b1b26';
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.moveTo(px, py - 11);
      ctx.lineTo(px, py + 11);
      ctx.moveTo(px, py - 11);
      ctx.lineTo(px + 20, py - 14);
      ctx.moveTo(px, py);
      ctx.lineTo(px + 22, py - 3);
      ctx.moveTo(px, py + 11);
      ctx.lineTo(px + 20, py + 8);
      ctx.stroke();

      ctx.strokeStyle = '#ebf3fa';
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }

    // State indicator icons above hat (outlined so they pop at 256x144!)
    ctx.rotate(-lean);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (f.shoutTimer > 0) {
      ctx.font = `900 18px ${FONT}`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#241010';
      const shout = f.grabbing ? 'GOTCHA!' : 'HEY!';
      const sy = -132 - Math.sin(elapsed * 20) * 3;
      ctx.strokeText(shout, 24, sy);
      ctx.fillStyle = '#fff5d6';
      ctx.fillText(shout, 24, sy);
    }
    if (isSearch) {
      ctx.font = `900 42px ${FONT}`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#24150a';
      ctx.strokeText('?', 4, -142);
      ctx.fillStyle = PALETTE.wishbone;
      ctx.fillText('?', 4, -142);
    }
    if (isCorner) {
      ctx.font = `900 42px ${FONT}`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#290808';
      ctx.strokeText('!', 18, -140);
      ctx.fillStyle = '#ff4242';
      ctx.fillText('!', 18, -140);
    }
    ctx.restore();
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

    const kitchen = inKitchenScene(state);
    drawSkyAndParallax(state);
    drawGroundAndGate(state);

    // Render obstacles and pickups (ovens first so nearby foreground elements layer cleanly)
    for (let i = 0; i < state.entities.length; i += 1) {
      const e = state.entities[i];
      if (e.active && e.kind === KIND.OVEN) drawEntity(e, state.elapsed, kitchen);
    }
    for (let i = 0; i < state.entities.length; i += 1) {
      const e = state.entities[i];
      if (e.active && e.kind !== KIND.OVEN) drawEntity(e, state.elapsed, kitchen);
    }

    drawFarmer(state.farmer, state.elapsed);
    drawTurkey(state.turkey, state.elapsed, state.farmer.state);
    drawParticles(ctx, state.particles);
    drawSpeedLines(ctx, state);

    if (state.flash > 0) {
      ctx.fillStyle = state.flashKind === 1
        ? `rgba(255, 224, 102, ${(state.flash * 0.9).toFixed(2)})`
        : `rgba(220, 38, 38, ${(state.flash * 0.85).toFixed(2)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    drawCallout(ctx, state);

    if (screen === SCREEN_TITLE) {
      drawBanner(
        ctx,
        'TURKEY RUN',
        [
          { text: 'THE GREAT ESCAPE — flee the farm or become dinner!', color: '#ffe0a8', font: `800 19px ${FONT}` },
          { text: 'Jump: Space/↑  ·  Slide: ↓/S  ·  Hide: ↓ near haystack  ·  Burst: Shift', color: PALETTE.muted, font: `600 15px ${FONT}` },
        ],
        'Press Space or click to run',
        { y: 14, height: 148, width: 830 },
      );
      drawCompactHudStrip(ctx, state, best, 'FARMYARD');
    } else if (screen === SCREEN_OVER) {
      // Clean end screen: top banner + compact bottom HUD strip, ZERO overlap!
      if (state.outcome === OUTCOME_ESCAPED) {
        drawBanner(
          ctx,
          'ESCAPED!',
          [
            { text: `You crossed the Forest Gate!   Score ${state.score}   ·   Best ${best.score}`, color: PALETTE.wishbone, font: `800 19px ${FONT}` },
            { text: `Distance 1000m  ·  Corn ${state.cornCount}  ·  Escape +1000  ·  Lives +${state.livesBonus}`, color: PALETTE.text, font: `600 16px ${FONT}` },
          ],
          'Press Space or click to run again',
          { y: 14, height: 148, width: 840, titleColor: '#fff7c4', border: PALETTE.wishbone },
        );
        drawCompactHudStrip(ctx, state, best, 'FOREST GATE');
      } else {
        drawBanner(
          ctx,
          'CAUGHT!',
          [
            { text: 'The farmer grabbed you — Thanksgiving dinner awaits!', color: '#ffd0c7', font: `800 19px ${FONT}` },
            { text: `Distance ${Math.floor(state.distance)} / ${GOAL_METERS} m   ·   Score ${state.score}   ·   Best ${best.dist}m`, color: PALETTE.text, font: `600 16px ${FONT}` },
          ],
          'Press Space or click to try again',
          { y: 14, height: 148, width: 840, titleColor: '#ff968a', border: PALETTE.danger },
        );
        drawCompactHudStrip(ctx, state, best);
      }
    } else {
      drawHud(ctx, state, muted);
      if (screen === SCREEN_PAUSED) {
        drawBanner(
          ctx,
          'PAUSED',
          [
            { text: 'The farmer is catching his breath.', color: PALETTE.text, font: `700 18px ${FONT}` },
            { text: 'Jump: Space/↑  ·  Slide: ↓/S  ·  Hide: ↓ near hay  ·  Burst: Shift', color: PALETTE.muted, font: `600 15px ${FONT}` },
          ],
          'Press P or Space to resume',
          { y: 224, height: 148, width: 760 },
        );
      }
    }

    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
