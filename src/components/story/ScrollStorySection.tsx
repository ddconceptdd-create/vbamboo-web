import type { ReactNode } from 'react';
import ScrollTextReveal from './ScrollTextReveal';

type Props = {
  index: number;
  label: string;
  title?: string;
  id?: string;
  className?: string;
  children?: ReactNode;
};

/**
 * One chapter of a scroll story: a small marker the journey line passes through,
 * the chapter number and name, an optional centred title, then free content.
 * Chapters are separated by space only (no rules, no cards).
 */
export default function ScrollStorySection({ index, label, title, id, className = '', children }: Props) {
  const n = String(index).padStart(2, '0');
  const headingId = `ch-${n}`;
  return (
    <section className={`story-ch ${className}`} id={id} tabIndex={id ? -1 : undefined} aria-labelledby={title ? headingId : undefined} aria-label={title ? undefined : label}>
      <header className="story-ch__head container">
        <span className="story-ch__mark" data-journey-anchor aria-hidden="true" />
        <p className="story-ch__label" data-reveal="rise">
          <span className="story-ch__num">{n}</span>
          <span aria-hidden="true"> — </span>
          {label}
        </p>
        {title && <ScrollTextReveal as="h2" id={headingId} text={title} className="story-ch__title" delay={120} />}
      </header>
      {children}
    </section>
  );
}
