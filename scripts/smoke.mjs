import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SourceTextModule, createContext } from 'node:vm';

const noop = () => {};
const gradient = { addColorStop: noop };
const frames = [];
const texts = [];
const handlers = new Map();
const context2d = new Proxy({
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  createRadialGradient: () => gradient,
  createLinearGradient: () => gradient,
  fillText: (text, ...position) => texts.push([text, ...position])
}, { get: (target, key) => key in target ? target[key] : noop });
const listen = (type, callback) => handlers.set(type, callback);
const canvas = {
  getContext: () => context2d, addEventListener: listen,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 800 }),
  setPointerCapture: noop
};
const audio = class {
  state = 'running';
  currentTime = 0;
  destination = {};
  createOscillator() {
    return { frequency: { setValueAtTime: noop, exponentialRampToValueAtTime: noop }, connect: node => node, start: noop, stop: noop };
  }
  createGain() {
    return { gain: { setValueAtTime: noop, exponentialRampToValueAtTime: noop }, connect: noop };
  }
};
let now = 0;
const context = createContext({
  URLSearchParams, AudioContext: audio, performance: { now: () => now }, window: { addEventListener: listen },
  matchMedia: () => ({ matches: false }), location: { search: process.argv[2] ?? '' },
  document: { getElementById: () => canvas, createElement: () => ({ getContext: () => context2d }) },
  requestAnimationFrame: next => frames.push(next)
});
const loaded = new Map();
async function load(url) {
  if (!loaded.has(url)) {
    const source = await readFile(new URL(url), 'utf8');
    loaded.set(url, new SourceTextModule(source + (url.endsWith('/main.js') ? '\nexport { game, hitEnemy, hitPlayer, input };' : ''),
      { context, identifier: url }));
  }
  return loaded.get(url);
}
const entry = await load(new URL('../game/src/main.js', import.meta.url).href);
await entry.link((specifier, module) => load(new URL(specifier, module.identifier).href));
await entry.evaluate();
const { game, input } = entry.namespace;
const { beginWave } = [...loaded.values()].find(module => module.identifier.endsWith('/waveDirector.js')).namespace;
const { spawnEnemy } = [...loaded.values()].find(module => module.identifier.endsWith('/enemies.js')).namespace;
const { spawnBoss } = [...loaded.values()].find(module => module.identifier.endsWith('/bosses.js')).namespace;
const { bend } = [...loaded.values()].find(module => module.identifier.endsWith('/gravity.js')).namespace;
const { CX, CY, STEP, WAVES } = [...loaded.values()].find(module => module.identifier.endsWith('/config.js')).namespace;
const tick = () => {
  now += 1000 / 60;
  texts.length = 0;
  frames.shift()(now);
};
const ticks = count => { for (let n = 0; n < count; n++) tick(); };
const key = (type, code) => handlers.get(type)({ code, preventDefault: noop });
const pointer = (type, x, y) => handlers.get(type)({ button: 0, clientX: x, clientY: y });
if (process.argv[2]) {
  const expected = {
    cover: ['SCORE', 'LIVES', 'WAVE', 'CORE INTEGRITY'],
    boss: ['05 / 10', 'RINGBREAKER', 'SWEEP INCOMING'],
    peak: ['SCORE', 'LIVES', 'WAVE', 'CORE INTEGRITY', 'RINGBREAKER', 'SWEEP INCOMING'],
    upgrade: ['WAVE 8 CLEARED', 'CHOOSE AN UPGRADE', 'RAPID CYCLER', 'HEAVY CALIBRE', 'DEEP RESERVES'],
    gameover: ['GAME OVER', 'FINAL SCORE', '0048275', 'KILLS  86', 'ACCURACY  65%']
  }[new URLSearchParams(process.argv[2]).get('shot')];
  const start = game.time;
  ticks(4);
  assert.equal(game.time, start);
  for (const label of expected) assert(texts.some(([text]) => text === label), label);
  if (game.state === 'play') assert(game.projectiles.some(shot => shot.active && shot.heavy && shot.length >= 40));
  console.log(game.state, game.wave, expected.join(' / '));
  process.exit();
}
key('keydown', 'Enter');
assert.equal(game.state, 'play');
const initial = game.player.angle;
key('keydown', 'KeyD');
ticks(5);
key('keyup', 'KeyD');
assert(game.player.angle > initial);
key('keydown', 'Space');
ticks(2);
key('keyup', 'Space');
assert(game.projectiles.some(shot => shot.active && shot.gravity > 0));

