import { HEIGHT, ORBIT, PALETTE as C, POWERS, TAU, UPGRADES, WIDTH } from './config.js';
import { drawBossSweep } from './bosses.js';
import { drawEnemyWarning } from './enemies.js';
import { drawEffects, shakeCamera, springScale } from './effects.js';
import { drawAimGuide } from './gravity.js';
import { drawProjectiles } from './projectiles.js';
import { drawShip } from './sprites.js';
import { waveName } from './waveDirector.js';
import { drawOrbitalField, drawSpace, drawWorld } from './world.js';

const display = '"Arial Black", "DejaVu Sans", sans-serif';
const mono = '"DejaVu Sans Mono", monospace';
const aimProbe = {};
export const buttons = {
  mute: { x: 1091, y: 735, w: 146, h: 40 },
  start: { x: 74, y: 467, w: 270, h: 61 },
  restart: { x: 95, y: 584, w: 290, h: 64 }
};
export const upgradeCards = [
  { x: 110, y: 336, w: 340, h: 216 },
  { x: 470, y: 336, w: 340, h: 216 },
  { x: 830, y: 336, w: 340, h: 216 }
];
export function contains(box, x, y) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}
function type(ctx, value, x, y, size, color = C.ink, align = 'left', face = mono) {
  ctx.font = '900 ' + size + 'px ' + face;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}
