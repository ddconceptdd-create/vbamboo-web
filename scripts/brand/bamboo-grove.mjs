// Draws the bamboo grove behind the "Form" section of a product page: three layers of canes
// (far, middle, near), drawn here from scratch, light sage on a transparent ground. Each layer
// repeats downwards without a seam (nodes every 360 px, 1440 px tall), so on scroll they can slide
// at three speeds and read as depth. Run once: node scripts/brand/bamboo-grove.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const W = 900;
const H = 1440;
const NODE = 360;

let seed = 23;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const r = (a, b) => a + rnd() * (b - a);

const leaf = (x, y, len, ang, w) => {
  const c = Math.cos(ang), s = Math.sin(ang);
  const P = (u, v) => `${(x + u * c - v * s).toFixed(1)} ${(y + u * s + v * c).toFixed(1)}`;
  return `M${P(0, 0)} C${P(len * 0.25, -w)} ${P(len * 0.7, -w * 0.8)} ${P(len, w * 0.35)} C${P(len * 0.68, w * 0.9)} ${P(len * 0.25, w)} ${P(0, 0)}Z`;
};

/** One straight cane: a shaded band, a ring at every node, a spray of leaves now and then. */
function cane(x, width, offset, sprays) {
  const out = [];
  out.push(`<rect x="${(x - width / 2).toFixed(1)}" y="0" width="${width.toFixed(1)}" height="${H}" fill="url(#cane)"/>`);
  for (let y = offset % NODE; y < H; y += NODE) {
    out.push(`<path d="M${x - width * 0.62} ${y} Q${x} ${y + width * 0.3} ${x + width * 0.62} ${y}" stroke="#dfe7cd" stroke-width="${Math.max(1, width * 0.14).toFixed(1)}" fill="none"/>`);
    // sprays stay clear of the top and bottom edge, so the tile meets itself cleanly
    if (y > 140 && y < H - 160 && rnd() < sprays) {
      const side = rnd() < 0.5 ? -1 : 1;
      const twig = r(50, 110) * (width / 14 + 0.4);
      const tx = x + side * twig, ty = y - twig * 0.4;
      out.push(`<path d="M${x} ${y} Q${x + side * twig * 0.5} ${y - twig * 0.25} ${tx.toFixed(1)} ${ty.toFixed(1)}" stroke="#c9d3b4" stroke-width="${Math.max(0.8, width * 0.1).toFixed(1)}" fill="none"/>`);
      const n = 3 + Math.floor(rnd() * 3);
      for (let j = 0; j < n; j++) {
        const ang = (side > 0 ? 0.2 : Math.PI - 0.2) + side * r(-0.9, 0.9) + 0.45;
        out.push(`<path d="${leaf(tx + r(-6, 6), ty + r(-5, 5), r(60, 120) * (width / 14 + 0.5), ang, r(6, 11) * (width / 14 + 0.5))}" fill="#d3dcc0"/>`);
      }
    }
  }
  return out.join('');
}

// [name, canes, cane width range, blur, leaf chance]: more and thinner canes far away, a few broad ones near.
const layers = [
  ['far', 11, [4, 7], 2.2, 0.25],
  ['mid', 6, [9, 13], 0.6, 0.35],
  ['near', 3, [22, 30], 7, 0.3],
];
for (const [name, count, [w0, w1], blur, sprays] of layers) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    // denser towards the left edge, where the grove stands
    const x = Math.pow((i + r(0.15, 0.85)) / count, 1.25) * (W - 60) + 30;
    parts.push(cane(x, r(w0, w1), Math.round(r(0, NODE)), sprays));
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
<linearGradient id="cane" x1="0" x2="1"><stop offset="0" stop-color="#8f9b79"/><stop offset="0.45" stop-color="#dfe7cd"/><stop offset="1" stop-color="#7d896a"/></linearGradient>
<filter id="b" x="-30%" y="0" width="160%" height="100%"><feGaussianBlur stdDeviation="${blur}"/></filter>
</defs>
<g filter="url(#b)">${parts.join('')}</g>
</svg>`;
  const out = path.join(root, 'public', 'brand', `bamboo-grove-${name}.webp`);
  await sharp(Buffer.from(svg)).webp({ quality: 70, alphaQuality: 80 }).toFile(out);
  console.log('bamboo-grove:', out);
}
