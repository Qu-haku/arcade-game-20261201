import { CORE, CX, CY, DROP_EVERY, FOES, HIT_GRACE, INTEGRITY, LIVES, MAX_STEPS, ORBIT, PALETTE, POWER_TIME, POWERS, STEP, clearPool, pool, random } from './config.js';
import { createAudio } from './audio.js';
import { removeBoss, updateBoss } from './bosses.js';
import { advanceCamera, createEffects, impact, resetEffects, tickEffects } from './effects.js';
import { createEnemies, isArmourHit, spawnEnemy, updateEnemies } from './enemies.js';
import { createInput } from './input.js';
import { resetPlayer, updatePlayer } from './player.js';
import { createProjectiles, stepProjectiles } from './projectiles.js';
import { buttons, contains, drawFrame, upgradeCards } from './render.js';
import { stageShot, titleTrails } from './shots.js';
import { createSprites } from './sprites.js';
import { beginWave, updateDirector } from './waveDirector.js';
import { createWorld } from './world.js';

const canvas = document.getElementById('cabinet');
const ctx = canvas.getContext('2d', { alpha: false });
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 1) >>> 0;
const world = createWorld(seed);
const sprites = createSprites();
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const game = {
  state: 'title', time: 0, wave: 1, waveEnd: -1, bannerUntil: 0,
  score: 0, combo: 0, multiplier: 1, bestCombo: 0, cleared: 0,
  lives: LIVES, integrity: INTEGRITY, shield: 0,
  message: '', messageUntil: 0, kills: 0, enemyId: 0, staged: false,
  topKills: 0, fired: 0, hits: 0, choices: [],
  mods: { fireRate: 1, chargeTime: 1, heavyDamage: 0, powerTime: 0 },
  random: random(seed), player: {}, boss: { active: false },
  projectiles: createProjectiles(), enemies: createEnemies(), effects: createEffects(),
  pickups: pool(12, () => ({ active: false })), audio: createAudio(), hud: {}, hudDirty: true
};
let frozen = false;
const input = createInput(canvas, action, () => game.time);
resetPlayer(game.player);
titleTrails(game);
frozen = stageShot(game, params.get('shot'));

