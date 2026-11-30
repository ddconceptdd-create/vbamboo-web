import type { ReactNode } from 'react';
import { EdSection } from './Editorial';

/**
 * Technical specifications, two columns: the real figures on the left; the product sheet,
 * the private-drawings note and the request button on the right. Only data that exists is listed.
 */
export default function TechSpecs({
  id,
  eyebrow,
  title,
  headline,
  rows,
  note,
  aside,
}: {
  id: string;
  eyebrow: string;
  title: string;
  headline: ReactNode;
  rows: { label: string; value: string }[];
  note: ReactNode;
  aside: ReactNode;
}) {
  return (
    <EdSection id={id} className="ed-specs" labelledBy={`${id}-h`}>
      <div className="ed-specs__main" data-reveal>
        <span className="eyebrow">{eyebrow}</span>
        <h2 id={`${id}-h`} className="ed-title">
          {title}
        </h2>
        {headline}
        {rows.length > 0 && (
          <dl className="ed-facts ed-facts--specs">
            {rows.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {note}
      </div>
      <div className="ed-specs__aside" data-reveal style={{ '--d': '100ms' } as React.CSSProperties}>
        {aside}
      </div>
    </EdSection>
  );
}
