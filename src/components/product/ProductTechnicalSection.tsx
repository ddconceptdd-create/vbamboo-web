import type { ReactNode } from 'react';

/**
 * Size & drawings, in three tiers: the title; orthographic drawings (left) beside the
 * interactive 3D viewer (right); then the horizontal dimension table, a short line of
 * other facts and the drawing request across the full width.
 */
export default function ProductTechnicalSection({
  id,
  viewerId,
  eyebrow,
  title,
  drawings,
  viewer,
  table,
  facts,
  note,
  request,
}: {
  id: string;
  viewerId: string | null;
  eyebrow: string;
  title: string;
  drawings: ReactNode;
  viewer: ReactNode;
  table: ReactNode;
  facts: { label: string; value: string }[];
  note: ReactNode;
  request: ReactNode;
}) {
  return (
    <section id={id} tabIndex={-1} className="tech" aria-labelledby={`${id}-h`}>
      <header className="tech__head" data-reveal>
        <span className="eyebrow">{eyebrow}</span>
        <h2 id={`${id}-h`} className="ed-title">
          {title}
        </h2>
      </header>
      <div className="tech__stage" data-has-drawings={drawings ? '' : undefined}>
        {drawings && <div className="tech__drawings">{drawings}</div>}
        <div id={viewerId ?? undefined} tabIndex={viewerId ? -1 : undefined} className="tech__viewer" data-reveal="viewer">
          {viewer}
        </div>
      </div>
      <div className="tech__table" data-reveal="fade">
        {table}
        {note}
      </div>
      {facts.length > 0 && (
        <dl className="tech__facts">
          {facts.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {request}
    </section>
  );
}
