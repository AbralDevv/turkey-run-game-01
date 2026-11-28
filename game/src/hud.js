// Heads-up display: score, distance progress to the forest gate, 3 heart lives +
// shield, FARMER proximity danger meter (thick, turns red under 2m), speed burst
// meter, named STAGE pill (FARMYARD / BARN / KITCHEN), HIDE prompt, mute/pause badges.
import { FARMER, FIELD, FONT, GOAL_METERS, LIVES, PALETTE, PX_PER_METER, TURKEY } from './config.js';
import { stageFor } from './stages.js';
import { canHide } from './hide.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size * 0.55, -size * 0.25, -size * 0.95, size * 0.35, 0, size);
  ctx.bezierCurveTo(size * 0.95, size * 0.35, size * 0.55, -size * 0.25, 0, size * 0.35);
  ctx.closePath();
  ctx.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = filled ? '#ff9ea6' : '#655163';
  ctx.stroke();
  if (filled) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.26, size * 0.24, size * 0.14, size * 0.09, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPill(ctx, x, y, w, h, border) {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(22, 16, 30, 0.72)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = border || 'rgba(232, 178, 96, 0.45)';
  ctx.stroke();
}

export function drawStagePill(ctx, state) {
  const stage = stageFor(state.distance);
  const cx = FIELD.width / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 15px ${FONT}`;
  ctx.fillStyle = stage.kitchen ? PALETTE.kitchenGlow : PALETTE.accent;
  ctx.fillText(`${stage.name}  ·  STAGE ${state.level}`, cx, 34);
  ctx.restore();
}

export function drawHidePrompt(ctx, state) {
  if (!state || !state.turkey || !canHide(state.turkey, state.entities)) return;
  const w = 340;
  const x = (FIELD.width - w) / 2;
  const y = FIELD.groundY - 168;
  const pulse = 0.75 + 0.25 * Math.sin(state.elapsed * 6);
  ctx.save();
  ctx.globalAlpha = pulse;
  roundRect(ctx, x, y, w, 44, 12);
  ctx.fillStyle = 'rgba(24, 18, 32, 0.85)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = PALETTE.wishbone;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 20px ${FONT}`;
  ctx.fillStyle = PALETTE.wishbone;
  ctx.fillText('HIDE!  [↓]  dive into the haystack', x + w / 2, y + 23);
  ctx.restore();
}

