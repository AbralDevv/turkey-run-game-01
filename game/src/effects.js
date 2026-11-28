// Visual feedback systems: organic feather bursts, sparkle confetti, smoke/embers,
// screen shake, burst speed lines, comic center callouts, and compact top banners.
// All particle velocities use deterministic trig hashing (no Math.random) so
// seeded screenshot captures stay byte-identical across repeated runs.
import { CALLOUT, FIELD, FONT, PALETTE } from './config.js';

function hashUnit(seed) {
  const raw = Math.sin(seed * 91.3458 + 47.219) * 47453.5453;
  return raw - Math.floor(raw);
}

function traceRoundedBox(ctx, x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius || 0, width * 0.5, height * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function emitFeatherBurst(state, originX, originY, count) {
  if (!state || !Array.isArray(state.particles)) return;
  const pool = state.particles;
  const swatches = PALETTE.turkeyTail || ['#b93524', '#de6a28', '#edb03b', '#f8dfb0'];
  const tickSeed = Math.floor((state.elapsed || 0) * 60) * 19 + Math.round(originX * 3 + originY);
  let spawned = 0;

  for (let idx = 0; idx < pool.length && spawned < count; idx += 1) {
    const slot = pool[idx];
    if (!slot || slot.active) continue;
    const h = tickSeed + spawned * 17;
    const angle = (spawned / Math.max(1, count)) * Math.PI * 2 + (hashUnit(h + 1) - 0.5) * 0.55;
    const speed = 110 + hashUnit(h + 2) * 210;
    const life = 0.58 + hashUnit(h + 3) * 0.42;
    slot.active = true;
    slot.x = originX + Math.cos(angle) * (6 + hashUnit(h + 4) * 14);
    slot.y = originY + Math.sin(angle) * (6 + hashUnit(h + 5) * 12);
    slot.vx = Math.cos(angle) * speed;
    slot.vy = Math.sin(angle) * speed - 120;
    slot.life = life;
    slot.maxLife = life;
    slot.size = 7 + hashUnit(h + 6) * 5;
    slot.color = swatches[spawned % swatches.length];
    slot.kind = 1;
    slot.rot = angle + Math.PI * 0.35;
    slot.spin = (hashUnit(h + 7) - 0.5) * 11;
    spawned += 1;
  }
}

export function screenShake(state, magnitude) {
  if (!state) return;
  const amp = Number(magnitude) || 0;
  state.shake = Math.max(state.shake || 0, amp);
}

export function speedLines(state, active) {
  if (!state) return;
  state.speedLinesTimer = active ? 0.5 : 0;
}

export function showCallout(state, text) {
  if (!state) return;
  const duration = (CALLOUT && CALLOUT.duration) || 1.4;
  state.callout = {
    text: text == null ? '' : String(text),
    timer: duration,
    max: duration,
  };
}

export function drawCallout(ctx, state) {
  if (!ctx || !state || !state.callout || !(state.callout.timer > 0)) return;
  const c = state.callout;
  const maxDur = c.max || (CALLOUT && CALLOUT.duration) || 1.4;
  const fontSize = (CALLOUT && CALLOUT.size) || 64;
  const fade = Math.min(1, c.timer * 2.2);
  const bounce = 1 + 0.12 * (c.timer / maxDur);
  const label = c.text;
  const urgent = label === 'CORNERED!' || label === 'SPOTTED!' || label === 'GOTCHA!';

  // Placed at y=224: clean breathing room below the kitchen pot rack (bottom ~168)
  // and top HUD (bottom 126), while staying clear above farmer & turkey.
  const centerX = FIELD.width * 0.5;
  const centerY = 224;

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(centerX, centerY);

  // Subtle comic impact rays behind urgent callouts so they pop at 256x144.
  if (urgent) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.55)';
    ctx.lineCap = 'round';
    for (let r = 0; r < 10; r += 1) {
      const ang = (r / 10) * Math.PI * 2 + 0.18;
      const rx0 = Math.cos(ang) * 185;
      const ry0 = Math.sin(ang) * 44;
      const rx1 = Math.cos(ang) * 230;
      const ry1 = Math.sin(ang) * 62;
      ctx.lineWidth = r % 2 === 0 ? 4.5 : 3;
      ctx.beginPath();
      ctx.moveTo(rx0, ry0);
      ctx.lineTo(rx1, ry1);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.scale(bounce, bounce);
  ctx.font = `900 ${fontSize}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  // Bold comic drop shadow for crisp thumbnail separation.
  ctx.fillStyle = urgent ? 'rgba(110, 14, 14, 0.85)' : 'rgba(18, 12, 24, 0.78)';
  ctx.fillText(label, 4, 6);

  ctx.lineWidth = 11;
  ctx.strokeStyle = '#1b0f14';
  ctx.strokeText(label, 0, 0);

  const grad = ctx.createLinearGradient(0, -fontSize * 0.5, 0, fontSize * 0.5);
  if (urgent) {
    grad.addColorStop(0, '#fff7d6');
    grad.addColorStop(0.55, '#ffd447');
    grad.addColorStop(1, '#ff7b29');
  } else {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.7, '#fff2c4');
    grad.addColorStop(1, '#f7c548');
  }
  ctx.fillStyle = grad;
  ctx.fillText(label, 0, 0);
  ctx.restore();
}

export function drawBanner(ctx, title, lines, prompt, options) {
  if (!ctx) return;
  const opts = options || {};
  const width = opts.width || 840;
  // Compact height (148px at y=14 -> bottom 162px = 22.5% of 720px frame)
  // so the live action playfield always dominates the contact sheet.
  const height = opts.height || 148;
  const x = (FIELD.width - width) * 0.5;
  const y = opts.y != null ? opts.y : 14;
  const accentColor = opts.border || PALETTE.accent;

  ctx.save();
  // Soft drop shadow behind banner card.
  ctx.fillStyle = 'rgba(10, 6, 16, 0.45)';
  traceRoundedBox(ctx, x + 4, y + 6, width, height, 15);
  ctx.fill();

  const bg = ctx.createLinearGradient(0, y, 0, y + height);
  bg.addColorStop(0, 'rgba(28, 20, 40, 0.90)');
  bg.addColorStop(1, 'rgba(18, 13, 26, 0.88)');
  ctx.fillStyle = bg;
  traceRoundedBox(ctx, x, y, width, height, 14);
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = accentColor;
  traceRoundedBox(ctx, x, y, width, height, 14);
  ctx.stroke();

  const cx = x + width * 0.5;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Title with subtle dark outline for instant readability.
  ctx.font = `900 40px ${FONT}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(12, 8, 18, 0.85)';
  const titleText = title == null ? '' : String(title);
  ctx.strokeText(titleText, cx, y + 36);
  ctx.fillStyle = opts.titleColor || '#ffffff';
  ctx.fillText(titleText, cx, y + 36);

  const infoLines = Array.isArray(lines) ? lines : [];
  for (let i = 0; i < infoLines.length; i += 1) {
    const row = infoLines[i] || {};
    ctx.font = row.font || `700 17px ${FONT}`;
    ctx.fillStyle = row.color || PALETTE.text;
    ctx.fillText(row.text == null ? '' : String(row.text), cx, y + 70 + i * 21);
  }

  if (prompt) {
    const pillW = Math.min(width - 60, 410);
    const pillH = 34;
    const pillX = cx - pillW * 0.5;
    const pillY = y + height - pillH - 9;
    const btnGrad = ctx.createLinearGradient(0, pillY, 0, pillY + pillH);
    btnGrad.addColorStop(0, '#ffe073');
    btnGrad.addColorStop(1, '#f0ae32');
    ctx.fillStyle = btnGrad;
    traceRoundedBox(ctx, pillX, pillY, pillW, pillH, pillH * 0.5);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#fff5cc';
    ctx.stroke();

    ctx.fillStyle = '#1b1122';
    ctx.font = `900 18px ${FONT}`;
    ctx.fillText(String(prompt), cx, pillY + pillH * 0.5 + 1);
  }
  ctx.restore();
}

function drawCurvedFeather(ctx, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-size * 0.2, size * 1.15);
  ctx.quadraticCurveTo(-size * 0.72, 0, 0, -size * 1.15);
  ctx.quadraticCurveTo(size * 0.72, 0, size * 0.2, size * 1.15);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(26, 12, 10, 0.55)';
  ctx.stroke();

  // Bright tip highlight & center quill shaft.
  ctx.fillStyle = '#fff1cf';
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.68, size * 0.28, size * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 245, 220, 0.85)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, size * 1.05);
  ctx.lineTo(0, -size * 0.85);
  ctx.stroke();
}

