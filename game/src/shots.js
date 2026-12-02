import { BULLET_SPEED, CORE, CX, CY, HEAVY_GRAVITY, HEAVY_SPEED, LIGHT_GRAVITY, STEP } from './config.js';
import { spawnBoss } from './bosses.js';
import { spawnEnemy } from './enemies.js';
import { impact, tickEffects } from './effects.js';
import { bend, recordTrail } from './gravity.js';
import { placePlayer } from './player.js';
import { launch } from './projectiles.js';

function arc(game, angle, distance, turn, frames, heavy, title = false) {
  const shot = launch(game, CX + Math.cos(angle) * distance, CY + Math.sin(angle) * distance,
    angle + turn, heavy ? HEAVY_SPEED : BULLET_SPEED, heavy ? HEAVY_GRAVITY : LIGHT_GRAVITY, 1, heavy);
  for (let i = 0; i < frames; i++) {
    bend(shot, STEP);
    shot.x += shot.vx * STEP;
    shot.y += shot.vy * STEP;
    if (Math.hypot(shot.x - CX, shot.y - CY) < CORE + 8) break;
    recordTrail(shot);
  }
  if (title) {
    for (let n = 0; n < shot.trailX.length; n++) {
      shot.trailX[n] = 894 + (shot.trailX[n] - CX) * 1.42;
      shot.trailY[n] = 383 + (shot.trailY[n] - CY) * 1.42;
    }
    shot.x = 894 + (shot.x - CX) * 1.42;
    shot.y = 383 + (shot.y - CY) * 1.42;
  }
  return shot;
}
export function titleTrails(game) {
  arc(game, 1.09, 268, 2.34, 62, true, true);
  arc(game, 1.06, 276, 2.28, 54, true, true);
  arc(game, 1.13, 291, 2.05, 41, false, true);
  arc(game, -1.31, 264, -2.34, 56, true, true);
}
export function stageShot(game, name) {
  if (name === 'title') return true;
  if (!['cover', 'boss', 'gameover', 'peak', 'upgrade'].includes(name)) return false;
  for (const shot of game.projectiles) shot.active = false;
  game.state = name === 'gameover' ? 'over' : name === 'upgrade' ? 'upgrade' : 'play';
  game.time = 24;
  game.wave = name === 'boss' || name === 'peak' ? 5 : 8;
  game.cleared = game.wave === 5 ? 4 : name === 'upgrade' ? 8 : 7;
  game.lives = name === 'gameover' ? 0 : 2;
  game.integrity = name === 'gameover' ? 0 : 68;
  game.score = name === 'peak' ? 21480 : name === 'boss' ? 18750 : 48275;
  game.bestCombo = name === 'boss' ? 12 : 31;
  game.multiplier = name === 'boss' ? 3 : 4;
  game.message = name === 'upgrade' ? '' : 'STAR CORE LOST';
  game.shield = name === 'cover' || name === 'peak' ? 2 : 0;
  game.staged = true;
  game.player.charge = .74;
  game.player.spread = game.shield ? 6 : 0;
  placePlayer(game.player, name === 'boss' ? 2.30 : 1.95);
  game.player.aim = name === 'boss' ? -.32 : 3.82;
  if (name === 'gameover') {
    game.kills = 86;
    game.topKills = 11;
    game.fired = 214;
    game.hits = 139;
    return true;
  }
  game.combo = name === 'boss' ? 9 : 12;
  if (name === 'cover') {
    const lead = arc(game, 1.92, 268, 2.34, 75, true);
    const heading = Math.atan2(lead.vy, lead.vx);
    spawnEnemy(game, 2, lead.x + Math.cos(heading) * 34, lead.y + Math.sin(heading) * 34);
    arc(game, 1.91, 273, 2.26, 54, true);
    arc(game, 1.94, 267, 1.97, 35, false);
    arc(game, 1.91, 265, 1.98, 24, false);
    arc(game, -.35, 250, -2.09, 36, true);
    arc(game, -.38, 253, -2.05, 29, false);
    spawnEnemy(game, 3, 980, 515);
    spawnEnemy(game, 1, 421, 218);
    spawnEnemy(game, 1, 1070, 420);
    spawnEnemy(game, 0, 330, 472);
    spawnEnemy(game, 2, 868, 332);
    const sniper = spawnEnemy(game, 4, 1024, 244);
    sniper.warning = .5;
    sniper.warnAngle = 2.39;
    const pickup = game.pickups[0];
    pickup.active = true;
    pickup.type = 2;
    pickup.x = 864;
    pickup.y = 590;
    launch(game, 853, 489, 3.44, 630, 0, 22);
    launch(game, 798, 577, 3.90, 650, 0, 22);
    impact(game, 2, 397, 449, '#ffb681', '+1,000');
    impact(game, 1, 916, 385, '#a6fff1', '+600');
  } else if (name === 'boss') {
    spawnBoss(game);
    const boss = game.boss;
    boss.phase = 3.3;
    boss.warnAngle = 2.55;
    boss.hp = Math.round(boss.maxHp * .64);
    arc(game, 2.30, 269, -2.29, 62, true);
    arc(game, 2.30, 269, -2.03, 37, false);
    arc(game, -.8, 250, 2.12, 42, true);
    arc(game, -.82, 260, 2.08, 36, false);
    arc(game, 2.3, 268, -1.85, 14, false);
    impact(game, 2, 914, 286, '#ff9c80', '+750');
    launch(game, 816, 511, 2.72, 620, 0, 25);
  } else if (name === 'peak') {
    placePlayer(game.player, 2.30);
    game.player.aim = -.32;
    spawnBoss(game);
    const boss = game.boss;
    boss.phase = 3.3;
    boss.warnAngle = 2.55;
    boss.hp = Math.round(boss.maxHp * .55);
    spawnEnemy(game, 2, 795, 310);
    spawnEnemy(game, 1, 421, 218);
    spawnEnemy(game, 0, 330, 472);
    const sniper = spawnEnemy(game, 4, 1024, 244);
    sniper.warning = .5;
    sniper.warnAngle = 2.39;
    arc(game, 2.30, 269, -2.29, 62, true);
    arc(game, 2.30, 269, -2.03, 37, false);
    arc(game, -.8, 250, 2.12, 42, true);
    arc(game, -.82, 260, 2.08, 36, false);
    arc(game, 2.3, 268, -1.85, 14, false);
    arc(game, 1.92, 268, 2.34, 75, true);
    arc(game, -.35, 250, -2.09, 36, true);
    impact(game, 2, 848, 362, '#a6fff1', 'CORE ×4 +1,000');
    impact(game, 1, 397, 449, '#ffb681', '+200');
    const pickup = game.pickups[0];
    pickup.active = true;
    pickup.type = 2;
    pickup.x = 864;
    pickup.y = 590;
    launch(game, 853, 489, 3.44, 630, 0, 22);
    launch(game, 798, 577, 3.90, 650, 0, 22);
  } else if (name === 'upgrade') {
    game.kills = 86;
    placePlayer(game.player, 1.95);
    game.player.aim = 3.82;
    game.choices = [0, 2, 5];
    arc(game, 1.92, 268, 2.34, 75, true);
    arc(game, 1.91, 273, 2.26, 54, true);
    arc(game, -.35, 250, -2.09, 36, true);
    const pickup = game.pickups[0];
    pickup.active = true;
    pickup.type = 0;
    pickup.x = 864;
    pickup.y = 590;
  }
  tickEffects(game.effects, .14);
  game.effects.trauma = game.effects.stop = 0;
  game.hudDirty = true;
  return true;
}
