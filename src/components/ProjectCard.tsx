import Image from 'next/image';
import Link from 'next/link';

export type CardProject = {
  slug: string;
  name: string;
  type: string;
  typeLabel: string;
  location: string;
  year: string;
  intro: string;
  pieces: string;
  image: string | null;
  focus: string;
  placeholder: boolean;
  placeholderLabel: string;
  sample: boolean;
};

/** A project as a large editorial card: the photograph, then type · place · year, the name and one line. */
export default function ProjectCard({ p, locale, priority = false, delay = 0 }: { p: CardProject; locale: string; priority?: boolean; delay?: number }) {
  return (
    <article className="project-card" data-reveal style={{ '--d': `${delay}ms` } as React.CSSProperties}>
      <Link href={`/${locale}/projects/${p.slug}`} className="project-card__link">
        <div className="project-card__media">
          {p.image && <Image src={p.image} alt="" fill sizes="(min-width: 960px) 50vw, 100vw" priority={priority} style={{ objectPosition: p.focus }} />}
          {p.placeholder && <span className="ph-tag">{p.placeholderLabel}</span>}
        </div>
        <div className="project-card__meta">
          <p className="project-card__kicker">{[p.typeLabel, p.location, p.year].filter(Boolean).join(' · ')}</p>
          <h3 className="project-card__name">{p.name}</h3>
          {p.intro && <p className="project-card__intro">{p.intro}</p>}
          {p.pieces && <p className="project-card__pieces">{p.pieces}</p>}
        </div>
      </Link>
    </article>
  );
}
