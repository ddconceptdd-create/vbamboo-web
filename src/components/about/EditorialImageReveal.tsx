import type { CSSProperties, ReactNode } from 'react';

/**
 * Mask reveal for a picture or film frame: the frame opens (clip-path) in ~1100ms while the
 * picture settles from a slight zoom. Driven by the shared RevealObserver ([data-reveal]),
 * so it needs no script of its own; static without JS or with reduced motion.
 * The clip sits on the inner frame, not on the observed wrapper (an observer ignores a fully
 * clipped element). Keep parallax (data-depth) on a parent, never on this element.
 */
export default function EditorialImageReveal({
  children,
  from = 'bottom',
  delay = 0,
  className = '',
  style,
}: {
  children: ReactNode;
  from?: 'bottom' | 'left' | 'right';
  delay?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`ab-mask ab-mask--${from} ${className}`} data-reveal="mask" style={{ '--d': `${delay}ms`, ...style } as CSSProperties}>
      <div className="ab-mask__in">{children}</div>
    </div>
  );
}
