import type { CSSProperties } from 'react';

/**
 * Bamboo culms and a leafy branch drawn as true SVG strokes (original line art). Each stroke
 * has pathLength=1 so CSS can draw it (stroke-dashoffset 1 → 0, ~2.2s, staggered) when the
 * RevealObserver marks the figure as seen. Static outline without JS or with reduced motion.
 */
const leaf = (x: number, y: number, a: number, s: number) =>
  `M${x} ${y} q${(18 * s).toFixed(1)} ${(-9 * s).toFixed(1)} ${(52 * s).toFixed(1)} ${(-2 * s).toFixed(1)} q${(-26 * s).toFixed(1)} ${(14 * s).toFixed(1)} ${(-52 * s).toFixed(1)} ${(2 * s).toFixed(1)}z`.replace(/^/, '') +
  `|${a}`;

const LEAVES: [number, number, number, number][] = [
  [196, 178, -28, 1],
  [204, 150, -52, 0.9],
  [200, 214, 10, 1.05],
  [210, 128, -80, 0.8],
  [78, 330, 200, 1],
  [74, 296, 226, 0.85],
  [82, 362, 168, 0.95],
  [186, 396, -14, 0.9],
  [192, 372, -40, 0.8],
  [88, 262, 250, 0.75],
];

export default function BotanicalLineDrawing({ className = '' }: { className?: string }) {
  let n = 0;
  const idx = () => ({ '--i': n++ } as CSSProperties);
  return (
    <svg className={`ab-botanic ${className}`} viewBox="0 0 300 760" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" data-reveal="draw">
      <g className="ab-sway">
      {/* main culm: two edges, nodes as bands */}
      <path pathLength={1} style={idx()} d="M132 756 C130 600 134 420 130 120 C129 70 134 30 138 8" />
      <path pathLength={1} style={idx()} d="M150 756 C148 600 152 420 148 120 C147 70 152 30 156 10" />
      {[640, 520, 392, 262, 140].map((y) => (
        <path key={y} pathLength={1} style={idx()} d={`M129 ${y} q11 -5 22 0 M129 ${y + 6} q11 5 22 0`} />
      ))}
      {/* second, slimmer culm to the left */}
      <path pathLength={1} style={idx()} d="M62 756 C60 640 66 520 62 380 C61 340 64 310 68 286" />
      <path pathLength={1} style={idx()} d="M74 756 C72 640 78 520 74 380 C73 340 76 310 80 288" />
      {[690, 590, 480, 380].map((y) => (
        <path key={y} pathLength={1} style={idx()} d={`M61 ${y} q7 -4 14 0 M61 ${y + 5} q7 4 14 0`} />
      ))}
      {/* branches */}
      <path pathLength={1} style={idx()} d="M148 262 C176 246 196 226 206 196" />
      <path pathLength={1} style={idx()} d="M148 392 C170 392 190 392 196 380" />
      <path pathLength={1} style={idx()} d="M72 380 C70 350 76 326 84 300" />
      {/* leaves */}
      {LEAVES.map(([x, y, a, s], i) => {
        const [d] = leaf(0, 0, a, s).split('|');
        return <path key={i} pathLength={1} style={idx()} d={d} transform={`translate(${x} ${y}) rotate(${a})`} />;
      })}
      </g>
    </svg>
  );
}
