import Link from 'next/link';

/** The private-drawings note on the left, the request button on the right. */
export default function DrawingRequest({ note, label, href }: { note: string; label: string; href: string }) {
  return (
    <div className="drawing-request">
      <p>{note}</p>
      <Link className="drawing-request__btn" href={href}>
        {label} <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
