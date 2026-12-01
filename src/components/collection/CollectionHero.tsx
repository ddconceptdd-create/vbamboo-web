import Image from 'next/image';
import CollectionSharedTitle from './CollectionSharedTitle';
import type { ExperienceCollection } from './types';

type Props = {
  c: ExperienceCollection;
  index: number;
  active: boolean;
  /** The photograph is only put in the page for the current collection and its neighbours. */
  mounted: boolean;
  /** Detail mode: the film and its shade sit between the photograph and the title. */
  film: React.ReactNode;
  detail: boolean;
  seeDetail: string;
  onOpen: () => void;
  onIntent: () => void;
};

/**
 * One full-screen collection. Layers: photograph, film, shade, title,
 * furniture cut-out (when there is one), "See detail".
 */
export default function CollectionHero({ c, index, active, mounted, film, detail, seeDetail, onOpen, onIntent }: Props) {
  return (
    <article className="cine-slide" data-slide={index} data-active={active || undefined} aria-label={c.name} aria-hidden={!active} inert={!active}>
      <div className="cine-slide__media">
        {mounted && c.image && (
          <Image src={c.image} alt={c.alt} fill sizes="100vw" preload={index === 0} loading={index === 0 ? undefined : 'eager'} style={{ objectPosition: c.focus }} draggable={false} />
        )}
      </div>
      {film}
      <div className="cine-slide__shade" aria-hidden="true" />
      <div className="cine-slide__overlay" aria-hidden="true" />
      <CollectionSharedTitle name={c.name} />
      {mounted && c.cutout && (
        <div className="cine-slide__cutout" aria-hidden="true">
          <Image src={c.cutout} alt="" fill sizes="100vw" style={{ objectPosition: c.focus }} draggable={false} />
        </div>
      )}
      <div className="cine-cta" data-cta>
        {/* A real link: without JavaScript (or opened in a new tab) it leads to the collection's story page. */}
        <a
          href={c.href}
          className="cine-cta__btn"
          aria-label={`${seeDetail}: ${c.name}`}
          tabIndex={detail ? -1 : undefined}
          onPointerEnter={onIntent}
          onPointerDown={onIntent}
          onFocus={onIntent}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            onOpen();
          }}
        >
          {seeDetail}
        </a>
      </div>
    </article>
  );
}
