// Draws public/brand/bamboo-stem.webp: one bamboo cane with its nodes and a few leaf sprays, drawn
// here from scratch, light sage on a transparent ground. Its top and bottom meet, so it repeats
// downwards into an endless cane beside a tall section. Run once: node scripts/brand/bamboo-stem.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const W = 360;
const H = 1440; // four nodes of 360 px: the pattern repeats cleanly
const X = 150;
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const r = (a, b) => a + rnd() * (b - a);

const leaf = (x, y, len, ang, w) => {
  const c = Math.cos(ang), s = Math.sin(ang);
  const P = (u, v) => `${(x + u * c - v * s).toFixed(1)} ${(y + u * s + v * c).toFixed(1)}`;
  return `M${P(0, 0)} C${P(len * 0.25, -w)} ${P(len * 0.7, -w * 0.8)} ${P(len, w * 0.35)} C${P(len * 0.68, w * 0.9)} ${P(len * 0.25, w)} ${P(0, 0)}Z`;
};

const parts = [];
// the cane: a soft shaded band, nodes as thin rings
parts.push(`<rect x="${X - 9}" y="0" width="18" height="${H}" fill="url(#cane)"/>`);
for (let y = 0; y <= H; y += 360) {
  parts.push(`<path d="M${X - 11} ${y} Q${X} ${y + 5} ${X + 11} ${y}" stroke="#d9e2c6" stroke-width="2.4" fill="none"/>`);
  parts.push(`<path d="M${X - 10} ${y + 6} Q${X} ${y + 9} ${X + 10} ${y + 6}" stroke="#aab693" stroke-width="1" fill="none" opacity="0.7"/>`);
}
// leaf sprays on two of the four nodes, one to each side
for (const [y, side] of [[360, 1], [1080, -1]]) {
  const twig = r(70, 100);
  const tx = X + side * twig, ty = y - twig * 0.45;
  parts.push(`<path d="M${X} ${y} Q${X + side * twig * 0.55} ${y - twig * 0.25} ${tx} ${ty}" stroke="#c9d3b4" stroke-width="1.6" fill="none"/>`);
  for (let j = 0; j < 5; j++) {
    const ang = (side > 0 ? 0.2 : Math.PI - 0.2) + side * r(-0.9, 0.9) + 0.45;
    parts.push(`<path d="${leaf(tx + r(-6, 6), ty + r(-5, 5), r(95, 150), ang, r(9, 13))}" fill="#d3dcc0" opacity="${r(0.75, 1).toFixed(2)}"/>`);
  }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><linearGradient id="cane" x1="0" x2="1"><stop offset="0" stop-color="#8f9b79"/><stop offset="0.45" stop-color="#dfe7cd"/><stop offset="1" stop-color="#7d896a"/></linearGradient></defs>
${parts.join('\n')}
</svg>`;
const out = path.join(root, 'public', 'brand', 'bamboo-stem.webp');
await sharp(Buffer.from(svg)).webp({ quality: 80, alphaQuality: 90 }).toFile(out);
console.log('bamboo-stem:', out);
