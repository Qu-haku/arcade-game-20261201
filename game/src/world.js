import { CORE, CX, CY, HEIGHT, ORBIT, TAU, WIDTH, random } from './config.js';

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
function bloom(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, '#00000000');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
function createPlanet() {
  const size = CORE * 2 + 4;
  const canvas = surface(size, size);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  const mid = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x - mid) / CORE;
      const v = (y - mid) / CORE;
      const radius = Math.hypot(u, v);
      if (radius >= 1) continue;
      const z = Math.sqrt(1 - radius * radius);
      const latitude = v * .86 + u * .47;
      const longitude = Math.atan2(u, z);
      const storm = Math.exp(-((u + .30) ** 2 * 12 + (v + .13) ** 2 * 21));
      const turbulence = Math.sin(longitude * 11 + latitude * 21) * .09 +
        Math.sin(longitude * 23 - latitude * 54) * .03;
      const bands = Math.sin(latitude * 39 + turbulence * 9 + storm * 1.9 + z * 1.9);
      const detail = Math.sin(latitude * 102 + longitude * 9 + turbulence * 16);
      const grain = Math.sin(x * 79.1 + y * 187.1) * 3;
      const light = Math.max(0, z * .72 - u * .37 - v * .48);
      const mineral = .72 + bands * .17 + detail * .055 + storm * .2;
      const rim = (1 - z) ** 4 * (.35 + light);
      const offset = (y * size + x) * 4;
      image.data[offset] = 16 + light * 245 * mineral + rim * 196 + grain;
      image.data[offset + 1] = 15 + light * 159 * mineral ** 2 + rim * 115 + grain;
      image.data[offset + 2] = 27 + light * 91 * mineral ** 3 + rim * 53 + grain;
      image.data[offset + 3] = Math.min(255, (1 - radius) * CORE * 300);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
export function createWorld(seed) {
  const rng = random(seed ^ 741);
  const sky = surface(WIDTH, HEIGHT);
  const skyCtx = sky.getContext('2d');
  skyCtx.fillStyle = '#080c15';
  skyCtx.fillRect(0, 0, WIDTH, HEIGHT);
  skyCtx.save();
  skyCtx.translate(610, 436);
  skyCtx.rotate(-.46);
  skyCtx.scale(1, .36);
  bloom(skyCtx, 0, 0, 750, '#274b5d86');
  bloom(skyCtx, -355, -90, 420, '#73433177');
  bloom(skyCtx, 480, 150, 530, '#27556b65');
  for (let i = 0; i < 180; i++) {
    const x = (rng() - .5) * 1480;
    const y = (rng() - .5) * 580 + Math.sin(x * .005) * 100;
    bloom(skyCtx, x, y, 25 + rng() * 115, i % 3 ? '#82bac213' : '#c8865919');
  }
  skyCtx.restore();
  for (let i = 0; i < 2350; i++) {
    const x = rng() * WIDTH;
    const y = rng() * HEIGHT;
    const brightness = rng();
    skyCtx.fillStyle = i % 4 ? '#b8dce6' : '#ffdcb1';
    skyCtx.globalAlpha = .06 + brightness ** 5 * .5;
    skyCtx.fillRect(x, y, brightness > .98 ? 2 : 1, brightness > .98 ? 2 : 1);
  }
  const stars = Array.from({ length: 48 }, () => ({
    x: rng() * WIDTH, y: 90 + rng() * 640, size: 1 + rng() * 2, phase: rng() * TAU
  }));
  const halo = surface(440, 440);
  const haloCtx = halo.getContext('2d');
  bloom(haloCtx, 220, 220, 216, '#c062214f');
  haloCtx.shadowColor = '#ff9e46';
  haloCtx.shadowBlur = 27;
  haloCtx.strokeStyle = '#ff9e476f';
  haloCtx.lineWidth = 4;
  haloCtx.beginPath();
  haloCtx.arc(220, 220, CORE, 0, TAU);
  haloCtx.stroke();
  return { sky, stars, halo, planet: createPlanet() };
}
export function drawSpace(ctx, world, time) {
  ctx.drawImage(world.sky, 0, 0);
  ctx.fillStyle = '#d8f4f5';
  for (const star of world.stars) {
    const x = (star.x + time * star.size * 2) % WIDTH;
    ctx.globalAlpha = .36 + Math.sin(time * 1.6 + star.phase) * .23;
    ctx.fillRect(x, star.y, star.size, 1);
    if (star.size > 2.6) ctx.fillRect(x + 1, star.y - 2, 1, 5);
  }
  ctx.globalAlpha = 1;
}
export function drawOrbitalField(ctx, world, x, y, scale, time, shield) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#80d9d639';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, ORBIT, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#bfd9d23d';
  ctx.beginPath();
  for (let n = 0; n < 72; n++) {
    const angle = n * TAU / 72;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const tick = n % 6 === 0 ? 10 : 4;
    ctx.moveTo(x * (ORBIT + 3), y * (ORBIT + 3));
    ctx.lineTo(x * (ORBIT + tick), y * (ORBIT + tick));
  }
  ctx.stroke();
  ctx.strokeStyle = '#efa96a5b';
  ctx.setLineDash([3, 8]);
  ctx.lineDashOffset = -time * 12;
  ctx.beginPath();
  ctx.arc(0, 0, CORE + 34, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.drawImage(world.halo, -220, -220);
  ctx.drawImage(world.planet, -world.planet.width / 2, -world.planet.height / 2);
  if (shield) {
    ctx.strokeStyle = '#7cffdf';
    ctx.lineWidth = 3;
    for (let i = 0; i < shield; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, CORE + 15, time + i * TAU / 3, time + (i + .7) * TAU / 3);
      ctx.stroke();
    }
  }
  ctx.restore();
}
export function drawWorld(ctx, world, time, shield) {
  drawOrbitalField(ctx, world, CX, CY, 1, time, shield);
}
