'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import CollectionBackButton from './CollectionBackButton';
import HorizontalProductGallery from './HorizontalProductGallery';
import type { ExperienceCollection, ExperienceLabels, VideoPlaybackState } from './types';

const two = (n: number) => String(n).padStart(2, '0');

type Props = {
  c: ExperienceCollection;
  index: number;
  total: number;
  initialScroll: number;
  video: VideoPlaybackState;
  onToggleVideo: () => void;
  onPosition: (left: number) => void;
  onBack: () => void;
  labels: ExperienceLabels;
};

/** Detail mode, in front of the film: the story on the left, the pieces on the right. The title itself belongs to the slide. */
export default function CollectionDetailView({ c, index, total, initialScroll, video, onToggleVideo, onPosition, onBack, labels }: Props) {
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  const text = useRef<HTMLParagraphElement>(null);
  const playing = video === 'playing' || video === 'loading';

  useLayoutEffect(() => {
    const el = text.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setLong((v) => v || el.scrollHeight > el.clientHeight + 4));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="cine-detail" data-detail-view>
      <div className="cine-panel">
        <div className="cine-panel__back" data-controls>
          <CollectionBackButton label={labels.back} onBack={onBack} />
        </div>
        <p className="cine-panel__index" data-panel>
          {two(index + 1)} <i>/</i> {two(total)}
        </p>
        {/* keeps the place of the shared title */}
        <div className="cine-panel__slot" aria-hidden="true" />
        {c.tagline && (
          <p className="cine-panel__tagline" data-panel>
            {c.tagline}
          </p>
        )}
        {c.intro && (
          <div data-panel>
            <p ref={text} className="cine-panel__intro" data-open={open || undefined}>
              {c.intro}
            </p>
            {long && (
              <button type="button" className="cine-panel__more" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
                {open ? labels.less : labels.more}
              </button>
            )}
          </div>
        )}
        <p className="cine-panel__count" data-panel>
          <span>{c.count}</span>
          <Link href={c.href}>{labels.story}</Link>
        </p>
      </div>

      {c.products.length > 0 && (
        <HorizontalProductGallery products={c.products} label={`${labels.pieces}: ${c.name}`} initial={initialScroll} onPosition={onPosition} labels={labels} />
      )}

      {c.film && video !== 'error' && (
        <button
          type="button"
          className="cine-toggle"
          data-controls
          onClick={onToggleVideo}
          aria-label={playing ? labels.pause : labels.play}
          title={playing ? labels.pause : labels.play}
        >
          <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true">
            <path d={playing ? 'M3 1.5h2.2v11H3zM8.8 1.5H11v11H8.8z' : 'M3.5 1.5v11l9-5.5z'} fill="currentColor" />
          </svg>
        </button>
      )}
    </div>
  );
}
