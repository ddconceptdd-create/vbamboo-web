// Draws public/brand/bamboo-mist.webp: bamboo stems and leaves in a soft mist, drawn here from
// scratch (no photograph), light sage on a transparent ground, three depths of blur.
// It is laid over dark sections at low opacity. Run once: node scripts/brand/bamboo-mist.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const W = 2000;
const H = 1250;

// a small repeatable random, so the picture is the same every run
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const r = (a, b) => a + rnd() * (b - a);

const leaf = (x, y, len, ang, w) => {
  const c = Math.cos(ang), s = Math.sin(ang);
  const P = (u, v) => `${(x + u * c - v * s).toFixed(1)} ${(y + u * s + v * c).toFixed(1)}`;
  // a long, narrow bamboo leaf with a slight droop at the tip
  return `M${P(0, 0)} C${P(len * 0.25, -w)} ${P(len * 0.7, -w * 0.8)} ${P(len, w * 0.35)} C${P(len * 0.68, w * 0.9)} ${P(len * 0.25, w)} ${P(0, 0)}Z`;
};

function clump(cx, scale, layer) {
  const parts = [];
  const stems = 2 + Math.floor(rnd() * 2);
  for (let k = 0; k < stems; k++) {
    const x0 = cx + r(-60, 60) * scale;
    const lean = r(-0.12, 0.12);
    const top = r(-80, 200);
    const pts = [];
    for (let y = H + 40; y > top; y -= 90 * scale) pts.push([x0 + (H - y) * lean + Math.sin(y / 260) * 8 * scale, y]);
    parts.push(`<path d="M${pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L')}" stroke="#c9d3b4" stroke-width="${(3.2 * scale).toFixed(1)}" fill="none" stroke-linecap="round"/>`);
    // nodes and leaf sprays along the stem
    for (let i = 2; i < pts.length; i += 2) {
      const [sx, sy] = pts[i];
      if (rnd() < 0.35) continue;
      const side = rnd() < 0.5 ? -1 : 1;
      const twig = r(40, 120) * scale;
      const tx = sx + side * twig, ty = sy - twig * 0.35;
      parts.push(`<path d="M${sx.toFixed(1)} ${sy.toFixed(1)} Q${(sx + side * twig * 0.5).toFixed(1)} ${(sy - twig * 0.3).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}" stroke="#c9d3b4" stroke-width="${(1.4 * scale).toFixed(1)}" fill="none"/>`);
      const n = 3 + Math.floor(rnd() * 4);
      for (let j = 0; j < n; j++) {
        const ang = (side > 0 ? 0.15 : Math.PI - 0.15) + r(-0.9, 1.1) * side + 0.35;
        parts.push(`<path d="${leaf(tx + r(-8, 8), ty + r(-6, 6), r(70, 140) * scale, ang, r(7, 12) * scale)}" fill="#d3dcc0"/>`);
      }
    }
  }
  return `<g opacity="${layer.opacity}" filter="url(#b${layer.blur})">${parts.join('')}</g>`;
}

const layers = [
  { blur: 9, opacity: 0.45, scale: 1.5, at: [-40, 380, 1500, 2080] }, // near, very soft
  { blur: 3, opacity: 0.8, scale: 1, at: [180, 760, 1260, 1720] }, // middle
  { blur: 1, opacity: 0.55, scale: 0.7, at: [560, 980, 1380] }, // far, sharpest, faint
];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
${[1, 3, 9].map((b) => `<filter id="b${b}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${b}"/></filter>`).join('')}
<linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.65" stop-color="#fff" stop-opacity="0.9"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient>
<mask id="m"><rect width="${W}" height="${H}" fill="url(#fog)"/></mask>
</defs>
<g mask="url(#m)">
${layers.map((l) => l.at.map((x) => clump(x, l.scale, l)).join('')).join('\n')}
</g>
</svg>`;

const out = path.join(root, 'public', 'brand', 'bamboo-mist.webp');
await sharp(Buffer.from(svg)).resize(1600).webp({ quality: 60, alphaQuality: 85 }).toFile(out);
console.log('bamboo-mist:', out);
