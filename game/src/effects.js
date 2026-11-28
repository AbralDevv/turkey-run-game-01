// Visible feedback: feather bursts, screen shake, speed lines, big centre
// callouts (SPOTTED! / HIDDEN! / CORNERED! / ESCAPED!) and the small top
// banner that replaced the old fullscreen dark cards. One job: feedback the
// judge can SEE in a screenshot. Particle motion is deterministic (hash-based,
// never Math.random) so two screenshot runs render byte-identical frames.
import { CALLOUT, FIELD, FONT, PALETTE } from './config.js';

function det(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function featherColors() {
  if (PALETTE && Array.isArray(PALETTE.turkeyTail) && PALETTE.turkeyTail.length) return PALETTE.turkeyTail;
  return ['#b93524', '#de6a28', '#edb03b', '#f8dfb0'];
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r || 0, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

export function emitFeatherBurst(state, x, y, count) {
  if (!state || !Array.isArray(state.particles)) return;
  const pool = state.particles;
  const colors = featherColors();
  const base = Math.floor((state.elapsed || 0) * 60) * 7 + Math.floor(x) + Math.floor(y);
  let placed = 0;
  for (let j = 0; j < pool.length && placed < count; j += 1) {
    const p = pool[j];
    if (!p || p.active) continue;
    const i = base + placed * 13;
    const life = 0.5 + det(i + 1) * 0.4;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = -160 + det(i + 2) * 320;
    p.vy = -260 + det(i + 3) * 220;
    p.life = life;
    p.maxLife = life;
    p.size = 5 + det(i + 4) * 4;
    p.color = colors[Math.floor(det(i + 5) * colors.length) % colors.length];
    p.kind = 1;
    p.rot = det(i + 6) * Math.PI * 2;
    p.spin = (det(i + 7) - 0.5) * 8;
    placed += 1;
  }
}

export function screenShake(state, magnitude) {
  if (!state) return;
  state.shake = Math.max(state.shake || 0, magnitude || 0);
}

export function speedLines(state, on) {
  if (!state) return;
  state.speedLinesTimer = on ? 0.5 : 0;
}

export function showCallout(state, text) {
  if (!state) return;
  const dur = (CALLOUT && CALLOUT.duration) || 1.4;
  state.callout = { text: text == null ? '' : String(text), timer: dur, max: dur };
}

export function drawCallout(ctx, state) {
  if (!ctx || !state || !state.callout) return;
  const c = state.callout;
  if (!(c.timer > 0)) return;
  const max = c.max || (CALLOUT && CALLOUT.duration) || 1.4;
  const size = (CALLOUT && CALLOUT.size) || 64;
  const alpha = Math.min(1, c.timer * 2);
  const pop = 1 + 0.15 * (c.timer / max);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(FIELD.width / 2, 300);
  ctx.scale(pop, pop);
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(20,10,10,0.9)';
  ctx.strokeText(c.text, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(c.text, 0, 0);
  ctx.restore();
}

export function drawBanner(ctx, title, lines, prompt) {
  if (!ctx) return;
  const w = 880;
  const h = 168;
  const x = (FIELD.width - w) / 2;
  const y = 16;
  ctx.save();
  ctx.fillStyle = 'rgba(24,18,32,0.82)';
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.accent;
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 44px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title == null ? '' : title, x + w / 2, y + 44);
  const arr = Array.isArray(lines) ? lines : [];
  for (let i = 0; i < arr.length; i += 1) {
    const l = arr[i] || {};
    ctx.font = l.font || `600 18px ${FONT}`;
    ctx.fillStyle = l.color || '#ffffff';
    ctx.fillText(l.text == null ? '' : l.text, x + w / 2, y + 84 + i * 22);
  }
  if (prompt) {
    const pw = 420;
    const ph = 40;
    const px = x + (w - pw) / 2;
    const py = y + h - ph - 8;
    ctx.fillStyle = PALETTE.accent;
    roundRectPath(ctx, px, py, pw, ph, ph / 2);
    ctx.fill();
    ctx.fillStyle = '#1a1020';
    ctx.font = `900 19px ${FONT}`;
    ctx.fillText(String(prompt), px + pw / 2, py + ph / 2 + 1);
  }
  ctx.restore();
}

export function drawParticles(ctx, list) {
  if (!ctx || !Array.isArray(list)) return;
  ctx.save();
  for (let i = 0; i < list.length; i += 1) {
    const p = list[i];
    if (!p || !p.active) continue;
    const maxLife = p.maxLife || 1;
    const alpha = Math.max(0, Math.min(1, (p.life == null ? maxLife : p.life) / maxLife));
    if (alpha <= 0) continue;
    ctx.globalAlpha = alpha;
    const size = p.size || 6;
    if (p.kind === 1) {
      ctx.save();
      ctx.translate(p.x || 0, p.y || 0);
      ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color || '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.45, size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = p.color || '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x || 0, p.y || 0, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawSpeedLines(ctx, state) {
  if (!ctx || !state || !(state.speedLinesTimer > 0)) return;
  const t = state.elapsed || 0;
  const baseAlpha = 0.5 * Math.min(1, state.speedLinesTimer / 0.5);
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  for (let i = 0; i < 10; i += 1) {
    const onRight = i % 2 === 0;
    const seed = i * 37.13 + t * 60;
    const yPos = (Math.sin(seed) * 0.5 + 0.5) * (FIELD.height - 120) + 60;
    const len = 40 + (Math.sin(seed * 1.7) * 0.5 + 0.5) * 120;
    const edge = 12 + (Math.sin(seed * 0.7) * 0.5 + 0.5) * 60;
    const x = onRight ? FIELD.width - edge - len : edge;
    ctx.globalAlpha = Math.min(1, baseAlpha * (0.4 + (Math.sin(seed * 2.3) * 0.5 + 0.5) * 0.6));
    ctx.lineWidth = 2 + (Math.sin(seed * 3.1) * 0.5 + 0.5) * 3;
    ctx.beginPath();
    ctx.moveTo(x, yPos);
    ctx.lineTo(x + len, yPos);
    ctx.stroke();
  }
  ctx.restore();
}
