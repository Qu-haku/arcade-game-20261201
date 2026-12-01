import { CORE, CX, CY, FOES, HEIGHT, HP_GROWTH, TAU, WIDTH, pool } from './config.js';
import { launch } from './projectiles.js';

export function createEnemies() {
  return pool(72, () => ({ active: false }));
}
export function spawnEnemy(game, type, x, y) {
  const spec = FOES[type];
  for (const enemy of game.enemies) {
    if (enemy.active) continue;
    enemy.active = true;
    enemy.id = ++game.enemyId;
    enemy.type = type;
    enemy.x = x;
    enemy.y = y;
    enemy.angle = Math.atan2(CY - y, CX - x);
    enemy.hp = enemy.maxHp = spec.hp * HP_GROWTH ** (game.wave - 1);
    enemy.radius = spec.radius;
    enemy.color = spec.color;
    enemy.age = 0;
    enemy.phase = game.random() * TAU;
    enemy.warning = 0;
    enemy.cooldown = 1.15 + game.random() * 1.3;
    enemy.flash = 0;
    enemy.kick = 0;
    return enemy;
  }
}
export function spawnFromEdge(game, type, index) {
  const angle = index * 2.399963 + game.random() * .5 + game.wave * .8;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const distance = Math.min((WIDTH / 2 - 70) / Math.abs(dx), (HEIGHT / 2 - 135) / Math.abs(dy));
  return spawnEnemy(game, type, CX + dx * distance, CY + dy * distance);
}
export function updateEnemies(game, dt, hitCore, hitPlayer) {
  const ship = game.player;
  for (const enemy of game.enemies) {
    if (!enemy.active || enemy.type >= FOES.length) continue;
    const spec = FOES[enemy.type];
    enemy.age += dt;
    enemy.kick = Math.max(0, enemy.kick - dt);
    const dx = CX - enemy.x;
    const dy = CY - enemy.y;
    const distance = Math.hypot(dx, dy);
    enemy.angle = Math.atan2(dy, dx);
    if (enemy.type === 4 && distance < 345) {
      enemy.cooldown -= dt;
      if (enemy.cooldown <= .85 && enemy.warning === 0) {
        enemy.warning = .85;
        const target = enemy.age < 4 || Math.sin(enemy.age) > 0 ? ship : null;
        enemy.warnAngle = Math.atan2((target?.y ?? CY) - enemy.y, (target?.x ?? CX) - enemy.x);
        game.audio.play('alarm');
      }
      if (enemy.warning > 0) enemy.warning = Math.max(.001, enemy.cooldown);
      if (enemy.cooldown <= 0) {
        launch(game, enemy.x, enemy.y, enemy.warnAngle, 515, 0, 22);
        enemy.cooldown = 2.8;
        enemy.warning = 0;
      }
    } else {
      const weave = enemy.type === 1 ? Math.sin(enemy.age * 7 + enemy.phase) * .68 : 0;
      enemy.x += Math.cos(enemy.angle + weave) * spec.speed * dt;
      enemy.y += Math.sin(enemy.angle + weave) * spec.speed * dt;
    }
    if (distance < CORE + enemy.radius - 5) {
      enemy.active = false;
      hitCore(game, enemy.type === 2 ? 23 : 15);
    } else if (ship.grace <= 0 && Math.hypot(ship.x - enemy.x, ship.y - enemy.y) < enemy.radius + 12) {
      hitPlayer(game, 'HULL COLLISION');
    }
    if (game.state !== 'play') break;
  }
}
export function isArmourHit(enemy, x, y) {
  return enemy.type === 2 && ((x - enemy.x) * Math.cos(enemy.angle) + (y - enemy.y) * Math.sin(enemy.angle)) > -enemy.radius * .10;
}
export function drawEnemyWarning(ctx, enemy) {
  if (!enemy.warning) return;
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.rotate(enemy.warnAngle);
  ctx.fillStyle = '#ff656329';
  ctx.fillRect(0, -6, 1290, 12);
  ctx.strokeStyle = '#ff9e83';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 11]);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1290, 0);
  ctx.stroke();
  ctx.restore();
}
