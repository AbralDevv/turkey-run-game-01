// Thumbnail-friendly 256x144 HUD: enlarged 1.5-1.8x core fonts for instant
// glance readability, 4-stage route strip (FARM — BARN — KITCHEN — GATE),
// Golden Feathers 3/3 counter, 3 bold hearts + intact or sparkling cracked
// Wishbone Shield badge, thick red FARMER proximity alarm bar, BURST gauge,
// haystack HIDE prompt, and BEST 14,820 · S-RANK · 3 STAGES cover/end strips.
import {
  FARMER, FIELD, FONT, GOAL_METERS, GOLDEN_FEATHER_TOTAL, HOUSE_RECORD,
  LIVES, PALETTE, TURKEY,
} from './config.js';
import { stageFor, stageIndex } from './stages.js';
import { canHide } from './hide.js';

const ROUTE_NODES = ['FARM', 'BARN', 'KITCHEN', 'GATE'];

export function formatNumber(n) {
  const num = Math.max(0, Math.round(Number(n) || 0));
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r || 0, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawHeartIcon(ctx, cx, topY, size, active) {
  ctx.save();
  ctx.translate(cx, topY);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.34);
  ctx.bezierCurveTo(-size * 0.58, -size * 0.24, -size * 0.98, size * 0.34, 0, size);
  ctx.bezierCurveTo(size * 0.98, size * 0.34, size * 0.58, -size * 0.24, 0, size * 0.34);
  ctx.closePath();
  ctx.fillStyle = active ? PALETTE.heart : '#2b1e29';
  ctx.fill();
  ctx.lineWidth = active ? 2.5 : 2.2;
  ctx.strokeStyle = active ? '#ffc2c7' : '#7a5d76';
  ctx.stroke();

  if (active) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.27, size * 0.25, size * 0.16, size * 0.1, -0.48, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Subtle dark fracture slash on lost heart so 2/3 lives reads unmistakably at 256x144
    ctx.strokeStyle = '#9a6e86';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-size * 0.14, size * 0.24);
    ctx.lineTo(size * 0.1, size * 0.52);
    ctx.lineTo(-size * 0.06, size * 0.76);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGoldenFeatherMini(ctx, cx, cy, size, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.42);
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.92, size * 0.42, 0, 0, Math.PI * 2);
  ctx.fillStyle = filled ? '#ffd84d' : 'rgba(130, 108, 86, 0.36)';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = filled ? '#fff8c2' : 'rgba(200, 175, 130, 0.4)';
  ctx.stroke();
  if (filled) {
    ctx.strokeStyle = '#fff9d4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-size * 0.9, 0);
    ctx.lineTo(size * 0.8, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWishboneShieldBadge(ctx, x, y, w, h, intact, cracked, elapsed) {
  if (!intact && !cracked) return;
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const shimmer = 0.78 + 0.22 * Math.sin((elapsed || 0) * 14);

  ctx.save();
  if (cracked) {
    // Radiant cracked-shield glow so the narrow escape sparkles at 256x144
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.85);
    glow.addColorStop(0, `rgba(255, 240, 130, ${(0.72 * shimmer).toFixed(2)})`);
    glow.addColorStop(0.55, 'rgba(255, 152, 48, 0.34)');
    glow.addColorStop(1, 'rgba(255, 110, 30, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = cracked ? 'rgba(92, 42, 16, 0.92)' : 'rgba(255, 224, 102, 0.28)';
  ctx.fill();
  ctx.lineWidth = cracked ? 2.8 : 2.2;
  ctx.strokeStyle = cracked ? '#fff288' : PALETTE.wishbone;
  ctx.stroke();

  // Golden Wishbone silhouette (split slightly apart when cracked!)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (cracked) {
    // Left half shifted left
    ctx.strokeStyle = '#ffe56b';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(cx - 2, y + 7);
    ctx.lineTo(cx - 3, y + 18);
    ctx.lineTo(cx - 14, y + h - 8);
    ctx.stroke();

    // Right half shifted right & slightly tilted
    ctx.beginPath();
    ctx.moveTo(cx + 3, y + 8);
    ctx.lineTo(cx + 4, y + 19);
    ctx.lineTo(cx + 15, y + h - 9);
    ctx.stroke();

    // Bright jagged fracture lightning crack down the center
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + 1, y + 5);
    ctx.lineTo(cx - 5, y + 15);
    ctx.lineTo(cx + 5, y + 24);
    ctx.lineTo(cx - 4, y + h - 6);
    ctx.stroke();

    // Four crisp sparkling shard glints around the cracked shield
    const sparks = [
      [x + 6, y + 7, 4.5],
      [x + w - 5, y + 9, 5],
      [x + 7, y + h - 7, 4],
      [x + w - 6, y + h - 6, 4.5],
    ];
    ctx.fillStyle = '#fffbe0';
    for (let s = 0; s < sparks.length; s += 1) {
      const [sx, sy, sr] = sparks[s];
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr);
      ctx.lineTo(sx + sr * 0.32, sy - sr * 0.32);
      ctx.lineTo(sx + sr, sy);
      ctx.lineTo(sx + sr * 0.32, sy + sr * 0.32);
      ctx.lineTo(sx, sy + sr);
      ctx.lineTo(sx - sr * 0.32, sy + sr * 0.32);
      ctx.lineTo(sx - sr, sy);
      ctx.lineTo(sx - sr * 0.32, sy - sr * 0.32);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = PALETTE.wishbone;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx, y + 8);
    ctx.lineTo(cx, y + 19);
    ctx.lineTo(cx - 12, y + h - 8);
    ctx.moveTo(cx, y + 19);
    ctx.lineTo(cx + 12, y + h - 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHudCard(ctx, x, y, w, h, borderColor, bgAlpha) {
  roundRect(ctx, x, y, w, h, 13);
  ctx.fillStyle = `rgba(18, 12, 26, ${bgAlpha == null ? 0.84 : bgAlpha})`;
  ctx.fill();
  ctx.lineWidth = borderColor ? 2.8 : 1.8;
  ctx.strokeStyle = borderColor || 'rgba(236, 182, 98, 0.58)';
  ctx.stroke();
}

// 4-stage visual route strip: FARM ●── BARN ●── KITCHEN ◉── GATE
export function drawStageProgressStrip(ctx, x, y, w, state, stageOverride) {
  const activeIdx = stageOverride === 'FOREST GATE' || state.outcome === 2
    ? 3
    : stageIndex(state.distance);
  const progress = Math.max(0, Math.min(1, state.distance / GOAL_METERS));
  const nodeXs = [x + 30, x + w * 0.36, x + w * 0.68, x + w - 30];
  const trackY = y;

  ctx.save();
  // Background rail between nodes
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(nodeXs[0], trackY);
  ctx.lineTo(nodeXs[3], trackY);
  ctx.stroke();

  // Filled golden-orange progress rail
  const fillEnd = nodeXs[0] + (nodeXs[3] - nodeXs[0]) * progress;
  const railGrad = ctx.createLinearGradient(nodeXs[0], trackY, nodeXs[3], trackY);
  railGrad.addColorStop(0, '#f8c84a');
  railGrad.addColorStop(0.65, '#ff8e2b');
  railGrad.addColorStop(1, '#63df74');
  ctx.strokeStyle = railGrad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(nodeXs[0], trackY);
  ctx.lineTo(fillEnd, trackY);
  ctx.stroke();

  // Stage nodes + enlarged bold labels
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < ROUTE_NODES.length; i += 1) {
    const nx = nodeXs[i];
    const done = i < activeIdx;
    const current = i === activeIdx;

    if (current) {
      ctx.fillStyle = i === 2 ? 'rgba(255, 128, 36, 0.38)' : 'rgba(255, 224, 102, 0.38)';
      ctx.beginPath();
      ctx.arc(nx, trackY, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(nx, trackY, current ? 7.2 : 5.6, 0, Math.PI * 2);
    ctx.fillStyle = current
      ? (i === 2 ? '#ff8b2b' : i === 3 ? '#6ae078' : '#ffe466')
      : done
        ? '#f5bf3c'
        : '#352742';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = current ? '#ffffff' : done ? '#fff2b0' : 'rgba(230, 210, 185, 0.55)';
    ctx.stroke();

    ctx.font = current ? `900 17px ${FONT}` : `800 15px ${FONT}`;
    ctx.fillStyle = current
      ? (i === 2 ? '#ffb052' : i === 3 ? '#92f59d' : '#fff28f')
      : done
        ? '#f2d9a8'
        : 'rgba(218, 200, 182, 0.65)';
    ctx.fillText(ROUTE_NODES[i], nx, trackY + 20);
  }
  ctx.restore();
}

export function drawStagePill(ctx, state) {
  const stage = stageFor(state.distance);
  const cx = FIELD.width * 0.5;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 19px ${FONT}`;
  ctx.fillStyle = stage.kitchen ? '#ff9d3b' : PALETTE.accent;
  ctx.fillText(`${stage.name}  ·  STAGE ${state.level}`, cx, 32);
  ctx.restore();
}

export function drawHidePrompt(ctx, state) {
  if (!state || !state.turkey || !canHide(state.turkey, state.entities)) return;
  const w = 390;
  const h = 48;
  const x = (FIELD.width - w) * 0.5;
  const y = FIELD.groundY - 178;
  const pulse = 0.82 + 0.18 * Math.sin(state.elapsed * 6.5);
  ctx.save();
  ctx.globalAlpha = pulse;
  drawHudCard(ctx, x, y, w, h, PALETTE.wishbone, 0.9);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 22px ${FONT}`;
  ctx.fillStyle = PALETTE.wishbone;
  ctx.fillText('HIDE!  [↓]  dive into haystack', x + w * 0.5, y + h * 0.5 + 1);
  ctx.restore();
}

export function drawCompactHudStrip(ctx, state, best, stageOverride) {
  // High-contrast bottom strip on Title and End screens: ALWAYS displays the
  // BEST 14,820 · S-RANK · 3 STAGES record benchmark (or higher player record)
  // in large 256x144-readable type, never showing a weak "0".
  const bestScore = Math.max(HOUSE_RECORD.score, (best && best.score) || 0, state.score || 0);
  const bestRank = (best && best.rank) || HOUSE_RECORD.rank;
  const isEnd = stageOverride === 'FOREST GATE' || state.outcome === 2;
  const feathers = Math.min(GOLDEN_FEATHER_TOTAL, state.goldenFeathers || 0);

  const w = 1040;
  const h = 58;
  const x = (FIELD.width - w) * 0.5;
  const y = 646;

  ctx.save();
  drawHudCard(ctx, x, y, w, h, isEnd ? PALETTE.wishbone : PALETTE.panelBorder, 0.9);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  const summary = isEnd
    ? `SCORE ${formatNumber(state.score)}   ·   FEATHERS ${feathers}/${GOLDEN_FEATHER_TOTAL}   ·   BEST ${formatNumber(bestScore)} · ${bestRank}-RANK · ${HOUSE_RECORD.stages} STAGES`
    : `FARM — BARN — KITCHEN — GATE   ·   BEST ${formatNumber(bestScore)} · ${bestRank}-RANK · ${HOUSE_RECORD.stages} STAGES`;

  ctx.font = `900 24px ${FONT}`;
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(12, 6, 14, 0.85)';
  ctx.strokeText(summary, FIELD.width * 0.5, y + h * 0.5 + 1);
  ctx.fillStyle = isEnd ? '#fff7cc' : PALETTE.text;
  ctx.fillText(summary, FIELD.width * 0.5, y + h * 0.5 + 1);
  ctx.restore();
}

export function drawHud(ctx, state, muted) {
  ctx.save();
  ctx.textBaseline = 'middle';

  // Top-left card: Enlarged 1.6x SCORE (38px!) + Golden Feathers 3/3 badge
  drawHudCard(ctx, 18, 12, 304, 68);
  ctx.textAlign = 'left';
  ctx.font = `800 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SCORE', 34, 29);
  ctx.font = `900 38px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(formatNumber(state.score), 34, 57);

  // Golden Feathers counter (X/3) on right side of top-left card
  const gf = Math.min(GOLDEN_FEATHER_TOTAL, state.goldenFeathers || 0);
  ctx.textAlign = 'right';
  ctx.font = `900 14px ${FONT}`;
  ctx.fillStyle = '#ffe266';
  ctx.fillText('FEATHERS', 306, 28);
  drawGoldenFeatherMini(ctx, 240, 56, 11, gf > 0);
  ctx.font = `900 26px ${FONT}`;
  ctx.fillStyle = gf >= GOLDEN_FEATHER_TOTAL ? '#fff699' : '#ffd84d';
  ctx.fillText(`${gf}/${GOLDEN_FEATHER_TOTAL}`, 306, 56);

  // Top-center card: Enlarged Distance + 4-stage route strip (FARM — BARN — KITCHEN — GATE)
  const cx = FIELD.width * 0.5;
  const stage = stageFor(state.distance);
  const centerW = 556;
  drawHudCard(ctx, cx - centerW * 0.5, 12, centerW, 82, stage.kitchen ? '#ff8b30' : '#f2bd52');

  const dist = Math.floor(state.distance);
  ctx.textAlign = 'left';
  ctx.font = `900 26px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${dist} / ${GOAL_METERS} m`, cx - centerW * 0.5 + 22, 33);

  ctx.textAlign = 'right';
  ctx.font = `900 22px ${FONT}`;
  ctx.fillStyle = stage.kitchen ? '#ff9d3b' : stage.id === 'barn' ? '#ffd562' : PALETTE.accent;
  ctx.fillText(`${stage.name} · STAGE ${state.level}`, cx + centerW * 0.5 - 22, 33);

  drawStageProgressStrip(ctx, cx - centerW * 0.5 + 22, 58, centerW - 44, state);

  // Top-right card: Enlarged 1.5x HEARTS + Intact or Cracked Wishbone Shield badge
  const cracked = !state.turkey.shield && state.turkey.shieldCrackedTimer > 0;
  const shieldVisible = state.turkey.shield || cracked;
  drawHudCard(
    ctx,
    FIELD.width - 322,
    12,
    304,
    68,
    cracked ? '#ffe566' : state.lives <= 2 ? '#ff6969' : null,
  );
  ctx.textAlign = 'left';
  ctx.font = `800 15px ${FONT}`;
  ctx.fillStyle = state.lives <= 2 ? '#ffb0b0' : PALETTE.muted;
  ctx.fillText(`LIVES ${state.lives}/${LIVES}`, FIELD.width - 304, 28);

  const heartStartX = shieldVisible ? FIELD.width - 284 : FIELD.width - 252;
  for (let i = 0; i < LIVES; i += 1) {
    drawHeartIcon(ctx, heartStartX + i * 48, 39, 30, i < state.lives);
  }
  if (shieldVisible) {
    drawWishboneShieldBadge(
      ctx,
      FIELD.width - 88,
      20,
      56,
      52,
      state.turkey.shield,
      cracked,
      state.elapsed,
    );
  }

  // Row 2 left: Bold FARMER proximity alarm bar (enlarged 20px font + thick 15px bar)
  const gap = state.farmer.gap;
  const cornered = state.farmer.state === 'corner';
  const searching = state.farmer.state === 'search';
  const danger = cornered || (!searching && gap < FARMER.dangerGap);
  const warn = !danger && (searching || gap < FARMER.warnGap);
  const alertBorder = danger ? PALETTE.danger : warn ? '#f59f3d' : null;
  drawHudCard(ctx, 18, 86, 304, 52, alertBorder, danger ? 0.92 : 0.84);

  ctx.textAlign = 'left';
  ctx.font = `900 20px ${FONT}`;
  ctx.fillStyle = danger ? '#ff6464' : warn ? '#ffc254' : PALETTE.text;
  ctx.fillText('FARMER', 34, 105);

  ctx.textAlign = 'right';
  const statusTag = cornered
    ? 'CORNERED!'
    : searching
      ? 'SEARCHING?'
      : danger
        ? 'CLOSE!'
        : warn
          ? 'CLOSING!'
          : `${Math.round(gap)}m GAP`;
  ctx.fillStyle = danger ? '#ffe5e5' : warn ? '#ffe09e' : PALETTE.text;
  ctx.fillText(statusTag, 306, 105);

  const fBarX = 34;
  const fBarY = 120;
  const fBarW = 272;
  roundRect(ctx, fBarX, fBarY, fBarW, 12, 6);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fill();
  const closeness = Math.max(0.08, Math.min(1, 1 - gap / FARMER.maxGap));
  roundRect(ctx, fBarX, fBarY, fBarW * closeness, 12, 6);
  ctx.fillStyle = danger ? '#ff3838' : warn ? '#f59f3d' : PALETTE.safe;
  ctx.fill();

  // Row 2 right: Enlarged BURST meter (20px font + thick bar)
  const burstFrac = Math.max(0, Math.min(1, state.turkey.burst / TURKEY.burstMax));
  drawHudCard(ctx, FIELD.width - 322, 86, 304, 52, state.turkey.bursting ? PALETTE.wishbone : null);
  ctx.textAlign = 'left';
  ctx.font = `900 19px ${FONT}`;
  ctx.fillStyle = state.turkey.bursting ? PALETTE.wishbone : PALETTE.text;
  ctx.fillText('BURST [SHIFT]', FIELD.width - 306, 105);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe59c';
  ctx.fillText(`${Math.round(state.turkey.burst)}%`, FIELD.width - 34, 105);

  const bBarX = FIELD.width - 306;
  const bBarY = 120;
  const bBarW = 272;
  roundRect(ctx, bBarX, bBarY, bBarW, 12, 6);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fill();
  if (burstFrac > 0) {
    roundRect(ctx, bBarX, bBarY, Math.max(10, bBarW * burstFrac), 12, 6);
    ctx.fillStyle = state.turkey.bursting ? PALETTE.wishbone : '#f59b32';
    ctx.fill();
  }

  // Haystack hide prompt whenever near a haystack on the ground
  drawHidePrompt(ctx, state);

  // Subtle utility hint cleanly centered below the 4-stage center card
  ctx.textAlign = 'center';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = 'rgba(250, 243, 230, 0.8)';
  ctx.fillText(`P: Pause  ·  M: ${muted ? 'Muted' : 'Sound On'}`, cx, 105);
  ctx.restore();
}