export function drawHud(ctx, state, muted) {
  ctx.save();
  ctx.textBaseline = 'middle';

  // Left: Score + Speed
  drawPill(ctx, 20, 16, 250, 56);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 36, 32);
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(String(state.score), 36, 54);

  const kmh = Math.round((state.speed / PX_PER_METER) * 3.6);
  ctx.textAlign = 'right';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = state.turkey.bursting ? PALETTE.accent : PALETTE.muted;
  ctx.fillText(state.turkey.bursting ? 'BURST!' : 'SPEED', 254, 32);
  ctx.font = `800 20px ${FONT}`;
  ctx.fillStyle = state.turkey.bursting ? PALETTE.wishbone : '#d9e4f2';
  ctx.fillText(`${kmh} km/h`, 254, 54);

  // Center: Distance + Gate Progress + named stage
  const cx = FIELD.width / 2;
  drawPill(ctx, cx - 220, 16, 440, 56);
  const dist = Math.floor(state.distance);
  const pct = Math.min(1, state.distance / GOAL_METERS);
  const stage = stageFor(state.distance);
  // OUTCOME_ESCAPED = 2: at the gate the pill reads FOREST GATE, not KITCHEN.
  const stageLabel = state.outcome === 2 ? 'FOREST GATE' : `${stage.name} · FOREST GATE`;
  ctx.textAlign = 'left';
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${dist} / ${GOAL_METERS} m`, cx - 202, 34);
  ctx.textAlign = 'right';
  ctx.font = `900 15px ${FONT}`;
  ctx.fillStyle = stage.kitchen ? PALETTE.kitchenGlow : PALETTE.accent;
  ctx.fillText(stageLabel, cx + 202, 34);

  const barX = cx - 202;
  const barY = 52;
  const barW = 404;
  roundRect(ctx, barX, barY, barW, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  if (pct > 0) {
    roundRect(ctx, barX, barY, Math.max(10, barW * pct), 10, 5);
    ctx.fillStyle = stage.kitchen ? PALETTE.kitchenGlow : PALETTE.accent;
    ctx.fill();
  }
  ctx.fillStyle = '#5ab85c';
  ctx.beginPath();
  ctx.moveTo(barX + barW - 4, barY - 4);
  ctx.lineTo(barX + barW - 11, barY + 6);
  ctx.lineTo(barX + barW + 3, barY + 6);
  ctx.closePath();
  ctx.fill();

  // Right: Lives (3 hearts) + Wishbone Shield
  drawPill(ctx, FIELD.width - 270, 16, 250, 56);
  ctx.textAlign = 'left';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('LIVES', FIELD.width - 252, 44);
  for (let i = 0; i < LIVES; i += 1) {
    drawHeart(ctx, FIELD.width - 178 + i * 36, 31, 23, i < state.lives);
  }
  if (state.turkey.shield) {
    roundRect(ctx, FIELD.width - 78, 28, 46, 32, 8);
    ctx.fillStyle = 'rgba(255, 224, 102, 0.25)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.wishbone;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.wishbone;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(FIELD.width - 55, 34);
    ctx.lineTo(FIELD.width - 55, 42);
    ctx.lineTo(FIELD.width - 64, 54);
    ctx.moveTo(FIELD.width - 55, 42);
    ctx.lineTo(FIELD.width - 46, 54);
    ctx.stroke();
  }

  // Second row left: FARMER proximity meter — thick, red under 2m gap
  const gap = state.farmer.gap;
  const danger = gap < FARMER.dangerGap;
  const warn = gap < FARMER.warnGap;
  const pulse = danger && Math.floor(state.elapsed * 10) % 2 === 0;
  drawPill(ctx, 20, 82, 250, 44, danger ? PALETTE.danger : warn ? '#f59f3d' : null);
  ctx.textAlign = 'left';
  ctx.font = `900 14px ${FONT}`;
  ctx.fillStyle = pulse ? '#fff' : danger ? PALETTE.danger : warn ? '#f5b041' : PALETTE.text;
  ctx.fillText('FARMER', 34, 97);
  ctx.textAlign = 'right';
  ctx.fillText(danger ? 'RIGHT BEHIND!' : warn ? 'CLOSING IN!' : `${Math.round(gap)}m GAP`, 256, 97);

  const fBarX = 34;
  const fBarY = 110;
  const fBarW = 222;
  roundRect(ctx, fBarX, fBarY, fBarW, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  const closeness = Math.max(0.06, 1 - gap / FARMER.maxGap);
  roundRect(ctx, fBarX, fBarY, fBarW * closeness, 12, 6);
  ctx.fillStyle = danger ? PALETTE.danger : warn ? '#f59f3d' : PALETTE.safe;
  ctx.fill();

  // Second row right: BURST meter
  const burstPct = state.turkey.burst / TURKEY.burstMax;
  drawPill(ctx, FIELD.width - 270, 82, 250, 44, state.turkey.bursting ? PALETTE.wishbone : null);
  ctx.textAlign = 'left';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillStyle = state.turkey.bursting ? PALETTE.wishbone : PALETTE.text;
  ctx.fillText('BURST [SHIFT]', FIELD.width - 256, 97);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${Math.round(state.turkey.burst)}%`, FIELD.width - 34, 97);

  const bBarX = FIELD.width - 256;
  const bBarY = 110;
  const bBarW = 222;
  roundRect(ctx, bBarX, bBarY, bBarW, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  if (burstPct > 0) {
    roundRect(ctx, bBarX, bBarY, Math.max(8, bBarW * burstPct), 12, 6);
    ctx.fillStyle = state.turkey.bursting ? PALETTE.wishbone : '#f29938';
    ctx.fill();
  }

  // Hide prompt (only when a haystack is in reach)
  drawHidePrompt(ctx, state);

  // Subtle hint for pause & mute
  ctx.textAlign = 'center';
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = 'rgba(250, 243, 230, 0.72)';
  ctx.fillText(`P: Pause   ·   M: ${muted ? 'Muted' : 'Sound On'}`, cx, 88);
  ctx.restore();
}
