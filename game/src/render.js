// Painterly Canvas 2D Thanksgiving renderer: 3 visually distinct worlds
// (golden-dusk Farmyard, sunbeam-lit timber Barn interior, and warm tiled
// Kitchen with window light shafts & rising pot steam), climbable Butcher
// Tables & Hanging Racks, radiant Golden Feathers, 3-color cubic Bezier
// oven fire with glowing ember beds & iron grates (zero zigzag), contextual
// outdoor brick smokehouse on the cover, dynamic forward-leaning rim-lit
// farmer & sculpted turkey, and Victory S-Rank medal + Feast Mode showcase.
import {
  FARMER, FIELD, FONT, GOAL_METERS, GOLDEN_FEATHER_TOTAL, HOUSE_RECORD,
  KIND, PALETTE, PX_PER_METER, SKY_STOPS,
} from './config.js';
import { isKitchen, stageFor } from './stages.js';
import { OUTCOME_ESCAPED } from './world.js';
import { drawCompactHudStrip, drawHud, formatNumber, roundRect } from './hud.js';
import {
  drawBanner, drawCallout, drawParticles, drawPopups, drawRankMedal, drawSpeedLines,
} from './effects.js';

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

  function sceneStage(state, screen) {
    if (screen === SCREEN_TITLE || state.outcome === OUTCOME_ESCAPED) return 'farmyard';
    if (isKitchen(state.distance)) return 'kitchen';
    return stageFor(state.distance).id;
  }

  // Smooth single-silhouette painterly cloud with warm backlit underside.
  function fillSoftCloud(cx, cy, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    const cg = ctx.createLinearGradient(0, -30, 0, 16);
    cg.addColorStop(0, `rgba(255, 240, 214, ${(alpha * 1.1).toFixed(2)})`);
    cg.addColorStop(1, `rgba(244, 174, 128, ${(alpha * 0.72).toFixed(2)})`);
    ctx.fillStyle = cg;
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
    // Tapered shaded tree trunk with warm sunset edge
    ctx.fillStyle = '#3b2012';
    ctx.beginPath();
    ctx.moveTo(tx - 9, groundRef - 42);
    ctx.lineTo(tx - 6, groundRef - 118);
    ctx.lineTo(tx + 6, groundRef - 118);
    ctx.lineTo(tx + 10, groundRef - 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6c3c20';
    ctx.fillRect(tx + 1, groundRef - 116, 4, 72);

    const palettes = [
      ['#7f2416', '#bf451f', '#eb8334', '#f8be56'],
      ['#8a4514', '#d47c22', '#f0ae34', '#fce07a'],
      ['#6b1d1b', '#a82c24', '#d95829', '#f59c42'],
    ];
    const p = palettes[Math.abs(variant) % palettes.length];
    const lobes = [
      [-24, -118, 25, p[0]],
      [22, -117, 26, p[0]],
      [0, -132, 36, p[1]],
      [-20, -124, 22, p[1]],
      [21, -124, 23, p[2]],
      [-4, -142, 22, p[2]],
      [12, -134, 15, p[3]],
    ];
    for (let i = 0; i < lobes.length; i += 1) {
      ctx.fillStyle = lobes[i][3];
      ctx.beginPath();
      ctx.arc(tx + lobes[i][0], groundRef + lobes[i][1], lobes[i][2], 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Painterly translucent curling steam wisps rising from hot copper cooking pots.
  function drawRisingSteam(baseX, baseY, elapsed, count, phaseOffset) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i += 1) {
      const t = (elapsed * 0.45 + i / count + (phaseOffset || 0)) % 1;
      const sx = baseX + (i - (count - 1) * 0.5) * 14 + Math.sin(t * 7 + i * 2.1) * 8;
      const sy = baseY - t * 76;
      const alpha = Math.sin(t * Math.PI) * 0.58;
      ctx.strokeStyle = `rgba(255, 250, 238, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 6 + t * 7;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 18);
      ctx.bezierCurveTo(
        sx - 14, sy + 6,
        sx + 14, sy - 8,
        sx - 5, sy - 22,
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  // Dedicated Stage 2 painterly BARN interior backdrop: honey-oak vertical timber
  // planks, exposed barn roof trusses, slatted golden sunset light shafts,
  // hanging brass barn lanterns, and distant stacked hay bales.
  function drawBarnBackdrop(state) {
    const wall = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    wall.addColorStop(0, '#3a1d10');
    wall.addColorStop(0.45, '#68381c');
    wall.addColorStop(0.82, '#8a4f28');
    wall.addColorStop(1, '#5c3018');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    // Scrolling rustic vertical wooden barn siding planks with subtle sunlight gaps
    const pOff = (state.scrollX * 0.16) % 72;
    for (let x = -72; x < FIELD.width + 72; x += 72) {
      const px = x - pOff;
      ctx.fillStyle = (Math.round(x / 72) % 2 === 0) ? 'rgba(136, 82, 42, 0.35)' : 'rgba(64, 32, 16, 0.25)';
      ctx.fillRect(px, 0, 68, FIELD.groundY);
      // Thin vertical sunlit slat crack between barn planks
      ctx.fillStyle = 'rgba(255, 206, 114, 0.16)';
      ctx.fillRect(px + 68, 40, 2, FIELD.groundY - 70);
      ctx.fillStyle = '#2c140a';
      ctx.fillRect(px + 70, 0, 2, FIELD.groundY);
    }

    // Open hayloft arched window on left-center casting warm golden autumn light
    const winX = 240;
    const winY = 148;
    const winW = 190;
    const winH = 132;
    const loftSky = ctx.createLinearGradient(0, winY, 0, winY + winH);
    loftSky.addColorStop(0, '#f09446');
    loftSky.addColorStop(0.65, '#ffcb6b');
    loftSky.addColorStop(1, '#fff0b2');
    ctx.fillStyle = loftSky;
    roundRect(ctx, winX, winY, winW, winH, 8);
    ctx.fill();
    ctx.strokeStyle = '#3d1d0e';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#3d1d0e';
    ctx.fillRect(winX + winW * 0.5 - 4, winY, 8, winH);
    ctx.fillRect(winX, winY + winH * 0.5 - 4, winW, 8);

    // Second sunlit barn window on right wall (rich twilight indigo-amber contrast so Golden Feather pops!)
    const rWinX = 960;
    const rWinY = 148;
    const rightLoftSky = ctx.createLinearGradient(0, rWinY, 0, rWinY + 126);
    rightLoftSky.addColorStop(0, '#2a1f45');
    rightLoftSky.addColorStop(0.55, '#7c3c48');
    rightLoftSky.addColorStop(1, '#d87d3e');
    ctx.fillStyle = rightLoftSky;
    roundRect(ctx, rWinX, rWinY, 180, 126, 8);
    ctx.fill();
    ctx.strokeStyle = '#3d1d0e';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#3d1d0e';
    ctx.fillRect(rWinX + 86, rWinY, 8, 126);
    ctx.fillRect(rWinX, rWinY + 59, 180, 8);

    // Heavy dark-oak barn structural pillars & cross-braced rafters
    const bOff = (state.scrollX * 0.25) % 440;
    for (let x = -440; x < FIELD.width + 440; x += 440) {
      const bx = x - bOff + 90;
      ctx.fillStyle = '#3c1e0f';
      ctx.fillRect(bx, 0, 28, FIELD.groundY);
      ctx.fillStyle = '#62351b';
      ctx.fillRect(bx + 4, 0, 8, FIELD.groundY);
      // Diagonal roof brace beams
      ctx.strokeStyle = '#3c1e0f';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(bx + 14, 150);
      ctx.lineTo(bx + 106, 66);
      ctx.moveTo(bx + 14, 150);
      ctx.lineTo(bx - 78, 66);
      ctx.stroke();
    }

    // Horizontal wainscot hay-rail & stacked silhouette hay bales along back wall
    ctx.fillStyle = '#472512';
    ctx.fillRect(0, 354, FIELD.width, 16);
    const hayOff = (state.scrollX * 0.35) % 360;
    for (let x = -360; x < FIELD.width + 360; x += 360) {
      const hx = x - hayOff + 50;
      ctx.fillStyle = '#9c681c';
      roundRect(ctx, hx, 396, 118, 74, 8);
      ctx.fill();
      ctx.fillStyle = '#bd8328';
      ctx.fillRect(hx + 4, 400, 110, 14);
      ctx.strokeStyle = '#4d2e0b';
      ctx.lineWidth = 2.5;
      roundRect(ctx, hx, 396, 118, 74, 8);
      ctx.stroke();
      // Twine ties
      ctx.strokeStyle = '#6c3e12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx + 34, 396);
      ctx.lineTo(hx + 34, 470);
      ctx.moveTo(hx + 84, 396);
      ctx.lineTo(hx + 84, 470);
      ctx.stroke();
    }

    // Hanging warm golden brass barn lanterns casting soft pools
    const lanterns = [148, 638, 1190];
    for (let i = 0; i < lanterns.length; i += 1) {
      const lx = lanterns[i];
      const ly = 166;
      const glow = ctx.createRadialGradient(lx, ly + 10, 6, lx, ly + 10, 96);
      glow.addColorStop(0, 'rgba(255, 224, 118, 0.56)');
      glow.addColorStop(0.55, 'rgba(255, 170, 56, 0.2)');
      glow.addColorStop(1, 'rgba(255, 150, 40, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly + 10, 96, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#24130a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, ly - 10);
      ctx.stroke();
      ctx.fillStyle = '#3a2212';
      roundRect(ctx, lx - 11, ly - 10, 22, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#ffe582';
      roundRect(ctx, lx - 8, ly - 4, 16, 20, 5);
      ctx.fill();
      ctx.strokeStyle = '#3a2212';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Diagonal golden sunset volumetric light shafts pouring through both barn windows
    const shafts = [
      { x0: winX + 18, y0: winY + 12, x1: winX + winW - 8, y1: winY + winH, dx: 185 },
      { x0: rWinX + 14, y0: rWinY + 10, x1: rWinX + 168, y1: rWinY + 124, dx: -170 },
    ];
    for (let s = 0; s < shafts.length; s += 1) {
      const sh = shafts[s];
      const sg = ctx.createLinearGradient(sh.x0, sh.y0, sh.x0 + sh.dx, FIELD.groundY);
      sg.addColorStop(0, 'rgba(255, 224, 134, 0.30)');
      sg.addColorStop(0.65, 'rgba(255, 204, 102, 0.14)');
      sg.addColorStop(1, 'rgba(255, 190, 86, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(sh.x0, sh.y0);
      ctx.lineTo(sh.x1, sh.y0);
      ctx.lineTo(sh.x1 + sh.dx, FIELD.groundY);
      ctx.lineTo(sh.x0 + sh.dx, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }

    // Floating sunlit barn hay motes inside the sunbeams
    ctx.fillStyle = 'rgba(255, 236, 168, 0.65)';
    for (let m = 0; m < 16; m += 1) {
      const mx = 280 + ((m * 97 + state.elapsed * 14) % 740);
      const my = 188 + ((m * 53) % 240) + Math.sin(state.elapsed * 2 + m) * 6;
      ctx.beginPath();
      ctx.arc(mx, my, 1.8 + (m % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Painterly Stage 3 KITCHEN interior backdrop: warm terracotta walls, glazed
  // tiles, spice shelf, subtle background copperware, dusk harvest-moon window
  // casting diagonal volumetric light shafts, and radiant oven bounce glow.
  function drawKitchenBackdrop(state) {
    const wall = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    wall.addColorStop(0, '#461a0e');
    wall.addColorStop(0.4, '#833518');
    wall.addColorStop(0.75, '#b85622');
    wall.addColorStop(1, '#d87a2e');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    // Timber wall beams framing the farmhouse kitchen
    const beamX = [308, 884];
    for (let i = 0; i < beamX.length; i += 1) {
      ctx.fillStyle = '#431f10';
      ctx.fillRect(beamX[i], 0, 22, FIELD.groundY);
      ctx.fillStyle = '#6c381c';
      ctx.fillRect(beamX[i] + 4, 0, 6, FIELD.groundY);
    }

    // Glazed cream-and-terracotta backsplash tiles along lower wall
    const splashTop = 334;
    ctx.fillStyle = '#c47e47';
    ctx.fillRect(0, splashTop, FIELD.width, FIELD.groundY - splashTop);
    for (let row = 0; row < 4; row += 1) {
      const ty = splashTop + row * 34;
      const stagger = (row % 2) * 34;
      for (let x = -34; x < FIELD.width + 68; x += 68) {
        const even = (Math.floor((x + stagger) / 68) + row) % 2 === 0;
        ctx.fillStyle = even ? '#d99e66' : '#c68249';
        ctx.fillRect(x + stagger + 2, ty + 2, 64, 30);
        ctx.fillStyle = 'rgba(255, 240, 210, 0.14)';
        ctx.fillRect(x + stagger + 4, ty + 4, 60, 5);
      }
    }
    ctx.fillStyle = '#3b1c0d';
    ctx.fillRect(0, splashTop - 8, FIELD.width, 12);
    ctx.fillStyle = '#753f21';
    ctx.fillRect(0, splashTop - 8, FIELD.width, 4);

    // Left spice & preserve shelf — positioned cleanly BELOW left HUD (y > 140)
    const shelfY = 224;
    ctx.fillStyle = '#3e1e0e';
    ctx.fillRect(32, shelfY, 244, 14);
    ctx.fillStyle = '#6e3c1f';
    ctx.fillRect(32, shelfY, 244, 5);
    ctx.fillStyle = '#291309';
    ctx.fillRect(54, shelfY + 14, 10, 22);
    ctx.fillRect(242, shelfY + 14, 10, 22);
    const jarColors = ['#d16628', '#7ba842', '#e4b23c', '#9e3b2e', '#b86c36'];
    for (let j = 0; j < jarColors.length; j += 1) {
      const jx = 46 + j * 45;
      const jh = j % 2 === 0 ? 46 : 38;
      const jy = shelfY - jh;
      ctx.fillStyle = jarColors[j];
      roundRect(ctx, jx, jy, 32, jh, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 245, 220, 0.28)';
      ctx.fillRect(jx + 5, jy + 6, 5, jh - 12);
      ctx.strokeStyle = '#2c150c';
      ctx.lineWidth = 2;
      roundRect(ctx, jx, jy, 32, jh, 6);
      ctx.stroke();
      ctx.fillStyle = '#f5e8cf';
      ctx.fillRect(jx + 5, jy + jh * 0.45, 22, 11);
      ctx.fillStyle = '#e8d8ba';
      ctx.fillRect(jx - 2, jy - 7, 36, 9);
    }

    // Background hanging copper skillets on upper-left wall (cleanly separate from foreground rack)
    const bgRackX = 344;
    const bgRackW = 280;
    const bgRackY = 148;
    ctx.fillStyle = '#2a1c1a';
    roundRect(ctx, bgRackX, bgRackY - 4, bgRackW, 8, 3);
    ctx.fill();
    const bgPans = [52, 138, 224];
    for (let i = 0; i < bgPans.length; i += 1) {
      const hx = bgRackX + bgPans[i];
      ctx.strokeStyle = '#1e120e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hx, bgRackY + 4);
      ctx.lineTo(hx, bgRackY + 16);
      ctx.stroke();
      if (i === 1) {
        ctx.fillStyle = '#5c2f18';
        ctx.fillRect(hx - 3, bgRackY + 13, 6, 13);
        ctx.fillStyle = '#c8d6e4';
        ctx.fillRect(hx - 11, bgRackY + 26, 22, 22);
        ctx.strokeStyle = '#1a151b';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(hx - 11, bgRackY + 26, 22, 22);
      } else {
        ctx.fillStyle = '#9c431c';
        ctx.beginPath();
        ctx.arc(hx, bgRackY + 32, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2a1209';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#df883e';
        ctx.beginPath();
        ctx.arc(hx - 4, bgRackY + 28, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Large framed dusk kitchen window on right wall — cleanly BELOW right HUD (y >= 148)
    const wx = 936;
    const wy = 148;
    const ww = 304;
    const wh = 152;
    const winSky = ctx.createLinearGradient(0, wy, 0, wy + wh);
    winSky.addColorStop(0, '#1e163a');
    winSky.addColorStop(0.6, '#4d264f');
    winSky.addColorStop(1, '#a84d3b');
    ctx.fillStyle = winSky;
    ctx.fillRect(wx, wy, ww, wh);

    const moonGlow = ctx.createRadialGradient(wx + 214, wy + 62, 10, wx + 214, wy + 62, 78);
    moonGlow.addColorStop(0, 'rgba(255, 222, 134, 0.92)');
    moonGlow.addColorStop(1, 'rgba(255, 160, 70, 0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(wx + 214, wy + 62, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1b1429';
    for (let p = 0; p < 5; p += 1) {
      const px = wx + 32 + p * 64;
      ctx.beginPath();
      ctx.moveTo(px, wy + wh - 40 - (p % 2) * 16);
      ctx.lineTo(px - 28, wy + wh);
      ctx.lineTo(px + 28, wy + wh);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#4b2211';
    ctx.lineWidth = 10;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.fillStyle = '#4b2211';
    ctx.fillRect(wx + ww * 0.5 - 5, wy, 10, wh);
    ctx.fillRect(wx, wy + wh * 0.5 - 5, ww, 10);
    ctx.fillStyle = '#6f381c';
    ctx.fillRect(wx - 10, wy + wh + 2, ww + 20, 12);

    // Volumetric diagonal window light shafts streaming across the kitchen!
    ctx.save();
    const beam1 = ctx.createLinearGradient(wx + 40, wy + 18, wx - 265, FIELD.groundY);
    beam1.addColorStop(0, 'rgba(255, 236, 174, 0.36)');
    beam1.addColorStop(0.55, 'rgba(255, 210, 132, 0.17)');
    beam1.addColorStop(1, 'rgba(255, 188, 92, 0)');
    ctx.fillStyle = beam1;
    ctx.beginPath();
    ctx.moveTo(wx + 8, wy + 10);
    ctx.lineTo(wx + ww * 0.48, wy + 10);
    ctx.lineTo(wx - 115, FIELD.groundY);
    ctx.lineTo(wx - 285, FIELD.groundY);
    ctx.closePath();
    ctx.fill();

    const beam2 = ctx.createLinearGradient(wx + 170, wy + 24, wx - 85, FIELD.groundY);
    beam2.addColorStop(0, 'rgba(255, 228, 158, 0.28)');
    beam2.addColorStop(0.6, 'rgba(255, 198, 118, 0.13)');
    beam2.addColorStop(1, 'rgba(255, 175, 86, 0)');
    ctx.fillStyle = beam2;
    ctx.beginPath();
    ctx.moveTo(wx + ww * 0.54, wy + 10);
    ctx.lineTo(wx + ww - 10, wy + 10);
    ctx.lineTo(wx + 75, FIELD.groundY);
    ctx.lineTo(wx - 90, FIELD.groundY);
    ctx.closePath();
    ctx.fill();

    // Soft floating dust motes catching the window light shaft
    ctx.fillStyle = 'rgba(255, 240, 192, 0.62)';
    for (let m = 0; m < 14; m += 1) {
      const mx = 740 + ((m * 67 + state.elapsed * 9) % 420);
      const my = 180 + ((m * 43) % 240) + Math.sin(state.elapsed * 2.2 + m) * 5;
      ctx.beginPath();
      ctx.arc(mx, my, 1.7 + (m % 2) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Ambient fiery bounce wash on the right kitchen wall from the blazing oven
    const ambientGlow = ctx.createRadialGradient(935, 395, 25, 935, 395, 430);
    ambientGlow.addColorStop(0, 'rgba(255, 134, 34, 0.45)');
    ambientGlow.addColorStop(0.55, 'rgba(255, 86, 18, 0.17)');
    ambientGlow.addColorStop(1, 'rgba(255, 70, 12, 0)');
    ctx.fillStyle = ambientGlow;
    ctx.fillRect(460, 0, 820, FIELD.groundY);
  }

  function drawSkyAndParallax(state, stageId) {
    if (stageId === 'kitchen') {
      drawKitchenBackdrop(state);
      return;
    }
    if (stageId === 'barn') {
      drawBarnBackdrop(state);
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

    // Radiant autumn sunset sun with multi-stop atmospheric glow
    const sunX = 950 - p * 115;
    const sunY = 122 + p * 188;
    const halo = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 175);
    halo.addColorStop(0, skyColor('sun', p));
    halo.addColorStop(0.45, 'rgba(255, 178, 86, 0.36)');
    halo.addColorStop(1, 'rgba(255, 140, 70, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 175, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3be';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fill();

    // Smooth parallax clouds
    const cOff = (state.scrollX * 0.05) % 1600;
    const cloudAlpha = Math.max(0.22, 0.44 - p * 0.14);
    for (let i = 0; i < 6; i += 1) {
      const cx = (((i * 280 - cOff) % 1600) + 1600) % 1600 - 160;
      const cy = 74 + (i % 3) * 44;
      fillSoftCloud(cx, cy, cloudAlpha);
    }

    // Layered rolling hills with warm horizon mist
    const hOff = (state.scrollX * 0.14) % 640;
    const hillGrad = ctx.createLinearGradient(0, 326, 0, FIELD.groundY);
    hillGrad.addColorStop(0, '#4f3754');
    hillGrad.addColorStop(1, '#312136');
    ctx.fillStyle = hillGrad;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = -640; x <= FIELD.width + 640; x += 320) {
      const hx = x - hOff;
      ctx.quadraticCurveTo(hx + 160, 322, hx + 320, 376);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();

    // Painterly red barns, cylindrical shaded silos, and multi-tone autumn trees
    const bOff = (state.scrollX * 0.28) % 900;
    for (let i = -1; i <= 2; i += 1) {
      const bx = i * 900 - bOff + 180;
      // Shaded cylindrical silo
      const siloG = ctx.createLinearGradient(bx + 114, 0, bx + 148, 0);
      siloG.addColorStop(0, '#9c8f7d');
      siloG.addColorStop(0.55, '#dfd3be');
      siloG.addColorStop(1, '#a99780');
      ctx.fillStyle = siloG;
      ctx.fillRect(bx + 114, 292, 34, 128);
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.beginPath();
      ctx.arc(bx + 131, 292, 17, Math.PI, 0);
      ctx.fill();

      // Shaded red gambrel barn
      const barnG = ctx.createLinearGradient(bx, 334, bx + 118, 420);
      barnG.addColorStop(0, '#b3362a');
      barnG.addColorStop(1, '#781f1a');
      ctx.fillStyle = barnG;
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
      ctx.strokeStyle = 'rgba(255, 220, 148, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 59, 282);
      ctx.lineTo(bx + 100, 298);
      ctx.lineTo(bx + 128, 334);
      ctx.stroke();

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

    // Midground meadow ridge + sunlit wooden pasture rail fence
    ctx.fillStyle = PALETTE.hillNear;
    ctx.fillRect(0, 414, FIELD.width, FIELD.groundY - 414);

    const fOff = (state.scrollX * 0.56) % 90;
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(0, 430, FIELD.width, 6);
    ctx.fillRect(0, 450, FIELD.width, 6);
    ctx.fillStyle = 'rgba(255, 212, 138, 0.25)';
    ctx.fillRect(0, 430, FIELD.width, 2);
    for (let x = -fOff; x < FIELD.width + 90; x += 90) {
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(x, 420, 10, 50);
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(x + 2, 420, 3, 50);
    }
  }

  function drawSmallPumpkin(px, py, scale) {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(20, 10, 8, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f6e27';
    ctx.fillRect(-3, -16, 6, 8);
    ctx.fillStyle = '#bf4c14';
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
    ctx.fillStyle = '#ffbc66';
    ctx.beginPath();
    ctx.ellipse(-3, -3, 3.5, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGroundAndGate(state, stageId) {
    if (stageId === 'kitchen') {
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
          ctx.fillStyle = even ? 'rgba(255, 250, 232, 0.28)' : 'rgba(92, 62, 32, 0.14)';
          ctx.fillRect(x0 + 2, y0 + 2, 60, 6);
          ctx.strokeStyle = 'rgba(110, 74, 42, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x0, y0, 64, tileH);
        }
      }
      ctx.fillStyle = '#4a2513';
      ctx.fillRect(0, FIELD.groundY - 3, FIELD.width, 8);
      const floorShade = ctx.createLinearGradient(0, FIELD.groundY + 5, 0, FIELD.height);
      floorShade.addColorStop(0, 'rgba(65, 32, 16, 0.34)');
      floorShade.addColorStop(0.2, 'rgba(65, 32, 16, 0)');
      floorShade.addColorStop(1, 'rgba(32, 16, 8, 0.42)');
      ctx.fillStyle = floorShade;
      ctx.fillRect(0, FIELD.groundY + 5, FIELD.width, FIELD.height - FIELD.groundY - 5);

      // Warm golden firelight bounce pool beneath every active oven
      for (let i = 0; i < state.entities.length; i += 1) {
        const e = state.entities[i];
        if (!e.active || e.kind !== KIND.OVEN) continue;
        const ox = e.x + e.w * 0.5;
        const pool = ctx.createRadialGradient(ox, FIELD.groundY + 28, 12, ox, FIELD.groundY + 46, 210);
        pool.addColorStop(0, 'rgba(255, 152, 42, 0.66)');
        pool.addColorStop(0.55, 'rgba(255, 92, 20, 0.28)');
        pool.addColorStop(1, 'rgba(255, 70, 12, 0)');
        ctx.fillStyle = pool;
        ctx.beginPath();
        ctx.ellipse(ox, FIELD.groundY + 44, 210, 82, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (stageId === 'barn') {
      // Warm weathered honey-oak barn floorboards with scattered golden straw
      const floorGrad = ctx.createLinearGradient(0, FIELD.groundY, 0, FIELD.height);
      floorGrad.addColorStop(0, '#804c27');
      floorGrad.addColorStop(0.45, '#683a1b');
      floorGrad.addColorStop(1, '#3d200e');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);

      // Horizontal barn plank seams & sunlit sheen
      const plankRows = [0, 38, 82, 134, 192];
      for (let r = 0; r < plankRows.length; r += 1) {
        const py = FIELD.groundY + plankRows[r];
        ctx.fillStyle = 'rgba(28, 12, 6, 0.48)';
        ctx.fillRect(0, py, FIELD.width, 4);
        ctx.fillStyle = 'rgba(255, 208, 130, 0.14)';
        ctx.fillRect(0, py + 4, FIELD.width, 3);
      }

      // Scrolling plank butt joints + scattered golden straw wisps
      const bOff = state.scrollX % 240;
      for (let x = -bOff; x < FIELD.width + 240; x += 240) {
        ctx.fillStyle = 'rgba(28, 12, 6, 0.45)';
        ctx.fillRect(x + 60, FIELD.groundY + 4, 3, 34);
        ctx.fillRect(x + 172, FIELD.groundY + 42, 3, 40);
        ctx.fillRect(x + 104, FIELD.groundY + 86, 3, 48);

        ctx.strokeStyle = '#e8b648';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(x + 22, FIELD.groundY + 24);
        ctx.lineTo(x + 56, FIELD.groundY + 30);
        ctx.moveTo(x + 136, FIELD.groundY + 66);
        ctx.lineTo(x + 174, FIELD.groundY + 60);
        ctx.moveTo(x + 76, FIELD.groundY + 124);
        ctx.lineTo(x + 114, FIELD.groundY + 116);
        ctx.moveTo(x + 188, FIELD.groundY + 168);
        ctx.lineTo(x + 224, FIELD.groundY + 176);
        ctx.stroke();

        // Warm golden sunbeam pools hitting the barn planks
        ctx.fillStyle = 'rgba(255, 224, 132, 0.08)';
        ctx.beginPath();
        ctx.ellipse(x + 118, FIELD.groundY + 56, 70, 22, -0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // Lush autumn countryside ground band (Farmyard & Forest Gate)
    const dirtGrad = ctx.createLinearGradient(0, FIELD.groundY + 18, 0, FIELD.height);
    dirtGrad.addColorStop(0, '#6a442a');
    dirtGrad.addColorStop(0.42, '#5a3822');
    dirtGrad.addColorStop(1, '#3d2415');
    ctx.fillStyle = dirtGrad;
    ctx.fillRect(0, FIELD.groundY + 18, FIELD.width, FIELD.height - FIELD.groundY - 18);

    ctx.fillStyle = 'rgba(158, 108, 62, 0.34)';
    ctx.fillRect(0, FIELD.groundY + 26, FIELD.width, 62);
    ctx.fillStyle = PALETTE.dirtDark;
    ctx.fillRect(0, FIELD.groundY + 52, FIELD.width, 7);
    ctx.fillRect(0, FIELD.groundY + 90, FIELD.width, 9);

    ctx.fillStyle = PALETTE.grassTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 18);
    ctx.fillStyle = PALETTE.grassEdge;
    ctx.fillRect(0, FIELD.groundY + 14, FIELD.width, 7);

    const gOff = state.scrollX % 64;
    ctx.fillStyle = '#8aa644';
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

    const bankY = FIELD.groundY + 124;
    ctx.fillStyle = '#475622';
    ctx.fillRect(0, bankY, FIELD.width, FIELD.height - bankY);
    ctx.fillStyle = '#5c6f2c';
    ctx.fillRect(0, bankY, FIELD.width, 16);

    const dOff = state.scrollX % 220;
    const leafColors = ['#d95626', '#eb9c2d', '#b83223', '#f4c74e'];
    for (let x = -dOff; x < FIELD.width + 220; x += 220) {
      ctx.fillStyle = '#7e5536';
      ctx.fillRect(x + 24, FIELD.groundY + 35, 22, 5);
      ctx.fillRect(x + 114, FIELD.groundY + 71, 28, 6);
      ctx.fillStyle = '#4a2d1b';
      ctx.fillRect(x + 166, FIELD.groundY + 42, 14, 4);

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

      for (let lf = 0; lf < 4; lf += 1) {
        const lx = x + 22 + lf * 52;
        const ly = bankY + 24 + ((lf * 37) % 72);
        ctx.fillStyle = leafColors[lf % leafColors.length];
        ctx.beginPath();
        ctx.ellipse(lx, ly, 9, 4.5, (lf - 1.5) * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }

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
      drawSmallPumpkin(x + 188, bankY + 56, 0.85);
    }

    // Warm firelight pool under outdoor smokehouse on the cover
    for (let i = 0; i < state.entities.length; i += 1) {
      const e = state.entities[i];
      if (!e.active || e.kind !== KIND.OVEN) continue;
      const ox = e.x + e.w * 0.5;
      const pool = ctx.createRadialGradient(ox, FIELD.groundY + 18, 12, ox, FIELD.groundY + 32, 170);
      pool.addColorStop(0, 'rgba(255, 146, 36, 0.48)');
      pool.addColorStop(0.55, 'rgba(255, 92, 20, 0.18)');
      pool.addColorStop(1, 'rgba(255, 70, 12, 0)');
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.ellipse(ox, FIELD.groundY + 30, 175, 58, 0, 0, Math.PI * 2);
      ctx.fill();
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

    // Grand Forest Gate archway + evergreen woodland at 1000m
    const gx = state.gateX;
    if (gx < FIELD.width + 260) {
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
        ctx.fillStyle = 'rgba(244, 174, 76, 0.16)';
        ctx.beginPath();
        ctx.moveTo(px, peakY);
        ctx.lineTo(px - 10, FIELD.groundY);
        ctx.lineTo(px + 20, FIELD.groundY);
        ctx.closePath();
        ctx.fill();
      }

      const lintelY = 202;
      const postW = 28;
      const gateSpan = 166;
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(gx - 20, lintelY + 20, postW, FIELD.groundY - (lintelY + 20));
      ctx.fillRect(gx + gateSpan - 12, lintelY + 20, postW, FIELD.groundY - (lintelY + 20));
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(gx - 15, lintelY + 20, 8, FIELD.groundY - (lintelY + 20));
      ctx.fillRect(gx + gateSpan - 7, lintelY + 20, 8, FIELD.groundY - (lintelY + 20));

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

      const lanterns = [gx - 6, gx + gateSpan + 2];
      for (let l = 0; l < lanterns.length; l += 1) {
        const lx = lanterns[l];
        const ly = lintelY + 66;
        const lGlow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 36);
        lGlow.addColorStop(0, 'rgba(255, 228, 118, 0.8)');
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

  // Painterly 3-color layered cubic Bezier flames (outer crimson -> mid tangerine
  // -> incandescent yellow core) + glowing charcoal ember bed + cast-iron oven grate.
  // Eliminates mechanical zigzag cones completely.
  function drawBezierFirebox(winX, winY, winW, winH, elapsed, phase, arched) {
    ctx.save();
    // Clip cleanly inside firebox arch or rounded chamber
    ctx.beginPath();
    if (arched) {
      ctx.moveTo(winX, winY + winH);
      ctx.lineTo(winX, winY + winH * 0.42);
      ctx.quadraticCurveTo(winX, winY, winX + winW * 0.5, winY);
      ctx.quadraticCurveTo(winX + winW, winY, winX + winW, winY + winH * 0.42);
      ctx.lineTo(winX + winW, winY + winH);
      ctx.closePath();
    } else {
      roundRect(ctx, winX, winY, winW, winH, 7);
    }
    const chamber = ctx.createRadialGradient(
      winX + winW * 0.5, winY + winH * 0.82, 8,
      winX + winW * 0.5, winY + winH * 0.55, winW * 0.72,
    );
    chamber.addColorStop(0, '#5a1408');
    chamber.addColorStop(0.55, '#2b0905');
    chamber.addColorStop(1, '#120403');
    ctx.fillStyle = chamber;
    ctx.fill();
    ctx.clip();

    const baseY = winY + winH - 6;

    // Layer 1: Outer deep crimson-red organic cubic Bezier flames
    const outerPlumes = [
      { f: 0.14, w: 26, h: 0.78, lean: -6 },
      { f: 0.34, w: 32, h: 0.94, lean: 8 },
      { f: 0.54, w: 36, h: 1.0, lean: -7 },
      { f: 0.74, w: 30, h: 0.9, lean: 6 },
      { f: 0.89, w: 22, h: 0.72, lean: -4 },
    ];
    ctx.fillStyle = PALETTE.flameOuter;
    for (let i = 0; i < outerPlumes.length; i += 1) {
      const pl = outerPlumes[i];
      const fx = winX + winW * pl.f;
      const sway = Math.sin(elapsed * 12 + i * 2.1 + phase) * 5 + pl.lean;
      const fh = winH * pl.h * (0.88 + 0.12 * Math.sin(elapsed * 15 + i * 1.7 + phase));
      ctx.beginPath();
      ctx.moveTo(fx - pl.w * 0.55, baseY + 6);
      ctx.bezierCurveTo(
        fx - pl.w * 0.72, baseY - fh * 0.34,
        fx - pl.w * 0.1 + sway * 0.5, baseY - fh * 0.68,
        fx + sway, baseY - fh,
      );
      ctx.bezierCurveTo(
        fx + pl.w * 0.36 + sway * 0.4, baseY - fh * 0.62,
        fx + pl.w * 0.68, baseY - fh * 0.28,
        fx + pl.w * 0.55, baseY + 6,
      );
      ctx.closePath();
      ctx.fill();
    }

    // Layer 2: Mid rich tangerine-orange asymmetric curling tongues
    const midPlumes = [
      { f: 0.2, w: 24, h: 0.68, lean: 5 },
      { f: 0.43, w: 30, h: 0.82, lean: -6 },
      { f: 0.62, w: 28, h: 0.78, lean: 7 },
      { f: 0.82, w: 22, h: 0.62, lean: -5 },
    ];
    const midGrad = ctx.createLinearGradient(0, winY + 8, 0, baseY);
    midGrad.addColorStop(0, '#ff6a14');
    midGrad.addColorStop(0.5, PALETTE.flameMid);
    midGrad.addColorStop(1, '#ffb82e');
    ctx.fillStyle = midGrad;
    for (let i = 0; i < midPlumes.length; i += 1) {
      const pl = midPlumes[i];
      const fx = winX + winW * pl.f;
      const sway = Math.cos(elapsed * 15 + i * 2.6 + phase) * 4.5 + pl.lean;
      const fh = winH * pl.h * (0.86 + 0.14 * Math.cos(elapsed * 18 + i * 2.2));
      ctx.beginPath();
      ctx.moveTo(fx - pl.w * 0.52, baseY + 4);
      ctx.bezierCurveTo(
        fx - pl.w * 0.58, baseY - fh * 0.38,
        fx + sway * 0.3, baseY - fh * 0.72,
        fx + sway, baseY - fh,
      );
      ctx.bezierCurveTo(
        fx + pl.w * 0.28 + sway * 0.5, baseY - fh * 0.56,
        fx + pl.w * 0.56, baseY - fh * 0.24,
        fx + pl.w * 0.52, baseY + 4,
      );
      ctx.closePath();
      ctx.fill();
    }

    // Layer 3: Incandescent butter-yellow & white-hot asymmetric curling fire heart
    const coreGrad = ctx.createLinearGradient(0, winY + winH * 0.3, 0, baseY);
    coreGrad.addColorStop(0, '#ffe86e');
    coreGrad.addColorStop(0.5, PALETTE.flameCore);
    coreGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = coreGrad;
    const corePlumes = [
      { f: 0.30, w: 22, h: 0.48, lean: 5 },
      { f: 0.52, w: 28, h: 0.58, lean: -7 },
      { f: 0.72, w: 20, h: 0.44, lean: 6 },
    ];
    for (let i = 0; i < corePlumes.length; i += 1) {
      const pl = corePlumes[i];
      const fx = winX + winW * pl.f;
      const sway = Math.sin(elapsed * 18 + i * 2.9 + phase) * 4 + pl.lean;
      const fh = winH * pl.h;
      ctx.beginPath();
      ctx.moveTo(fx - pl.w * 0.55, baseY + 4);
      ctx.bezierCurveTo(
        fx - pl.w * 0.45, baseY - fh * 0.42,
        fx + sway * 0.4, baseY - fh * 0.75,
        fx + sway, baseY - fh,
      );
      ctx.bezierCurveTo(
        fx + pl.w * 0.3 + sway * 0.4, baseY - fh * 0.52,
        fx + pl.w * 0.5, baseY - fh * 0.2,
        fx + pl.w * 0.55, baseY + 4,
      );
      ctx.closePath();
      ctx.fill();
    }

    // Glowing charcoal ember bed along hearth floor
    const coals = 9;
    for (let c = 0; c < coals; c += 1) {
      const cx = winX + 9 + (c / (coals - 1)) * (winW - 18);
      const cy = winY + winH - 4 - (c % 2) * 3;
      const cr = 7 + (c % 3) * 2.5;
      ctx.fillStyle = c % 2 === 0 ? '#3a1109' : '#280a06';
      ctx.beginPath();
      ctx.ellipse(cx, cy, cr, cr * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      // Molten glowing ember edge
      ctx.fillStyle = c % 3 === 0 ? '#fff288' : '#ff6814';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 2, cr * 0.52, cr * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Forged cast-iron oven grate (kisi oven) with warm fire-lit undersides
    const barsY = [winY + winH * 0.42, winY + winH * 0.72];
    for (let b = 0; b < barsY.length; b += 1) {
      ctx.fillStyle = 'rgba(255, 168, 56, 0.55)';
      ctx.fillRect(winX, barsY[b] + 2, winW, 2);
      ctx.fillStyle = 'rgba(24, 14, 14, 0.82)';
      ctx.fillRect(winX, barsY[b] - 1.5, winW, 3.5);
    }
    for (let v = 1; v <= 4; v += 1) {
      const vx = winX + (winW * v) / 5;
      ctx.fillStyle = 'rgba(24, 14, 14, 0.52)';
      ctx.fillRect(vx - 1.2, winY, 2.4, winH);
    }

    // Subtle glass reflection sheen on upper-left corner
    ctx.fillStyle = 'rgba(255, 250, 230, 0.12)';
    ctx.beginPath();
    ctx.moveTo(winX + 4, winY + 4);
    ctx.lineTo(winX + 36, winY + 4);
    ctx.lineTo(winX + 10, winY + 34);
    ctx.lineTo(winX + 4, winY + 34);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawHotOvenPill(cx, pillY) {
    const pillW = 148;
    const pillH = 31;
    const pillX = cx - pillW * 0.5;
    ctx.fillStyle = '#c81c16';
    ctx.beginPath();
    ctx.moveTo(cx - 8, pillY + pillH - 2);
    ctx.lineTo(cx, pillY + pillH + 9);
    ctx.lineTo(cx + 8, pillY + pillH - 2);
    ctx.closePath();
    ctx.fill();

    roundRect(ctx, pillX, pillY, pillW, pillH, 15);
    ctx.fillStyle = '#c81c16';
    ctx.fill();
    ctx.lineWidth = 2.8;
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
  }

  // Contextual Cover / Outdoor Brick Smokehouse Roaster (same 160x110 hitbox,
  // warm masonry bricks, cream mortar, brick chimney + woodsmoke, shingled eaves,
  // arched firebox with 3-color Bezier flames & iron grate).
  function drawOutdoorSmokehouse(e, elapsed) {
    const { x, y, w, h } = e;
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    ctx.save();

    // Warm radiant outdoor hearth glow
    const halo = ctx.createRadialGradient(cx, cy, 18, cx, cy, 195);
    halo.addColorStop(0, 'rgba(255, 166, 48, 0.72)');
    halo.addColorStop(0.45, 'rgba(255, 96, 20, 0.34)');
    halo.addColorStop(1, 'rgba(255, 68, 12, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 195, 0, Math.PI * 2);
    ctx.fill();

    // Tapered brick chimney stack + curling warm woodsmoke + embers
    const chimX = x + w - 42;
    ctx.fillStyle = PALETTE.ovenBrickDark;
    ctx.fillRect(chimX, y - 62, 30, 68);
    ctx.fillStyle = PALETTE.ovenBrick;
    for (let r = 0; r < 6; r += 1) {
      const by = y - 58 + r * 10;
      ctx.fillRect(chimX + 2 + (r % 2) * 4, by, 12, 7);
      ctx.fillRect(chimX + 16, by, 11, 7);
    }
    ctx.fillStyle = '#4e1f14';
    roundRect(ctx, chimX - 5, y - 68, 40, 10, 3);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ovenMortar;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Painterly curling woodsmoke plumes
    for (let s = 0; s < 5; s += 1) {
      const t = (elapsed * 0.75 + s * 0.2 + e.phase * 0.1) % 1;
      const sx = chimX + 16 + Math.sin(t * 4.5 + s) * 14 + t * 22;
      const sy = y - 70 - t * 68;
      const sr = 11 + t * 16;
      ctx.fillStyle = `rgba(68, 52, 48, ${(0.42 * (1 - t)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rising orange sparks from smokehouse chimney
    for (let k = 0; k < 6; k += 1) {
      const t = (elapsed * 1.25 + k * 0.17 + e.phase * 0.2) % 1;
      const ex = chimX + 12 + Math.sin(t * 7 + k) * 14;
      const ey = y - 64 - t * 76;
      ctx.fillStyle = k % 2 === 0 ? '#fff280' : '#ff8c24';
      ctx.globalAlpha = Math.max(0.15, 1 - t);
      ctx.beginPath();
      ctx.arc(ex, ey, 2.8 + (k % 2) * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Cobblestone hearth footing along ground
    ctx.fillStyle = '#5e5047';
    roundRect(ctx, x - 6, y + h - 16, w + 12, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#291e19';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Red-brick smokehouse body (exact 160x110 visual base)
    roundRect(ctx, x, y + 6, w, h - 18, 10);
    ctx.fillStyle = PALETTE.ovenMortar;
    ctx.fill();

    ctx.save();
    roundRect(ctx, x, y + 6, w, h - 18, 10);
    ctx.clip();
    for (let row = 0; row < 7; row += 1) {
      const by = y + 8 + row * 13;
      const stag = (row % 2) * 14;
      for (let bx = x - 14; bx < x + w + 14; bx += 28) {
        const brickShade = (row + Math.floor((bx - x) / 28)) % 3;
        ctx.fillStyle = brickShade === 0 ? PALETTE.ovenBrick : brickShade === 1 ? '#b0482d' : PALETTE.ovenBrickDark;
        roundRect(ctx, bx + stag + 1.5, by + 1, 25, 10.5, 2);
        ctx.fill();
      }
    }
    // Warm side shading for volumetric masonry look
    const brickShadeGrad = ctx.createLinearGradient(x, 0, x + w, 0);
    brickShadeGrad.addColorStop(0, 'rgba(255, 224, 152, 0.22)');
    brickShadeGrad.addColorStop(0.3, 'rgba(0, 0, 0, 0)');
    brickShadeGrad.addColorStop(1, 'rgba(28, 10, 8, 0.34)');
    ctx.fillStyle = brickShadeGrad;
    ctx.fillRect(x, y + 6, w, h - 18);
    ctx.restore();

    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#3a160e';
    roundRect(ctx, x, y + 6, w, h - 18, 10);
    ctx.stroke();

    // Sloped cedar-shingled smokehouse roof cap
    ctx.fillStyle = '#4f2818';
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 12);
    ctx.lineTo(cx, y - 10);
    ctx.lineTo(x + w + 12, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#251109';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.rimWarm;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 11);
    ctx.lineTo(cx, y - 9);
    ctx.stroke();

    // Arched stone hearth frame + roaring 3-color Bezier firebox + iron grate
    const archX = x + 18;
    const archY = y + 24;
    const archW = w - 36;
    const archH = 66;
    ctx.fillStyle = '#3d2a22';
    ctx.beginPath();
    ctx.moveTo(archX - 5, archY + archH + 2);
    ctx.lineTo(archX - 5, archY + archH * 0.42);
    ctx.quadraticCurveTo(archX - 5, archY - 6, archX + archW * 0.5, archY - 6);
    ctx.quadraticCurveTo(archX + archW + 5, archY - 6, archX + archW + 5, archY + archH * 0.42);
    ctx.lineTo(archX + archW + 5, archY + archH + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ff9a38';
    ctx.lineWidth = 2;
    ctx.stroke();

    drawBezierFirebox(archX, archY, archW, archH, elapsed, e.phase, true);

    drawHotOvenPill(cx, y - 48);
    ctx.restore();
  }

  // Blazing cast-iron kitchen oven: solid jumpable hitbox stays strictly 160x110
  // (OBS_SPEC[KIND.OVEN]), featuring 3-color Bezier flames, charcoal ember bed,
  // forged iron grate (kisi), smoking stovepipe, and bold HOT OVEN! badge.
  function drawKitchenOven(e, elapsed) {
    const { x, y, w, h } = e;
    const cx = x + w * 0.5;
    const cy = y + h * 0.48;
    ctx.save();

    // 1. Massive warm firelight aura washing wall & surrounding air
    const outerHalo = ctx.createRadialGradient(cx, cy, 18, cx, cy, 220);
    outerHalo.addColorStop(0, 'rgba(255, 184, 52, 0.82)');
    outerHalo.addColorStop(0.42, 'rgba(255, 108, 22, 0.44)');
    outerHalo.addColorStop(0.75, 'rgba(255, 68, 12, 0.16)');
    outerHalo.addColorStop(1, 'rgba(255, 60, 10, 0)');
    ctx.fillStyle = outerHalo;
    ctx.beginPath();
    ctx.arc(cx, cy, 220, 0, Math.PI * 2);
    ctx.fill();

    // 2. Stovepipe & subtle rising sparks/embers
    const pipeX = x + w - 28;
    ctx.fillStyle = '#332d33';
    ctx.fillRect(pipeX, y - 48, 22, 54);
    ctx.fillStyle = '#584e58';
    ctx.fillRect(pipeX + 4, y - 48, 5, 50);
    ctx.fillStyle = '#1f1b20';
    ctx.fillRect(pipeX - 4, y - 54, 30, 9);

    for (let k = 0; k < 6; k += 1) {
      const t = (elapsed * 1.35 + k * 0.167 + e.phase * 0.2) % 1;
      const ex = x + 20 + ((k * 37) % (w - 40)) + Math.sin(t * 7 + k) * 9;
      const ey = y - 6 - t * 68;
      ctx.fillStyle = k % 2 === 0 ? '#fff280' : '#ff8c24';
      ctx.globalAlpha = Math.max(0.15, 1 - t);
      ctx.beginPath();
      ctx.arc(ex, ey, 3 + (k % 2) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Glowing red-hot stovetop burners
    for (let b = 0; b < 3; b += 1) {
      const bx = x + 32 + b * 44;
      ctx.fillStyle = '#ff541a';
      roundRect(ctx, bx - 14, y + 1, 28, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(bx - 9, y + 2, 18, 3);
    }

    // 4. Red-brick hearth base + riveted dark cast-iron range body
    ctx.fillStyle = '#8b3222';
    ctx.fillRect(x, y + h - 20, w, 20);
    ctx.strokeStyle = '#3d150e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y + h - 20, w, 20);

    const ironGrad = ctx.createLinearGradient(x, y + 6, x + w, y + h - 20);
    ironGrad.addColorStop(0, '#36333f');
    ironGrad.addColorStop(0.5, '#24222c');
    ironGrad.addColorStop(1, '#191720');
    ctx.fillStyle = ironGrad;
    roundRect(ctx, x + 2, y + 6, w - 4, h - 24, 10);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ff9d3b';
    ctx.stroke();

    // 5. Large recessed firebox with 3-color Bezier flames, ember bed & cast-iron grate
    const winX = x + 13;
    const winY = y + 23;
    const winW = w - 26;
    const winH = 59;
    ctx.fillStyle = '#1b0805';
    roundRect(ctx, winX - 3, winY - 3, winW + 6, winH + 6, 8);
    ctx.fill();
    drawBezierFirebox(winX, winY, winW, winH, elapsed, e.phase, false);

    // Metallic door handle & 4 brass temperature knobs
    ctx.fillStyle = '#e5edf5';
    roundRect(ctx, x + 22, y + h - 24, w - 44, 7, 3);
    ctx.fill();
    ctx.strokeStyle = '#1b1b24';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    for (let k = 0; k < 4; k += 1) {
      ctx.fillStyle = '#ffd84d';
      ctx.beginPath();
      ctx.arc(x + 28 + k * 34, y + 14.5, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1d161b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Badge sits cleanly at y-38 -> bottom y-7, leaving clean breathing room beneath any hanging rack at y=272!
    drawHotOvenPill(cx, y - 38);
    ctx.restore();
  }

  // Climbable solid one-way Butcher Table / Barn Work Table (top deck at e.y=342)
  function drawTablePlatform(e, elapsed, stageId) {
    const { x, y, w, h } = e;
    const legsH = Math.max(20, FIELD.groundY - (y + h));
    ctx.save();

    // Soft contact shadow under table legs
    ctx.fillStyle = 'rgba(18, 10, 8, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, FIELD.groundY + 5, w * 0.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Heavy carved timber legs reaching down to ground (background depth; never blocks walking under!)
    const legGrad = ctx.createLinearGradient(x, 0, x + 16, 0);
    legGrad.addColorStop(0, '#6a3c1d');
    legGrad.addColorStop(1, '#3b1e0d');
    ctx.fillStyle = legGrad;
    ctx.fillRect(x + 14, y + h - 2, 16, legsH + 2);
    ctx.fillRect(x + w - 30, y + h - 2, 16, legsH + 2);

    // Subtle recessed lower cross-shelf in background plane
    ctx.fillStyle = 'rgba(84, 48, 24, 0.72)';
    ctx.fillRect(x + 28, y + h + legsH * 0.56, w - 56, 10);
    ctx.strokeStyle = '#2a1409';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 14, y + h - 2, 16, legsH + 2);
    ctx.strokeRect(x + w - 30, y + h - 2, 16, legsH + 2);

    // Optional decorative steaming copper stockpot perched at the far right corner of kitchen tables
    if (stageId === 'kitchen') {
      const potX = x + w - 58;
      const potY = y - 24;
      drawRisingSteam(potX + 22, potY - 6, elapsed, 4, e.phase * 0.2);

      const potG = ctx.createLinearGradient(potX, potY, potX + 44, potY);
      potG.addColorStop(0, '#923a16');
      potG.addColorStop(0.35, '#e88b40');
      potG.addColorStop(1, '#7a2d11');
      ctx.fillStyle = potG;
      roundRect(ctx, potX, potY, 44, 26, 5);
      ctx.fill();
      ctx.strokeStyle = '#291208';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Brass lid & loop handle
      ctx.fillStyle = '#f2c34b';
      roundRect(ctx, potX - 2, potY - 4, 48, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(potX + 22, potY - 5, 6, Math.PI, 0);
      ctx.stroke();
    }

    // Thick oak butcher-block platform slab (solid climbable surface at y=e.y)
    const topGrad = ctx.createLinearGradient(0, y, 0, y + h);
    topGrad.addColorStop(0, '#ebb770');
    topGrad.addColorStop(0.35, '#c68340');
    topGrad.addColorStop(1, '#7c4820');
    ctx.fillStyle = topGrad;
    roundRect(ctx, x - 4, y, w + 8, h, 6);
    ctx.fill();

    // Bright sunlit climb-edge highlight along top deck so players instantly see it's walkable!
    ctx.fillStyle = '#fff0bc';
    roundRect(ctx, x, y + 2, w, 5, 3);
    ctx.fill();

    // Butcher-block end-grain plank lines & forged iron corner brackets
    ctx.strokeStyle = 'rgba(54, 26, 12, 0.5)';
    ctx.lineWidth = 1.6;
    for (let px = x + 32; px < x + w - 16; px += 34) {
      ctx.beginPath();
      ctx.moveTo(px, y + 6);
      ctx.lineTo(px, y + h - 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#271309';
    ctx.lineWidth = 2.8;
    roundRect(ctx, x - 4, y, w + 8, h, 6);
    ctx.stroke();

    // Forged iron brackets + brass studs
    ctx.fillStyle = '#2c2933';
    ctx.fillRect(x + 10, y + h - 4, 22, 10);
    ctx.fillRect(x + w - 32, y + h - 4, 22, 10);
    ctx.fillStyle = '#f8cf52';
    ctx.beginPath();
    ctx.arc(x + 21, y + h + 1, 2.5, 0, Math.PI * 2);
    ctx.arc(x + w - 21, y + h + 1, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Climbable solid one-way Hanging Rack / Barn Hayloft Catwalk (top deck at e.y=272)
  function drawRackPlatform(e, stageId) {
    const { x, y, w, h } = e;
    ctx.save();

    // Twin ceiling chains (Kitchen) or hemp ropes (Barn) suspending the rack
    const anchors = [x + 24, x + w - 24];
    for (let a = 0; a < anchors.length; a += 1) {
      const ax = anchors[a];
      if (stageId === 'barn') {
        ctx.strokeStyle = '#3a220c';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(ax, 0);
        ctx.lineTo(ax, y + 4);
        ctx.stroke();
        ctx.strokeStyle = '#cfa052';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(ax, 0);
        ctx.lineTo(ax, y + 4);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = '#1b181f';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(ax, 0);
        ctx.lineTo(ax, y + 4);
        ctx.stroke();
        ctx.strokeStyle = '#7e8896';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(ax, 0);
        ctx.lineTo(ax, y + 4);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Small decorative hanging copper ladles/pans at OUTER ends only (center open above oven!)
    if (stageId === 'kitchen') {
      const ends = [x + 18, x + w - 18];
      for (let i = 0; i < ends.length; i += 1) {
        const hx = ends[i];
        ctx.strokeStyle = '#1f1614';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(hx, y + h);
        ctx.lineTo(hx, y + h + 12);
        ctx.stroke();
        ctx.fillStyle = '#b44d1e';
        ctx.beginPath();
        ctx.arc(hx, y + h + 22, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#281109';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#eba052';
        ctx.beginPath();
        ctx.arc(hx - 3, y + h + 19, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Solid upper platform deck (forged iron + brass rail in Kitchen, timber + golden hay in Barn)
    const deckG = ctx.createLinearGradient(0, y, 0, y + h);
    if (stageId === 'barn') {
      deckG.addColorStop(0, '#f2c468');
      deckG.addColorStop(0.4, '#b87634');
      deckG.addColorStop(1, '#683a18');
    } else {
      deckG.addColorStop(0, '#ffd878');
      deckG.addColorStop(0.28, '#625663');
      deckG.addColorStop(1, '#26212b');
    }
    ctx.fillStyle = deckG;
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();

    // Bright walkable top-edge rim highlight so upper route pops at 256x144
    ctx.fillStyle = '#fff3b8';
    roundRect(ctx, x + 4, y + 2, w - 8, 4.5, 2.5);
    ctx.fill();

    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#1b1218';
    roundRect(ctx, x, y, w, h, 6);
    ctx.stroke();

    // Brass rivets along the rack face
    for (let r = 0; r < 5; r += 1) {
      ctx.fillStyle = '#f8cf52';
      ctx.beginPath();
      ctx.arc(x + 24 + r * ((w - 48) / 4), y + h * 0.62, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Radiant collectible Golden Feather on high-risk upper routes (3/3)
  function drawGoldenFeatherPickup(cx, cy, elapsed) {
    ctx.save();
    ctx.translate(cx, cy);

    // Radiant golden aura + spinning sunburst rays so it sparkles at 256x144
    const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, 44);
    aura.addColorStop(0, 'rgba(255, 248, 178, 0.92)');
    aura.addColorStop(0.48, 'rgba(255, 198, 44, 0.48)');
    aura.addColorStop(1, 'rgba(255, 160, 20, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(elapsed * 0.9);
    ctx.strokeStyle = 'rgba(255, 244, 152, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let r = 0; r < 8; r += 1) {
      const a = (r / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
      ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
      ctx.stroke();
    }
    ctx.restore();

    // Sculpted curved metallic-gold feather plume
    ctx.rotate(-0.48 + Math.sin(elapsed * 4) * 0.08);
    const fGrad = ctx.createLinearGradient(-24, -12, 24, 12);
    fGrad.addColorStop(0, PALETTE.goldDeep);
    fGrad.addColorStop(0.45, PALETTE.goldMid);
    fGrad.addColorStop(0.8, PALETTE.goldLight);
    fGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(-24, 3);
    ctx.bezierCurveTo(-16, -15, 12, -16, 26, -2);
    ctx.bezierCurveTo(14, 14, -12, 13, -24, 3);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#522b06';
    ctx.stroke();

    // Luminous central quill & feather notches
    ctx.strokeStyle = '#fffbe0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-26, 4);
    ctx.quadraticCurveTo(0, -2, 22, -2);
    ctx.stroke();

    // Star glints on plume tip
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(16, -6, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Gleaming chef's carving knife silhouette: broad curved steel blade,
  // dark charcoal outline, steel bolster, riveted walnut handle, star glint.
  function drawCarvingKnifeShape(ctxRef, scale) {
    ctxRef.save();
    ctxRef.scale(scale, scale);

    const bladeGrad = ctxRef.createLinearGradient(-56, -14, 16, 16);
    bladeGrad.addColorStop(0, '#ffffff');
    bladeGrad.addColorStop(0.35, '#dce7f2');
    bladeGrad.addColorStop(0.75, '#96a9be');
    bladeGrad.addColorStop(1, '#687b90');
    ctxRef.fillStyle = bladeGrad;
    ctxRef.beginPath();
    ctxRef.moveTo(14, -9);
    ctxRef.lineTo(-42, -9);
    ctxRef.quadraticCurveTo(-56, -8, -62, -2);
    ctxRef.quadraticCurveTo(-48, 12, -16, 13);
    ctxRef.lineTo(14, 12);
    ctxRef.closePath();
    ctxRef.fill();

    ctxRef.strokeStyle = '#ffffff';
    ctxRef.lineWidth = 3;
    ctxRef.beginPath();
    ctxRef.moveTo(-57, 0);
    ctxRef.quadraticCurveTo(-42, 10, -14, 10.5);
    ctxRef.lineTo(12, 10);
    ctxRef.stroke();

    ctxRef.strokeStyle = '#15131d';
    ctxRef.lineWidth = 3.2;
    ctxRef.lineJoin = 'round';
    ctxRef.beginPath();
    ctxRef.moveTo(14, -9);
    ctxRef.lineTo(-42, -9);
    ctxRef.quadraticCurveTo(-56, -8, -62, -2);
    ctxRef.quadraticCurveTo(-48, 12, -16, 13);
    ctxRef.lineTo(14, 12);
    ctxRef.closePath();
    ctxRef.stroke();

    ctxRef.fillStyle = '#627386';
    roundRect(ctxRef, 11, -11, 9, 25, 3);
    ctxRef.fill();
    ctxRef.lineWidth = 2.4;
    ctxRef.strokeStyle = '#15131d';
    ctxRef.stroke();

    ctxRef.fillStyle = '#5a2d15';
    roundRect(ctxRef, 19, -9, 38, 19, 6);
    ctxRef.fill();
    ctxRef.fillStyle = '#864824';
    ctxRef.fillRect(22, -6, 31, 6);
    ctxRef.lineWidth = 2.8;
    ctxRef.strokeStyle = '#15131d';
    roundRect(ctxRef, 19, -9, 38, 19, 6);
    ctxRef.stroke();

    for (let r = 0; r < 3; r += 1) {
      ctxRef.fillStyle = '#f8cf52';
      ctxRef.beginPath();
      ctxRef.arc(28 + r * 10, 0.5, 2.7, 0, Math.PI * 2);
      ctxRef.fill();
    }

    ctxRef.fillStyle = '#ffffff';
    ctxRef.beginPath();
    ctxRef.moveTo(-40, -14);
    ctxRef.lineTo(-38, -6);
    ctxRef.lineTo(-30, -4);
    ctxRef.lineTo(-38, -2);
    ctxRef.lineTo(-40, 6);
    ctxRef.lineTo(-42, -2);
    ctxRef.lineTo(-50, -4);
    ctxRef.lineTo(-42, -6);
    ctxRef.closePath();
    ctxRef.fill();
    ctxRef.restore();
  }

  function drawKitchenCounter(x, y, w, h, elapsed) {
    const bx = x - 12;
    const bw = w + 24;
    ctx.save();
    // Rising curling steam above copper stockpot
    drawRisingSteam(bx + bw * 0.5, y - 30, elapsed, 4, 0.4);

    // Copper roasting stockpot resting on tabletop
    const potG = ctx.createLinearGradient(bx + 20, 0, bx + bw - 20, 0);
    potG.addColorStop(0, '#923a16');
    potG.addColorStop(0.35, '#e88b40');
    potG.addColorStop(1, '#7a2d11');
    ctx.fillStyle = potG;
    roundRect(ctx, bx + 20, y - 22, bw - 40, 26, 5);
    ctx.fill();
    ctx.strokeStyle = '#29130a';
    ctx.lineWidth = 2.4;
    roundRect(ctx, bx + 20, y - 22, bw - 40, 26, 5);
    ctx.stroke();
    ctx.fillStyle = '#f4c74e';
    roundRect(ctx, bx + bw * 0.5 - 10, y - 28, 20, 6, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4e2a14';
    ctx.fillRect(bx + 6, y + 18, 14, h - 18);
    ctx.fillRect(bx + bw - 20, y + 18, 14, h - 18);
    ctx.fillStyle = '#6c3c1e';
    ctx.fillRect(bx + 8, y + h - 24, bw - 16, 10);
    ctx.fillStyle = '#9aaaba';
    roundRect(ctx, bx + 18, y + h - 36, bw - 36, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#252630';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#b97c40';
    roundRect(ctx, bx, y + 2, bw, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#e0a564';
    ctx.fillRect(bx + 3, y + 4, bw - 6, 7);
    ctx.strokeStyle = '#2a1509';
    ctx.lineWidth = 2.8;
    roundRect(ctx, bx, y + 2, bw, 20, 4);
    ctx.stroke();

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

  function drawEntity(e, elapsed, stageId) {
    const x = e.x;
    const y = e.y;
    const inKitchen = stageId === 'kitchen';

    if (e.kind === KIND.TABLE_PLATFORM) {
      drawTablePlatform(e, elapsed, stageId);
    } else if (e.kind === KIND.RACK_PLATFORM) {
      drawRackPlatform(e, stageId);
    } else if (e.kind === KIND.FENCE_LOW) {
      if (inKitchen) {
        drawKitchenCounter(x, y, e.w, e.h, elapsed);
        return;
      }
      ctx.fillStyle = 'rgba(20, 12, 8, 0.3)';
      ctx.beginPath();
      ctx.ellipse(x + e.w * 0.5, y + e.h + 2, e.w * 0.52, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(x + 4, y, 13, e.h);
      ctx.fillRect(x + e.w - 17, y, 13, e.h);
      ctx.fillStyle = PALETTE.woodLight;
      ctx.fillRect(x, y + 14, e.w, 13);
      ctx.fillRect(x, y + 42, e.w, 13);
      ctx.fillStyle = 'rgba(255, 228, 168, 0.35)';
      ctx.fillRect(x + 2, y + 15, e.w - 4, 3);
      ctx.fillRect(x + 2, y + 43, e.w - 4, 3);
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
      ctx.fillStyle = 'rgba(20, 12, 8, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx, y + e.h + 3, e.w * 0.52, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      const hayG = ctx.createRadialGradient(cx - 12, cy - 14, 8, cx, cy, e.w * 0.56);
      hayG.addColorStop(0, PALETTE.hayLight);
      hayG.addColorStop(0.65, PALETTE.hay);
      hayG.addColorStop(1, '#8d5b12');
      ctx.fillStyle = hayG;
      ctx.beginPath();
      ctx.ellipse(cx, cy, e.w * 0.5, e.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5e3a0c';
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
      if (inKitchen) drawKitchenOven(e, elapsed);
      else drawOutdoorSmokehouse(e, elapsed);
    } else if (e.kind === KIND.KNIFE_GROUND) {
      const cx = x + e.w * 0.5;
      const baseY = y + e.h;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 10, 8, 0.36)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 3, 36, 8, 0, 0, Math.PI * 2);
      ctx.fill();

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

      ctx.translate(cx + 8, baseY - 58);
      ctx.rotate(-1.08);
      drawCarvingKnifeShape(ctx, 1.06);
      ctx.restore();
    } else if (e.kind === KIND.KNIFE_THROWN) {
      const cx = x + e.w * 0.5;
      const cy = y + e.h * 0.5;
      ctx.save();
      ctx.translate(cx, cy);

      // Sweeping gleaming silver-gold flight trail arcing back toward the smokehouse / kitchen!
      const trailLen = e.trailLength || 145;
      const tGrad = ctx.createLinearGradient(0, 0, trailLen, 16);
      tGrad.addColorStop(0, 'rgba(255, 252, 232, 0.90)');
      tGrad.addColorStop(0.45, 'rgba(255, 224, 126, 0.55)');
      tGrad.addColorStop(1, 'rgba(255, 200, 90, 0)');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.moveTo(-26, -10);
      ctx.quadraticCurveTo(trailLen * 0.45, -18, trailLen, 14);
      ctx.quadraticCurveTo(trailLen * 0.45, 2, -22, 10);
      ctx.closePath();
      ctx.fill();

      // Secondary crisp white sparkle arc streaks along the flight trajectory
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22, -9);
      ctx.quadraticCurveTo(trailLen * 0.48, -14, trailLen * 0.86, 6);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 228, 130, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(26, 8);
      ctx.quadraticCurveTo(trailLen * 0.42, 4, trailLen * 0.72, 18);
      ctx.stroke();

      // Gleaming star glints scattered along the knife's flight trail
      const glints = [
        [trailLen * 0.36, -8, 6],
        [trailLen * 0.62, -2, 5],
        [trailLen * 0.84, 7, 4],
      ];
      ctx.fillStyle = '#fffbe0';
      for (let g = 0; g < glints.length; g += 1) {
        const [gx, gy, gr] = glints[g];
        ctx.beginPath();
        ctx.moveTo(gx, gy - gr);
        ctx.lineTo(gx + gr * 0.28, gy - gr * 0.28);
        ctx.lineTo(gx + gr, gy);
        ctx.lineTo(gx + gr * 0.28, gy + gr * 0.28);
        ctx.lineTo(gx, gy + gr);
        ctx.lineTo(gx - gr * 0.28, gy + gr * 0.28);
        ctx.lineTo(gx - gr, gy);
        ctx.lineTo(gx - gr * 0.28, gy - gr * 0.28);
        ctx.closePath();
        ctx.fill();
      }

      // Spinning glint arcs around blade
      ctx.strokeStyle = 'rgba(20, 14, 24, 0.35)';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(0, 0, 48, -0.8, 1.85);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.84)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, 48, -0.75, 1.8);
      ctx.stroke();

      ctx.rotate(e.spin);
      drawCarvingKnifeShape(ctx, 1.08);
      ctx.restore();
    } else {
      const bob = Math.sin(e.phase) * 5;
      const cx = x + e.w * 0.5;
      const cy = y + e.h * 0.5 + bob;
      if (e.kind === KIND.GOLDEN_FEATHER) {
        drawGoldenFeatherPickup(cx, cy, elapsed);
      } else if (e.kind === KIND.CORN) {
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

  // Painterly sculpted fleeing turkey: feathered contact shadow (supports upper
  // platforms), radial-shaded chestnut plumage + scalloped breast feathers +
  // 7-plume Thanksgiving tail fan + warm sunset/fire rim-light + cracked shield aura.
  function drawTurkey(t, elapsed, farmerState, stageId) {
    const shadowRefY = t.platformY !== null ? t.platformY : FIELD.groundY;
    const air = Math.max(0, shadowRefY - (t.y + t.height));
    const shadowScale = Math.max(0.32, 1 - air / 240);
    ctx.fillStyle = 'rgba(18, 10, 14, 0.38)';
    ctx.beginPath();
    ctx.ellipse(t.x + t.width * 0.5, shadowRefY + 4, 46 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!t.caught && t.invuln > 0 && Math.floor(t.invuln * 14) % 2 === 0) return;

    if (t.hidden) {
      ctx.save();
      ctx.translate(t.x + t.width * 0.5, FIELD.groundY - 52);
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = PALETTE.turkeyTail[i % 3];
        ctx.beginPath();
        ctx.ellipse(-15 + i * 15, -21, 8, 18, (i - 1) * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b180c';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-10, 0, 7.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1b1116';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, 0, 7.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#111111';
      ctx.beginPath();
      ctx.arc(-12, 0, 3.4, 0, Math.PI * 2);
      ctx.arc(8, 0, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-13.5, -1.8, 1.3, 0, Math.PI * 2);
      ctx.arc(6.5, -1.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.save();
    const cx = t.x + t.width * 0.5;
    const baseY = t.y + t.height;
    const inKitchen = stageId === 'kitchen';
    const rimColor = inKitchen ? PALETTE.rimFire : PALETTE.rimWarm;
    ctx.translate(cx, baseY);
    ctx.scale(1.56, 1.62);

    // Intact Wishbone Shield bubble OR sparkling cracked-shield fracture ring!
    if (t.shield) {
      ctx.strokeStyle = PALETTE.wishbone;
      ctx.fillStyle = 'rgba(255, 224, 102, 0.2)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -t.height * 0.34, 42, t.sliding ? 26 : 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (t.shieldCrackedTimer > 0) {
      const alpha = Math.min(1, t.shieldCrackedTimer / 1.2);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#fff08a';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.ellipse(0, -32, 43, 39, 0, -0.5, Math.PI * 1.45);
      ctx.stroke();
      ctx.setLineDash([]);
      // Jagged bright fracture lightning arc on shield edge
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(28, -56);
      ctx.lineTo(36, -42);
      ctx.lineTo(29, -32);
      ctx.lineTo(41, -18);
      ctx.stroke();
      ctx.restore();
    }

    // Pumping articulated turkey legs & three-toed splayed feet
    const stride = Math.sin(t.runPhase) * (t.onGround ? 14 : 7);
    if (!t.sliding) {
      const drawLeg = (hipX, swing, back) => {
        const kneeX = hipX + swing * 0.45 + 3;
        const kneeY = -9;
        const footX = hipX + swing;
        const footY = -1;
        ctx.strokeStyle = back ? '#bd7f18' : PALETTE.beak;
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hipX, -17);
        ctx.lineTo(kneeX, kneeY);
        ctx.lineTo(footX, footY);
        // Three-toed foot
        ctx.lineTo(footX + 6, footY + 0.5);
        ctx.moveTo(footX, footY);
        ctx.lineTo(footX + 4, footY - 2.5);
        ctx.moveTo(footX, footY);
        ctx.lineTo(footX - 3, footY + 0.5);
        ctx.stroke();
      };
      drawLeg(-4, -stride, true);
      drawLeg(5, stride, false);
    }

    const crouchY = t.sliding ? 12 : 0;
    const tilt = t.sliding ? 0.14 : t.onGround ? 0.08 : (t.vy < 0 ? -0.14 : 0.12);
    ctx.translate(0, crouchY);
    ctx.rotate(tilt);

    // Sculpted 7-plume Thanksgiving tail fan with warm cream tips & quills
    const fan = t.bursting ? 1.2 : farmerState === 'corner' ? 1.15 : 1.02;
    for (let i = 0; i < 7; i += 1) {
      const ang = -Math.PI * 0.96 + i * 0.21;
      ctx.save();
      ctx.translate(-14, -26);
      ctx.rotate(ang + Math.sin(t.runPhase * 0.5 + i) * 0.05);
      const col = PALETTE.turkeyTail[i % 3];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, -18 * fan, 6.8, 19.5 * fan, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#381509';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Cream-gold banded feather tip
      ctx.fillStyle = PALETTE.turkeyTail[3];
      ctx.beginPath();
      ctx.ellipse(0, -32 * fan, 4.8, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Delicate central feather quill
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(0, -30 * fan);
      ctx.stroke();
      ctx.restore();
    }

    // Painterly shaded chestnut body with radial volume & scalloped breast feathers
    const bodyG = ctx.createRadialGradient(4, -30, 4, 0, -23, 28);
    bodyG.addColorStop(0, PALETTE.turkeyBodyLight);
    bodyG.addColorStop(0.6, PALETTE.turkeyBody);
    bodyG.addColorStop(1, '#44200e');
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.ellipse(0, -24, t.sliding ? 28 : 23.5, t.sliding ? 14 : 18.5, t.sliding ? 0.1 : -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#34160a';
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // Scalloped painterly breast feather arcs
    ctx.strokeStyle = 'rgba(255, 212, 152, 0.32)';
    ctx.lineWidth = 1.3;
    for (let row = 0; row < 2; row += 1) {
      for (let f = 0; f < 3; f += 1) {
        ctx.beginPath();
        ctx.arc(4 + f * 6 - row * 3, -24 + row * 6, 4.2, 0.3, Math.PI - 0.3);
        ctx.stroke();
      }
    }

    // Warm golden/fire rim-light hugging the turkey's leading chest & back
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(1, -24, t.sliding ? 27 : 22.5, t.sliding ? 13 : 17.5, -0.06, -0.95, 0.85);
    ctx.stroke();

    // Articulated flapping wing with layered flight feathers
    ctx.save();
    ctx.translate(-3, -25);
    ctx.rotate(Math.sin(t.wingFlap) * (t.onGround ? 0.28 : 0.78) - 0.12);
    const wingG = ctx.createLinearGradient(-12, -8, 12, 10);
    wingG.addColorStop(0, '#804322');
    wingG.addColorStop(1, '#3d1c0c');
    ctx.fillStyle = wingG;
    ctx.beginPath();
    ctx.ellipse(0, 2, 15, 9.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2d1308';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 224, 166, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 1, 13, -Math.PI * 0.82, -0.15);
    ctx.stroke();
    ctx.restore();

    // Sculpted neck, slate-blue head, gleaming beak, dangling glossy wattle
    const hx = t.sliding ? 26 : 20;
    const hy = t.sliding ? -26 : -45;
    ctx.strokeStyle = '#4e657d';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(12, -30);
    ctx.quadraticCurveTo(18, -36, hx, hy);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.turkeyHead;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(12, -30);
    ctx.quadraticCurveTo(18, -36, hx, hy);
    ctx.stroke();

    const headG = ctx.createRadialGradient(hx + 3, hy - 3, 2, hx, hy, 11.5);
    headG.addColorStop(0, '#9ebad4');
    headG.addColorStop(0.65, PALETTE.turkeyHead);
    headG.addColorStop(1, '#475c73');
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.arc(hx, hy, 10.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#283645';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Rim-light on forehead
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(hx, hy, 9.8, -1.2, 0.35);
    ctx.stroke();

    // Open squawking beak when cornered, closed determined beak otherwise
    const cornered = farmerState === 'corner';
    ctx.fillStyle = PALETTE.beak;
    ctx.strokeStyle = '#6c450d';
    ctx.lineWidth = 1.2;
    if (cornered) {
      ctx.beginPath();
      ctx.moveTo(hx + 8, hy - 4);
      ctx.lineTo(hx + 22, hy - 1.5);
      ctx.lineTo(hx + 9, hy + 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx + 9, hy + 2.5);
      ctx.lineTo(hx + 20, hy + 6.5);
      ctx.lineTo(hx + 8, hy + 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(hx + 8, hy - 3);
      ctx.lineTo(hx + 21, hy + 1);
      ctx.lineTo(hx + 8, hy + 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Glossy bouncing red wattle + snood
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(hx + 8, hy + 10.5 + Math.sin(elapsed * 16) * 1.5, 4.4, 7.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 195, 195, 0.55)';
    ctx.beginPath();
    ctx.ellipse(hx + 9.2, hy + 8.5, 1.5, 3, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Expressive glossy eye + comic sweat drops when cornered
    const eyeR = cornered ? 6.8 : 4.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(hx + 3, hy - 3, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1620';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.arc(hx + (cornered ? 3.8 : 4.6), hy - 3, cornered ? 2.4 : eyeR * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(hx + 2.2, hy - 4.8, 1.3, 0, Math.PI * 2);
    ctx.fill();

    if (cornered) {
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

  // Painterly Character Overhaul for Farmer: dynamic forward-leaning running &
  // corner-lunging silhouette, articulated bent legs & leather work boots,
  // shaded plaid flannel + contoured denim overalls, warm sunset/fire rim-light,
  // tilted woven straw hat with ribbon, sculpted face & handlebar mustache,
  // two-handed forged-iron pitchfork grip, and soft contact ground shadow.
  function drawFarmer(f, elapsed, stageId) {
    const x = f.x;
    const y = f.y;
    if (x < -160) return;
    const s = FARMER.scale || 1.5;
    const isCorner = f.state === 'corner';
    const isSearch = f.state === 'search';
    const inKitchen = stageId === 'kitchen';
    const rimColor = inKitchen ? PALETTE.rimFire : PALETTE.rimWarm;

    // Soft feathered ground contact shadow (elongated forward during sprint/lunge)
    const shGrad = ctx.createRadialGradient(x + (isCorner ? 16 : 6), y + 4, 8, x + (isCorner ? 16 : 6), y + 4, 60);
    shGrad.addColorStop(0, 'rgba(18, 10, 12, 0.52)');
    shGrad.addColorStop(0.65, 'rgba(18, 10, 12, 0.24)');
    shGrad.addColorStop(1, 'rgba(18, 10, 12, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(x + (isCorner ? 16 : 6), y + 4, isCorner ? 64 : 54, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Dynamic posture: strong forward lean in chase/corner, quizzical upright lean in search
    const lean = isCorner ? 0.32 : isSearch ? -0.07 : 0.22;
    const bob = isSearch ? 0 : Math.abs(Math.sin(f.runPhase)) * 6;
    const cycle = isSearch ? 0 : isCorner ? 1.15 : Math.sin(f.runPhase);

    // Helper for articulated bent knee leg + sculpted muddy work boot
    const drawBootedLeg = (hipX, phaseVal, isBack) => {
      const hipY = -36 - bob;
      const kneeX = hipX + phaseVal * 12 + (isSearch ? (isBack ? -3 : 4) : 7);
      const kneeY = -19 - Math.max(0, phaseVal) * 4;
      const ankleX = hipX + phaseVal * 18 + (isSearch ? (isBack ? -6 : 6) : -2);
      const ankleY = -6 - Math.max(0, -phaseVal) * 4;
      const bootRot = isSearch ? 0 : phaseVal * 0.22;

      // Denim pant leg with outline & crease shade
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#121d33';
      ctx.lineWidth = 13.5;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(ankleX, ankleY);
      ctx.stroke();

      ctx.strokeStyle = isBack ? PALETTE.farmerOverallsDark : PALETTE.farmerOveralls;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(ankleX, ankleY);
      ctx.stroke();

      // Warm rim-light along leading shin
      if (!isBack) {
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(kneeX + 4, kneeY);
        ctx.lineTo(ankleX + 4, ankleY - 2);
        ctx.stroke();
      }

      // Sculpted leather work boot with toe cap & sole
      ctx.save();
      ctx.translate(ankleX, ankleY + 2);
      ctx.rotate(bootRot);
      ctx.fillStyle = isBack ? '#24140c' : '#3d2213';
      ctx.beginPath();
      ctx.moveTo(-7, -4);
      ctx.lineTo(5, -4);
      ctx.quadraticCurveTo(14, -2, 15, 4);
      ctx.lineTo(-7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#140a06';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Boot sole & toe highlight
      ctx.fillStyle = '#180d08';
      ctx.fillRect(-7, 3, 22, 3);
      if (!isBack) {
        ctx.fillStyle = 'rgba(255, 212, 150, 0.35)';
        ctx.beginPath();
        ctx.ellipse(8, -1, 4, 1.8, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    // Draw back leg first
    drawBootedLeg(-4, -cycle, true);
    // Draw front driving leg
    drawBootedLeg(5, cycle, false);

    // Upper body pivot from hips with dynamic forward tilt
    ctx.save();
    ctx.translate(0, -34 - bob);
    ctx.rotate(lean);

    // Back arm (holding rear of pitchfork shaft or lowered in search)
    const jab = (f.gap < FARMER.warnGap ? 9 : 0) + f.lunge * (isCorner ? 18 : 13) + Math.sin(f.runPhase) * 4;
    if (!f.grabbing && !isSearch) {
      ctx.strokeStyle = '#681915';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -32);
      ctx.lineTo(-18, -18);
      ctx.lineTo(-8 + jab * 0.65, -14);
      ctx.stroke();
    }

    // Sculpted torso in shaded red plaid flannel (tapered chest + broad shoulders)
    const shirtG = ctx.createLinearGradient(-18, -42, 18, 0);
    shirtG.addColorStop(0, PALETTE.farmerShirtDark);
    shirtG.addColorStop(0.65, PALETTE.farmerShirt);
    shirtG.addColorStop(1, '#e65842');
    ctx.fillStyle = shirtG;
    ctx.beginPath();
    ctx.moveTo(-16, -40);
    ctx.quadraticCurveTo(0, -45, 17, -38);
    ctx.quadraticCurveTo(21, -20, 16, 2);
    ctx.lineTo(-15, 2);
    ctx.quadraticCurveTo(-20, -18, -16, -40);
    ctx.closePath();
    ctx.fill();

    // Subtle plaid flannel check pattern clipped to torso
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(72, 14, 14, 0.45)';
    ctx.lineWidth = 2.2;
    for (let px = -14; px <= 16; px += 8) {
      ctx.beginPath();
      ctx.moveTo(px, -45);
      ctx.lineTo(px, 4);
      ctx.stroke();
    }
    for (let py = -38; py <= -4; py += 8) {
      ctx.beginPath();
      ctx.moveTo(-20, py);
      ctx.lineTo(22, py);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#36130e';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-16, -40);
    ctx.quadraticCurveTo(0, -45, 17, -38);
    ctx.quadraticCurveTo(21, -20, 16, 2);
    ctx.lineTo(-15, 2);
    ctx.quadraticCurveTo(-20, -18, -16, -40);
    ctx.closePath();
    ctx.stroke();

    // Contoured denim overalls bib, curved waist, pocket, straps, brass buttons
    const ovG = ctx.createLinearGradient(-15, -24, 17, 4);
    ovG.addColorStop(0, PALETTE.farmerOverallsDark);
    ovG.addColorStop(0.62, PALETTE.farmerOveralls);
    ovG.addColorStop(1, '#4169a3');
    ctx.fillStyle = ovG;
    ctx.beginPath();
    ctx.moveTo(-14, -22);
    ctx.lineTo(15, -22);
    ctx.quadraticCurveTo(18, -8, 16, 4);
    ctx.lineTo(-15, 4);
    ctx.quadraticCurveTo(-17, -8, -14, -22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#14223b';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Overall shoulder straps + brass buckles + stitched chest pocket
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-12, -41, 6, 21);
    ctx.fillRect(6, -40, 6, 20);
    ctx.strokeStyle = '#14223b';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-12, -41, 6, 21);
    ctx.strokeRect(6, -40, 6, 20);

    ctx.fillStyle = '#f8d254';
    ctx.beginPath();
    ctx.arc(-9, -22, 2.8, 0, Math.PI * 2);
    ctx.arc(9, -22, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(235, 208, 140, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-6, -16, 12, 9);

    // Warm rim-light along leading chest/front shoulder contour
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(15, -38);
    ctx.quadraticCurveTo(20, -20, 16, 1);
    ctx.stroke();

    // Expressive sculpted head, rosy cheek, nose, swept handlebar mustache, angry/puzzled brows
    ctx.save();
    ctx.translate(4, -55);
    ctx.rotate(isSearch ? -0.05 : -lean * 0.35);

    const headG = ctx.createRadialGradient(4, -3, 2, 0, 0, 16);
    headG.addColorStop(0, '#f5c69e');
    headG.addColorStop(0.68, PALETTE.farmerSkin);
    headG.addColorStop(1, PALETTE.farmerSkinShade);
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 15, 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a301b';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Prominent comic nose & rosy flushed cheek
    ctx.fillStyle = '#e0936d';
    ctx.beginPath();
    ctx.ellipse(13, 0, 4.2, 3.3, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b361e';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = 'rgba(222, 88, 72, 0.35)';
    ctx.beginPath();
    ctx.ellipse(7, 3, 4.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Swept bushy handlebar mustache with volume
    ctx.fillStyle = '#5a2f15';
    ctx.beginPath();
    ctx.moveTo(-2, 6);
    ctx.quadraticCurveTo(6, 2, 16, 4);
    ctx.quadraticCurveTo(18, 9, 11, 10);
    ctx.quadraticCurveTo(4, 11, -2, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2d1408';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Expressive eye + brow
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(6.5, -4, 3.6, isSearch ? 4 : 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#181010';
    ctx.beginPath();
    ctx.arc(7.6, -4, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#381a0a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (isSearch) {
      ctx.moveTo(2, -9);
      ctx.quadraticCurveTo(7, -12, 12, -9.5);
    } else {
      ctx.moveTo(1.5, -10);
      ctx.lineTo(13, -5.5);
    }
    ctx.stroke();

    // Rim-light along cheek & jaw edge
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, -0.75, 0.55);
    ctx.stroke();

    // Tilted woven straw hat (lifted slightly above brow so fierce/puzzled eyes stay fully visible!)
    ctx.save();
    ctx.translate(-1, -15);
    ctx.rotate(isSearch ? -0.1 : -0.17);

    // Fluttering red hatband ribbon tails streaming behind hat
    const flutter = Math.sin(elapsed * 16) * 3;
    ctx.strokeStyle = PALETTE.farmerBand;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -2);
    ctx.quadraticCurveTo(-22, -4 + flutter * 0.5, -29, 1 + flutter);
    ctx.stroke();

    // Curved woven hat brim
    const brimG = ctx.createLinearGradient(-28, -4, 28, 6);
    brimG.addColorStop(0, '#aa7e2c');
    brimG.addColorStop(0.55, PALETTE.farmerHat);
    brimG.addColorStop(1, '#f4d378');
    ctx.fillStyle = brimG;
    ctx.beginPath();
    ctx.ellipse(0, 0, 29, 7.2, 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5e3f10';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Sculpted domed straw crown
    const crownG = ctx.createLinearGradient(-13, -18, 15, 0);
    crownG.addColorStop(0, '#b58833');
    crownG.addColorStop(0.55, '#e8c468');
    crownG.addColorStop(1, '#f9e294');
    ctx.fillStyle = crownG;
    ctx.beginPath();
    ctx.moveTo(-13, -1);
    ctx.quadraticCurveTo(-12, -19, 1, -19);
    ctx.quadraticCurveTo(14, -19, 15, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Woven straw cross-hatch strokes
    ctx.strokeStyle = 'rgba(128, 86, 22, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(-4, -5);
    ctx.moveTo(0, -16);
    ctx.lineTo(4, -5);
    ctx.moveTo(8, -14);
    ctx.lineTo(11, -5);
    ctx.stroke();

    // Crimson hatband
    ctx.fillStyle = PALETTE.farmerBand;
    ctx.fillRect(-13, -5.5, 28, 4.8);
    // Warm sunlit rim on hat crown
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1, -18);
    ctx.quadraticCurveTo(13, -17, 15, -3);
    ctx.stroke();
    ctx.restore(); // end hat
    ctx.restore(); // end head

    // Forged-iron pitchfork + articulated front arm gripping shaft (or lifting hat in search)
    if (f.grabbing) {
      ctx.strokeStyle = PALETTE.farmerShirt;
      ctx.lineWidth = 9.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, -30);
      ctx.lineTo(36, -12);
      ctx.moveTo(8, -22);
      ctx.lineTo(38, 0);
      ctx.stroke();
    } else if (isSearch) {
      // Lowered pitchfork held loosely in one hand while other hand lifts hat brim in puzzlement!
      ctx.strokeStyle = '#2d1a0d';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -18);
      ctx.lineTo(38, -2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.woodLight;
      ctx.lineWidth = 4.5;
      ctx.stroke();

      const px = 38;
      const py = -2;
      ctx.strokeStyle = '#1b1b26';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(px, py - 9);
      ctx.lineTo(px, py + 9);
      ctx.moveTo(px, py - 9);
      ctx.lineTo(px + 18, py - 5);
      ctx.moveTo(px, py);
      ctx.lineTo(px + 20, py + 4);
      ctx.moveTo(px, py + 9);
      ctx.lineTo(px + 18, py + 13);
      ctx.stroke();
      ctx.strokeStyle = '#ebf3fa';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Front arm curved outward to front edge of straw hat brim (keeps face & mustache 100% clear!)
      ctx.strokeStyle = '#381510';
      ctx.lineWidth = 11.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(8, -32);
      ctx.lineTo(25, -42);
      ctx.lineTo(23, -64);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.farmerShirt;
      ctx.lineWidth = 8.5;
      ctx.stroke();
      ctx.fillStyle = PALETTE.farmerSkin;
      ctx.strokeStyle = '#5a301b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(23, -65, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Dynamic angled two-handed thrusting pitchfork!
      const sx0 = -16 + jab;
      const sy0 = -16;
      const sx1 = 46 + jab;
      const sy1 = -32;

      ctx.strokeStyle = '#2d1a0d';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx0, sy0);
      ctx.lineTo(sx1, sy1);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.woodLight;
      ctx.lineWidth = 4.6;
      ctx.stroke();

      // Forged steel 3-tine fork head with beveled shine
      ctx.strokeStyle = '#181822';
      ctx.lineWidth = 5.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(sx1, sy1 - 11);
      ctx.lineTo(sx1, sy1 + 11);
      ctx.moveTo(sx1, sy1 - 11);
      ctx.lineTo(sx1 + 21, sy1 - 15);
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx1 + 23, sy1 - 4);
      ctx.moveTo(sx1, sy1 + 11);
      ctx.lineTo(sx1 + 21, sy1 + 7);
      ctx.stroke();
      ctx.strokeStyle = '#eef6ff';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Front bent arm + hand firmly gripping the pitchfork handle
      const handX = 18 + jab * 0.88;
      const handY = -24;
      ctx.strokeStyle = '#381510';
      ctx.lineWidth = 11.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(2, -32);
      ctx.lineTo(-1, -18);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.farmerShirt;
      ctx.lineWidth = 8.5;
      ctx.stroke();

      // Front & rear gripping hands
      ctx.fillStyle = PALETTE.farmerSkin;
      ctx.strokeStyle = '#5a301b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(handX, handY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-6 + jab * 0.72, -18, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore(); // end upper-body lean pivot

    // Crisp state indicator icons floating cleanly upright above farmer's hat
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
      ctx.font = `900 44px ${FONT}`;
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = '#24150a';
      ctx.strokeText('?', 4, -142);
      ctx.fillStyle = PALETTE.wishbone;
      ctx.fillText('?', 4, -142);
    }
    if (isCorner) {
      ctx.font = `900 44px ${FONT}`;
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = '#290808';
      ctx.strokeText('!', 22, -138);
      ctx.fillStyle = '#ff4242';
      ctx.fillText('!', 22, -138);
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

    const stageId = sceneStage(state, screen);
    drawSkyAndParallax(state, stageId);
    drawGroundAndGate(state, stageId);

    // Layer order: upper climbable tables/racks first -> ovens -> other obstacles & pickups
    for (let i = 0; i < state.entities.length; i += 1) {
      const e = state.entities[i];
      if (e.active && (e.kind === KIND.TABLE_PLATFORM || e.kind === KIND.RACK_PLATFORM)) {
        drawEntity(e, state.elapsed, stageId);
      }
    }
    for (let i = 0; i < state.entities.length; i += 1) {
      const e = state.entities[i];
      if (e.active && e.kind === KIND.OVEN) drawEntity(e, state.elapsed, stageId);
    }
    for (let i = 0; i < state.entities.length; i += 1) {
      const e = state.entities[i];
      if (
        e.active
        && e.kind !== KIND.OVEN
        && e.kind !== KIND.TABLE_PLATFORM
        && e.kind !== KIND.RACK_PLATFORM
      ) {
        drawEntity(e, state.elapsed, stageId);
      }
    }

    drawFarmer(state.farmer, state.elapsed, stageId);
    drawTurkey(state.turkey, state.elapsed, state.farmer.state, stageId);
    drawParticles(ctx, state.particles);
    drawSpeedLines(ctx, state);

    if (state.flash > 0) {
      ctx.fillStyle = state.flashKind === 1
        ? `rgba(255, 224, 102, ${(state.flash * 0.9).toFixed(2)})`
        : `rgba(220, 38, 38, ${(state.flash * 0.85).toFixed(2)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    drawPopups(ctx, state);
    drawCallout(ctx, state);

    if (screen === SCREEN_TITLE) {
      drawBanner(
        ctx,
        'TURKEY RUN',
        [
          { text: 'THE GREAT ESCAPE — Farmyard · Barn · Kitchen · Forest Gate!', color: '#ffe2aa', font: `800 19px ${FONT}` },
          { text: 'Jump: Space/↑  ·  Slide/Drop: ↓/S  ·  Hide: ↓ near hay  ·  Burst: Shift', color: PALETTE.muted, font: `600 15px ${FONT}` },
        ],
        'Press Space or click to run',
        { y: 12, height: 150, width: 850 },
      );
      drawCompactHudStrip(ctx, state, best, 'FARMYARD');
    } else if (screen === SCREEN_OVER) {
      const bestScore = Math.max(HOUSE_RECORD.score, (best && best.score) || 0, state.score || 0);
      if (state.outcome === OUTCOME_ESCAPED) {
        drawBanner(
          ctx,
          'ESCAPED!',
          [
            {
              text: `Forest Gate Reached!   Score ${formatNumber(state.score)}   ·   Golden Feathers ${state.goldenFeathers}/${GOLDEN_FEATHER_TOTAL}   ·   Best ${formatNumber(bestScore)}`,
              color: PALETTE.wishbone,
              font: `800 18px ${FONT}`,
            },
            {
              text: `Distance 1000m  ·  Close Calls ${state.closeCallCount || 0}  ·  Escape +1000  ·  Lives +${state.livesBonus}`,
              color: PALETTE.text,
              font: `600 16px ${FONT}`,
            },
          ],
          'Press Space or click to run again',
          { y: 12, height: 150, width: 870, titleColor: '#fff7c4', border: PALETTE.wishbone },
        );
        // Large 112x112 (>=100x100) S-Rank Medal + FEAST MODE UNLOCKED showcase!
        drawRankMedal(ctx, 1056, 266, state.rank || 'S', state.feastModeUnlocked, state.elapsed);
        drawCompactHudStrip(ctx, state, best, 'FOREST GATE');
      } else {
        drawBanner(
          ctx,
          'CAUGHT!',
          [
            { text: 'The farmer grabbed you — Thanksgiving dinner awaits!', color: '#ffd0c7', font: `800 19px ${FONT}` },
            { text: `Distance ${Math.floor(state.distance)} / ${GOAL_METERS} m   ·   Score ${formatNumber(state.score)}   ·   Best ${formatNumber(bestScore)}`, color: PALETTE.text, font: `600 16px ${FONT}` },
          ],
          'Press Space or click to try again',
          { y: 12, height: 150, width: 850, titleColor: '#ff968a', border: PALETTE.danger },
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
            { text: 'Jump: Space/↑  ·  Slide/Drop: ↓/S  ·  Hide: ↓ near hay  ·  Burst: Shift', color: PALETTE.muted, font: `600 15px ${FONT}` },
          ],
          'Press P or Space to resume',
          { y: 224, height: 150, width: 760 },
        );
      }
    }

    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
