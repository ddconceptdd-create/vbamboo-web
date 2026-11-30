/*
 * The edge between forest and ivory (OrganicHeroTransition): bamboo foliage in
 * silhouette, never a straight cut, a sine wave or torn paper.
 *  - ground: a dense, ragged row of leaves lying every which way, so the ivory has a
 *    leafy, irregular top instead of a line
 *  - front:  layered foliage rising out of it, in clumps with clearings of forest between
 *  - back:   a taller, translucent layer of the same for depth
 *  - loose:  single leaves drifting above
 * Drawn once from fixed seeds, so the server and the browser render the same shape.
 */
export const VB_W = 1440;
export const VB_H = 360;
export const BASE = 336;

export type Leaf = { d: string; x: number; y: number; a: number };

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}
const r1 = (n: number) => Math.round(n * 10) / 10;

/** One bamboo leaf from (0,0) pointing up: lanceolate, widest about a third of the way, fine tip, slightly asymmetric. */
export function leaf(len: number, w: number) {
  return `M0 0C${r1(w * 0.9)} ${r1(-len * 0.12)} ${r1(w * 0.7)} ${r1(-len * 0.58)} ${r1(w * 0.08)} ${r1(-len)}C${r1(-w * 0.4)} ${r1(-len * 0.62)} ${r1(-w * 0.8)} ${r1(-len * 0.16)} 0 0Z`;
}

/** Height profile with clumps and clearings (sum of uneven bumps, not a wave). */
function profile(seed: number) {
  const rand = rng(seed);
  const bumps = Array.from({ length: 9 }, () => ({ c: rand() * VB_W, w: 60 + rand() * 170, h: 0.35 + rand() * 0.65 }));
  return (x: number) => Math.min(1, bumps.reduce((s, b) => s + b.h * Math.exp(-(((x - b.c) / b.w) ** 2)), 0));
}

/** Top line of the solid ivory: an uneven, smooth line through random points (Catmull-Rom), a few px to ~40px above the base. */
function contour(seed: number) {
  const rand = rng(seed);
  const p = profile(seed + 2);
  const pts: [number, number][] = [];
  for (let x = -40; x <= VB_W + 40; x += 34 + rand() * 30) pts.push([x, BASE - 6 - 34 * p(x) * (0.5 + rand() * 0.5)]);
  let d = `M${-40} ${VB_H + 2}L${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    d += `C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  d += `L${VB_W + 40} ${VB_H + 2}Z`;
  const at = (x: number) => {
    const k = pts.findIndex((q) => q[0] >= x);
    if (k <= 0) return pts[0][1];
    const [a, b] = [pts[k - 1], pts[k]];
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  };
  return { d, at };
}

export const MASS = contour(5);

function ground(seed: number, count: number): Leaf[] {
  const rand = rng(seed);
  const out: Leaf[] = [];
  for (let i = 0; i < count; i++) {
    const x = (i + rand()) * (VB_W / count);
    const side = rand() < 0.5 ? -1 : 1;
    const a = side * (30 + rand() * 75); // leaning, some lying almost flat or drooping
    const L = 24 + 46 * (0.4 + rand() * 0.6);
    out.push({ d: leaf(L, 8 + rand() * 6), x: Math.round(x), y: Math.round(MASS.at(x) + 10), a: Math.round(a) });
  }
  return out;
}

/**
 * Foliage in silhouette: leaves layered over each other, most of them leaning
 * diagonally as bamboo leaves hang, rising higher where the profile clumps and
 * thinning out to open forest in the clearings.
 */
function canopy(seed: number, count: number, reach: number, len: [number, number], width: [number, number]): Leaf[] {
  const rand = rng(seed);
  const p = profile(seed + 11);
  const out: Leaf[] = [];
  for (let i = 0; i < count; i++) {
    const x = rand() * VB_W;
    const h = reach * p(x);
    if (h < 14) continue;
    // anchor somewhere inside the clump, more often low than high
    const y = MASS.at(x) + 6 - h * Math.pow(rand(), 1.6);
    const side = rand() < 0.5 ? -1 : 1;
    const a = side * (18 + rand() * 62);
    const L = len[0] + (len[1] - len[0]) * rand();
    out.push({ d: leaf(L, width[0] + (width[1] - width[0]) * rand()), x: Math.round(x), y: Math.round(y), a: Math.round(a) });
  }
  // draw the lower leaves last so the clump reads solid from the ground up
  return out.sort((m, n) => m.y - n.y);
}

export const GROUND = ground(3, 96);
export const FRONT = canopy(29, 240, 150, [38, 84], [8, 13]);
export const BACK = canopy(11, 110, 250, [44, 96], [9, 14]);
export const LOOSE: Leaf[] = [
  { x: 236, y: 128, a: -62, d: leaf(58, 11) },
  { x: 618, y: 74, a: 36, d: leaf(50, 10) },
  { x: 934, y: 112, a: -30, d: leaf(64, 11) },
  { x: 1214, y: 66, a: 56, d: leaf(54, 10) },
];
