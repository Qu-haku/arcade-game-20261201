import { FEEDBACK, TAU, clearPool, pool } from './config.js';

export function createEffects() {
  return {
    particles: pool(420, () => ({ active: false })),
    popups: pool(32, () => ({ active: false })),
    trauma: 0, stop: 0, time: 0
  };
}
export function resetEffects(effects) {
  clearPool(effects.particles);
  clearPool(effects.popups);
  effects.trauma = effects.stop = effects.time = 0;
}
export function impact(game, tier, x, y, color, label) {
  const effects = game.effects;
  const { trauma, stop, count } = FEEDBACK[tier];
  effects.trauma = Math.max(trauma, effects.trauma);
  if (stop) effects.stop = stop;
  let created = 0;
  for (const particle of effects.particles) {
    if (created === count) break;
    if (particle.active) continue;
    created++;
    const angle = game.random() * TAU;
    const speed = 50 + game.random() * (tier === 2 ? 280 : 155);
    particle.active = true;
    particle.x = x;
    particle.y = y;
    particle.vx = Math.cos(angle) * speed;
    particle.vy = Math.sin(angle) * speed;
    particle.life = particle.total = .25 + game.random() * .45;
    particle.size = 2 + game.random() * (tier + 3);
    particle.color = color;
  }
  if (label) {
    for (const popup of effects.popups) {
      if (popup.active) continue;
      popup.active = true;
      popup.x = Math.min(1160, Math.max(120, x));
      popup.y = Math.min(720, Math.max(125, y));
      popup.drift = (game.random() - .5) * 78;
      popup.life = .88;
      popup.label = label;
      popup.color = color;
      break;
    }
  }
}
export function tickEffects(effects, dt) {
  for (const particle of effects.particles) {
    if (!particle.active) continue;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
    if (particle.life <= 0) particle.active = false;
  }
  for (const popup of effects.popups) {
    if (!popup.active) continue;
    popup.life -= dt;
    if (popup.life <= 0) popup.active = false;
  }
}
export function advanceCamera(effects, dt) {
  effects.time += dt;
  effects.trauma = Math.max(0, effects.trauma - dt * 1.28);
  effects.stop = Math.max(0, effects.stop - dt);
}
export function shakeCamera(ctx, effects, reduced) {
  if (reduced) return;
  const amount = effects.trauma ** 2;
  const t = effects.time;
  ctx.translate(640 + 13 * amount * (Math.sin(t * 91) + .35 * Math.sin(t * 157)),
    400 + 8 * amount * (Math.sin(t * 114) + .2 * Math.sin(t * 211)));
  ctx.rotate(.06 * amount * Math.sin(t * 77));
  ctx.scale(1 + amount * .036, 1 + amount * .036);
  ctx.translate(-640, -400);
}
export function springScale(remaining) {
  if (remaining <= 0) return 0;
  return remaining ** 2 * (2.70158 * remaining - 1.70158);
}
export function drawEffects(ctx, effects) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px monospace';
  for (const particle of effects.particles) {
    if (!particle.active) continue;
    ctx.globalAlpha = particle.life / particle.total;
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  for (const popup of effects.popups) {
    if (!popup.active) continue;
    const progress = 1 - popup.life / .88;
    const ease = progress * (2 - progress);
    ctx.globalAlpha = Math.min(1, popup.life * 2.8);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.label, popup.x + popup.drift * ease, popup.y - 55 * ease);
  }
  ctx.globalAlpha = 1;
}
