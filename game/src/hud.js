// Heads-up display: score, distance progress to the forest gate, 3 heart lives + shield,
// FARMER proximity danger meter, speed burst meter, speed readout, and mute/pause badges.
import { FARMER, FIELD, FONT, GOAL_METERS, LIVES, PALETTE, PX_PER_METER, TURKEY } from './config.js';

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

  // Center: Distance + Gate Progress
  const cx = FIELD.width / 2;
  drawPill(ctx, cx - 220, 16, 440, 56);
  const dist = Math.floor(state.distance);
  const pct = Math.min(1, state.distance / GOAL_METERS);
  ctx.textAlign = 'left';
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${dist} / ${GOAL_METERS} m`, cx - 202, 34);
  ctx.textAlign = 'right';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText(`STAGE ${state.level} · FOREST GATE`, cx + 202, 34);

  const barX = cx - 202;
  const barY = 52;
  const barW = 404;
  roundRect(ctx, barX, barY, barW, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  if (pct > 0) {
    roundRect(ctx, barX, barY, Math.max(10, barW * pct), 10, 5);
    ctx.fillStyle = PALETTE.accent;
    ctx.fill();
  }
  // Mini forest gate marker at bar end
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

  // Second row left: FARMER proximity meter
  const gap = state.farmer.gap;
  const danger = gap < FARMER.dangerGap;
  const warn = gap < FARMER.warnGap;
  const pulse = danger && Math.floor(state.elapsed * 10) % 2 === 0;
  drawPill(ctx, 20, 82, 250, 40, danger ? PALETTE.danger : warn ? '#f59f3d' : null);
  ctx.textAlign = 'left';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillStyle = pulse ? '#fff' : danger ? PALETTE.danger : warn ? '#f5b041' : PALETTE.text;
  ctx.fillText('FARMER', 34, 96);
  ctx.textAlign = 'right';
  ctx.fillText(danger ? 'RIGHT BEHIND!' : warn ? 'CLOSING IN!' : `${Math.round(gap)}m GAP`, 256, 96);

  const fBarX = 34;
  const fBarY = 107;
  const fBarW = 222;
  roundRect(ctx, fBarX, fBarY, fBarW, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  const closeness = Math.max(0.06, 1 - gap / FARMER.maxGap);
  roundRect(ctx, fBarX, fBarY, fBarW * closeness, 8, 4);
  ctx.fillStyle = danger ? PALETTE.danger : warn ? '#f59f3d' : PALETTE.safe;
  ctx.fill();

  // Second row right: BURST meter
  const burstPct = state.turkey.burst / TURKEY.burstMax;
  drawPill(ctx, FIELD.width - 270, 82, 250, 40, state.turkey.bursting ? PALETTE.wishbone : null);
  ctx.textAlign = 'left';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillStyle = state.turkey.bursting ? PALETTE.wishbone : PALETTE.text;
  ctx.fillText('BURST [SHIFT]', FIELD.width - 256, 96);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${Math.round(state.turkey.burst)}%`, FIELD.width - 34, 96);

  const bBarX = FIELD.width - 256;
  const bBarY = 107;
  const bBarW = 222;
  roundRect(ctx, bBarX, bBarY, bBarW, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  if (burstPct > 0) {
    roundRect(ctx, bBarX, bBarY, Math.max(8, bBarW * burstPct), 8, 4);
    ctx.fillStyle = state.turkey.bursting ? PALETTE.wishbone : '#f29938';
    ctx.fill();
  }

  // Subtle top-center bottom hint for pause & mute
  ctx.textAlign = 'center';
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = 'rgba(250, 243, 230, 0.72)';
  ctx.fillText(`P: Pause   ·   M: ${muted ? 'Muted' : 'Sound On'}`, cx, 88);
  ctx.restore();
}
