import { CORE, CX, CY, HEIGHT, WIDTH, pool } from './config.js';
import { bend, drawTrail, recordTrail } from './gravity.js';

export function createProjectiles() {
  return pool(150, () => ({
    active: false, trailX: new Float32Array(44), trailY: new Float32Array(44)
  }));
}
export function launch(game, x, y, angle, speed, gravity, damage, heavy = false) {
  const shots = game.projectiles;
  let shot;
  for (const candidate of shots) {
    if (!candidate.active) {
      shot = candidate;
      break;
    }
  }
  if (!shot) return;
  shot.active = true;
  shot.x = x;
  shot.y = y;
  shot.vx = Math.cos(angle) * speed;
  shot.vy = Math.sin(angle) * speed;
  shot.gravity = gravity;
  shot.damage = damage;
  shot.heavy = heavy;
  shot.life = gravity ? 3.2 : 4;
  shot.pierce = heavy ? 4 : 1;
  shot.last = -1;
  shot.head = 0;
  shot.length = 0;
  recordTrail(shot);
  return shot;
}
export function segmentTime(x, y, endX, endY, targetX, targetY, radius) {
  const dx = endX - x;
  const dy = endY - y;
  const tx = x - targetX;
  const ty = y - targetY;
  const c = tx * tx + ty * ty - radius * radius;
  if (c <= 0) return 0;
  const a = dx * dx + dy * dy;
  const b = tx * dx + ty * dy;
  const discriminant = b * b - a * c;
  if (discriminant < 0 || a === 0) return Infinity;
  const time = (-b - Math.sqrt(discriminant)) / a;
  return time >= 0 && time <= 1 ? time : Infinity;
}
export function stepProjectiles(game, dt, hitEnemy, hitCore, hitPlayer) {
  for (const shot of game.projectiles) {
    if (!shot.active) continue;
    const x = shot.x;
    const y = shot.y;
    if (shot.gravity) bend(shot, dt);
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.life -= dt;
    if (shot.life <= 0 || shot.x < -130 || shot.x > WIDTH + 130 || shot.y < -130 || shot.y > HEIGHT + 130) {
      shot.active = false;
      continue;
    }
    const coreTime = segmentTime(x, y, shot.x, shot.y, CX, CY, CORE - 4);
    if (shot.gravity) {
      let nearest = coreTime;
      let target;
      for (const enemy of game.enemies) {
        if (!enemy.active || shot.last === enemy.id) continue;
        const time = segmentTime(x, y, shot.x, shot.y, enemy.x, enemy.y, enemy.radius + 4);
        if (time < nearest) {
          target = enemy;
          nearest = time;
        }
      }
      if (target) {
        shot.last = target.id;
        if (!hitEnemy(game, target, shot, x + (shot.x - x) * nearest, y + (shot.y - y) * nearest) || --shot.pierce <= 0) shot.active = false;
      } else if (coreTime !== Infinity) shot.active = false;
      recordTrail(shot);
    } else {
      const ship = game.player;
      const shipTime = ship.grace <= 0 ? segmentTime(x, y, shot.x, shot.y, ship.x, ship.y, 17) : Infinity;
      if (shipTime < coreTime) {
        shot.active = false;
        hitPlayer(game, 'HOSTILE FIRE');
      } else if (coreTime !== Infinity) {
        shot.active = false;
        hitCore(game, shot.damage);
      }
    }
    if (game.state !== 'play') break;
  }
}
export function drawProjectiles(ctx, shots) {
  ctx.lineCap = 'round';
  for (const shot of shots) {
    if (!shot.active) continue;
    if (shot.gravity) {
      if (shot.length > 1) drawTrail(ctx, shot);
      ctx.fillStyle = '#eaffed';
      ctx.beginPath();
      ctx.arc(shot.x, shot.y, shot.heavy ? 5 : 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(shot.x - shot.vx * .065, shot.y - shot.vy * .065);
      ctx.lineTo(shot.x, shot.y);
      ctx.strokeStyle = '#ff6f5955';
      ctx.lineWidth = 13;
      ctx.stroke();
      ctx.strokeStyle = '#ffab89';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }
}
