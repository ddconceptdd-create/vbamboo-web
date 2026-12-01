import type { DrawingView } from '@/lib/content';

export type OrthoDrawing = { src: string; caption: string; view: DrawingView };

/**
 * Orthographic presentation, as on an architect's sheet: plan on top, front elevation below it,
 * side elevation beside the front, both standing on the same ground line. Two drawings sit side
 * by side; a combined sheet ("all views") spans the grid. Only drawings that exist are shown.
 */
export default function OrthographicDrawingGrid({ drawings, enlarge }: { drawings: OrthoDrawing[]; enlarge: string }) {
  if (!drawings.length) return null;
  const pick = (v: DrawingView) => drawings.find((d) => d.view === v) ?? null;
  const sheet = drawings.length === 1 || drawings.some((d) => d.view === 'all');
  // Two elevations stand side by side; a plan always goes above its elevation.
  const pair = drawings.length === 2 && !sheet && !drawings.some((d) => d.view === 'plan');
  // Placement in a 2 × 2 grid: plan | rear over front | side
  const cells: { d: OrthoDrawing; area: string }[] = sheet
    ? drawings.map((d) => ({ d, area: 'auto' }))
    : pair
      ? drawings.map((d) => ({ d, area: 'auto' }))
      : [
          { d: pick('plan'), area: 'plan' },
          { d: pick('rear'), area: 'rear' },
          { d: pick('front'), area: 'front' },
          { d: pick('side'), area: 'side' },
        ].filter((c): c is { d: OrthoDrawing; area: string } => !!c.d);
  // Anything not placed by view (two fronts, say) follows in order.
  const placed = new Set(cells.map((c) => c.d));
  for (const d of drawings) if (!placed.has(d)) cells.push({ d, area: 'auto' });

  return (
    <div className="ortho" data-layout={sheet ? 'sheet' : pair ? 'pair' : 'grid'}>
      {cells.map(({ d, area }, i) => (
        <figure key={d.src} className="ortho__view" data-area={area} data-reveal="fade" style={{ '--d': `${i * 120}ms` } as React.CSSProperties}>
          <button type="button" className="ortho__btn" data-zoom={d.src} data-zoom-alt={d.caption} data-zoom-caption={d.caption} aria-label={`${enlarge}: ${d.caption}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.src} alt={d.caption} loading="lazy" decoding="async" />
          </button>
          <figcaption className="ortho__caption">{d.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}
