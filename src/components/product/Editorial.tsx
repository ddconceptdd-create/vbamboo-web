import type { ReactNode } from 'react';

/** The editorial section shell: full-bleed band, 12-column grid inside (max 1600 px, 5vw sides). */
export function EdSection({
  id,
  label,
  labelledBy,
  tone,
  className = '',
  children,
}: {
  id?: string;
  label?: string;
  labelledBy?: string;
  tone?: 'dark' | 'sand';
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} className={`ed ${className}`} data-tone={tone} aria-label={label} aria-labelledby={labelledBy}>
      <div className="ed__grid">{children}</div>
    </section>
  );
}

/** Eyebrow + serif heading, optionally centred. */
export function EdHead({ eyebrow, title, id, center, className = '' }: { eyebrow?: string; title: string; id?: string; center?: boolean; className?: string }) {
  return (
    <header className={`ed-head ${className}`} data-center={center || undefined} data-reveal>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2 id={id} className="ed-title">
        {title}
      </h2>
    </header>
  );
}