function aimAt(target, heavy) {
  const ship = game.player;
  const gravity = heavy ? 4.1 : 1.65;
  const speed = heavy ? 395 : 480;
  const direct = Math.atan2(target.y - ship.y, target.x - ship.x);
  for (let n = 0; n <= 150; n++) {
    const angle = direct + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .038;
    const shot = { x: ship.x, y: ship.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, gravity };
    for (let p = 0; p < 84; p++) {
      bend(shot, STEP);
      shot.x += shot.vx * STEP;
      shot.y += shot.vy * STEP;
      if (Math.hypot(shot.x - CX, shot.y - CY) < 105) break;
      if (Math.hypot(shot.x - target.x, shot.y - target.y) < 8) return angle;
    }
  }
  return direct;
}
function aim(angle) {
  pointer('pointermove', game.player.x + Math.cos(angle) * 200, game.player.y + Math.sin(angle) * 200);
}
const observed = new Set();
let firing = false;
for (let i = 0; i < 1400 && game.wave < 2 && (game.state === 'play' || game.state === 'upgrade'); i++) {
  if (game.state === 'upgrade') {
    key('keydown', 'Digit1');
    continue;
  }
  const enemy = game.enemies.find(enemy => enemy.active);
  if (enemy) {
    const angle = aimAt(enemy, false);
    aim(angle);
    if (!firing) {
      pointer('pointerdown', input.x, input.y);
      firing = true;
    }
    if (game.player.charge > .46) {
      pointer('pointerup', input.x, input.y);
      firing = false;
    }
  }
  const score = game.score;
  tick();
  if (game.score > score) observed.add('DRIFTER');
}
assert.equal(game.wave, 2);
assert(observed.has('DRIFTER'));
console.log('Reached wave 2 in normal progression; score', game.score);

const foes = ['DRIFTER', 'DART', 'SHIELDER', 'SPLITTER', 'SNIPER'];
for (let type = 0; type < foes.length; type++) {
  key('keydown', 'KeyM');
  for (const enemy of game.enemies) enemy.active = false;
  for (const shot of game.projectiles) shot.active = false;
  input.clear();
  beginWave(game, type + 1);
  game.spawned = WAVES[game.wave - 1].count - 1;
  game.nextSpawn = Infinity;
  const ship = game.player;
  const distance = 344;
  const target = spawnEnemy(game, type, CX + Math.cos(ship.angle) * distance, CY + Math.sin(ship.angle) * distance);
  const id = target.id;
  const score = game.score;
  for (let n = 0; n < 130 && target.active && target.id === id; n++) {
    aim(aimAt(target, game.player.charge > .94));
    if (!input.mouse) pointer('pointerdown', input.x, input.y);
    else if (game.player.charge >= 1) pointer('pointerup', input.x, input.y);
    tick();
  }
  assert(game.score > score && (!target.active || target.id !== id), foes[type]);
  observed.add(foes[type]);
}
console.log('Killed using input in controlled encounters:', [...observed].join(', '));
for (const enemy of game.enemies) enemy.active = false;
input.clear();
game.nextSpawn = Infinity;
for (let n = 0; n < 3; n++) {
  const before = game.lives;
  spawnEnemy(game, 0, game.player.x, game.player.y);
  ticks(10);
  assert.equal(game.lives, before - 1);
  if (game.state === 'play') ticks(110);
}
assert.equal(game.state, 'over');
assert(texts.some(([label]) => label === 'FINAL SCORE'));
key('keydown', 'KeyR');
assert.equal(game.state, 'play');
assert.equal(game.time, 0);
assert.equal(game.lives, 3);
assert.equal(game.score, 0);
assert.equal(game.wave, 1);
console.log('Three collision deaths; game over and same-event keyboard restart');
for (const enemy of game.enemies) enemy.active = false;
game.nextSpawn = Infinity;
game.integrity = 1;
spawnEnemy(game, 0, CX, CY);
ticks(2);
assert.equal(game.state, 'over');
pointer('pointerdown', 140, 584);
assert.equal(game.state, 'play');
assert.equal(game.time, 0);
console.log('Core destruction and same-event mouse restart');
for (const wave of [5, 10]) {
  if (game.state === 'upgrade') key('keydown', 'Digit2');
  beginWave(game, wave);
  game.nextSpawn = Infinity;
  game.spawned = 1;
  spawnBoss(game);
  game.boss.hp = 1;
  const core = game.enemies.find(enemy => enemy.active && enemy.type === 6);
  for (let n = 0; n < 260 && game.boss.active; n++) {
    aim(aimAt(core, game.player.charge > .94));
    if (!input.mouse) pointer('pointerdown', input.x, input.y);
    else if (game.player.charge >= 1) pointer('pointerup', input.x, input.y);
    tick();
  }
  assert(!game.boss.active);
  assert.equal(game.cleared, wave);
}
assert.equal(game.state, 'victory');
console.log('Both boss encounters defeated at reduced HP; wave 10 enters victory');
