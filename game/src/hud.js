// Heads-up display: score, speed, named stage progress (FARMYARD / BARN / KITCHEN),
// 3 heart lives + wishbone shield badge, thick FARMER proximity alarm bar,
// BURST gauge, haystack HIDE prompt, and compact non-overlapping Title/End bar.
import { FARMER, FIELD, FONT, GOAL_METERS, LIVES, PALETTE, PX_PER_METER, TURKEY } from './config.js';
import { stageFor } from './stages.js';
import { canHide } from './hide.js';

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
  ctx.bezierCurveTo(-size * 0.56, -size * 0.24, -size * 0.96, size * 0.34, 0, size);
  ctx.bezierCurveTo(size * 0.96, size * 0.34, size * 0.56, -size * 0.24, 0, size * 0.34);
  ctx.closePath();
  ctx.fillStyle = active ? PALETTE.heart : PALETTE.heartEmpty;
  ctx.fill();
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = active ? '#ffb0b6' : '#655163';
  ctx.stroke();

  if (active) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.26, size * 0.25, size * 0.14, size * 0.09, -0.48, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHudCard(ctx, x, y, w, h, borderColor, bgAlpha) {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = `rgba(20, 14, 28, ${bgAlpha == null ? 0.78 : bgAlpha})`;
  ctx.fill();
  ctx.lineWidth = borderColor ? 2.2 : 1.5;
  ctx.strokeStyle = borderColor || 'rgba(232, 178, 96, 0.52)';
  ctx.stroke();
}

export function drawStagePill(ctx, state) {
  const stage = stageFor(state.distance);
  const cx = FIELD.width * 0.5;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 15px ${FONT}`;
  ctx.fillStyle = stage.kitchen ? '#ff9638' : PALETTE.accent;
  ctx.fillText(`${stage.name}  ·  STAGE ${state.level}`, cx, 32);
  ctx.restore();
}

export function drawHidePrompt(ctx, state) {
  if (!state || !state.turkey || !canHide(state.turkey, state.entities)) return;
  const w = 350;
  const h = 42;
  const x = (FIELD.width - w) * 0.5;
  const y = FIELD.groundY - 172;
  const pulse = 0.8 + 0.2 * Math.sin(state.elapsed * 6.5);
  ctx.save();
  ctx.globalAlpha = pulse;
  drawHudCard(ctx, x, y, w, h, PALETTE.wishbone, 0.88);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 19px ${FONT}`;
  ctx.fillStyle = PALETTE.wishbone;
  ctx.fillText('HIDE!  [↓]  dive into haystack', x + w * 0.5, y + h * 0.5 + 1);
  ctx.restore();
}

export function drawCompactHudStrip(ctx, state, best, stageOverride) {
  // Single crisp bottom bar used on Title and End screens so nothing ever
  // collides with or bleeds behind the top banner.
  const stage = stageFor(state.distance);
  const stageText = stageOverride || stage.name;
  const dist = Math.floor(state.distance);
  const hearts = '♥'.repeat(Math.max(0, state.lives)) + '♡'.repeat(Math.max(0, LIVES - state.lives));
  const bestLabel = best && best.score > 0 ? `BEST ${best.score}` : `BEST ${best ? best.dist : 0}m`;

  const w = 780;
  const h = 48;
  const x = (FIELD.width - w) * 0.5;
  const y = 652;
  ctx.save();
  drawHudCard(ctx, x, y, w, h, PALETTE.panelBorder, 0.86);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(
    `SCORE ${state.score}   ·   ${dist} / ${GOAL_METERS} m   ·   ${stageText}   ·   ${hearts}   ·   ${bestLabel}`,
    FIELD.width * 0.5,
    y + h * 0.5 + 1,
  );
  ctx.restore();
}

