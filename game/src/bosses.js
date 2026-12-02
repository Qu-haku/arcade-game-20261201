import { BOSSES, CX, CY, HP_GROWTH, TAU } from './config.js';
import { segmentTime } from './projectiles.js';

export function spawnBoss(game) {
  const final = game.wave === 10;
  const boss = game.boss;
  boss.active = true;
  boss.final = final;
  boss.phase = 0;
  boss.attack = 0;
  boss.warnAngle = .49;
  boss.hp = boss.maxHp = Math.round(BOSSES[final ? 1 : 0].hpBase * HP_GROWTH ** (game.wave - 1));
  boss.x = 960;
  boss.y = 235;
  let index = 0;
  for (const part of game.enemies) {
    if (index === 3) break;
    if (part.active) continue;
    part.active = true;
    part.type = 6 + index;
    part.id = ++game.enemyId;
    part.color = BOSSES[final ? 1 : 0].color;
    part.radius = index === 0 ? 48 : 30;
    part.x = boss.x;
    part.y = boss.y + (index === 1 ? -71 : index === 2 ? 71 : 0);
    part.angle = Math.PI;
    part.flash = 0;
    part.kick = 0;
    index++;
  }
}
export function updateBoss(game, dt, hitCore, hitPlayer) {
  const boss = game.boss;
  if (!boss.active) return;
  const previous = boss.phase;
  boss.phase += dt;
  if (boss.phase >= 5.5) {
    boss.phase -= 5.5;
    boss.attack++;
  }
  boss.x = 950 + Math.cos(game.time * .71) * 72;
  boss.y = 347 + Math.sin(game.time * .55) * 142;
  if (previous < 2.65 && boss.phase >= 2.65) {
    const ship = game.player;
    boss.warnAngle = Math.atan2(ship.y - boss.y, ship.x - boss.x);
    boss.coreHit = boss.shipHit = false;
    game.audio.play('alarm');
  }
  for (const part of game.enemies) {
    if (!part.active || part.type < 6) continue;
    const side = part.type === 7 ? -1 : part.type === 8 ? 1 : 0;
    part.x = boss.x + Math.sin(game.time * 2) * 20 * side;
    part.y = boss.y + side * (69 + 9 * Math.cos(game.time * 2));
    part.angle = Math.atan2(CY - boss.y, CX - boss.x);
    part.kick = Math.max(0, part.kick - dt);
  }
  if (boss.phase < 4 || boss.phase >= 5) return;
  const angle = sweepAngle(boss);
  const x = boss.x + Math.cos(angle) * 1450;
  const y = boss.y + Math.sin(angle) * 1450;
  if (!boss.coreHit && segmentTime(boss.x, boss.y, x, y, CX, CY, 93) !== Infinity) {
    boss.coreHit = true;
    hitCore(game, BOSSES[boss.final ? 1 : 0].coreDamage);
  }
  const ship = game.player;
  if (game.state === 'play' && !boss.shipHit && ship.grace <= 0 && segmentTime(boss.x, boss.y, x, y, ship.x, ship.y, 27) !== Infinity) {
    boss.shipHit = true;
    hitPlayer(game, 'SWEEP BEAM');
  }
}
function sweepAngle(boss) {
  const width = BOSSES[boss.final ? 1 : 0].sweep;
  return boss.warnAngle + (Math.min(1, Math.max(0, boss.phase - 4)) * 2 - 1) * width;
}
export function drawBossSweep(ctx, boss) {
  if (!boss.active || boss.phase < 2.65 || boss.phase >= 5) return;
  ctx.save();
  ctx.translate(boss.x, boss.y);
  if (boss.phase < 4) {
    const width = BOSSES[boss.final ? 1 : 0].sweep;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 1450, boss.warnAngle - width, boss.warnAngle + width);
    ctx.closePath();
    ctx.fillStyle = '#ff755626';
    ctx.fill();
    ctx.strokeStyle = '#ff9277bd';
    ctx.lineWidth = 3;
    ctx.setLineDash([13, 12]);
    ctx.stroke();
  } else {
    ctx.rotate(sweepAngle(boss));
    ctx.fillStyle = '#ff57476c';
    ctx.fillRect(0, -23, 1450, 46);
    ctx.fillStyle = '#ffbb87';
    ctx.fillRect(0, -7, 1450, 14);
    ctx.fillStyle = '#fff4d5';
    ctx.fillRect(0, -2, 1450, 4);
  }
  ctx.restore();
}
export function removeBoss(game) {
  game.boss.active = false;
  for (const part of game.enemies) {
    if (part.type >= 6) part.active = false;
  }
}
