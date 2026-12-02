import { AUTO_ORBIT, BULLET_SPEED, CHARGE_TIME, CX, CY, FIRE_RATE, HEAVY_DAMAGE, HEAVY_GRAVITY, HEAVY_SPEED,
  LIGHT_DAMAGE, LIGHT_GRAVITY, ORBIT, OVERCHARGE_DAMAGE, OVERCHARGE_GRAVITY, SHIP_SPEED } from './config.js';
import { launch } from './projectiles.js';

export function placePlayer(player, angle) {
  player.angle = angle;
  player.x = CX + Math.cos(angle) * ORBIT;
  player.y = CY + Math.sin(angle) * ORBIT;
}
export function resetPlayer(player) {
  placePlayer(player, 1.92);
  player.aim = player.angle + Math.PI / 2 + .55;
  player.cooldown = 0;
  player.grace = 0;
  player.charge = 0;
  player.spread = 0;
  player.overcharge = 0;
  player.kick = 0;
}
function keyboardAim(player, input) {
  if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) return player.angle;
  if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) return player.angle + Math.PI;
  return player.angle + Math.PI / 2 + .56;
}
function fireVolley(game, heavy) {
  const ship = game.player;
  const upgraded = ship.overcharge > 0;
  const gravity = heavy ? (upgraded ? OVERCHARGE_GRAVITY : HEAVY_GRAVITY) : LIGHT_GRAVITY;
  const damage = heavy ? (upgraded ? OVERCHARGE_DAMAGE : HEAVY_DAMAGE) + game.mods.heavyDamage : LIGHT_DAMAGE;
  const speed = heavy ? HEAVY_SPEED : BULLET_SPEED;
  launch(game, ship.x, ship.y, ship.aim, speed, gravity, damage, heavy);
  if (ship.spread > 0) {
    launch(game, ship.x, ship.y, ship.aim - .19, speed, gravity, damage, heavy);
    launch(game, ship.x, ship.y, ship.aim + .19, speed, gravity, damage, heavy);
  }
  game.fired += ship.spread > 0 ? 3 : 1;
  ship.cooldown = FIRE_RATE * game.mods.fireRate;
  ship.kick = .18;
  game.audio.play(heavy ? 'charge' : 'shoot');
}
export function updatePlayer(game, input, dt) {
  const ship = game.player;
  const left = input.keys.has('ArrowLeft') || input.keys.has('KeyA');
  const right = input.keys.has('ArrowRight') || input.keys.has('KeyD');
  const turn = Number(right) - Number(left);
  placePlayer(ship, ship.angle + (turn * SHIP_SPEED + (input.pointer && !turn ? AUTO_ORBIT : 0)) * dt);
  ship.aim = input.pointer ? Math.atan2(input.y - ship.y, input.x - ship.x) : keyboardAim(ship, input);
  ship.grace = Math.max(0, ship.grace - dt);
  ship.cooldown = Math.max(0, ship.cooldown - dt);
  ship.kick = Math.max(0, ship.kick - dt);
  ship.overcharge = Math.max(0, ship.overcharge - dt);
  ship.spread = Math.max(0, ship.spread - dt);
  const held = input.mouse || input.keys.has('Space');
  ship.charge = held ? Math.min(1, (game.time - input.holdStart) / (CHARGE_TIME * game.mods.chargeTime)) : 0;
  if (input.release >= game.time) {
    if (input.heldFor >= CHARGE_TIME * game.mods.chargeTime - dt) fireVolley(game, true);
    input.release = -1;
  }
  if (ship.cooldown <= 0 && (input.consumePress(game.time) || (held && ship.charge < 1))) fireVolley(game, false);
}
