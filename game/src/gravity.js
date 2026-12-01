import { BULLET_SPEED, CORE, CX, CY, FIELD, HEAVY_GRAVITY, HEAVY_SPEED, LIGHT_GRAVITY, OVERCHARGE_GRAVITY, SOFTEN, STEP } from './config.js';

export function bend(body, dt) {
  const x = CX - body.x;
  const y = CY - body.y;
  const squared = x * x + y * y;
  const acceleration = FIELD * body.gravity / (Math.max(1, Math.sqrt(squared)) * (squared + SOFTEN));
  body.vx += x * acceleration * dt;
  body.vy += y * acceleration * dt;
}

export function recordTrail(body) {
  body.head = (body.head + 1) % body.trailX.length;
  body.trailX[body.head] = body.x;
  body.trailY[body.head] = body.y;
  body.length = Math.min(body.length + 1, body.trailX.length);
}

export function drawTrail(ctx, body) {
  const length = body.trailX.length;
  const start = body.head + length + 1 - body.length;
  ctx.beginPath();
  ctx.moveTo(body.trailX[start % length], body.trailY[start % length]);
  for (let n = 1; n < body.length; n++) {
    const index = (start + n) % length;
    ctx.lineTo(body.trailX[index], body.trailY[index]);
  }
  ctx.lineTo(body.x, body.y);
  ctx.strokeStyle = body.heavy ? '#3fd8dc25' : '#61e9db20';
  ctx.lineWidth = body.heavy ? 20 : 12;
  ctx.stroke();
  ctx.strokeStyle = body.heavy ? '#77fff99c' : '#67e8d090';
  ctx.lineWidth = body.heavy ? 8 : 4;
  ctx.stroke();
  ctx.strokeStyle = '#eaffee';
  ctx.lineWidth = body.heavy ? 3 : 1.5;
  ctx.stroke();
}

export function drawAimGuide(ctx, player, probe) {
  const charged = player.charge > .5;
  const speed = charged ? HEAVY_SPEED : BULLET_SPEED;
  probe.x = player.x;
  probe.y = player.y;
  probe.vx = Math.cos(player.aim) * speed;
  probe.vy = Math.sin(player.aim) * speed;
  probe.gravity = charged ? (player.overcharge > 0 ? OVERCHARGE_GRAVITY : HEAVY_GRAVITY) : LIGHT_GRAVITY;
  ctx.fillStyle = charged ? '#8af9e8aa' : '#8af9e861';
  for (let n = 0; n < (charged ? 54 : 28); n++) {
    bend(probe, STEP);
    probe.x += probe.vx * STEP;
    probe.y += probe.vy * STEP;
    if (Math.hypot(probe.x - CX, probe.y - CY) < CORE) break;
    if (n > 4 && n % 4 === 0) ctx.fillRect(probe.x - 1, probe.y - 1, 3, 3);
  }
}
