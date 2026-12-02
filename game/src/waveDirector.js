import { FOES, UPGRADES, WAVES } from './config.js';
import { spawnBoss } from './bosses.js';
import { spawnFromEdge } from './enemies.js';

export function beginWave(game, wave) {
  game.wave = wave;
  game.spawned = 0;
  game.nextSpawn = game.time + .8;
  game.waveEnd = -1;
  game.bannerUntil = game.time + 2.3;
  game.hudDirty = true;
}
export function waveName(wave) {
  const spec = WAVES[wave - 1];
  return spec?.boss ?? (spec?.roster.length === 1 ? FOES[spec.roster[0]].name : 'MIXED FLEET');
}
export function updateDirector(game, victory) {
  const spec = WAVES[game.wave - 1];
  if (game.spawned < spec.count && game.time >= game.nextSpawn) {
    if (spec.boss) {
      spawnBoss(game);
      game.audio.play('alarm');
    } else {
      spawnFromEdge(game, spec.roster[game.spawned % spec.roster.length], game.spawned);
    }
    game.spawned++;
    game.nextSpawn += (1.88 - 1.22 * spec.pressure) * (spec.roster?.[0] === 4 && spec.roster.length === 1 ? 1.23 : 1);
  }
  if (game.spawned !== spec.count) return;
  for (const enemy of game.enemies) {
    if (enemy.active) return;
  }
  game.cleared = game.wave;
  game.hudDirty = true;
  if (game.wave === WAVES.length) victory(game);
  else {
    game.state = 'upgrade';
    const picks = [];
    while (picks.length < 3) {
      const n = Math.floor(game.random() * UPGRADES.length);
      if (!picks.includes(n)) picks.push(n);
    }
    game.choices = picks;
  }
}
