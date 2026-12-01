import { FOES } from './config.js';

const hulls = [
  [28,0, 7,13, -17,18, -9,0, -17,-18, 7,-13],
  [29,0, -22,12, -9,0, -22,-12],
  [19,0, 7,20, -15,24, -25,10, -25,-10, -15,-24, 7,-20],
  [23,0, 11,18, -15,23, -21,6, -9,0, -21,-6, -15,-23, 11,-18],
  [29,0, 9,7, 0,20, -21,15, -16,0, -21,-15, 0,-20, 9,-7],
  [14,0, 0,11, -11,0, 0,-11],
  [47,0, 31,26, 5,40, -30,32, -48,15, -37,0, -48,-15, -30,-32, 5,-40, 31,-26],
  [27,0, 15,21, -15,26, -37,13, -23,0, -34,-23, -7,-22, 14,-13],
  [27,0, 14,13, -7,22, -34,23, -23,0, -37,-13, -15,-26, 15,-21],
  [30,0, 0,8, -19,22, -24,14, -15,0, -24,-14, -19,-22, 0,-8]
];
function polygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
}
function createHull(type, color, white) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 126;
  const ctx = canvas.getContext('2d');
  ctx.translate(63, 63);
  const hull = hulls[type];
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  polygon(ctx, hull);
  ctx.strokeStyle = '#070b11';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = white ? '#fff' : '#112230';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  const gradient = ctx.createLinearGradient(0, -28, 0, 25);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, '#39444f');
  ctx.fillStyle = gradient;
  ctx.globalAlpha = white ? 0 : .64;
  polygon(ctx, [54,0, 0,-39, -45,-48, -22,-8, 0,0]);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff0d8';
  polygon(ctx, [14,0, -5,4, -12,0, -5,-4]);
  ctx.fill();
  if (type === 2) {
    ctx.strokeStyle = '#ffe8a5';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 29, -.95, .95);
    ctx.stroke();
  }
  if (type === 6 || type === 7 || type === 8) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(-15, -12, 24, 24);
    ctx.beginPath();
    ctx.arc(-3, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
  }
  return canvas;
}
export function createSprites() {
  const colors = [...FOES.map(foe => foe.color), '#ff957e', '#ff957e', '#ff957e', '#a6fff1'];
  return {
    normal: colors.map((color, type) => createHull(type, color, false)),
    flash: colors.map((color, type) => createHull(type, '#ffffff', true)),
    final: [6, 7, 8].map(type => createHull(type, '#ff9cc7', false))
  };
}
export function drawShip(ctx, sprite, x, y, angle, scale, kick = 0, flame = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale * (1 + .3 * kick), scale * (1 - .3 * kick));
  if (flame > 0) {
    ctx.fillStyle = '#4bdfcc48';
    polygon(ctx, [-15,-9, -61 - flame * 11,0, -15,9]);
    ctx.fill();
    ctx.fillStyle = '#b5fff1';
    polygon(ctx, [-18,-3, -46 - flame * 7,0, -18,3]);
    ctx.fill();
  }
  ctx.drawImage(sprite, -63, -63);
  ctx.restore();
}
