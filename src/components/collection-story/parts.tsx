/** Small dots where the page's hairlines cross: left edge, middle, right edge of a row. */
export function Dots() {
  return (
    <span className="cs-dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

type RevealProps = {
  as?: 'div' | 'p' | 'h2' | 'span';
  id?: string;
  className?: string;
  delay?: number;
  /** A photograph rising out of its frame. */
  mask?: boolean;
  /** A drawing traced from left to right. */
  draw?: boolean;
  children?: React.ReactNode;
};

/** Enters when scrolled into view (the site's shared RevealObserver adds .is-in). Text rises; photographs and drawings open. */
export function Reveal({ as: Tag = 'div', id, className = '', delay = 0, mask, draw, children }: RevealProps) {
  return (
    <Tag
      id={id}
      className={className}
      data-reveal={mask ? 'cs-mask' : draw ? 'cs-draw' : ''}
      style={delay ? ({ '--d': `${delay}ms` } as React.CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
