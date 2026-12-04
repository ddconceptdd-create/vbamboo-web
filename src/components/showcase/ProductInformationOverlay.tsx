import Link from 'next/link';
import type { Dict } from '@/i18n';
import type { ShowcaseProduct } from '@/lib/content';

const fmt = (n: number) => n.toLocaleString('en-US').replace(/,/g, ' ');

/** Collection and name, top left. Old and new share one grid cell, so nothing around them moves. */
export function ProductTitle({ product, previous, dir }: { product: ShowcaseProduct; previous: ShowcaseProduct | null; dir: 1 | -1 }) {
  const layer = (p: ShowcaseProduct, state?: 'in' | 'out') => (
    <div key={p.slug} className="sc-title__layer" data-state={state} aria-hidden={state === 'out' || undefined}>
      <p className="sc-title__collection">{p.collection}</p>
      <h2 className="sc-title__name">{p.title}</h2>
    </div>
  );
  return (
    <div className="sc-title" style={{ '--dir': dir } as React.CSSProperties}>
      {previous && previous.slug !== product.slug && layer(previous, 'out')}
      {layer(product, 'in')}
    </div>
  );
}

/** The short fact sheet on the right: code, type, size, main materials, first sentence, the link. */
export default function ProductInformationOverlay({
  product,
  previous,
  href,
  onOpen,
  onIntent,
  dict,
}: {
  product: ShowcaseProduct;
  previous: ShowcaseProduct | null;
  href: string;
  onOpen: (e: React.MouseEvent) => void;
  onIntent: () => void;
  dict: Dict['showcase'];
}) {
  const layer = (p: ShowcaseProduct, state?: 'in' | 'out') => {
    const facts = [
      { k: 'code', label: dict.code, value: p.code },
      { k: 'type', label: dict.type, value: p.type },
      { k: 'size', label: dict.size, value: p.size ? `${p.size.map(fmt).join(' × ')} mm` : '' },
      { k: 'material', label: dict.material, value: p.materials.join('\n') },
    ].filter((f) => f.value);
    return (
      <div key={p.slug} className="sc-info__layer" data-state={state} aria-hidden={state === 'out' || undefined}>
        <dl>
          {facts.map((f) => (
            <div key={f.k} data-fact={f.k}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
        {p.summary && <p className="sc-info__text">{p.summary}</p>}
      </div>
    );
  };
  return (
    <div className="sc-info">
      <div className="sc-info__layers">
        {previous && previous.slug !== product.slug && layer(previous, 'out')}
        {layer(product, 'in')}
      </div>
      <Link href={href} className="sc-info__link" prefetch={false} onClick={onOpen} onPointerEnter={onIntent} onFocus={onIntent}>
        {dict.view}
        <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
