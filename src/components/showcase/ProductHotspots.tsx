import { createElement } from 'react';

export type HotspotNote = { position: string; normal: string; text: string };

/**
 * Short notes pinned to points of the 3D model (ModelNote lines in info.txt). They are children of
 * <model-viewer>, which moves them with the model and marks the ones facing the visitor
 * (data-visible): there the line draws itself out and the label fades in. Without exact points
 * nothing is rendered.
 */
export default function ProductHotspots({ notes }: { notes: HotspotNote[] }) {
  return notes.slice(0, 3).map((n, i) =>
    createElement(
      'div',
      {
        key: n.position,
        slot: `hotspot-${i + 1}`,
        className: 'hotspot',
        'data-position': n.position,
        'data-normal': n.normal,
        'data-visibility-attribute': 'visible',
        'data-side': i % 2 ? 'left' : 'right',
      },
      <span className="hotspot__line" aria-hidden="true" />,
      <span className="hotspot__label">{n.text}</span>,
    ),
  );
}