export function drawHud(ctx, state, muted) {
  ctx.save();
  ctx.textBaseline = 'middle';

  // Top-left card: SCORE & SPEED
  drawHudCard(ctx, 20, 14, 252, 56);
  ctx.textAlign = 'left';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SCORE', 36, 30);
  ctx.font = `900 24px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(String(state.score), 36, 52);

  const kmh = Math.round((state.speed / PX_PER_METER) * 3.6);
  ctx.textAlign = 'right';
  ctx.font = `800 12px ${FONT}`;
  ctx.fillStyle = state.turkey.bursting ? PALETTE.accent : PALETTE.muted;
  ctx.fillText(state.turkey.bursting ? 'BURST!' : 'SPEED', 256, 30);
  ctx.font = `800 20px ${FONT}`;
  ctx.fillStyle = state.turkey.bursting ? PALETTE.wishbone : '#e0eaf7';
  ctx.fillText(`${kmh} km/h`, 256, 52);

  // Top-center card: Distance progress & named STAGE
  const cx = FIELD.width * 0.5;
  const stage = stageFor(state.distance);
  drawHudCard(ctx, cx - 224, 14, 448, 56, stage.kitchen ? '#ff8b30' : null);

  const dist = Math.floor(state.distance);
  const progress = Math.min(1, state.distance / GOAL_METERS);
  const stageText = state.outcome === 2 ? 'FOREST GATE' : `${stage.name} · FOREST GATE`;

  ctx.textAlign = 'left';
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${dist} / ${GOAL_METERS} m`, cx - 204, 32);

  ctx.textAlign = 'right';
  ctx.font = `900 15px ${FONT}`;
  ctx.fillStyle = stage.kitchen ? '#ff9d3b' : PALETTE.accent;
  ctx.fillText(stageText, cx + 204, 32);

  const barX = cx - 204;
  const barY = 50;
  const barW = 408;
  roundRect(ctx, barX, barY, barW, 10, 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fill();
  if (progress > 0) {
    roundRect(ctx, barX, barY, Math.max(10, barW * progress), 10, 5);
    ctx.fillStyle = stage.kitchen ? '#ff8524' : PALETTE.accent;
    ctx.fill();
  }
  // Tiny evergreen forest marker at the goal end of the bar.
  ctx.fillStyle = '#63cf66';
  ctx.beginPath();
  ctx.moveTo(barX + barW - 4, barY - 4);
  ctx.lineTo(barX + barW - 11, barY + 7);
  ctx.lineTo(barX + barW + 3, barY + 7);
  ctx.closePath();
  ctx.fill();

  // Top-right card: LIVES + Wishbone Shield
  drawHudCard(ctx, FIELD.width - 272, 14, 252, 56);
  ctx.textAlign = 'left';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('LIVES', FIELD.width - 254, 42);
  for (let i = 0; i < LIVES; i += 1) {
    drawHeartIcon(ctx, FIELD.width - 180 + i * 36, 29, 23, i < state.lives);
  }
  if (state.turkey.shield) {
    roundRect(ctx, FIELD.width - 78, 26, 46, 32, 8);
    ctx.fillStyle = 'rgba(255, 224, 102, 0.28)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.wishbone;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.lineWidth = 3;
    ctx.moveTo(FIELD.width - 55, 32);
    ctx.lineTo(FIELD.width - 55, 40);
    ctx.lineTo(FIELD.width - 64, 52);
    ctx.moveTo(FIELD.width - 55, 40);
    ctx.lineTo(FIELD.width - 46, 52);
    ctx.stroke();
  }

  // Row 2 left: FARMER proximity alarm bar (bright red in corner / < dangerGap)
  const gap = state.farmer.gap;
  const cornered = state.farmer.state === 'corner';
  const danger = cornered || gap < FARMER.dangerGap;
  const warn = !danger && gap < FARMER.warnGap;
  const alertBorder = danger ? PALETTE.danger : warn ? '#f59f3d' : null;
  drawHudCard(ctx, 20, 78, 252, 46, alertBorder, danger ? 0.88 : 0.78);

  ctx.textAlign = 'left';
  ctx.font = `900 14px ${FONT}`;
  ctx.fillStyle = danger ? '#ff6464' : warn ? '#f7b448' : PALETTE.text;
  ctx.fillText('FARMER', 34, 93);

  ctx.textAlign = 'right';
  const statusTag = cornered
    ? 'CORNERED!'
    : danger
      ? 'RIGHT BEHIND!'
      : warn
        ? 'CLOSING IN!'
        : `${Math.round(gap)}m GAP`;
  ctx.fillStyle = danger ? '#ffe3e3' : warn ? '#ffd384' : PALETTE.text;
  ctx.fillText(statusTag, 256, 93);

  const fBarX = 34;
  const fBarY = 107;
  const fBarW = 222;
  roundRect(ctx, fBarX, fBarY, fBarW, 12, 6);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fill();
  const closeness = Math.max(0.08, Math.min(1, 1 - gap / FARMER.maxGap));
  roundRect(ctx, fBarX, fBarY, fBarW * closeness, 12, 6);
  ctx.fillStyle = danger ? '#ff3838' : warn ? '#f59f3d' : PALETTE.safe;
  ctx.fill();

  // Row 2 right: BURST meter
  const burstFrac = Math.max(0, Math.min(1, state.turkey.burst / TURKEY.burstMax));
  drawHudCard(ctx, FIELD.width - 272, 78, 252, 46, state.turkey.bursting ? PALETTE.wishbone : null);
  ctx.textAlign = 'left';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillStyle = state.turkey.bursting ? PALETTE.wishbone : PALETTE.text;
  ctx.fillText('BURST [SHIFT]', FIELD.width - 256, 93);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${Math.round(state.turkey.burst)}%`, FIELD.width - 34, 93);

  const bBarX = FIELD.width - 256;
  const bBarY = 107;
  const bBarW = 222;
  roundRect(ctx, bBarX, bBarY, bBarW, 12, 6);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fill();
  if (burstFrac > 0) {
    roundRect(ctx, bBarX, bBarY, Math.max(8, bBarW * burstFrac), 12, 6);
    ctx.fillStyle = state.turkey.bursting ? PALETTE.wishbone : '#f59b32';
    ctx.fill();
  }

  // Haystack hide prompt (active whenever a haystack is within hiding range)
  drawHidePrompt(ctx, state);

  // Compact control hint directly beneath the center distance pill
  ctx.textAlign = 'center';
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = 'rgba(250, 243, 230, 0.78)';
  ctx.fillText(`P: Pause   ·   M: ${muted ? 'Muted' : 'Sound On'}`, cx, 84);
  ctx.restore();
}