function resetRun() {
  frozen = false;
  accumulator = 0;
  game.staged = false;
  game.state = 'play';
  game.time = game.score = game.combo = game.bestCombo = game.cleared = game.kills = 0;
  game.topKills = game.fired = game.hits = 0;
  game.choices = [];
  game.mods = { fireRate: 1, chargeTime: 1, heavyDamage: 0, powerTime: 0 };
  game.shield = game.messageUntil = 0;
  game.multiplier = 1;
  game.lives = LIVES;
  game.integrity = INTEGRITY;
  game.random = random(seed);
  clearPool(game.projectiles);
  clearPool(game.enemies);
  clearPool(game.pickups);
  game.boss.active = game.boss.final = false;
  resetEffects(game.effects);
  resetPlayer(game.player);
  input.clear();
  input.pointer = false;
  beginWave(game, 1);
  drawFrame(ctx, game, world, sprites, reduced);
}
function applyUpgrade(game, index) {
  switch (index) {
    case 0: game.mods.fireRate *= .75; break;
    case 1: game.mods.chargeTime *= .7; break;
    case 2: game.mods.heavyDamage += 1.25; break;
    case 3: game.integrity = Math.min(INTEGRITY, game.integrity + 30); break;
    case 4: game.shield += 2; break;
    case 5: game.mods.powerTime += 5; break;
  }
  input.clear();
  game.state = 'play';
  beginWave(game, game.wave + 1);
  game.hudDirty = true;
  game.audio.play('pickup');
}
function action(code, x, y) {
  game.audio.unlock();
  const click = code === 'Click';
  if (code === 'KeyM' || (click && contains(buttons.mute, x, y))) {
    game.audio.toggle();
    drawFrame(ctx, game, world, sprites, reduced);
    return true;
  }
  if (game.state === 'title' && (code === 'Enter' || code === 'Space' || (click && contains(buttons.start, x, y)))) {
    resetRun();
    return true;
  }
  if ((game.state === 'over' || game.state === 'victory') &&
      (code === 'KeyR' || code === 'Enter' || (click && contains(buttons.restart, x, y)))) {
    resetRun();
    return true;
  }
  if (game.state === 'upgrade') {
    let pick = -1;
    if (code === 'Click') pick = game.choices.findIndex((_, i) => contains(upgradeCards[i], x, y));
    else pick = ['Digit1', 'Digit2', 'Digit3'].indexOf(code);
    if (pick >= 0 && game.choices[pick] !== undefined) applyUpgrade(game, game.choices[pick]);
    return true;
  }
  return game.state !== 'play' || frozen;
}
function endRun(state, reason) {
  game.state = state;
  game.message = reason;
  game.hudDirty = true;
  input.clear();
}
function resetCombo() {
  game.combo = 0;
  game.multiplier = 1;
  game.hudDirty = true;
}
function hitPlayer(game, reason) {
  if (game.player.grace > 0 || game.state !== 'play') return;
  game.lives--;
  resetCombo();
  input.clear();
  game.player.charge = 0;
  game.player.grace = HIT_GRACE;
  game.message = reason + '  /  SHIP LOST';
  game.messageUntil = game.time + 1.5;
  impact(game, 2, game.player.x, game.player.y, PALETTE.hot);
  game.audio.play('boom');
  if (game.lives <= 0) endRun('over', reason);
}
function hitCore(game, damage) {
  if (game.state !== 'play') return;
  if (game.shield) {
    game.shield--;
    impact(game, 0, CX, CY + CORE, PALETTE.cyan, 'AEGIS BLOCK');
    game.audio.play('pickup');
  } else {
    game.integrity = Math.max(0, game.integrity - damage);
    resetCombo();
    impact(game, game.integrity ? 1 : 2, CX, CY + CORE, PALETTE.gold, 'CORE −' + damage + '%');
    game.audio.play(game.integrity ? 'hit' : 'boom');
    if (!game.integrity) endRun('over', 'STAR CORE LOST');
  }
  game.hudDirty = true;
}
function dropPickup(game, x, y) {
  for (const item of game.pickups) {
    if (item.active) continue;
    item.active = true;
    item.type = (game.kills / DROP_EVERY - 1) % POWERS.length;
    const angle = Math.atan2(y - CY, x - CX);
    item.x = CX + Math.cos(angle) * ORBIT;
    item.y = CY + Math.sin(angle) * ORBIT;
    item.life = POWER_TIME + game.mods.powerTime;
    break;
  }
}
function updatePickups(game, dt) {
  for (const item of game.pickups) {
    if (!item.active) continue;
    item.life -= dt;
    if (item.life <= 0) item.active = false;
    else if (Math.hypot(item.x - game.player.x, item.y - game.player.y) < 36) {
      item.active = false;
      if (item.type === 0) game.player.spread = POWER_TIME + game.mods.powerTime;
      if (item.type === 1) game.shield = 3;
      if (item.type === 2) game.player.overcharge = POWER_TIME + game.mods.powerTime;
      impact(game, 0, item.x, item.y, PALETTE.cyan, POWERS[item.type]);
      game.audio.play('pickup');
      game.hudDirty = true;
    }
  }
}
function registerKill(enemy, base) {
  game.combo++;
  game.bestCombo = Math.max(game.combo, game.bestCombo);
  const distance = Math.hypot(enemy.x - CX, enemy.y - CY);
  game.multiplier = distance < 161 ? 5 : distance < 221 ? 4 : distance < 282 ? 3 : distance < 375 ? 2 : 1;
  if (game.multiplier === 5) game.topKills++;
  const earned = base * game.multiplier;
  game.score += earned;
  game.kills++;
  if (game.kills % DROP_EVERY === 0) dropPickup(game, enemy.x, enemy.y);
  game.hudDirty = true;
  impact(game, enemy.type >= 6 ? 2 : 1, enemy.x, enemy.y, enemy.color, '+' + earned.toLocaleString('en-US'));
}
function hitEnemy(game, enemy, shot, x, y) {
  game.hits++;
  if (isArmourHit(enemy, x, y)) {
    impact(game, 0, x, y, PALETTE.gold, 'ARMOUR');
    return false;
  }
  enemy.flash = 3;
  enemy.kick = .18;
  if (enemy.type >= 6) {
    game.boss.hp = Math.max(0, game.boss.hp - shot.damage);
    game.hudDirty = true;
    if (game.boss.hp === 0) {
      removeBoss(game);
      registerKill(enemy, 5000);
      game.audio.play('boom');
    } else {
      impact(game, 2, x, y, enemy.color, '−' + shot.damage);
      game.audio.play('hit');
    }
  } else {
    enemy.hp -= shot.damage;
    if (enemy.hp <= 0) {
      enemy.active = false;
      registerKill(enemy, FOES[enemy.type].score);
      if (enemy.type === 3) {
        const ex = enemy.x;
        const ey = enemy.y;
        const dx = Math.sin(enemy.angle) * 16;
        const dy = Math.cos(enemy.angle) * 16;
        spawnEnemy(game, 5, ex + dx, ey - dy);
        spawnEnemy(game, 5, ex - dx, ey + dy);
      }
      game.audio.play('hit');
    } else {
      impact(game, 1, x, y, enemy.color);
      game.audio.play('hit');
    }
  }
  return true;
}
function step() {
  game.time += STEP;
  if (game.state !== 'play') return;
  updatePlayer(game, input, STEP);
  updateEnemies(game, STEP, hitCore, hitPlayer);
  if (game.state !== 'play') return;
  updateBoss(game, STEP, hitCore, hitPlayer);
  if (game.state !== 'play') return;
  stepProjectiles(game, STEP, hitEnemy, hitCore, hitPlayer);
  if (game.state !== 'play') return;
  updatePickups(game, STEP);
  tickEffects(game.effects, STEP);
  updateDirector(game, () => endRun('victory', 'ALL TEN WAVES CLEARED'));
}
let previous = performance.now();
let accumulator = 0;
function frame(now) {
  if (!frozen) {
    const elapsed = Math.max(0, (now - previous) / 1000);
    const blocked = Math.min(elapsed, game.effects.stop);
    advanceCamera(game.effects, elapsed);
    if (game.state === 'play' || game.state === 'title') {
      accumulator = Math.min(MAX_STEPS * STEP, accumulator + Math.min(.09, elapsed - blocked));
      while (accumulator >= STEP && game.effects.stop <= 0) {
        accumulator -= STEP;
        step();
      }
      if (game.effects.stop > 0) accumulator = 0;
    }
  }
  previous = now;
  drawFrame(ctx, game, world, sprites, reduced);
  requestAnimationFrame(frame);
}
drawFrame(ctx, game, world, sprites, reduced);
requestAnimationFrame(frame);
