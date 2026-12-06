import type { CSSProperties, ReactNode } from 'react';
import OversizedTypography from './OversizedTypography';
import type { ChapterConfig } from './chapters';

/**
 * One chapter of the About story: a section with its own id, tone (light/dark) and an
 * optional oversized background letter. The marker is where the journey line passes.
 * Layout is the children's business, on the shared 12-column grid (.ab-grid).
 */
export default function EditorialStoryChapter({
  index,
  cfg,
  label,
  title,
  head = true,
  id,
  className = '',
  children,
}: {
  index: number;
  cfg: ChapterConfig;
  label: string;
  title?: string;
  /** false when the layout sets its own heading */
  head?: boolean;
  id?: string;
  className?: string;
  children?: ReactNode;
}) {
  const n = String(index).padStart(2, '0');
  const L = cfg.letter;
  return (
    <section
      id={id ?? cfg.key}
      tabIndex={-1}
      className={`ab-ch ab-ch--${cfg.key} ab-ch--${cfg.tone} ${className}`}
      data-chapter={n}
      data-chapter-label={label}
      data-tone={cfg.tone}
      aria-labelledby={title ? `ch-${n}` : undefined}
      aria-label={title ? undefined : label}
      style={{ '--ch': index } as CSSProperties}
    >
      {L && <OversizedTypography {...L} />}
      {head && (
        <header className="ab-ch__head container">
          <span className="ab-ch__mark" data-journey-anchor aria-hidden="true" />
          <p className="ab-ch__label" data-reveal="rise">
            <span className="ab-ch__num">{n}</span>
            <span aria-hidden="true"> — </span>
            {label}
          </p>
        </header>
      )}
      {children}
    </section>
  );
}
