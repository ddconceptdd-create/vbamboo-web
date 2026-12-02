import type { ShowcaseProduct } from '@/lib/content';

/**
 * Notes around the piece while it is held: each shows while the frame is inside its range
 * (SpinNote in info.txt). The line draws itself with a bent tail, then the label fades in.
 */
export default function ProductCallouts({ notes, frame }: { notes: ShowcaseProduct['hotspots']; frame: number }) {
  const at = notes.filter((n) => frame >= n.from && frame <= n.to).slice(0, 3);
  return notes.map((n, i) => (
    <span key={i} className="callout" data-side={n.side} data-on={at.includes(n) || undefined} style={{ left: `${n.x}%`, top: `${n.y}%`, '--reach': n.side === 'right' ? 1 - n.x / 100 : n.x / 100 } as React.CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 120 32" preserveAspectRatio="none" fill="none">
        <path d="M1 31 L16 1 H120" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="callout__label">
        <b>{String(i + 1).padStart(2, '0')}</b> {n.text}
      </span>
    </span>
  ));
}
