import Link from 'next/link';
import type { ReactNode } from 'react';
import { EdSection } from './Editorial';

/** Compact purchase enquiry: the piece, the chosen version, one button. */
export default function PurchaseInquiry({
  id,
  eyebrow,
  title,
  note,
  price,
  version,
  button,
  collection,
}: {
  id: string;
  eyebrow: string;
  title: string;
  note: string;
  price: string | null;
  version: ReactNode;
  button: ReactNode;
  collection: { label: string; href: string } | null;
}) {
  return (
    <EdSection id={id} tone="sand" className="ed-inquiry" labelledBy={`${id}-h`}>
      <div className="ed-inquiry__head" data-reveal>
        <span className="eyebrow">{eyebrow}</span>
        <h2 id={`${id}-h`} className="ed-title">
          {title}
        </h2>
      </div>
      <div className="ed-inquiry__body" data-reveal style={{ '--d': '100ms' } as React.CSSProperties}>
        {price && <p className="enquire__price">{price}</p>}
        {version}
        <p className="ed-text">{note}</p>
        <div className="ed-inquiry__actions">
          {button}
          {collection && (
            <Link href={collection.href} className="link-line">
              {collection.label} <span className="arrow" aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </div>
    </EdSection>
  );
}
