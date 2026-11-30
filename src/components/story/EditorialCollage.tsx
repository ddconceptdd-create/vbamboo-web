import type { CSSProperties, ReactNode } from 'react';
import Media from '@/components/Media';
import ParallaxScope from './ParallaxScope';

export type CollageImage = { src: string | null; alt: string; caption?: string };

/**
 * Where each picture sits on the 12-column grid.
 *  col / row       desktop (≥1024px) grid-column / grid-row
 *  tcol / trow     tablet (700–1023px)
 *  wide            spans both columns on phones (otherwise one of two)
 *  top             extra space above, in vw on desktop (staggered heights, same axes)
 *  ratio           reserved frame, so nothing shifts while loading
 *  depth           'main' moves ~36px with the scroll, 'minor' ~64px
 *  tilt            documents and sketches only (−4…+4°); product and space photos stay upright
 *  contain         drawings on transparent ground: shown whole, no crop
 */
type Spot = {
  col: string;
  row: string;
  tcol: string;
  trow: string;
  wide?: boolean;
  top?: number;
  ratio: string;
  depth: 'main' | 'minor';
  tilt?: number;
  contain?: boolean;
};
type Preset = { spots: Spot[]; text?: { col: string; row: string; tcol: string; trow: string; top?: number } };

const DEPTH = { main: 36, minor: 64 };

export const PRESETS: Record<string, Preset> = {
  // Chapter 01: one quiet picture, off-centre under the text
  origin: {
    spots: [{ col: '8 / span 3', row: '1', tcol: '7 / span 4', trow: '1', ratio: '4 / 5', depth: 'minor' }],
  },
  // Chapter 02: forest, node, culm, shoots, cut ends
  material: {
    text: { col: '8 / span 4', row: '1', tcol: '1 / span 12', trow: '1', top: 6 },
    spots: [
      { col: '1 / span 5', row: '1 / span 2', tcol: '1 / span 7', trow: '2 / span 2', wide: true, ratio: '3 / 4', depth: 'main' },
      { col: '7 / span 3', row: '2', tcol: '8 / span 5', trow: '2', top: 3, ratio: '1 / 1', depth: 'minor' },
      { col: '11 / span 2', row: '2', tcol: '9 / span 4', trow: '3', top: 10, ratio: '2 / 3', depth: 'minor', tilt: 3 },
      { col: '2 / span 5', row: '3', tcol: '1 / span 7', trow: '4', wide: true, top: 5, ratio: '3 / 2', depth: 'minor' },
      { col: '8 / span 3', row: '3', tcol: '8 / span 5', trow: '4', top: 11, ratio: '4 / 5', depth: 'main', tilt: -2 },
    ],
  },
  // Chapter 04: hands weaving, tools, poles, finishing, workshop
  craft: {
    text: { col: '1 / span 4', row: '1', tcol: '1 / span 12', trow: '1', top: 8 },
    spots: [
      { col: '6 / span 4', row: '1 / span 2', tcol: '1 / span 7', trow: '2 / span 2', wide: true, ratio: '4 / 5', depth: 'main' },
      { col: '11 / span 2', row: '1', tcol: '8 / span 5', trow: '2', top: 14, ratio: '2 / 3', depth: 'minor' },
      { col: '1 / span 4', row: '2', tcol: '8 / span 5', trow: '3', top: 6, ratio: '4 / 3', depth: 'minor', tilt: -2 },
      { col: '10 / span 3', row: '2', tcol: '1 / span 5', trow: '4', top: 12, ratio: '4 / 5', depth: 'minor', tilt: 2.5 },
      { col: '3 / span 6', row: '3', tcol: '6 / span 7', trow: '4', wide: true, top: 4, ratio: '16 / 10', depth: 'main' },
    ],
  },
  // Chapter 05: finished piece, sketch, detail, sketch, finished piece
  design: {
    text: { col: '1 / span 5', row: '2', tcol: '1 / span 12', trow: '1', top: 3 },
    spots: [
      { col: '7 / span 6', row: '1 / span 2', tcol: '1 / span 12', trow: '2', wide: true, ratio: '8 / 7', depth: 'main' },
      { col: '1 / span 4', row: '1', tcol: '1 / span 6', trow: '3', top: 2, ratio: '3 / 2', depth: 'minor', tilt: -3, contain: true },
      { col: '2 / span 3', row: '3', tcol: '7 / span 6', trow: '3', top: 5, ratio: '4 / 5', depth: 'minor' },
      { col: '6 / span 3', row: '3', tcol: '1 / span 5', trow: '4', top: 13, ratio: '4 / 5', depth: 'minor', tilt: 2.5, contain: true },
      { col: '9 / span 4', row: '3', tcol: '6 / span 7', trow: '4', wide: true, top: 3, ratio: '16 / 9', depth: 'main' },
    ],
  },
};

type Props = {
  preset: keyof typeof PRESETS;
  images: CollageImage[];
  /** Short text set into the grid beside the pictures. */
  text?: ReactNode;
  /** Blurred stand-in for missing pictures (keeps the layout, DD 30 Nov). */
  blur?: string | null;
  className?: string;
};

/**
 * Asymmetric editorial collage on a 12-column grid: pictures of different sizes and heights
 * on shared column lines, a few documents slightly turned, each layer with its own parallax
 * depth and a staggered entrance (120ms). Two columns on phones, no parallax there.
 */
export default function EditorialCollage({ preset, images, text, blur, className = '' }: Props) {
  const p = PRESETS[preset];
  const spots = p.spots.slice(0, Math.max(images.length, 0));
  return (
    <ParallaxScope className={`collage collage--${String(preset)} container ${className}`}>
      {p.text && text && (
        <div className="collage__text" style={place(p.text)}>
          {text}
        </div>
      )}
      {spots.map((s, i) => {
        const img = images[i];
        return (
          <figure
            key={i}
            className={`collage__item${s.wide ? ' collage__item--wide' : ''}${s.contain ? ' collage__item--drawing' : ''}`}
            style={{ ...place(s), '--tilt': `${s.tilt ?? 0}deg` } as CSSProperties}
          >
            <div className="collage__float" data-depth={DEPTH[s.depth]}>
              <div className="collage__frame">
                {img?.src ? (
                  <Media
                    src={img.src}
                    alt={img.alt}
                    ratio={s.ratio}
                    contain={s.contain}
                    sizes={s.depth === 'main' ? '(min-width: 1024px) 45vw, (min-width: 700px) 60vw, 100vw' : '(min-width: 1024px) 26vw, (min-width: 700px) 45vw, 50vw'}
                    reveal
                    delay={i * 120}
                  />
                ) : (
                  <MissingTile ratio={s.ratio} blur={blur ?? null} />
                )}
              </div>
              {img?.caption && <figcaption className="collage__caption">{img.caption}</figcaption>}
            </div>
          </figure>
        );
      })}
    </ParallaxScope>
  );
}

/** A listed picture whose file is not there yet: a soft blurred tile of the same size. */
export function MissingTile({ ratio, blur }: { ratio: string; blur: string | null }) {
  return (
    <div className="collage__missing" style={{ aspectRatio: ratio }} aria-hidden="true">
      {blur && <Media src={blur} alt="" sizes="160px" className="collage__missing-blur" />}
    </div>
  );
}

function place(s: { col: string; row: string; tcol: string; trow: string; top?: number }): CSSProperties {
  return { '--col': s.col, '--row': s.row, '--tcol': s.tcol, '--trow': s.trow, '--top': `${s.top ?? 0}` } as CSSProperties;
}