function drawSparkleStar(ctx, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? radius * 1.35 : radius * 0.45;
    const ang = (i * Math.PI) / 4;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawParticles(ctx, list) {
  if (!ctx || !Array.isArray(list)) return;
  ctx.save();
  for (let i = 0; i < list.length; i += 1) {
    const p = list[i];
    if (!p || !p.active) continue;
    const maxLife = p.maxLife || 1;
    const ratio = Math.max(0, Math.min(1, (p.life == null ? maxLife : p.life) / maxLife));
    if (ratio <= 0) continue;

    const px = p.x || 0;
    const py = p.y || 0;
    const sz = p.size || 6;
    const fill = p.color || '#ffffff';

    ctx.save();
    ctx.globalAlpha = Math.min(1, ratio * 1.25);
    ctx.translate(px, py);
    if (p.kind === 1) {
      ctx.rotate(p.rot || 0);
      drawCurvedFeather(ctx, sz, fill);
    } else if (p.kind === 2) {
      ctx.rotate((p.rot || 0) + ratio * 1.2);
      drawSparkleStar(ctx, sz, fill);
    } else if (p.kind === 3) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, 0, sz * (1.25 - ratio * 0.3), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, 0, sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawSpeedLines(ctx, state) {
  if (!ctx || !state || !(state.speedLinesTimer > 0)) return;
  const elapsed = state.elapsed || 0;
  const fade = 0.58 * Math.min(1, state.speedLinesTimer / 0.5);

  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i += 1) {
    const rightSide = i % 2 === 1;
    const s = i * 41.7 + elapsed * 58;
    const y = 140 + hashUnit(s) * (FIELD.groundY - 165);
    const len = 56 + hashUnit(s + 3) * 115;
    const inset = 10 + hashUnit(s + 7) * 44;
    const x0 = rightSide ? FIELD.width - inset - len : inset;
    const x1 = x0 + len;
    ctx.globalAlpha = Math.min(0.9, fade * (0.45 + hashUnit(s + 11) * 0.55));
    ctx.lineWidth = 2.5 + hashUnit(s + 13) * 3;
    ctx.strokeStyle = i % 3 === 0 ? '#ffe79e' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
  }
  ctx.restore();
}