function line(ctx, x, y, endX, endY, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.stroke();
}
function button(ctx, bounds, label, accent) {
  const { x, y, w, h } = bounds;
  ctx.fillStyle = accent ? C.cyan : '#101c27';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent ? '#cefff1' : '#456475';
  ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
  type(ctx, label, x + w / 2, y + h / 2 + 7, accent ? 23 : 18, accent ? '#081822' : C.ink, 'center');
}
export function refreshHud(game) {
  const hud = game.hud;
  hud.score = String(game.score).padStart(7, '0');
  hud.wave = String(game.wave).padStart(2, '0') + ' / 10';
  hud.core = game.integrity + '%';
  hud.combo = '×' + game.multiplier;
  hud.name = waveName(game.wave);
  hud.next = game.wave < 10 ? 'NEXT WAVE  /  ' + waveName(game.wave + 1) : 'FINAL WAVE';
  hud.bossHp = game.boss.active ? game.boss.hp / game.boss.maxHp : 0;
  game.hudDirty = false;
}
function drawHud(ctx, game, sprites) {
  const hud = game.hud;
  ctx.fillStyle = '#080d17ee';
  ctx.fillRect(0, 0, WIDTH, 106);
  line(ctx, 40, 105, 1240, 105, '#65929b85');
  type(ctx, 'LIVES', 48, 34, 22, C.muted);
  for (let n = 0; n < 3; n++) {
    ctx.globalAlpha = n < game.lives ? 1 : .32;
    drawShip(ctx, sprites.normal[9], 65 + 49 * n, 67, -Math.PI / 2, .59);
  }
  ctx.globalAlpha = 1;
  type(ctx, 'CORE INTEGRITY', 234, 34, 18, C.muted);
  type(ctx, hud.core, 445, 34, 18, C.ink, 'right');
  for (let n = 0; n < 10; n++) {
    ctx.fillStyle = n * 10 < game.integrity ? (game.integrity < 36 ? C.hot : C.gold) : '#293846';
    ctx.fillRect(235 + 21 * n, 53, 17, 13);
  }
  if (game.shield) type(ctx, 'AEGIS ×' + game.shield, 235, 90, 18, C.cyan);
  type(ctx, 'SCORE', 640, 29, 21, C.muted, 'center');
  type(ctx, hud.score, 640, 80, 48, C.ink, 'center');
  type(ctx, 'WAVE', 1230, 33, 22, C.muted, 'right');
  type(ctx, hud.wave, 1230, 80, 39, C.ink, 'right');
  type(ctx, hud.name, 1049, 78, 19, C.gold, 'right');
  if (game.boss.active) {
    const y = 130;
    ctx.fillStyle = '#241821';
    ctx.fillRect(381, y, 518, 12);
    ctx.fillStyle = C.hot;
    ctx.fillRect(381, y, 518 * hud.bossHp, 12);
    type(ctx, hud.name, 381, y - 6, 15, C.gold);
    type(ctx, Math.round(hud.bossHp * 100) + '%', 899, y - 6, 15, C.hot, 'right');
    type(ctx, game.boss.phase >= 2.65 && game.boss.phase < 4 ? 'SWEEP INCOMING' : hud.name, 640, y + 41, 21, C.hot, 'center');
  } else if (game.time < game.bannerUntil || game.waveEnd >= 0) {
    type(ctx, game.waveEnd >= 0 ? 'WAVE CLEARED' : hud.name, 640, 149, 25, C.gold, 'center');
    type(ctx, game.waveEnd >= 0 ? hud.next : game.wave === 1 ? 'HOLD + RELEASE TO ARC A HEAVY SHOT' : hud.next, 640, 176, 18, C.ink, 'center');
  }
  if (game.messageUntil > game.time) type(ctx, game.message, 640, 706, 25, C.hot, 'center');
  ctx.fillStyle = '#080d17ee';
  ctx.fillRect(0, 724, WIDTH, 76);
  line(ctx, 40, 724, 1240, 724, '#65929b85');
  type(ctx, 'ORBITBREAKER', 47, 765, 27, C.ink, 'left', display);
  line(ctx, 298, 743, 298, 772, '#456475');
  type(ctx, hud.next, 326, 764, 21, C.muted);
  if (game.player.spread > 0) type(ctx, 'SPREAD', 1036, 764, 19, C.cyan, 'right');
  if (game.player.overcharge > 0) type(ctx, 'OVERCHARGE', 1036, 739, 18, C.cyan, 'right');
  button(ctx, buttons.mute, game.audio.muted ? 'M · MUTED' : 'M · SOUND', false);
}
function drawPlayer(ctx, game, sprites) {
  const ship = game.player;
  const x = Math.max(68, Math.min(1212, ship.x - 35));
  const y = ship.y > 635 ? ship.y - 47 : ship.y + 47;
  ctx.globalAlpha = ship.grace > 0 ? .58 + Math.sin(game.time * 34) * .32 : 1;
  drawShip(ctx, sprites.normal[9], ship.x, ship.y, ship.aim, 1.12, springScale(ship.kick / .18), .6 + .4 * Math.sin(game.time * 29));
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#050b14e8';
  ctx.fillRect(x - 6, y - 27, 135, 38);
  type(ctx, game.hud.combo, x, y - 5, 23, C.gold);
  type(ctx, ship.charge >= 1 ? 'READY' : 'CHARGE', x + 45, y - 6, 18, C.ink);
  ctx.fillStyle = '#32515b';
  ctx.fillRect(x + 45, y + 1, 75, 5);
  ctx.fillStyle = C.cyan;
  ctx.fillRect(x + 45, y + 1, 75 * ship.charge, 5);
  if (game.combo >= 2) type(ctx, game.combo + ' KILL STREAK', x, y + 30, 15, C.gold);
}
function drawPickups(ctx, game) {
  for (const item of game.pickups) {
    if (!item.active) continue;
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#122f35';
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 3;
    ctx.fillRect(-10, -10, 20, 20);
    ctx.strokeRect(-10, -10, 20, 20);
    ctx.restore();
    type(ctx, POWERS[item.type], item.x, item.y + 31, 18, C.cyan, 'center');
  }
}
function drawBattle(ctx, game, world, sprites, reduced) {
  ctx.save();
  shakeCamera(ctx, game.effects, reduced);
  drawBossSweep(ctx, game.boss);
  for (const enemy of game.enemies) {
    if (enemy.active) drawEnemyWarning(ctx, enemy);
  }
  drawWorld(ctx, world, game.time, game.shield);
  if (game.player.charge > 0 && !game.staged) drawAimGuide(ctx, game.player, aimProbe);
  drawProjectiles(ctx, game.projectiles);
  drawPickups(ctx, game);
  for (const enemy of game.enemies) {
    if (!enemy.active) continue;
    const sprite = enemy.flash > 0 ? sprites.flash[enemy.type] :
      game.boss.final && enemy.type >= 6 ? sprites.final[enemy.type - 6] : sprites.normal[enemy.type];
    drawShip(ctx, sprite, enemy.x, enemy.y, enemy.angle, enemy.type >= 6 ? 1.28 : 1, springScale(enemy.kick / .18));
    if (enemy.flash > 0) enemy.flash--;
  }
  drawPlayer(ctx, game, sprites);
  drawEffects(ctx, game.effects);
  ctx.restore();
}
function drawTitle(ctx, game, world, sprites) {
  drawOrbitalField(ctx, world, 894, 383, 1.42, game.time, 0);
  drawProjectiles(ctx, game.projectiles);
  const angle = .68 + game.time * .23;
  drawShip(ctx, sprites.normal[9], 894 + Math.cos(angle) * ORBIT * 1.42, 383 + Math.sin(angle) * ORBIT * 1.42, angle + 2.6, 1.43, 0, .8);
  const shade = ctx.createLinearGradient(0, 0, 822, 0);
  shade.addColorStop(0, '#080d17');
  shade.addColorStop(.58, '#080d17ee');
  shade.addColorStop(1, '#080d1700');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 822, HEIGHT);
  line(ctx, 75, 118, 504, 118, '#7ef9e67a');
  type(ctx, 'DEFEND THE STAR CORE', 75, 101, 23, C.cyan);
  type(ctx, 'ORBIT', 66, 231, 127, C.ink, 'left', display);
  type(ctx, 'BREAKER', 67, 337, 124, C.ink, 'left', display);
  type(ctx, 'Curve your shots around the planet.', 75, 389, 24, C.ink);
  type(ctx, 'Break the fleet hiding behind it.', 75, 422, 24, C.gold);
  button(ctx, buttons.start, 'LAUNCH  ↵', true);
  type(ctx, '10 WAVES  •  5 ENEMY TYPES', 75, 582, 24, C.ink);
  type(ctx, '2 BOSSES  •  3 POWER-UPS', 75, 614, 24, C.ink);
  line(ctx, 75, 656, 1205, 656, '#6ca2ad75');
  type(ctx, 'A / D OR ← / →   STEER     W / S   AIM OUT / IN', 75, 690, 18, C.muted);
  type(ctx, 'MOUSE  AIM + AUTO-ORBIT   SPACE / CLICK  FIRE   HOLD + RELEASE  HEAVY SHOT', 75, 723, 18, C.ink);
  button(ctx, buttons.mute, game.audio.muted ? 'M · MUTED' : 'M · SOUND', false);
}
function drawEnd(ctx, game, world) {
  drawOrbitalField(ctx, world, 891, 428, 1.43, game.time, 0);
  ctx.save();
  ctx.translate(891, 428);
  ctx.strokeStyle = game.state === 'victory' ? '#9efdebab' : '#ff93698e';
  ctx.lineWidth = 4;
  for (let n = 0; n < 20; n++) {
    const angle = n * TAU / 20 + .09;
    line(ctx, Math.cos(angle) * 172, Math.sin(angle) * 172, Math.cos(angle) * (198 + n % 4 * 10), Math.sin(angle) * (198 + n % 4 * 10), ctx.strokeStyle);
  }
  ctx.restore();
  const shade = ctx.createLinearGradient(0, 0, 950, 0);
  shade.addColorStop(0, '#080d17');
  shade.addColorStop(.60, '#080d17ef');
  shade.addColorStop(1, '#080d1700');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 950, HEIGHT);
  type(ctx, 'ORBITBREAKER', 95, 103, 29, C.ink, 'left', display);
  line(ctx, 95, 122, 719, 122, '#7ef9e67a');
  type(ctx, game.state === 'victory' ? 'CORE SAVED' : 'GAME OVER', 87, 253, 98, game.state === 'victory' ? C.cyan : C.hot, 'left', display);
  type(ctx, game.message, 95, 297, 24, C.muted);
  type(ctx, 'FINAL SCORE', 96, 363, 25, C.ink);
  type(ctx, game.hud.score, 89, 452, 85, C.ink);
  type(ctx, 'WAVES CLEARED  ' + game.cleared + '/10', 95, 506, 22, C.gold);
  type(ctx, 'BEST COMBO  ×' + game.bestCombo, 413, 506, 22, C.cyan);
  type(ctx, 'KILLS  ' + game.kills, 660, 506, 22, C.gold);
  type(ctx, '×5 KILLS  ' + game.topKills, 95, 544, 22, C.gold);
  type(ctx, 'ACCURACY  ' + (game.fired ? Math.round(game.hits / game.fired * 100) : 0) + '%', 413, 544, 22, C.cyan);
  const grade = game.score >= 55000 ? 'S' : game.score >= 40000 ? 'A' : game.score >= 25000 ? 'B' : game.score >= 12000 ? 'C' : 'D';
  type(ctx, 'GRADE', 520, 363, 25, C.muted);
  type(ctx, grade, 513, 452, 85, C.gold, 'left', display);
  button(ctx, buttons.restart, 'RESTART  /  R', true);
  button(ctx, buttons.mute, game.audio.muted ? 'M · MUTED' : 'M · SOUND', false);
}
function drawUpgrade(ctx, game) {
  ctx.fillStyle = '#05090fdd';
  ctx.fillRect(0, 106, WIDTH, 618);
  type(ctx, 'WAVE ' + game.cleared + ' CLEARED', 640, 218, 44, C.gold, 'center', display);
  type(ctx, 'CHOOSE AN UPGRADE', 640, 272, 25, C.ink, 'center');
  for (let i = 0; i < game.choices.length; i++) {
    const card = upgradeCards[i];
    const up = UPGRADES[game.choices[i]];
    ctx.fillStyle = '#0d1622';
    ctx.fillRect(card.x, card.y, card.w, card.h);
    ctx.strokeStyle = '#456475';
    ctx.strokeRect(card.x + .5, card.y + .5, card.w - 1, card.h - 1);
    type(ctx, String(i + 1), card.x + 28, card.y + 58, 30, C.cyan);
    type(ctx, up.name, card.x + 24, card.y + 118, 25, C.ink, 'left', display);
    type(ctx, up.desc, card.x + 24, card.y + 158, 17, C.muted);
    type(ctx, 'PRESS ' + (i + 1) + ' OR CLICK', card.x + card.w / 2, card.y + 192, 15, C.muted, 'center');
  }
}
export function drawFrame(ctx, game, world, sprites, reduced) {
  if (game.hudDirty) refreshHud(game);
  drawSpace(ctx, world, game.time);
  if (game.state === 'title') drawTitle(ctx, game, world, sprites);
  else if (game.state === 'play') {
    drawBattle(ctx, game, world, sprites, reduced);
    drawHud(ctx, game, sprites);
  } else if (game.state === 'upgrade') {
    drawBattle(ctx, game, world, sprites, reduced);
    drawHud(ctx, game, sprites);
    drawUpgrade(ctx, game);
  } else drawEnd(ctx, game, world);
}
