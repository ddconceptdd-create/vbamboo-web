import { EdSection } from './Editorial';
import FallingLeaves from './FallingLeaves';
import Slot, { type SlotImage } from './Slot';

type Cell = { image: SlotImage; caption: string; blur: string | null; hint: string | null };

/**
 * Materials & craftsmanship, a fixed 3-column mosaic of square cells:
 * a tall close-up over two rows, two more close-ups, a text tile with the materials,
 * and a dark tile with one short line.
 */
export default function MaterialMosaic({
  id,
  eyebrow,
  title,
  cells,
  materials,
  line,
  missing,
  enlarge,
}: {
  id: string;
  eyebrow: string;
  title: string;
  cells: [Cell, Cell, Cell];
  materials: { label: string; value: string }[];
  line: string;
  missing: string | null;
  enlarge: string;
}) {
  const [tall, a, b] = cells;
  const cell = (c: Cell, cls: string, ratio: string, delay: number) => (
    <figure className={`ed-mosaic__cell ${cls}`}>
      <Slot image={c.image} ratio={ratio} sizes="(min-width: 960px) 32vw, (min-width: 700px) 50vw, 100vw" blur={c.blur} hint={c.hint} caption={c.caption} enlarge={enlarge} delay={delay} />
      {c.image && <figcaption className="ed-caption">{c.caption}</figcaption>}
    </figure>
  );
  return (
    <EdSection id={id} className="ed-materials" labelledBy={`${id}-h`}>
      {/* in the empty margin left of the mosaic */}
      <FallingLeaves area={[1, 19]} fill />
      <div className="ed-mosaic">
        {cell(tall, 'ed-mosaic__cell--tall', '1 / 2', 0)}
        {cell(a, '', '1 / 1', 100)}
        <div className="ed-mosaic__text" data-reveal>
          <span className="eyebrow">{eyebrow}</span>
          <h2 id={`${id}-h`} className="ed-title">
            {title}
          </h2>
          {materials.length > 0 ? (
            <dl className="ed-facts">
              {materials.map((m, i) => (
                <div key={i} data-plain={!m.label || undefined}>
                  {m.label && <dt>{m.label}</dt>}
                  <dd>{m.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            missing && <p className="ed-missing">{missing}</p>
          )}
        </div>
        {cell(b, '', '1 / 1', 200)}
        <div className="ed-mosaic__dark" data-reveal style={{ '--d': '200ms' } as React.CSSProperties}>
          <span className="logo logo--emblem" aria-hidden="true" />
          <p>{line}</p>
        </div>
      </div>
    </EdSection>
  );
}
