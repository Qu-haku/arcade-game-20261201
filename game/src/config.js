/* ORBITBREAKER — systems index (all tuning values live in this file):
   Scoring: foe score x risk multiplier by kill distance from the core (x5 <161, x4 <221, x3 <282, x2 <375, else x1).
   Combo +1 per kill, resets when the ship or the core is hit. The results screen grades the run (S/A/B/C/D) with kills, x5 kills and accuracy (hits / shots fired).
   A power-up drops every 6 kills, lasts 10s: SPREAD (3-way shot), AEGIS (shield blocks 3 core hits), OVERCHARGE (heavy shot damage 3.75 -> 5.8).
   After each cleared wave the player drafts 1 of 3 upgrades (UPGRADES) — fire rate, charge speed, heavy damage, core repair, shield, power-up duration — so every run builds differently.
   10 waves (WAVES: pressure, roster, count; foe HP x1.15 per wave), 5 foe types + SPLITTER fragments (FOES),
   2 bosses (BOSSES: RINGBREAKER sweep .43 / STAR EATER .61; core damage 25 / 34). Core integrity 100, lives 3. */
export const WIDTH = 1280;
export const HEIGHT = 800;
export const CX = 640;
export const CY = 415;
export const STEP = 1 / 60;
export const MAX_STEPS = 5;
export const TAU = Math.PI * 2;
export const CORE = 108;
export const ORBIT = 268;
export const FIELD = 7500000;
export const SOFTEN = 11500;
export const SHIP_SPEED = 2.65;
export const AUTO_ORBIT = 0.33;
export const BULLET_SPEED = 480;
export const LIGHT_GRAVITY = 1.65;
export const HEAVY_SPEED = 395;
export const HEAVY_GRAVITY = 4.1;
export const OVERCHARGE_GRAVITY = 6;
export const LIGHT_DAMAGE = 1;
export const HEAVY_DAMAGE = 3.75;
export const OVERCHARGE_DAMAGE = 5.8;
export const CHARGE_TIME = 0.62;
export const FIRE_RATE = 0.16;
export const BUFFER = 0.15;
export const LIVES = 3;
export const INTEGRITY = 100;
export const HIT_GRACE = 1.65;
export const DROP_EVERY = 6;
export const POWER_TIME = 10;
export const HP_GROWTH = 1.15;
export const WAVE_BREATHER = 2.8;
export const PALETTE = {
  space: '#080c15', ink: '#f5f1dd', muted: '#a4bdc5',
  cyan: '#78faea', hot: '#ff8b72', gold: '#ffd18c', line: '#263948'
};
export const FOES = [
  { name: 'DRIFTER', hp: 1, speed: 62, radius: 18, color: '#ff9c70', score: 100 },
  { name: 'DART', hp: 0.83, speed: 103, radius: 16, color: '#ef8bb1', score: 150 },
  { name: 'SHIELDER', hp: 1.18, speed: 52, radius: 23, color: '#ffcf88', score: 250 },
  { name: 'SPLITTER', hp: 1.28, speed: 67, radius: 22, color: '#cfb3ff', score: 200 },
  { name: 'SNIPER', hp: 1.18, speed: 75, radius: 20, color: '#ff8a87', score: 225 },
  { name: 'FRAGMENT', hp: 0.4, speed: 123, radius: 11, color: '#e2b4ff', score: 65 }
];
export const WAVES = [
  { pressure: .60, roster: [0], count: 7 },
  { pressure: .72, roster: [1], count: 9 },
  { pressure: .81, roster: [2], count: 8 },
  { pressure: .67, roster: [3], count: 8 },
  { pressure: .92, boss: 'RINGBREAKER', count: 1 },
  { pressure: .65, roster: [4], count: 8 },
  { pressure: .78, roster: [0, 2, 4, 1], count: 13 },
  { pressure: .89, roster: [3, 4, 2, 1], count: 15 },
  { pressure: .74, roster: [1, 0, 3, 2, 4], count: 14 },
  { pressure: .95, boss: 'STAR EATER', count: 1 }
];
export const BOSSES = [
  { name: 'RINGBREAKER', hpBase: 18, color: '#ff947b', sweep: .43, coreDamage: 25 },
  { name: 'STAR EATER', hpBase: 18, color: '#ff9cc7', sweep: .61, coreDamage: 34 }
];
export const POWERS = ['SPREAD', 'AEGIS', 'OVERCHARGE'];
export const UPGRADES = [
  { name: 'RAPID CYCLER', desc: 'FIRE RATE +33%' },
  { name: 'FAST CHARGE', desc: 'HEAVY CHARGE 30% FASTER' },
  { name: 'HEAVY CALIBRE', desc: 'HEAVY DAMAGE +1.25' },
  { name: 'CORE PLATING', desc: 'REPAIR CORE +30' },
  { name: 'AEGIS RESERVE', desc: 'SHIELD +2 BLOCKS' },
  { name: 'DEEP RESERVES', desc: 'POWER-UPS LAST +5S' }
];
export const FEEDBACK = [
  { trauma: .16, stop: 0, count: 4 },
  { trauma: .42, stop: .05, count: 10 },
  { trauma: .83, stop: .115, count: 30 }
];
export function random(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
export function pool(size, create) {
  return Array.from({ length: size }, create);
}
export function clearPool(items) {
  for (const item of items) item.active = false;
}
