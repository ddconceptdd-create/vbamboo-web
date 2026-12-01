import Image from 'next/image';
import Link from 'next/link';
import type { ExperienceProduct } from './types';

/** A photograph floating in front of the film, with the name and type under it. No panel behind the text. */
export default function CollectionProductCard({ p, eager }: { p: ExperienceProduct; eager: boolean }) {
  return (
    <Link href={p.href} className="cine-card" draggable={false}>
      <span className="cine-card__img" data-cutout={p.cutout || undefined}>
        {p.image && (
          <Image
            src={p.image}
            alt={p.alt}
            fill
            sizes="(max-width: 699px) 68vw, (max-width: 1099px) 44vw, 27vw"
            loading={eager ? 'eager' : 'lazy'}
            style={{ objectPosition: p.focus }}
            draggable={false}
          />
        )}
      </span>
      <span className="cine-card__name">{p.name}</span>
      {p.type && <span className="cine-card__type">{p.type}</span>}
    </Link>
  );
}
