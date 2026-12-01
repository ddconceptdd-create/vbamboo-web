import Link from 'next/link';
import type { ReactNode } from 'react';
import { EdSection } from './Editorial';

/** Design philosophy, 45 : 55 — the collection line as a serif heading, the short text beside it. */
export default function DesignStory({
  eyebrow,
  eyebrowHref,
  title,
  paragraphs,
  facts,
  missing,
  badge,
  id,
}: {
  eyebrow: string;
  eyebrowHref: string | null;
  title: string;
  paragraphs: string[];
  facts: { label: string; value: string }[];
  /** Preview-only note when the text is missing. */
  missing: string | null;
  badge?: ReactNode;
  id: string;
}) {
  return (
    <EdSection id={id} className="ed-story" labelledBy={`${id}-h`}>
      <div className="ed-story__head" data-reveal>
        {badge}
        {eyebrowHref ? (
          <Link href={eyebrowHref} className="eyebrow">
            {eyebrow}
          </Link>
        ) : (
          <span className="eyebrow">{eyebrow}</span>
        )}
        <h2 id={`${id}-h`} className="ed-title ed-title--lg">
          {title}
        </h2>
      </div>
      <div className="ed-story__body" data-reveal style={{ '--d': '100ms' } as React.CSSProperties}>
        {paragraphs.length > 0 ? paragraphs.map((t, i) => <p key={i} className={i === 0 ? 'ed-lead' : 'ed-text'}>{t}</p>) : missing && <p className="ed-missing">{missing}</p>}
        {facts.length > 0 && (
          <dl className="ed-facts">
            {facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </EdSection>
  );
}
