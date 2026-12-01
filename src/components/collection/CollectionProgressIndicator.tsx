import type { ExperienceLabels } from './types';

const two = (n: number) => String(n).padStart(2, '0');

type Props = { names: string[]; active: number; hidden: boolean; onGo: (i: number) => void; labels: Pick<ExperienceLabels, 'prev' | 'next' | 'show' | 'of' | 'title'> };

/** Vertical index at the right edge: 01 / 05, a hairline with the current position, and a step for every collection. */
export default function CollectionProgressIndicator({ names, active, hidden, onGo, labels }: Props) {
  const n = names.length;
  return (
    <nav className="cine-index" aria-label={labels.title} data-hidden={hidden || undefined} inert={hidden} style={{ '--n': n, '--i': active } as React.CSSProperties}>
      <p className="cine-index__count">
        <span className="visually-hidden">{`${two(active + 1)} ${labels.of} ${two(n)}`}</span>
        <span aria-hidden="true">
          {two(active + 1)} <i>/</i> {two(n)}
        </span>
      </p>
      <button type="button" className="cine-index__arrow" onClick={() => onGo(active - 1)} disabled={active === 0} aria-label={labels.prev}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <path d="m5 15 7-7 7 7" />
        </svg>
      </button>
      <div className="cine-index__steps">
        <ol>
          {names.map((name, i) => (
            <li key={name}>
              <button type="button" onClick={() => onGo(i)} aria-label={`${labels.show}: ${name}`} aria-current={i === active ? 'true' : undefined} />
            </li>
          ))}
        </ol>
        <span className="cine-index__pos" aria-hidden="true" />
      </div>
      <button type="button" className="cine-index__arrow" onClick={() => onGo(active + 1)} disabled={active === n - 1} aria-label={labels.next}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <path d="m5 9 7 7 7-7" />
        </svg>
      </button>
    </nav>
  );
}
