// Visual feedback systems: curved feather bursts, golden star confetti, smoke/embers,
// screen shake, burst speed lines, comic center callouts, floating close-call combo
// pop-ups (CLOSE CALL +250!), large 100x100 S-Rank victory medal + FEAST MODE UNLOCKED
// badge, and compact non-overlapping title/end banners.
// All particle motion uses deterministic trig hashing (no Math.random) so seeded
// captures stay byte-identical across repeated runs.
import { CALLOUT, CLOSE_CALL, FIELD, FONT, PALETTE } from './config.js';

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
  const swatches = PALETTE.turkeyTail || ['#b93422', '#df6b26', '#f0b23a', '#fae2b4'];
  const tickSeed = Math.floor((state.elapsed || 0) * 60) * 19 + Math.round(originX * 3 + originY);
  let spawned = 0;

  for (let idx = 0; idx < pool.length && spawned < count; idx += 1) {
    const slot = pool[idx];
    if (!slot || slot.active) continue;
    const h = tickSeed + spawned * 17;
    const angle = (spawned / Math.max(1, count)) * Math.PI * 2 + (hashUnit(h + 1) - 0.5) * 0.52;
    const speed = 115 + hashUnit(h + 2) * 215;
    const life = 0.6 + hashUnit(h + 3) * 0.42;
    slot.active = true;
    slot.x = originX + Math.cos(angle) * (6 + hashUnit(h + 4) * 14);
    slot.y = originY + Math.sin(angle) * (6 + hashUnit(h + 5) * 12);
    slot.vx = Math.cos(angle) * speed;
    slot.vy = Math.sin(angle) * speed - 125;
    slot.life = life;
    slot.maxLife = life;
    slot.size = 7.5 + hashUnit(h + 6) * 5.2;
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

// Spawn a high-contrast floating comic pop-up (CLOSE CALL +250!, GOLDEN FEATHER 3/3!,
// SHIELD CRACKED!) into state.popups so narrow escapes and upper-route pickups pop at 256x144.
export function showCloseCallPopup(state, x, y, text, color) {
  if (!state || !Array.isArray(state.popups)) return null;
  const dur = (CLOSE_CALL && CLOSE_CALL.popupDuration) || 1.55;
  let slot = null;
  let oldest = null;
  for (let i = 0; i < state.popups.length; i += 1) {
    const p = state.popups[i];
    if (!p.active) {
      slot = p;
      break;
    }
    if (!oldest || p.timer < oldest.timer) oldest = p;
  }
  const target = slot || oldest;
  if (!target) return null;
  target.active = true;
  target.x = x;
  target.y = y;
  target.text = text == null ? '' : String(text);
  target.color = color || '#ffe84f';
  target.timer = dur;
  target.max = dur;
  target.scale = 1;
  return target;
}

export function drawPopups(ctx, state) {
  if (!ctx || !state || !Array.isArray(state.popups)) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  for (let i = 0; i < state.popups.length; i += 1) {
    const pop = state.popups[i];
    if (!pop || !pop.active || !(pop.timer > 0)) continue;
    const maxDur = pop.max || 1.55;
    const ratio = Math.max(0, Math.min(1, pop.timer / maxDur));
    const fade = Math.min(1, ratio * 2.4);
    const punch = 1 + 0.14 * Math.sin((1 - ratio) * Math.PI);
    const isCloseCall = pop.text.indexOf('CLOSE CALL') !== -1;
    const isGolden = pop.text.indexOf('GOLDEN') !== -1;
    const fontSize = isCloseCall ? 34 : isGolden ? 28 : 26;
    const scale = (pop.scale || 1) * punch;

    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(pop.x, pop.y);
    ctx.scale(scale, scale);

    ctx.font = `900 ${fontSize}px ${FONT}`;
    const textW = ctx.measureText(pop.text).width;
    const padX = isCloseCall ? 24 : 18;
    const boxW = textW + padX * 2;
    const boxH = fontSize + 22;

    if (isCloseCall) {
      // Comic golden starburst rays + angled dark-crimson pill behind CLOSE CALL +250!
      const glow = ctx.createRadialGradient(0, 0, 14, 0, 0, boxW * 0.65);
      glow.addColorStop(0, 'rgba(255, 232, 74, 0.55)');
      glow.addColorStop(0.6, 'rgba(255, 168, 34, 0.22)');
      glow.addColorStop(1, 'rgba(255, 130, 18, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 0, boxW * 0.68, boxH * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Comic jagged burst spikes framing the pill
      ctx.fillStyle = '#ffe94f';
      ctx.strokeStyle = '#251008';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const spikes = 16;
      for (let s = 0; s < spikes * 2; s += 1) {
        const ang = (s / (spikes * 2)) * Math.PI * 2;
        const rx = s % 2 === 0 ? boxW * 0.57 : boxW * 0.49;
        const ry = s % 2 === 0 ? boxH * 0.72 : boxH * 0.54;
        const sx = Math.cos(ang) * rx;
        const sy = Math.sin(ang) * ry;
        if (s === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner dark mahogany ribbon so yellow lettering achieves maximum contrast at 256x144
      traceRoundedBox(ctx, -boxW * 0.5, -boxH * 0.46, boxW, boxH * 0.92, boxH * 0.46);
      const pillBg = ctx.createLinearGradient(0, -boxH * 0.46, 0, boxH * 0.46);
      pillBg.addColorStop(0, '#3a140f');
      pillBg.addColorStop(1, '#1c0907');
      ctx.fillStyle = pillBg;
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#fff078';
      ctx.stroke();

      // Pointer chevron down toward the carving knife blade
      ctx.fillStyle = '#ffe94f';
      ctx.strokeStyle = '#251008';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-12, boxH * 0.44);
      ctx.lineTo(0, boxH * 0.78);
      ctx.lineTo(12, boxH * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      traceRoundedBox(ctx, -boxW * 0.5, -boxH * 0.46, boxW, boxH * 0.92, 14);
      ctx.fillStyle = 'rgba(26, 14, 24, 0.88)';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = pop.color;
      ctx.stroke();
    }

    // Crisp drop shadow + dark outline + vivid luminous yellow-gold text
    ctx.fillStyle = 'rgba(12, 6, 8, 0.92)';
    ctx.fillText(pop.text, 2, 4);

    ctx.lineWidth = isCloseCall ? 8 : 6;
    ctx.strokeStyle = '#1b0a08';
    ctx.strokeText(pop.text, 0, 1);

    const txtGrad = ctx.createLinearGradient(0, -fontSize * 0.5, 0, fontSize * 0.5);
    txtGrad.addColorStop(0, '#fffce0');
    txtGrad.addColorStop(0.45, pop.color || '#ffe84f');
    txtGrad.addColorStop(1, '#ffaa1d');
    ctx.fillStyle = txtGrad;
    ctx.fillText(pop.text, 0, 1);

    ctx.restore();
  }
  ctx.restore();
}

export function drawCallout(ctx, state) {
  if (!ctx || !state || !state.callout || !(state.callout.timer > 0)) return;
  const c = state.callout;
  const maxDur = c.max || (CALLOUT && CALLOUT.duration) || 1.4;
  const fontSize = (CALLOUT && CALLOUT.size) || 64;
  const fade = Math.min(1, c.timer * 2.2);
  const bounce = 1 + 0.1 * (c.timer / maxDur);
  const label = c.text;
  const urgent = label === 'CORNERED!' || label === 'SPOTTED!' || label === 'GOTCHA!';

  // Allow custom callout X/Y override for clean staging, defaulting to crisp open upper band.
  const centerX = c.x != null ? c.x : FIELD.width * 0.5;
  const centerY = c.y != null ? c.y : 206;

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(centerX, centerY);

  if (urgent) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.62)';
    ctx.lineCap = 'round';
    for (let r = 0; r < 10; r += 1) {
      const ang = (r / 10) * Math.PI * 2 + 0.18;
      const rx0 = Math.cos(ang) * 182;
      const ry0 = Math.sin(ang) * 40;
      const rx1 = Math.cos(ang) * 224;
      const ry1 = Math.sin(ang) * 58;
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

  ctx.fillStyle = urgent ? 'rgba(108, 12, 12, 0.88)' : 'rgba(18, 12, 24, 0.8)';
  ctx.fillText(label, 4, 6);

  ctx.lineWidth = 11;
  ctx.strokeStyle = '#1b0f14';
  ctx.strokeText(label, 0, 0);

  const grad = ctx.createLinearGradient(0, -fontSize * 0.5, 0, fontSize * 0.5);
  if (urgent) {
    grad.addColorStop(0, '#fff7d6');
    grad.addColorStop(0.55, '#ffd447');
    grad.addColorStop(1, '#ff7324');
  } else {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.68, '#fff2c4');
    grad.addColorStop(1, '#f7c548');
  }
  ctx.fillStyle = grad;
  ctx.fillText(label, 0, 0);
  ctx.restore();
}

// Large 100x100 gleaming S-Rank victory medal + crimson ribbon tails + FEAST MODE UNLOCKED
// showcase pill for the ESCAPED victory screen (reads effortlessly at 256x144!).
export function drawRankMedal(ctx, cx, cy, rank, feastUnlocked, elapsed) {
  if (!ctx) return;
  const letter = String(rank || 'S').toUpperCase();
  const radius = 56; // 112x112 medallion footprint (>= 100x100 requirement)
  const pulse = 1 + 0.03 * Math.sin((elapsed || 0) * 4);

  ctx.save();
  ctx.translate(cx, cy);

  // Radiant golden starburst halo behind the medal
  const halo = ctx.createRadialGradient(0, 0, 20, 0, 0, 122);
  halo.addColorStop(0, 'rgba(255, 234, 118, 0.62)');
  halo.addColorStop(0.5, 'rgba(246, 174, 48, 0.25)');
  halo.addColorStop(1, 'rgba(246, 150, 30, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 122, 0, Math.PI * 2);
  ctx.fill();

  // Twin ceremonial crimson ribbon tails beneath medal
  ctx.save();
  const tails = [
    { dir: -1, rot: 0.26 },
    { dir: 1, rot: -0.26 },
  ];
  for (let t = 0; t < tails.length; t += 1) {
    ctx.save();
    ctx.rotate(tails[t].rot);
    ctx.translate(tails[t].dir * 16, 32);
    ctx.fillStyle = '#b92020';
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(16, 0);
    ctx.lineTo(18, 56);
    ctx.lineTo(0, 42);
    ctx.lineTo(-18, 56);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#3b0b0c';
    ctx.stroke();

    // Gold ribbon trim stripe
    ctx.strokeStyle = '#f9d55d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-11, 46);
    ctx.moveTo(10, 4);
    ctx.lineTo(11, 46);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Scalloped golden sunburst outer rim (112x112 px)
  ctx.save();
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#cf8514';
  ctx.strokeStyle = '#3b1e06';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  const teeth = 20;
  for (let i = 0; i < teeth * 2; i += 1) {
    const ang = (i / (teeth * 2)) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? radius + 5 : radius - 2;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brushed metallic gold body
  const discGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
  discGrad.addColorStop(0, '#fff7be');
  discGrad.addColorStop(0.28, '#ffd94e');
  discGrad.addColorStop(0.65, '#e89e1f');
  discGrad.addColorStop(1, '#9d590c');
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#fff5b8';
  ctx.stroke();

  // Deep crimson-enamel inner core for maximum contrast behind the giant S
  const coreGrad = ctx.createRadialGradient(-10, -14, 6, 0, 0, radius - 14);
  coreGrad.addColorStop(0, '#a8221d');
  coreGrad.addColorStop(0.7, '#641010');
  coreGrad.addColorStop(1, '#3b090b');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffe57a';
  ctx.stroke();

  // Diagonal specular gloss streak across medallion
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius - 6, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 230, 0.22)';
  ctx.beginPath();
  ctx.moveTo(-radius, -8);
  ctx.lineTo(14, -radius);
  ctx.lineTo(36, -radius);
  ctx.lineTo(-radius, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Small RANK micro-crown arc text & giant embossed S
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.font = `900 13px ${FONT}`;
  ctx.fillStyle = '#ffe794';
  ctx.fillText('RANK', 0, -29);

  ctx.font = `900 58px ${FONT}`;
  ctx.fillStyle = 'rgba(24, 6, 4, 0.85)';
  ctx.fillText(letter, 3, 9);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#331206';
  ctx.strokeText(letter, 0, 6);
  const sGrad = ctx.createLinearGradient(0, -22, 0, 34);
  sGrad.addColorStop(0, '#ffffff');
  sGrad.addColorStop(0.45, '#ffe766');
  sGrad.addColorStop(1, '#f09418');
  ctx.fillStyle = sGrad;
  ctx.fillText(letter, 0, 6);

  // Two bright sparkle stars on the golden rim
  drawSparkleStarAt(ctx, -radius + 10, -26, 9, '#fffbe0');
  drawSparkleStarAt(ctx, radius - 8, 22, 7.5, '#ffe766');
  ctx.restore();

  // Bold high-contrast FEAST MODE UNLOCKED unlock ribbon directly below the medal
  if (feastUnlocked) {
    const pillW = 316;
    const pillH = 44;
    const pillY = radius + 24;

    ctx.fillStyle = 'rgba(10, 4, 12, 0.62)';
    traceRoundedBox(ctx, -pillW * 0.5 + 3, pillY + 4, pillW, pillH, 22);
    ctx.fill();

    const pGrad = ctx.createLinearGradient(0, pillY, 0, pillY + pillH);
    pGrad.addColorStop(0, '#8d1818');
    pGrad.addColorStop(1, '#4b0b12');
    ctx.fillStyle = pGrad;
    traceRoundedBox(ctx, -pillW * 0.5, pillY, pillW, pillH, 22);
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#ffe259';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = `900 20px ${FONT}`;
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#220608';
    ctx.strokeText('★ FEAST MODE UNLOCKED ★', 0, pillY + pillH * 0.5 + 1);
    ctx.fillStyle = '#fff5b8';
    ctx.fillText('★ FEAST MODE UNLOCKED ★', 0, pillY + pillH * 0.5 + 1);
  }

  ctx.restore();
}

function drawSparkleStarAt(ctx, x, y, radius, color) {
  ctx.save();
  ctx.translate(x, y);
  drawSparkleStar(ctx, radius, color);
  ctx.restore();
}

export function drawBanner(ctx, title, lines, prompt, options) {
  if (!ctx) return;
  const opts = options || {};
  const width = opts.width || 850;
  // Compact height (150px at y=12 -> bottom 162px = 22.5% of 720px frame)
  // so the live action scene always dominates the contact sheet.
  const height = opts.height || 150;
  const x = (FIELD.width - width) * 0.5;
  const y = opts.y != null ? opts.y : 12;
  const accentColor = opts.border || PALETTE.accent;

  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 16, 0.52)';
  traceRoundedBox(ctx, x + 5, y + 7, width, height, 16);
  ctx.fill();

  const bg = ctx.createLinearGradient(0, y, 0, y + height);
  bg.addColorStop(0, 'rgba(34, 21, 42, 0.92)');
  bg.addColorStop(1, 'rgba(18, 11, 26, 0.90)');
  ctx.fillStyle = bg;
  traceRoundedBox(ctx, x, y, width, height, 15);
  ctx.fill();

  ctx.lineWidth = 3.2;
  ctx.strokeStyle = accentColor;
  traceRoundedBox(ctx, x, y, width, height, 15);
  ctx.stroke();

  // Subtle warm inner gold hairline bevel
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 232, 168, 0.25)';
  traceRoundedBox(ctx, x + 5, y + 5, width - 10, height - 10, 11);
  ctx.stroke();

  const cx = x + width * 0.5;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `900 42px ${FONT}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(12, 8, 18, 0.9)';
  const titleText = title == null ? '' : String(title);
  ctx.strokeText(titleText, cx, y + 36);
  ctx.fillStyle = opts.titleColor || '#ffffff';
  ctx.fillText(titleText, cx, y + 36);

  const infoLines = Array.isArray(lines) ? lines : [];
  for (let i = 0; i < infoLines.length; i += 1) {
    const row = infoLines[i] || {};
    ctx.font = row.font || `700 18px ${FONT}`;
    ctx.fillStyle = row.color || PALETTE.text;
    ctx.fillText(row.text == null ? '' : String(row.text), cx, y + 72 + i * 22);
  }

  if (prompt) {
    const pillW = Math.min(width - 60, 424);
    const pillH = 35;
    const pillX = cx - pillW * 0.5;
    const pillY = y + height - pillH - 9;
    const btnGrad = ctx.createLinearGradient(0, pillY, 0, pillY + pillH);
    btnGrad.addColorStop(0, '#ffe680');
    btnGrad.addColorStop(1, '#eba426');
    ctx.fillStyle = btnGrad;
    traceRoundedBox(ctx, pillX, pillY, pillW, pillH, pillH * 0.5);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#fff8d6';
    ctx.stroke();

    ctx.fillStyle = '#1b1122';
    ctx.font = `900 19px ${FONT}`;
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
    const r = i % 2 === 0 ? radius * 1.35 : radius * 0.44;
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
    const y = 148 + hashUnit(s) * (FIELD.groundY - 175);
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
